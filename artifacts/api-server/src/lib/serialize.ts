import type { Product, Order, User, Notification } from "@workspace/db";

export function serializeUser(u: User) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    address: u.address,
    phone: u.phone,
    createdAt: u.createdAt.toISOString(),
  };
}

export function serializeProduct(p: Product) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    price: Number(p.price),
    category: p.category,
    imageUrl: p.imageUrl,
    stock: p.stock,
    createdAt: p.createdAt.toISOString(),
  };
}

export function serializeOrder(
  o: Order,
  user?: { name: string; email: string } | null,
) {
  return {
    id: o.id,
    userId: o.userId,
    userName: user?.name,
    userEmail: user?.email,
    items: o.items,
    totalAmount: Number(o.totalAmount),
    status: o.status,
    paymentMethod: o.paymentMethod,
    address: o.address,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}

export function serializeNotification(n: Notification) {
  return {
    id: n.id,
    message: n.message,
    orderId: n.orderId,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  };
}
