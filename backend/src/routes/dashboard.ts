import { Router, Request, Response } from 'express';
import { PrismaClient, ExcursionStatus } from '@prisma/client';
import { authenticate } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

router.get('/summary', authenticate, async (req: Request, res: Response) => {
  try {
    const totalCabinets = await prisma.cabinet.count({ where: { status: 'ACTIVE' } });
    const activeExcursions = await prisma.excursionEvent.count({ where: { status: ExcursionStatus.OPEN } });
    
    // For demo, just counting totals without complex logic for "normal" vs "offline"
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayReadingsCount = await prisma.sensorReading.count({
      where: { recordedAt: { gte: today } }
    });

    const summary = {
      totalCabinets,
      normalCount: totalCabinets - activeExcursions,
      warningCount: 0,
      criticalCount: activeExcursions, // simplify for demo
      offlineCount: 0,
      activeExcursions,
      todayReadingsCount
    };

    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/recent-alerts', authenticate, async (req: Request, res: Response) => {
  try {
    const alerts = await prisma.excursionEvent.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { cabinet: true }
    });
    res.json({ success: true, data: alerts });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
