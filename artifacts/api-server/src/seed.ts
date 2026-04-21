import { db, usersTable, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "./lib/auth";

type SeedProduct = {
  name: string;
  category: string;
  description: string;
  price: number;
  imageUrl: string;
  stock?: number;
};

const PRODUCTS: SeedProduct[] = [
  { name: "Acoustic Pour-Over Kettle", category: "Kitchen", description: "Hand-crafted gooseneck kettle for precise water flow.", price: 89, imageUrl: "/products/acoustic-pour-over-kettle.png", stock: 24 },
  { name: "Linen Throw Blanket", category: "Home", description: "Soft 100% French linen, stonewashed for a relaxed drape.", price: 129, imageUrl: "/products/linen-throw-blanket.png", stock: 18 },
  { name: "Walnut Desk Lamp", category: "Home", description: "Sculpted walnut arm with warm dimmable LED.", price: 219, imageUrl: "/products/walnut-desk-lamp.png", stock: 9 },
  { name: "Espresso Bean Sample Pack", category: "Pantry", description: "Three single-origin roasts, 250g each.", price: 36, imageUrl: "/products/espresso-bean-sample-pack.png", stock: 60 },
  { name: "Brushed Steel Watch", category: "Accessories", description: "Slim 38mm brushed steel case with leather strap.", price: 245, imageUrl: "/products/brushed-steel-watch.png", stock: 12 },
  { name: "Field Notes Notebook Set", category: "Stationery", description: "Three letterpress-cover notebooks, 48 ruled pages.", price: 14, imageUrl: "/products/field-notes-notebook-set.png", stock: 80 },
  { name: "Ceramic Mug — Sand", category: "Kitchen", description: "Hand-thrown stoneware mug with a matte sand glaze.", price: 28, imageUrl: "/products/ceramic-mug-sand.png", stock: 45 },
  { name: "Merino Crew Sweater", category: "Apparel", description: "Mid-weight merino wool, ribbed cuffs.", price: 168, imageUrl: "/products/merino-crew-sweater.png", stock: 22 },
  { name: "Leather Card Wallet", category: "Accessories", description: "Vegetable-tanned leather, ages beautifully with use.", price: 65, imageUrl: "/products/leather-card-wallet.png", stock: 36 },
  { name: "Cast Iron Skillet — 10in", category: "Kitchen", description: "Pre-seasoned 10-inch skillet, made for a lifetime.", price: 79, imageUrl: "/products/cast-iron-skillet-10in.png", stock: 28 },
];

async function main() {
  // Seed admin
  const adminEmail = "admin@shop.dev";
  const existingAdmin = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, adminEmail))
    .limit(1);
  if (existingAdmin.length === 0) {
    await db.insert(usersTable).values({
      name: "Store Admin",
      email: adminEmail,
      passwordHash: await hashPassword("admin1234"),
      role: "admin",
    });
    console.log("Created admin:", adminEmail, "/ admin1234");
  } else {
    console.log("Admin already exists");
  }

  // Seed demo customer
  const customerEmail = "demo@shop.dev";
  const existingCustomer = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, customerEmail))
    .limit(1);
  if (existingCustomer.length === 0) {
    await db.insert(usersTable).values({
      name: "Demo Customer",
      email: customerEmail,
      passwordHash: await hashPassword("demo1234"),
      role: "user",
      address: "1 Market St, San Francisco, CA",
      phone: "+1 555 123 4567",
    });
    console.log("Created demo customer:", customerEmail, "/ demo1234");
  }

  // Seed products
  for (const p of PRODUCTS) {
    const found = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.name, p.name))
      .limit(1);
    if (found.length > 0) {
      await db
        .update(productsTable)
        .set({
          description: p.description,
          price: String(p.price),
          category: p.category,
          imageUrl: p.imageUrl,
          stock: p.stock ?? 10,
        })
        .where(eq(productsTable.id, found[0].id));
    } else {
      await db.insert(productsTable).values({
        name: p.name,
        description: p.description,
        price: String(p.price),
        category: p.category,
        imageUrl: p.imageUrl,
        stock: p.stock ?? 10,
      });
    }
  }
  console.log(`Seeded ${PRODUCTS.length} products`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
