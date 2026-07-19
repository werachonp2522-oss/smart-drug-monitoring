import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { createAuditLog } from '../services/auditService';

export const auditMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const originalSend = res.send;
  let responseBody: any;

  res.send = function (body) {
    responseBody = body;
    return originalSend.call(this, body);
  };

  res.on('finish', async () => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && res.statusCode >= 200 && res.statusCode < 300) {
      const action = `${req.method} ${req.originalUrl}`;
      const entityType = req.originalUrl.split('/')[2] || 'unknown';
      let entityId = req.params.id || 'N/A';

      if (req.method === 'POST') {
        try {
          const bodyJson = typeof responseBody === 'string' ? JSON.parse(responseBody) : responseBody;
          if (bodyJson.data && bodyJson.data.id) {
            entityId = bodyJson.data.id;
          }
        } catch (e) {
            // parsing error
        }
      }

      await createAuditLog({
        userId: req.user?.id || null,
        userEmail: req.user?.email || null,
        action,
        entityType,
        entityId,
        oldValue: null,
        newValue: req.body,
        ipAddress: req.ip || '',
        userAgent: req.headers['user-agent'] || '',
      });
    }
  });

  next();
};
