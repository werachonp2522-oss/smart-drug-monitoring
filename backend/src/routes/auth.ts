import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createAuditLog } from '../services/auditService';
import { loginRateLimiter } from '../middleware/rateLimiter';

const router = Router();
const prisma = new PrismaClient();

router.post('/login', loginRateLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ 
      where: { email },
      include: { organization: true }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Access token valid for 15 minutes
    const token = jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: '15m' });
    
    // Refresh token valid for 7 days
    const refreshToken = jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: '7d' });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Save refresh token to database
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt
      }
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    await createAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      oldValue: null,
      newValue: null,
      ipAddress: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
    });

    res.json({
      success: true,
      data: {
        token,
        refreshToken,
        user: { 
          id: user.id, 
          email: user.email, 
          name: user.name, 
          role: user.role, 
          organizationId: user.organizationId,
          organization: user.organization 
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, error: 'Refresh token is required' });
    }

    const tokenDoc = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: { include: { organization: true } } }
    });

    if (!tokenDoc || tokenDoc.revokedAt || new Date() > tokenDoc.expiresAt || !tokenDoc.user.isActive) {
      return res.status(401).json({ success: false, error: 'Invalid or expired refresh token' });
    }

    // Generate new access token
    const accessToken = jwt.sign({ id: tokenDoc.user.id }, config.jwtSecret, { expiresIn: '15m' });

    // Rotate refresh token
    const newRefreshToken = jwt.sign({ id: tokenDoc.user.id }, config.jwtSecret, { expiresIn: '7d' });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Revoke old refresh token
    await prisma.refreshToken.update({
      where: { id: tokenDoc.id },
      data: { revokedAt: new Date() }
    });

    // Save new refresh token
    await prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: tokenDoc.user.id,
        expiresAt
      }
    });

    res.json({
      success: true,
      data: {
        token: accessToken,
        refreshToken: newRefreshToken,
        user: {
          id: tokenDoc.user.id,
          email: tokenDoc.user.email,
          name: tokenDoc.user.name,
          role: tokenDoc.user.role,
          organizationId: tokenDoc.user.organizationId,
          organization: tokenDoc.user.organization
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.post('/logout', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken, userId: req.user!.id },
        data: { revokedAt: new Date() }
      });
    }

    await createAuditLog({
      userId: req.user!.id,
      userEmail: req.user!.email,
      action: 'LOGOUT',
      entityType: 'User',
      entityId: req.user!.id,
      oldValue: null,
      newValue: null,
      ipAddress: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
    });
    res.json({ success: true, message: 'Logged out' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { organization: true }
    });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.put('/change-password', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = req.user!;

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Invalid old password' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

router.put('/profile', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user!.id },
      data: { name: name.trim() },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        organizationId: true,
      }
    });

    res.json({ success: true, data: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

export default router;
