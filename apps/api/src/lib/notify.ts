import { and, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { notifications, roles, userRoles, users } from '../db/schema.js';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0] | Db;

/** اعلان داخل سامانه برای یک کاربر. */
export async function notifyUser(tx: Tx, tenantId: string, userId: string, title: string, body: string) {
  await tx.insert(notifications).values({ tenantId, userId, channel: 'inapp', title, body });
}

/** اعلان داخل سامانه برای همهٔ دارندگان نقش‌های داده‌شده در یک دانشگاه. */
export async function notifyRoles(tx: Tx, tenantId: string, roleKeys: string[], title: string, body: string, exceptUserId?: string) {
  const rows = await tx.selectDistinct({ id: users.id }).from(userRoles)
    .innerJoin(roles, eq(roles.id, userRoles.roleId)).innerJoin(users, eq(users.id, userRoles.userId))
    .where(and(inArray(roles.key, roleKeys), eq(users.tenantId, tenantId)));
  const targets = rows.filter((r) => r.id !== exceptUserId);
  if (targets.length) await tx.insert(notifications).values(targets.map((r) => ({ tenantId, userId: r.id, channel: 'inapp', title, body })));
}
