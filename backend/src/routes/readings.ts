import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

router.get('/:cabinetId', authenticate, async (req: Request, res: Response) => {
  try {
    const { from, to } = req.query;
    const cabinetId = req.params.cabinetId;
    const userOrgId = (req as any).user?.organizationId;

    // Verify cabinet belongs to user organization
    const cabinet = await prisma.cabinet.findFirst({
      where: {
        id: cabinetId,
        organizationId: userOrgId || undefined
      }
    });
    if (!cabinet) {
      return res.status(403).json({ success: false, error: 'Unauthorized cabinet readings access' });
    }

    const whereClause: any = { cabinetId };
    if (from || to) {
      whereClause.recordedAt = {};
      if (from) whereClause.recordedAt.gte = new Date(from as string);
      if (to) whereClause.recordedAt.lte = new Date(to as string);
    }

    const readings = await prisma.sensorReading.findMany({
      where: whereClause,
      orderBy: { recordedAt: 'asc' }
    });

    res.json({ success: true, data: readings });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/:cabinetId/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const cabinetId = req.params.cabinetId;
    const { from, to } = req.query;
    const userOrgId = (req as any).user?.organizationId;

    // Verify cabinet belongs to user organization
    const cabinet = await prisma.cabinet.findFirst({
      where: {
        id: cabinetId,
        organizationId: userOrgId || undefined
      }
    });
    if (!cabinet) {
      return res.status(403).json({ success: false, error: 'Unauthorized cabinet readings access' });
    }

    const whereClause: any = { cabinetId };
    if (from || to) {
      whereClause.recordedAt = {};
      if (from) whereClause.recordedAt.gte = new Date(from as string);
      if (to) whereClause.recordedAt.lte = new Date(to as string);
    }

    const stats = await prisma.sensorReading.aggregate({
      where: whereClause,
      _min: { temperature: true, humidity: true },
      _max: { temperature: true, humidity: true },
      _avg: { temperature: true, humidity: true },
      _count: { id: true }
    });

    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/:cabinetId/latest', authenticate, async (req: Request, res: Response) => {
  try {
    const cabinetId = req.params.cabinetId;
    const userOrgId = (req as any).user?.organizationId;

    // Verify cabinet belongs to user organization
    const cabinet = await prisma.cabinet.findFirst({
      where: {
        id: cabinetId,
        organizationId: userOrgId || undefined
      }
    });
    if (!cabinet) {
      return res.status(403).json({ success: false, error: 'Unauthorized cabinet readings access' });
    }

    const reading = await prisma.sensorReading.findFirst({
      where: { cabinetId },
      orderBy: { recordedAt: 'desc' }
    });
    res.json({ success: true, data: reading });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { hours } = req.query;
    const limitHours = parseInt(hours as string) || 24;
    const since = new Date(Date.now() - limitHours * 60 * 60 * 1000);
    const userOrgId = (req as any).user?.organizationId;

    const where: any = {
      recordedAt: { gte: since }
    };
    if (userOrgId) {
      where.cabinet = { organizationId: userOrgId };
    }

    const readings = await prisma.sensorReading.findMany({
      where,
      include: {
        cabinet: {
          select: { name: true }
        }
      },
      orderBy: { recordedAt: 'asc' }
    });

    res.json({ success: true, data: readings });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
