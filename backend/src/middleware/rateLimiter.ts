import { Request, Response, NextFunction } from 'express';

const ipRequestCounts = new Map<string, { count: number; resetTime: number }>();

export const loginRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const timeWindowMs = 15 * 60 * 1000; // 15 minutes
  const maxRequests = 100; // 100 requests per window

  let rateLimitInfo = ipRequestCounts.get(ip);
  if (!rateLimitInfo || now > rateLimitInfo.resetTime) {
    rateLimitInfo = { count: 0, resetTime: now + timeWindowMs };
  }

  rateLimitInfo.count++;
  ipRequestCounts.set(ip, rateLimitInfo);

  if (rateLimitInfo.count > maxRequests) {
    return res.status(429).json({
      success: false,
      error: 'Too many login attempts. Please try again after 15 minutes.'
    });
  }

  next();
};
