import { Router, Request, Response } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { getAuditLogs, verifyIntegrity, exportAuditCSV } from '../services/auditService';
import { Role } from '@prisma/client';

const router = Router();

router.get('/', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const skip = parseInt(req.query.skip as string || '0', 10);
    const take = parseInt(req.query.take as string || '20', 10);
    const userOrgId = (req as any).user?.organizationId;
    const logs = await getAuditLogs(skip, take, userOrgId);
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/verify', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    const logs = await getAuditLogs(0, 1000, userOrgId); // verify last 1000 for demo
    const isIntact = await verifyIntegrity(logs);
    res.json({ success: true, data: { isIntact } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/export', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const userOrgId = (req as any).user?.organizationId;
    const csv = await exportAuditCSV(userOrgId);
    res.header('Content-Type', 'text/csv');
    res.attachment('audit_logs.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
