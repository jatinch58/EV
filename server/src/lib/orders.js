import { prisma } from '../db.js';

const hist = (o, status) => [...(Array.isArray(o.history) ? o.history : []), { status, at: new Date().toISOString() }];

// Single place that changes an order's status. Cancelling puts the stock back.
export async function changeStatus(orderId, status, extra = {}) {
  return prisma.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!o) throw new Error('Order not found');
    if (o.status === 'CANCELLED' && status !== 'CANCELLED') throw new Error('A cancelled order cannot be re-opened. Ask the customer to place a new order.');
    if (status === 'CANCELLED' && o.status !== 'CANCELLED') {
      for (const i of o.items) await tx.product.update({ where: { id: i.productId }, data: { stock: { increment: i.qty } } });
    }
    const changed = status !== o.status;
    return tx.order.update({
      where: { id: orderId },
      data: { ...extra, status, ...(changed && { history: hist(o, status) }) },
      include: { items: true },
    });
  });
}

export const initialHistory = () => [{ status: 'PENDING', at: new Date().toISOString() }];
export const last10 = (s) => String(s || '').replace(/\D/g, '').slice(-10);

// What a customer is allowed to see of an order.
export const customerOrder = (o) => ({
  id: o.id, status: o.status, total: o.total, name: o.name, phone: o.phone, address: o.address, city: o.city, state: o.state,
  pincode: o.pincode, gstin: o.gstin, delivery: o.delivery, note: o.note, transporter: o.transporter, trackingNo: o.trackingNo,
  history: o.history, createdAt: o.createdAt, items: o.items.map((i) => ({ id: i.id, productId: i.productId, name: i.name, price: i.price, qty: i.qty })),
});
