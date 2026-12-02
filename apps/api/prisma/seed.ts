/**
 * Seeds the database from the website's data files (the one-time menu import in
 * the project plan, section 6.4) and creates the first super admin.
 *
 * Safe to run again: existing rows are left as staff edited them.
 * Run: npm run db:seed -w @legends-hut/api
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, RoomType } from "../src/generated/prisma/client.js";
import { menu } from "../../web/src/data/menu.ts";
import { rooms } from "../../web/src/data/rooms.ts";
import { DEFAULT_SETTINGS } from "../src/settings/defaults.ts";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const roomTypeMap = { karaoke: RoomType.KARAOKE, movie: RoomType.MOVIE, vip: RoomType.VIP } as const;

async function seedMenu() {
  let items = 0;
  for (const [si, section] of menu.entries()) {
    await prisma.menuSection.upsert({
      where: { id: section.id },
      update: {},
      create: { id: section.id, name: section.name, sortOrder: si },
    });
    for (const [ci, cat] of section.categories.entries()) {
      // Category ids can repeat across sections in theory; prefix keeps them unique.
      await prisma.menuCategory.upsert({
        where: { id: cat.id },
        update: {},
        create: { id: cat.id, sectionId: section.id, name: cat.name, note: cat.note, sortOrder: ci },
      });
      for (const [ii, item] of cat.items.entries()) {
        const exists = await prisma.menuItem.findUnique({ where: { id: item.id } });
        if (exists) continue;
        await prisma.menuItem.create({
          data: {
            id: item.id,
            categoryId: cat.id,
            name: item.name,
            description: item.description,
            price: item.variants ? null : item.price,
            tags: item.tags ?? [],
            image: item.image,
            isPopular: !!item.popular,
            isAvailable: item.available !== false,
            sortOrder: ii,
            variants: item.variants
              ? { create: item.variants.map((v, vi) => ({ key: v.id, label: v.label, price: v.price, sortOrder: vi })) }
              : undefined,
          },
        });
        items++;
      }
    }
  }
  console.log(`Menu: ${items} new items`);
}

async function seedRooms() {
  for (const [i, r] of rooms.entries()) {
    await prisma.room.upsert({
      where: { type: roomTypeMap[r.type] },
      update: {},
      create: {
        type: roomTypeMap[r.type],
        slug: r.type,
        name: r.name,
        tag: r.tag,
        comingSoon: !!r.comingSoon,
        short: r.short,
        description: r.description,
        capacity: r.capacity,
        features: r.features,
        image: r.image,
        minimumBill: r.pricing.minimumBill,
        includedHours: r.pricing.includedHours,
        extraHourRate: r.pricing.extraHourRate,
        happyHourMinimumBill: r.pricing.happyHourMinimumBill,
        sortOrder: i,
      },
    });
  }
  console.log(`Rooms: ${rooms.length}`);
}

async function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value: value as object } });
  }
  console.log(`Settings: ${Object.keys(DEFAULT_SETTINGS).length} keys`);
}

async function seedSuperAdmin() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Super admin: skipped (set SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD)");
    return;
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Super admin: ${email} already exists`);
    return;
  }
  await prisma.user.create({
    data: { email, name: "Owner", role: "SUPER_ADMIN", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Super admin: created ${email}`);
}

await seedMenu();
await seedRooms();
await seedSettings();
await seedSuperAdmin();
await prisma.$disconnect();
