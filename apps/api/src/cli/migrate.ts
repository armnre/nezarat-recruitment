import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDb } from '../db/client.js';
import { seedRbac } from '../db/rbac-seed.js';
import { seedShomalStructure } from '../db/shomal-structure.js';
import { sql } from 'drizzle-orm';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL تنظیم نشده است');
const { db, pool } = createDb(url);
const migrationsFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../drizzle');
await migrate(db, { migrationsFolder });
// نقش‌ها و مجوزهای جدید در هر استقرار همگام می‌شوند (idempotent)
await seedRbac(db);
// ساختار دانشکده‌ها/گروه‌ها/رشته‌های دانشگاه شمال فقط در نخستین استقرار (وقتی هنوز رشته‌ای ثبت نشده) ایجاد می‌شود
const { rows } = await db.execute(sql`select count(*)::int as n from programs p join tenants t on t.id = p.tenant_id where t.slug = 'shomal'`);
if (Number((rows[0] as { n: number }).n) === 0) console.log('academic structure seeded', await seedShomalStructure(db));
await pool.end();
console.log('migrations applied');
