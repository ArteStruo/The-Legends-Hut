import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, StaffOnly } from '../auth/roles.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { MenuService } from './menu.service.js';

const variant = z.object({
  key: z.string().trim().max(40).optional(),
  label: z.string().trim().min(1, 'Name the size').max(40),
  price: z.number().int().min(0, 'Enter a price'),
});

const itemSchema = z.object({
  categoryId: z.string().min(1, 'Choose a category'),
  name: z.string().trim().min(2, 'Enter a name').max(100),
  description: z.string().trim().max(300).nullish(),
  price: z.number().int().min(0, 'Enter a price').nullish(),
  tags: z.array(z.enum(['veg', 'spicy'])).max(2).optional(),
  image: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || v.startsWith('/images/') || v.startsWith('https://'), 'Use a site image path or an https link')
    .nullish(),
  isAvailable: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  variants: z.array(variant).max(6).optional(),
});

const categoryCreate = z.object({
  sectionId: z.string().min(1, 'Choose a section'),
  name: z.string().trim().min(2, 'Enter a name').max(60),
  note: z.string().trim().max(120).optional(),
});
const categoryPatch = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  note: z.string().trim().max(120).nullish(),
  isVisible: z.boolean().optional(),
});
const reorder = z.object({ categoryId: z.string().min(1), ids: z.array(z.string().min(1)).min(1).max(200) });

@Controller()
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Get('menu')
  publicMenu() {
    return this.menu.publicMenu();
  }

  @Get('admin/menu')
  @StaffOnly()
  adminMenu() {
    return this.menu.adminMenu();
  }

  @Post('admin/menu/items')
  @StaffOnly()
  create(@CurrentUser() user: AuthUser, @Body({ schema: itemSchema }) body: z.infer<typeof itemSchema>) {
    return this.menu.createItem(user.id, body);
  }

  @Patch('admin/menu/items/:id')
  @StaffOnly()
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: itemSchema.partial() }) body: Partial<z.infer<typeof itemSchema>>,
  ) {
    return this.menu.updateItem(user.id, id, body);
  }

  @Delete('admin/menu/items/:id')
  @HttpCode(204)
  @StaffOnly()
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.menu.deleteItem(user.id, id);
  }

  @Post('admin/menu/reorder')
  @HttpCode(204)
  @StaffOnly()
  reorder(@CurrentUser() user: AuthUser, @Body({ schema: reorder }) body: z.infer<typeof reorder>) {
    return this.menu.reorderItems(user.id, body.categoryId, body.ids);
  }

  @Post('admin/menu/categories')
  @StaffOnly()
  createCategory(@CurrentUser() user: AuthUser, @Body({ schema: categoryCreate }) body: z.infer<typeof categoryCreate>) {
    return this.menu.createCategory(user.id, body);
  }

  @Patch('admin/menu/categories/:id')
  @StaffOnly()
  updateCategory(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: categoryPatch }) body: z.infer<typeof categoryPatch>,
  ) {
    return this.menu.updateCategory(user.id, id, body);
  }
}
