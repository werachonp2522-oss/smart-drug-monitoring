import { Router, Request, Response } from 'express';
import { PrismaClient, ExcursionStatus, Role } from '@prisma/client';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { auditMiddleware } from '../middleware/auditMiddleware';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { status, cabinetId, severity } = req.query;
    const userOrgId = (req as any).user?.organizationId;
    const where: any = {};
    if (status) where.status = status;
    if (cabinetId) where.cabinetId = cabinetId;
    if (severity) where.severity = severity;
    if (userOrgId) {
      where.cabinet = { organizationId: userOrgId };
    }

    const excursions = await prisma.excursionEvent.findMany({
      where,
      include: { cabinet: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: excursions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    const where: any = {};
    if (userOrgId) {
      where.cabinet = { organizationId: userOrgId };
    }

    const stats = await prisma.excursionEvent.groupBy({
      by: ['severity'],
      where,
      _count: { id: true }
    });
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    const where: any = { id: req.params.id };
    if (userOrgId) {
      where.cabinet = { organizationId: userOrgId };
    }

    const excursion = await prisma.excursionEvent.findFirst({
      where,
      include: { cabinet: true, resolvedBy: true }
    });
    if (!excursion) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: excursion });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.put('/:id/resolve', authenticate, requireRole([Role.ADMIN, Role.PHARMACIST]), auditMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { correctiveAction } = req.body;
    const userOrgId = (req as any).user?.organizationId;

    // Verify ownership
    const existing = await prisma.excursionEvent.findFirst({
      where: {
        id: req.params.id,
        cabinet: userOrgId ? { organizationId: userOrgId } : undefined
      }
    });
    if (!existing) {
      return res.status(403).json({ success: false, error: 'Unauthorized excursion resolution' });
    }

    const excursion = await prisma.excursionEvent.update({
      where: { id: req.params.id },
      data: {
        status: ExcursionStatus.RESOLVED,
        correctiveAction,
        resolvedById: req.user!.id,
        resolvedAt: new Date()
      }
    });
    res.json({ success: true, data: excursion });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
