import { pgTable, serial, integer, timestamp, numeric, varchar, jsonb, index, text } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export type OrderItemJson = {
  productId: number;
  name: string;
  imageUrl: string;
  price: number;
  quantity: number;
};

export const ordersTable = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    items: jsonb("items").$type<OrderItemJson[]>().notNull(),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("pending"),
    paymentMethod: varchar("payment_method", { length: 16 }).notNull().default("cod"),
    address: text("address").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("orders_user_idx").on(t.userId),
    statusIdx: index("orders_status_idx").on(t.status),
    createdIdx: index("orders_created_idx").on(t.createdAt),
  }),
);

export type Order = typeof ordersTable.$inferSelect;
export type InsertOrder = typeof ordersTable.$inferInsert;
