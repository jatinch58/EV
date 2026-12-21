// Public view of a product: never expose exact stock counts to shoppers.
export function publicProduct(p) {
  const { stock, ...rest } = p;
  return { ...rest, inStock: stock > 0, lowStock: stock > 0 && stock <= Math.max(10, p.minQty * 3) };
}
export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item';

export async function uniqueSlug(prisma, name, ignoreId) {
  const base = slugify(name);
  for (let i = 0; ; i++) {
    const slug = i ? `${base}-${i + 1}` : base;
    const hit = await prisma.product.findUnique({ where: { slug } });
    if (!hit || hit.id === ignoreId) return slug;
  }
}
