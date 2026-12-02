import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { WebRevalidator } from '../common/web-revalidator.js';

export type ItemInput = {
  categoryId: string;
  name: string;
  description?: string | null;
  price?: number | null;
  tags?: string[];
  image?: string | null;
  isAvailable?: boolean;
  isPopular?: boolean;
  variants?: { key?: string; label: string; price: number }[];
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const itemInclude = { variants: { orderBy: { sortOrder: 'asc' as const } } };

@Injectable()
export class MenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly web: WebRevalidator,
  ) {}

  private tree(includeHidden: boolean) {
    return this.prisma.menuSection.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        categories: {
          where: includeHidden ? {} : { isVisible: true },
          orderBy: { sortOrder: 'asc' },
          include: { items: { orderBy: { sortOrder: 'asc' }, include: itemInclude } },
        },
      },
    });
  }

  /** The public menu, in the same shape the website's components use. */
  async publicMenu() {
    const sections = await this.tree(false);
    return sections
      .map((s) => ({
        id: s.id,
        name: s.name,
        categories: s.categories
          .map((c) => ({
            id: c.id,
            name: c.name,
            note: c.note ?? undefined,
            items: c.items.map((i) => ({
              id: i.id,
              name: i.name,
              description: i.description ?? undefined,
              price: i.variants.length ? i.variants[0].price : i.price,
              variants: i.variants.length ? i.variants.map((v) => ({ id: v.key, label: v.label, price: v.price })) : undefined,
              tags: i.tags.length ? i.tags : undefined,
              image: i.image ?? undefined,
              popular: i.isPopular || undefined,
              available: i.isAvailable ? undefined : false,
            })),
          }))
          .filter((c) => c.items.length > 0),
      }))
      .filter((s) => s.categories.length > 0);
  }

  adminMenu() {
    return this.tree(true);
  }

  private changed() {
    void this.web.revalidate(['menu']);
  }

  async createItem(userId: string, input: ItemInput) {
    await this.ensureCategory(input.categoryId);
    this.checkPrice(input);
    let id = `${input.categoryId}--${slug(input.name)}`;
    if (await this.prisma.menuItem.findUnique({ where: { id } })) id = `${id}-${Date.now().toString(36)}`;
    const last = await this.prisma.menuItem.aggregate({ where: { categoryId: input.categoryId }, _max: { sortOrder: true } });
    const item = await this.prisma.menuItem.create({
      data: {
        id,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description || null,
        price: input.variants?.length ? null : (input.price ?? null),
        tags: input.tags ?? [],
        image: input.image || null,
        isAvailable: input.isAvailable ?? true,
        isPopular: input.isPopular ?? false,
        sortOrder: (last._max.sortOrder ?? -1) + 1,
        variants: input.variants?.length
          ? { create: input.variants.map((v, i) => ({ key: v.key || slug(v.label), label: v.label, price: v.price, sortOrder: i })) }
          : undefined,
      },
      include: itemInclude,
    });
    await this.audit.log(userId, 'menu.item.create', 'MenuItem', item.id, undefined, item);
    this.changed();
    return item;
  }

  async updateItem(userId: string, id: string, input: Partial<ItemInput>) {
    const before = await this.prisma.menuItem.findUnique({ where: { id }, include: itemInclude });
    if (!before) throw new NotFoundException('Menu item not found');
    if (input.categoryId) await this.ensureCategory(input.categoryId);
    const variants = input.variants;
    if (variants !== undefined || input.price !== undefined) {
      this.checkPrice({ price: input.price ?? before.price, variants: variants ?? before.variants });
    }

    const item = await this.prisma.$transaction(async (tx) => {
      if (variants !== undefined) {
        await tx.menuVariant.deleteMany({ where: { itemId: id } });
        if (variants.length) {
          await tx.menuVariant.createMany({
            data: variants.map((v, i) => ({ itemId: id, key: v.key || slug(v.label), label: v.label, price: v.price, sortOrder: i })),
          });
        }
      }
      return tx.menuItem.update({
        where: { id },
        data: {
          categoryId: input.categoryId,
          name: input.name,
          description: input.description === undefined ? undefined : input.description || null,
          price: variants?.length ? null : input.price,
          tags: input.tags,
          image: input.image === undefined ? undefined : input.image || null,
          isAvailable: input.isAvailable,
          isPopular: input.isPopular,
        },
        include: itemInclude,
      });
    });
    const action = Object.keys(input).length === 1 && 'isAvailable' in input ? 'menu.item.availability' : 'menu.item.update';
    await this.audit.log(userId, action, 'MenuItem', id, before, item);
    this.changed();
    return item;
  }

  async deleteItem(userId: string, id: string) {
    const before = await this.prisma.menuItem.findUnique({ where: { id }, include: itemInclude });
    if (!before) throw new NotFoundException('Menu item not found');
    await this.prisma.menuItem.delete({ where: { id } });
    await this.audit.log(userId, 'menu.item.delete', 'MenuItem', id, before);
    this.changed();
  }

  async reorderItems(userId: string, categoryId: string, ids: string[]) {
    await this.ensureCategory(categoryId);
    await this.prisma.$transaction(
      ids.map((id, i) => this.prisma.menuItem.update({ where: { id, categoryId }, data: { sortOrder: i } })),
    );
    await this.audit.log(userId, 'menu.item.reorder', 'MenuCategory', categoryId, undefined, ids);
    this.changed();
  }

  async createCategory(userId: string, input: { sectionId: string; name: string; note?: string }) {
    const section = await this.prisma.menuSection.findUnique({ where: { id: input.sectionId } });
    if (!section) throw new BadRequestException({ message: 'Unknown section', fieldErrors: { sectionId: 'Choose a section' } });
    let id = slug(input.name);
    if (await this.prisma.menuCategory.findUnique({ where: { id } })) id = `${id}-${Date.now().toString(36)}`;
    const last = await this.prisma.menuCategory.aggregate({ where: { sectionId: input.sectionId }, _max: { sortOrder: true } });
    const cat = await this.prisma.menuCategory.create({
      data: { id, sectionId: input.sectionId, name: input.name, note: input.note || null, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    });
    await this.audit.log(userId, 'menu.category.create', 'MenuCategory', id, undefined, cat);
    this.changed();
    return cat;
  }

  async updateCategory(userId: string, id: string, input: { name?: string; note?: string | null; isVisible?: boolean }) {
    const before = await this.prisma.menuCategory.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Category not found');
    const cat = await this.prisma.menuCategory.update({
      where: { id },
      data: { name: input.name, note: input.note === undefined ? undefined : input.note || null, isVisible: input.isVisible },
    });
    await this.audit.log(userId, 'menu.category.update', 'MenuCategory', id, before, cat);
    this.changed();
    return cat;
  }

  private async ensureCategory(id: string) {
    if (!(await this.prisma.menuCategory.findUnique({ where: { id } }))) {
      throw new BadRequestException({ message: 'Unknown category', fieldErrors: { categoryId: 'Choose a category' } });
    }
  }

  private checkPrice(input: { price?: number | null; variants?: { price: number }[] }) {
    if (input.variants?.length) return;
    if (input.price === undefined) return;
    if (input.price !== null && input.price < 0) {
      throw new BadRequestException({ message: 'Price must be positive', fieldErrors: { price: 'Enter a price of 0 or more' } });
    }
  }
}
