import type { FastifyInstance } from 'fastify';
import { and, count, desc, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import type { Db } from '../../db/client.js';
import { notifications } from '../../db/schema.js';
import { requireUser } from '../../plugins/auth.js';

const idParam = z.object({ id: z.string().uuid('شناسه نامعتبر است') });

/** مرکز اعلان‌های داخل سامانه: هر کاربر فقط اعلان‌های خودش را می‌بیند. */
export function notificationRoutes(app: FastifyInstance, { db }: { db: Db }) {
  const mine = (userId: string) => and(eq(notifications.userId, userId), eq(notifications.channel, 'inapp'));

  app.get('/api/v1/notifications', async (req) => {
    const u = requireUser(req);
    const [items, [{ unread }]] = await Promise.all([
      db.select({ id: notifications.id, title: notifications.title, body: notifications.body, readAt: notifications.readAt, createdAt: notifications.createdAt })
        .from(notifications).where(mine(u.id)).orderBy(desc(notifications.createdAt)).limit(30),
      db.select({ unread: count() }).from(notifications).where(and(mine(u.id), isNull(notifications.readAt))),
    ]);
    return { items, unread: Number(unread) };
  });

  app.post('/api/v1/notifications/:id/read', async (req) => {
    const u = requireUser(req);
    const { id } = idParam.parse(req.params);
    await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, id), mine(u.id), isNull(notifications.readAt)));
    return { ok: true };
  });

  app.post('/api/v1/notifications/read-all', async (req) => {
    const u = requireUser(req);
    await db.update(notifications).set({ readAt: new Date() }).where(and(mine(u.id), isNull(notifications.readAt)));
    return { ok: true };
  });
}
