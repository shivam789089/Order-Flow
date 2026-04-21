import { pgTable, serial, text, timestamp, integer, numeric, index, varchar } from "drizzle-orm/pg-core";

export const productsTable = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(),
    category: varchar("category", { length: 64 }).notNull(),
    imageUrl: text("image_url").notNull().default(""),
    stock: integer("stock").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    categoryIdx: index("products_category_idx").on(t.category),
    nameIdx: index("products_name_idx").on(t.name),
  }),
);

export type Product = typeof productsTable.$inferSelect;
export type InsertProduct = typeof productsTable.$inferInsert;
