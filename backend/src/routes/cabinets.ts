import { Router, Request, Response } from 'express';
import { PrismaClient, Role } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { auditMiddleware } from '../middleware/auditMiddleware';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const where: any = { status: { not: 'INACTIVE' } };
    const userOrgId = (req as any).user?.organizationId;
    if (userOrgId) {
      where.organizationId = userOrgId;
    }

    const cabinets = await prisma.cabinet.findMany({
      where,
      include: {
        readings: {
          orderBy: { recordedAt: 'desc' },
          take: 1
        }
      }
    });
    res.json({ success: true, data: cabinets });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const where: any = { id: req.params.id };
    const userOrgId = (req as any).user?.organizationId;
    if (userOrgId) {
      where.organizationId = userOrgId;
    }

    const cabinet = await prisma.cabinet.findFirst({
      where
    });
    if (!cabinet) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: cabinet });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.post('/', authenticate, requireRole([Role.ADMIN, Role.PHARMACIST]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    const data = {
      ...req.body,
      organizationId: userOrgId || null
    };

    const cabinet = await prisma.cabinet.create({ data });
    res.status(201).json({ success: true, data: cabinet });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.put('/:id', authenticate, requireRole([Role.ADMIN, Role.PHARMACIST]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    // Verify ownership
    const existing = await prisma.cabinet.findFirst({
      where: {
        id: req.params.id,
        organizationId: userOrgId || undefined
      }
    });
    if (!existing) {
      return res.status(403).json({ success: false, error: 'Unauthorized cabinet access' });
    }

    const cabinet = await prisma.cabinet.update({
      where: { id: req.params.id },
      data: req.body
    });
    res.json({ success: true, data: cabinet });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.delete('/:id', authenticate, requireRole([Role.ADMIN, Role.PHARMACIST]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    // Verify ownership
    const existing = await prisma.cabinet.findFirst({
      where: {
        id: req.params.id,
        organizationId: userOrgId || undefined
      }
    });
    if (!existing) {
      return res.status(403).json({ success: false, error: 'Unauthorized cabinet access' });
    }

    await prisma.cabinet.update({
      where: { id: req.params.id },
      data: { status: 'INACTIVE' }
    });
    res.json({ success: true, message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
