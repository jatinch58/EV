import { prisma } from '../db.js';

// Business settings editable from Admin → Settings. Values are stored as strings.
export const DEFAULTS = {
  minOrder: '5000',
  phone1: '9289991920',
  phone2: '9211652030',
  whatsapp: '919289991920', // country code + number, no "+"
  address: 'Karol Bagh, New Delhi',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Karol+Bagh+Delhi',
  reviewUrl: '',
  catalogUrl: '',
  hours: 'Tuesday – Sunday: 10:00 AM – 8:00 PM (Monday off)',
  announcement: 'Wholesale only · Pan-India dispatch',
};

export async function getSettings() {
  const rows = await prisma.setting.findMany();
  const s = { ...DEFAULTS };
  for (const r of rows) if (r.key in DEFAULTS) s[r.key] = r.value;
  return s;
}

export const getMinOrder = async () => Number((await getSettings()).minOrder) || 5000;
