import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const cats = ['Lead Acid Battery', 'Disc Brake Pads', 'Springs', 'Motor Plate', 'Brake Set', 'Crash Guard & Accessories',
  'Lock Set', 'Indicator & Tail Light Bulbs', 'Mudguard', 'Carrier', 'Controller', 'DC Converter'];

const products = [
  ['Chilwee Lead Acid Battery 12V 26Ah', 'Lead Acid Battery', 2450, 4, ['battery']],
  ['Disc Brake Pad Set', 'Disc Brake Pads', 180, 20, ['brake']],
  ['Front Shock Spring', 'Springs', 220, 10, ['suspension']],
  ['Motor Mounting Plate', 'Motor Plate', 340, 10, ['motor']],
  ['Drum Brake Shoe Set', 'Brake Set', 160, 20, ['brake']],
  ['E-4 Model Crash Guard (Heavy Pipe)', 'Crash Guard & Accessories', 1249, 5, ['accessories']],
  ['Ignition Lock Set', 'Lock Set', 260, 10, ['lock']],
  ['LED Indicator Bulb', 'Indicator & Tail Light Bulbs', 45, 50, ['light']],
  ['Front Mudguard', 'Mudguard', 380, 10, ['body']],
  ['Rear Luggage Carrier', 'Carrier', 520, 10, ['accessories']],
  ['60V Controller 1000W', 'Controller', 1650, 5, ['electrical']],
  ['DC-DC Converter 60V-12V', 'DC Converter', 480, 10, ['electrical']],
];

async function main() {
  await prisma.user.upsert({
    where: { email: 'admin@example.com' }, update: {},
    create: { name: 'Admin', email: 'admin@example.com', role: 'ADMIN', password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10) },
  });
  for (const name of cats) await prisma.category.upsert({ where: { slug: slug(name) }, update: {}, create: { name, slug: slug(name) } });
  for (const [name, cat, price, minQty, tags] of products) {
    const category = await prisma.category.findUnique({ where: { slug: slug(cat) } });
    await prisma.product.upsert({
      where: { slug: slug(name) }, update: {},
      create: { name, slug: slug(name), price, minQty, tags, stock: 200, popular: price > 400, categoryId: category.id,
        description: `${name}. Wholesale pricing, pan-India dispatch.` },
    });
  }
  // Startup kits: real bundles customers can add to the cart in one click.
  if (!(await prisma.kit.count())) {
    const id = async (name) => (await prisma.product.findUnique({ where: { slug: slug(name) } })).id;
    const kit = async (name, description, tone, position, list) => prisma.kit.create({
      data: { name, description, tone, position, items: await Promise.all(list.map(async ([n, qty]) => ({ productId: await id(n), qty }))) },
    });
    await kit('Basic Startup Kit', 'Fast-moving small parts to open a spare parts counter.', 'a', 1, [
      ['Disc Brake Pad Set', 40], ['Ignition Lock Set', 20], ['LED Indicator Bulb', 100], ['Front Shock Spring', 20], ['Drum Brake Shoe Set', 40]]);
    await kit('Standard Startup Kit', 'Adds body parts and accessories for a fuller shop.', 'b', 2, [
      ['Disc Brake Pad Set', 80], ['Ignition Lock Set', 40], ['LED Indicator Bulb', 200], ['Front Mudguard', 20], ['Rear Luggage Carrier', 20],
      ['E-4 Model Crash Guard (Heavy Pipe)', 10], ['Motor Mounting Plate', 20]]);
    await kit('Premium Startup Kit', 'Batteries, controllers and converters on top of the standard range.', 'c', 3, [
      ['Chilwee Lead Acid Battery 12V 26Ah', 20], ['60V Controller 1000W', 15], ['DC-DC Converter 60V-12V', 20], ['Disc Brake Pad Set', 100],
      ['Front Mudguard', 40], ['Rear Luggage Carrier', 40], ['E-4 Model Crash Guard (Heavy Pipe)', 20], ['Ignition Lock Set', 60]]);
  }
  console.log('Seeded. Admin: admin@example.com / admin123 (dev only)');
}
main().finally(() => prisma.$disconnect());
