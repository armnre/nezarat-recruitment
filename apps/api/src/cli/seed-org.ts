import 'dotenv/config';
import { createDb } from '../db/client.js';
import { seedShomalStructure } from '../db/shomal-structure.js';

/** همگام‌سازی idempotent دانشکده‌ها، گروه‌ها، رشته‌ها و نمودار سازمانی دانشگاه شمال. */
const { db, pool } = createDb(process.env.DATABASE_URL ?? '');
try {
  const r = await seedShomalStructure(db, process.argv[2] ?? 'shomal');
  console.log(`ساختار دانشگاه همگام شد (${r.created} مورد جدید)`);
} finally {
  await pool.end();
}
