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
    create: { name: 'Admin', email: 'admin@example.com', role: 'ADMIN', password: await bcrypt.hash('admin123', 10) },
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
  console.log('Seeded. Admin: admin@example.com / admin123 (dev only)');
}
main().finally(() => prisma.$disconnect());
