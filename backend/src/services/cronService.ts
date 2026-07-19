import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { config } from '../config';
import { sendLineNotify, sendTelegram, sendEmail, sendSMS } from './alertService';
import { emitAlert } from '../socket/socketServer';
import winston from 'winston';

const prisma = new PrismaClient();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.simple(),
  transports: [new winston.transports.Console()]
});

// Cache to keep track of currently offline cabinets to prevent spam
const offlineCabinets = new Set<string>();
// Cache to keep track of escalated excursion events
const escalatedExcursions = new Set<string>();

const handleOfflineAlert = async (cabinet: any, isOffline: boolean) => {
  const cabinetId = cabinet.id;
  
  if (isOffline) {
    if (offlineCabinets.has(cabinetId)) return; // Already alerted
    offlineCabinets.add(cabinetId);
    
    const message = `⚠️ [OFFLINE ALERT] ตู้ยาขาดการเชื่อมต่อ ⚠️\nตู้ยา: ${cabinet.name} (${cabinet.location})\nรายละเอียด: อุปกรณ์ตรวจวัดไม่ได้ส่งข้อมูลเข้าระบบเป็นเวลาเกิน 5 นาที กรุณาตรวจสอบสถานะตู้ยาโดยด่วน!`;
    logger.warn(message);
    
    // In-app socket push
    emitAlert({ message, excursionId: '', cabinetId, severity: 'CRITICAL' });
    
    // LINE Notify
    if (config.lineNotifyToken) {
      await sendLineNotify(config.lineNotifyToken, message);
    }
    // Telegram
    if (config.telegramBotToken && config.telegramChatId) {
      await sendTelegram(config.telegramBotToken, config.telegramChatId, message);
    }
    // Email
    if (config.emailSmtpUser) {
      await sendEmail(config.alertEmailTo, `⚠️ [OFFLINE] Cabinet Connection Lost: ${cabinet.name}`, `<pre>${message}</pre>`);
    }
    // SMS
    if (config.smsApiKey && config.smsRecipientMobile) {
      await sendSMS(config.smsApiKey, config.smsApiSecret, config.smsSender, config.smsRecipientMobile, message);
    }
  } else {
    if (!offlineCabinets.has(cabinetId)) return; // Was not offline
    offlineCabinets.delete(cabinetId);
    
    const message = `✅ [RECOVERY ALERT] ตู้ยากลับเข้าสู่ระบบ ✅\nตู้ยา: ${cabinet.name} (${cabinet.location})\nรายละเอียด: อุปกรณ์เริ่มส่งข้อมูลอุณหภูมิปกติอีกครั้ง`;
    logger.info(message);
    
    // In-app socket push
    emitAlert({ message, excursionId: '', cabinetId, severity: 'NORMAL' });
    
    // LINE Notify
    if (config.lineNotifyToken) {
      await sendLineNotify(config.lineNotifyToken, message);
    }
    // Telegram
    if (config.telegramBotToken && config.telegramChatId) {
      await sendTelegram(config.telegramBotToken, config.telegramChatId, message);
    }
    // Email
    if (config.emailSmtpUser) {
      await sendEmail(config.alertEmailTo, `✅ [RECOVERY] Cabinet Connection Restored: ${cabinet.name}`, `<pre>${message}</pre>`);
    }
    // SMS
    if (config.smsApiKey && config.smsRecipientMobile) {
      await sendSMS(config.smsApiKey, config.smsApiSecret, config.smsSender, config.smsRecipientMobile, message);
    }
  }
};

export const startCronJobs = () => {
  logger.info('Initializing Node-Cron background schedulers...');

  // 1. Every 1 minute: Offline Device Checking & Alert Escalation Rules
  cron.schedule('*/1 * * * *', async () => {
    try {
      const cabinets = await prisma.cabinet.findMany({
        where: { status: 'ACTIVE' }
      });
      
      const now = new Date();
      
      // Check offline statuses
      for (const cabinet of cabinets) {
        const latestReading = await prisma.sensorReading.findFirst({
          where: { cabinetId: cabinet.id },
          orderBy: { recordedAt: 'desc' }
        });
        
        if (!latestReading) {
          await handleOfflineAlert(cabinet, true);
        } else {
          const diffMinutes = (now.getTime() - new Date(latestReading.recordedAt).getTime()) / (1000 * 60);
          if (diffMinutes > 5) {
            await handleOfflineAlert(cabinet, true);
          } else {
            await handleOfflineAlert(cabinet, false);
          }
        }
      }

      // Check for unresolved excursions older than 30 minutes for supervisor escalation
      const openExcursions = await prisma.excursionEvent.findMany({
        where: { status: 'OPEN' },
        include: { cabinet: true }
      });

      for (const ex of openExcursions) {
        if (escalatedExcursions.has(ex.id)) continue;

        const start = new Date(ex.startAt).getTime();
        const diffMinutes = (now.getTime() - start) / (1000 * 60);

        if (diffMinutes >= 30) {
          escalatedExcursions.add(ex.id);
          const duration = Math.floor(diffMinutes);
          const message = `🚨 [ALERT ESCALATION] แจ้งเตือนระดับหัวหน้างาน: ความเบี่ยงเบนอุณหภูมิค้างเกิน 30 นาที 🚨\nตู้ยา: ${ex.cabinet.name} (${ex.cabinet.location})\nระดับความรุนแรง: ${ex.severity}\nเริ่มเมื่อ: ${new Date(ex.startAt).toLocaleString('th-TH')}\nระยะเวลาสะสม: ${duration} นาที\n*รายละเอียด: ค่าอุณหภูมิออกนอกย่านปลอดภัยเป็นเวลานาน และยังไม่ได้รับการบันทึกแก้ไขความคืบหน้า กรุณาเข้าตรวจสอบโดยด่วน!`;

          logger.warn(message);
          
          emitAlert({ message, excursionId: ex.id, cabinetId: ex.cabinetId, severity: 'CRITICAL' });

          if (config.lineNotifyToken) {
            await sendLineNotify(config.lineNotifyToken, message);
          }
          if (config.telegramBotToken && config.telegramChatId) {
            await sendTelegram(config.telegramBotToken, config.telegramChatId, message);
          }
          if (config.emailSmtpUser) {
            await sendEmail(config.alertEmailTo, `🚨 [ESCALATION] Unresolved Excursion Warning: ${ex.cabinet.name}`, `<pre>${message}</pre>`);
          }
          if (config.smsApiKey && config.smsRecipientMobile) {
            await sendSMS(config.smsApiKey, config.smsApiSecret, config.smsSender, config.smsRecipientMobile, message);
          }
        }
      }

      // Cleanup resolved items from escalation cache
      const openIds = new Set(openExcursions.map(ex => ex.id));
      for (const id of escalatedExcursions) {
        if (!openIds.has(id)) {
          escalatedExcursions.delete(id);
        }
      }

    } catch (err) {
      logger.error('Error in 1-minute checking cron job:', err);
    }
  });

  // 2. Daily at 8:00 AM: Calibration Due Warning Check
  cron.schedule('0 8 * * *', async () => {
    try {
      logger.info('Running daily calibration due check...');
      const cabinets = await prisma.cabinet.findMany({
        where: {
          status: 'ACTIVE',
          calibrationDueDate: { not: null }
        }
      });
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      for (const cabinet of cabinets) {
        if (!cabinet.calibrationDueDate) continue;
        
        const dueTime = new Date(cabinet.calibrationDueDate).getTime();
        const diffDays = Math.ceil((dueTime - today.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 30 || diffDays === 7 || diffDays === 1 || diffDays === 0) {
          let dayText = `${diffDays} วัน`;
          if (diffDays === 0) dayText = 'วันนี้!';
          
          const message = `📅 [CALIBRATION WARNING] แจ้งเตือนวันสอบเทียบอุปกรณ์ตู้ยา 📅\nตู้ยา: ${cabinet.name} (${cabinet.location})\nรายละเอียด: จะครบกำหนดสอบเทียบ (Calibration Due) ในอีก ${dayText} (วันที่ ${new Date(cabinet.calibrationDueDate).toLocaleDateString('th-TH')}) กรุณาติดต่อช่างเทคนิคหรือผู้เชี่ยวชาญทำการสอบเทียบเครื่องมือ`;
          
          logger.warn(message);
          
          emitAlert({ message, excursionId: '', cabinetId: cabinet.id, severity: 'WARNING' });
          
          if (config.lineNotifyToken) {
            await sendLineNotify(config.lineNotifyToken, message);
          }
          if (config.telegramBotToken && config.telegramChatId) {
            await sendTelegram(config.telegramBotToken, config.telegramChatId, message);
          }
          if (config.emailSmtpUser) {
            await sendEmail(config.alertEmailTo, `📅 [CALIBRATION] Calibration Due Reminder: ${cabinet.name}`, `<pre>${message}</pre>`);
          }
          if (config.smsApiKey && config.smsRecipientMobile) {
            await sendSMS(config.smsApiKey, config.smsApiSecret, config.smsSender, config.smsRecipientMobile, message);
          }
        }
      }
    } catch (err) {
      logger.error('Error in calibration check cron job:', err);
    }
  });

  // 3. Daily at 11:59 PM: Compiles and Dispatches Operational Summary Report
  cron.schedule('59 23 * * *', async () => {
    try {
      logger.info('Running daily report compiler and email dispatcher...');
      
      const cabinets = await prisma.cabinet.findMany({
        where: { status: 'ACTIVE' }
      });
      
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      let htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; background-color: #f9f9f9;">
          <h2 style="color: #06b6d4; border-bottom: 2px solid #06b6d4; padding-bottom: 10px; margin-top: 0;">รายงานสรุปผลการทำงานประจำวัน (Daily Operational Report)</h2>
          <p><strong>วันที่รายงาน:</strong> ${new Date().toLocaleDateString('th-TH')}</p>
          <p>รายละเอียดข้อมูลอุณหภูมิและการแจ้งเตือนตู้ยาอัจฉริยะในรอบ 24 ชั่วโมงที่ผ่านมา</p>
          
          <h3 style="color: #333; margin-top: 20px; border-bottom: 1px solid #eee; padding-bottom: 5px;">1. สรุปผลอุณหภูมิตู้ยา (Cabinet Temperature Summary)</h3>
          <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
            <thead>
              <tr style="background-color: #eee; text-align: left;">
                <th style="padding: 8px; border: 1px solid #ddd;">ตู้ยา</th>
                <th style="padding: 8px; border: 1px solid #ddd;">สถานที่</th>
                <th style="padding: 8px; border: 1px solid #ddd;">ต่ำสุด (Min)</th>
                <th style="padding: 8px; border: 1px solid #ddd;">สูงสุด (Max)</th>
                <th style="padding: 8px; border: 1px solid #ddd;">เฉลี่ย (Avg)</th>
              </tr>
            </thead>
            <tbody>
      `;
      
      for (const cabinet of cabinets) {
        const readings = await prisma.sensorReading.findMany({
          where: {
            cabinetId: cabinet.id,
            recordedAt: { gte: since }
          }
        });
        
        let minT = '--';
        let maxT = '--';
        let avgT = '--';
        
        if (readings.length > 0) {
          const temps = readings.map(r => r.temperature);
          minT = Math.min(...temps).toFixed(1) + '°C';
          maxT = Math.max(...temps).toFixed(1) + '°C';
          avgT = (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1) + '°C';
        }
        
        htmlBody += `
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">${cabinet.name}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${cabinet.location}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${minT}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${maxT}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${avgT}</td>
          </tr>
        `;
      }
      
      htmlBody += `
            </tbody>
          </table>
      `;
      
      // Get excursions in last 24h
      const excursions = await prisma.excursionEvent.findMany({
        where: {
          startAt: { gte: since }
        },
        include: { cabinet: true }
      });
      
      const openEx = excursions.filter(ex => ex.status === 'OPEN').length;
      const resolvedEx = excursions.filter(ex => ex.status === 'RESOLVED').length;
      
      htmlBody += `
          <h3 style="color: #333; margin-top: 25px; border-bottom: 1px solid #eee; padding-bottom: 5px;">2. สรุปรายการความเบี่ยงเบนทางอุณหภูมิ (Temperature Excursions Summary)</h3>
          <p>พบเหตุการณ์ผิดปกติทั้งหมด <strong>${excursions.length}</strong> ครั้ง</p>
          <ul style="font-size: 14px; line-height: 1.6; margin-top: 5px; padding-left: 20px;">
            <li><strong>อยู่ระหว่างดำเนินการแก้ไข (Open):</strong> <span style="color: #ef4444; font-weight: bold;">${openEx}</span> ครั้ง</li>
            <li><strong>แก้ไขดำเนินการสำเร็จแล้ว (Resolved):</strong> <span style="color: #10b981; font-weight: bold;">${resolvedEx}</span> ครั้ง</li>
          </ul>
      `;
      
      if (excursions.length > 0) {
        htmlBody += `
          <h4 style="margin-bottom: 5px; margin-top: 15px;">ตารางบันทึกเหตุการณ์ความเบี่ยงเบน:</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 5px;">
            <thead>
              <tr style="background-color: #f5f5f5; text-align: left;">
                <th style="padding: 6px; border: 1px solid #ddd;">ตู้ยา</th>
                <th style="padding: 6px; border: 1px solid #ddd;">ความรุนแรง</th>
                <th style="padding: 6px; border: 1px solid #ddd;">เวลาเริ่มต้น</th>
                <th style="padding: 6px; border: 1px solid #ddd;">สถานะ</th>
              </tr>
            </thead>
            <tbody>
        `;
        
        for (const ex of excursions) {
          htmlBody += `
            <tr>
              <td style="padding: 6px; border: 1px solid #ddd;">${ex.cabinet.name}</td>
              <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; color: ${ex.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'};">${ex.severity}</td>
              <td style="padding: 6px; border: 1px solid #ddd;">${new Date(ex.startAt).toLocaleString('th-TH')}</td>
              <td style="padding: 6px; border: 1px solid #ddd; font-weight: bold; color: ${ex.status === 'OPEN' ? '#ef4444' : '#10b981'};">${ex.status}</td>
            </tr>
          `;
        }
        
        htmlBody += `
            </tbody>
          </table>
        `;
      }
      
      htmlBody += `
          <p style="margin-top: 30px; border-top: 1px solid #eee; padding-top: 15px; font-size: 12px; color: #777; text-align: center;">
            ระบบส่งรายงานนี้โดยอัตโนมัติ กรุณาอย่าตอบกลับอีเมลฉบับนี้
          </p>
        </div>
      `;
      
      if (config.emailSmtpUser) {
        await sendEmail(
          config.alertEmailTo, 
          `📊 [REPORT] Smart Drug Monitoring: รายงานสรุปผลประจำวัน (${new Date().toLocaleDateString('th-TH')})`, 
          htmlBody
        );
        logger.info('Daily summary email report dispatched successfully.');
      } else {
        logger.info('SMTP not configured. Skipping daily summary email dispatch.');
      }
      
    } catch (err) {
      logger.error('Error compiling daily summary email report:', err);
    }
  });

  // 4. Daily at 2:00 AM: Data Retention Cleanup
  cron.schedule('0 2 * * *', async () => {
    try {
      logger.info(`Running data retention cleanup (target retention: ${config.dataRetentionDays} days)...`);
      const cutoffDate = new Date(Date.now() - config.dataRetentionDays * 24 * 60 * 60 * 1000);
      const deleteResult = await prisma.sensorReading.deleteMany({
        where: {
          recordedAt: { lt: cutoffDate }
        }
      });
      logger.info(`Data retention cleanup finished. Removed ${deleteResult.count} readings recorded before ${cutoffDate.toISOString()}`);
    } catch (err) {
      logger.error('Error running data retention cleanup:', err);
    }
  });
};
