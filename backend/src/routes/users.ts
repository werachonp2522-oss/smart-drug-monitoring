import { Router, Request, Response } from 'express';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { authenticate, requireRole } from '../middleware/auth';
import { auditMiddleware } from '../middleware/auditMiddleware';
import { config, saveDynamicConfig } from '../config';
import { sendLineNotify, sendTelegram } from '../services/alertService';

const router = Router();
const prisma = new PrismaClient();

// Get all users
router.get('/', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Create new user
router.post('/', authenticate, requireRole([Role.ADMIN]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    const { email, name, password, role } = req.body;
    if (!email || !name || !password) {
      return res.status(400).json({ success: false, error: 'Email, name and password are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role: role as Role || Role.VIEWER,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      }
    });

    res.status(201).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Update user
router.put('/:id', authenticate, requireRole([Role.ADMIN]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    const { name, role, isActive, password } = req.body;
    const updateData: any = {
      name,
      role: role as Role,
      isActive,
    };

    if (password && password.trim() !== '' && password !== '••••••••') {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      }
    });
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Delete user
router.delete('/:id', authenticate, requireRole([Role.ADMIN]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    // Prevent self-deletion
    if ((req as any).user?.id === req.params.id) {
      return res.status(400).json({ success: false, error: 'Cannot delete yourself' });
    }

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Test LINE alert
router.post('/test-line', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const token = config.lineNotifyToken;
    if (!token) {
      return res.status(400).json({ success: false, error: 'LINE Notify Token is not configured in backend environment' });
    }
    await sendLineNotify(token, '🔔 [Test Alert] การทดสอบระบบแจ้งเตือนตู้ยาอัจฉริยะ ทำงานได้เป็นปกติ!');
    res.json({ success: true, message: 'LINE test notification sent successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to send LINE Notify' });
  }
});

// Get Dynamic Config
router.get('/config', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      lineNotifyToken: config.lineNotifyToken,
      telegramBotToken: config.telegramBotToken,
      telegramChatId: config.telegramChatId,
      smsApiKey: config.smsApiKey,
      smsApiSecret: config.smsApiSecret,
      smsSender: config.smsSender,
      smsRecipientMobile: config.smsRecipientMobile,
      dataRetentionDays: config.dataRetentionDays
    }
  });
});

// Update Dynamic Config
router.post('/config', authenticate, requireRole([Role.ADMIN]), auditMiddleware, async (req: Request, res: Response) => {
  try {
    const { 
      lineNotifyToken, 
      telegramBotToken, 
      telegramChatId,
      smsApiKey,
      smsApiSecret,
      smsSender,
      smsRecipientMobile,
      dataRetentionDays
    } = req.body;
    
    const success = saveDynamicConfig({ 
      lineNotifyToken, 
      telegramBotToken, 
      telegramChatId,
      smsApiKey,
      smsApiSecret,
      smsSender,
      smsRecipientMobile,
      dataRetentionDays: dataRetentionDays !== undefined ? parseInt(dataRetentionDays, 10) : undefined
    });
    
    if (success) {
      res.json({ success: true, message: 'Settings saved successfully' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to write settings to disk' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Test Telegram alert
router.post('/test-telegram', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const token = config.telegramBotToken;
    const chatId = config.telegramChatId;
    if (!token || !chatId) {
      return res.status(400).json({ success: false, error: 'Telegram Bot Token or Chat ID is not configured' });
    }
    await sendTelegram(token, chatId, '🔔 [Test Alert] การทดสอบระบบแจ้งเตือนตู้ยาอัจฉริยะ (Telegram) ทำงานได้เป็นปกติ!');
    res.json({ success: true, message: 'Telegram test notification sent successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to send Telegram message' });
  }
});

// Test SMS alert
router.post('/test-sms', authenticate, requireRole([Role.ADMIN]), async (req: Request, res: Response) => {
  try {
    const { sendSMS } = require('../services/alertService');
    const { smsApiKey, smsApiSecret, smsSender, smsRecipientMobile } = config;
    if (!smsApiKey || !smsRecipientMobile) {
      return res.status(400).json({ success: false, error: 'SMS API Key or Recipient Mobile is not configured' });
    }
    await sendSMS(
      smsApiKey,
      smsApiSecret,
      smsSender,
      smsRecipientMobile,
      '🔔 [Test Alert] ระบบแจ้งเตือนตู้ยาอัจฉริยะทาง SMS ทำงานได้เป็นปกติ!'
    );
    res.json({ success: true, message: 'SMS test notification sent successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to send SMS alert' });
  }
});

export default router;
