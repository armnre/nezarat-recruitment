import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { tenantCtx } from '../../plugins/auth.js';
import type { AppealService } from './service.js';

const idParam = z.object({ id: z.string().uuid('شناسه نامعتبر است') });

export function appealRoutes(app: FastifyInstance, { service }: { service: AppealService }) {
  app.get('/api/v1/applications/:id/appeal', async (req) => service.forApplication(tenantCtx(req), idParam.parse(req.params).id));
  app.post('/api/v1/applications/:id/appeal', async (req) => {
    const { body } = z.object({ body: z.string().trim().min(20, 'متن اعتراض باید دست‌کم ۲۰ نویسه باشد').max(5000) }).parse(req.body);
    return service.file(tenantCtx(req, 'applicant'), idParam.parse(req.params).id, body);
  });
  app.get('/api/v1/admin/appeals', async (req) => service.list(tenantCtx(req, 'university_admin')));
  app.post('/api/v1/admin/appeals/:id/decide', async (req) => {
    const b = z.object({ decision: z.enum(['accepted', 'rejected']), response: z.string().trim().min(5, 'پاسخ به متقاضی الزامی است').max(3000) }).parse(req.body);
    return service.decide(tenantCtx(req, 'university_admin'), idParam.parse(req.params).id, b.decision, b.response);
  });
}
