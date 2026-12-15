import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { headInputSchema, orgUnitInputSchema, programInputSchema } from '@nezarat/shared';
import { tenantCtx } from '../../plugins/auth.js';
import type { OrgService } from './service.js';

const idParam = z.object({ id: z.string().uuid('شناسه نامعتبر است') });
const A = 'university_admin' as const;

export function orgRoutes(app: FastifyInstance, { service }: { service: OrgService }) {
  // درخت دانشکده ← گروه ← رشته برای همهٔ کاربران دانشگاه (متقاضی هم برای انتخاب رشته)
  app.get('/api/v1/org', async (req) => service.tree(tenantCtx(req)));
  app.get('/api/v1/org/chart', async (req) => service.chart(tenantCtx(req)));

  app.post('/api/v1/admin/programs', async (req) => service.saveProgram(tenantCtx(req, A), null, programInputSchema.parse(req.body)));
  app.put('/api/v1/admin/programs/:id', async (req) => service.saveProgram(tenantCtx(req, A), idParam.parse(req.params).id, programInputSchema.parse(req.body)));
  app.delete('/api/v1/admin/programs/:id', async (req) => { await service.removeProgram(tenantCtx(req, A), idParam.parse(req.params).id); return { ok: true }; });

  app.post('/api/v1/admin/org/heads', async (req) => service.setHead(tenantCtx(req, A), headInputSchema.parse(req.body)));
  app.delete('/api/v1/admin/org/heads/:kind/:id', async (req) => {
    const p = z.object({ kind: z.enum(['faculty', 'department']), id: z.string().uuid() }).parse(req.params);
    await service.removeHead(tenantCtx(req, A), p.kind, p.id); return { ok: true };
  });

  app.post('/api/v1/admin/org-units', async (req) => service.saveUnit(tenantCtx(req, A), null, orgUnitInputSchema.parse(req.body)));
  app.put('/api/v1/admin/org-units/:id', async (req) => service.saveUnit(tenantCtx(req, A), idParam.parse(req.params).id, orgUnitInputSchema.parse(req.body)));
  app.delete('/api/v1/admin/org-units/:id', async (req) => { await service.removeUnit(tenantCtx(req, A), idParam.parse(req.params).id); return { ok: true }; });
}
