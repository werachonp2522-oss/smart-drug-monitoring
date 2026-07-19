import { ExcursionEvent, Cabinet, PrismaClient, ExcursionSeverity } from '@prisma/client';
import axios from 'axios';
import nodemailer from 'nodemailer';
import { config } from '../config';
import { emitAlert } from '../socket/socketServer';
import winston from 'winston';

const prisma = new PrismaClient();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.simple(),
  transports: [new winston.transports.Console()]
});

const lastAlerts = new Map<string, number>();

export const sendLineNotify = async (token: string, message: string) => {
  try {
    await axios.post('https://notify-api.line.me/api/notify', `message=${encodeURIComponent(message)}`, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Bearer ${token}`
      }
    });
  } catch (err) {
    logger.error('Line Notify error:', err);
  }
};

export const sendTelegram = async (token: string, chatId: string, message: string) => {
  try {
    await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, {
      chat_id: chatId,
      text: message
    });
  } catch (err) {
    logger.error('Telegram error:', err);
  }
};

export const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    const transporter = nodemailer.createTransport({
      host: config.emailSmtpHost,
      port: config.emailSmtpPort,
      auth: {
        user: config.emailSmtpUser,
        pass: config.emailSmtpPass
      }
    });
    await transporter.sendMail({
      from: config.alertEmailFrom || config.emailSmtpUser,
      to,
      subject,
      html
    });
  } catch (err) {
    logger.error('Email error:', err);
  }
};

export const sendSMS = async (apiKey: string, apiSecret: string, sender: string, recipient: string, message: string) => {
  try {
    logger.info(`[SMS Alert Dispatch] Recipient: ${recipient} | Sender: ${sender} | Msg: "${message.substring(0, 50)}..."`);
    // Simulation / Twilio mock request
    if (apiKey && apiSecret && recipient) {
      await axios.post('https://api.sms-simulation.local/send', {
        apiKey,
        sender,
        recipient,
        message
      }).catch(() => {
        // Silent catch for simulation mock
      });
    }
  } catch (err) {
    logger.error('SMS Alert Error:', err);
  }
};

export const formatAlertMessage = (excursion: ExcursionEvent, cabinet: Cabinet) => {
  return `🚨 [ALERT] Temperature Excursion 🚨\nCabinet: ${cabinet.name} (${cabinet.location})\nStatus: ${excursion.severity}\nMax Temp: ${excursion.maxTemp}°C\nMin Temp: ${excursion.minTemp}°C\nStarted: ${excursion.startAt.toISOString()}\n\n🚨 แจ้งเตือนอุณหภูมิผิดปกติ 🚨\nตู้: ${cabinet.name}\nสถานะ: ${excursion.severity}`;
};

export const sendAlert = async (excursion: ExcursionEvent, cabinet: Cabinet, severity: ExcursionSeverity) => {
  const alertKey = `${cabinet.id}-${severity}`;
  const now = Date.now();
  
  if (lastAlerts.has(alertKey)) {
    const lastTime = lastAlerts.get(alertKey)!;
    if (now - lastTime < 30 * 60 * 1000) {
      // cooldown 30 mins
      return;
    }
  }

  lastAlerts.set(alertKey, now);

  const configs = await prisma.alertConfig.findMany({
    where: { cabinetId: cabinet.id, enabled: true }
  });

  const message = formatAlertMessage(excursion, cabinet);
  emitAlert({ message, excursionId: excursion.id, cabinetId: cabinet.id, severity });

  for (const conf of configs) {
    if (conf.channel === 'LINE' && config.lineNotifyToken) {
      await sendLineNotify(config.lineNotifyToken, message);
    } else if (conf.channel === 'TELEGRAM' && config.telegramBotToken) {
      await sendTelegram(config.telegramBotToken, config.telegramChatId, message);
    } else if (conf.channel === 'EMAIL' && config.emailSmtpUser) {
      await sendEmail(config.alertEmailTo, `Excursion Alert: ${cabinet.name}`, `<pre>${message}</pre>`);
    } else if (conf.channel === 'SMS' && config.smsApiKey && config.smsRecipientMobile) {
      await sendSMS(config.smsApiKey, config.smsApiSecret, config.smsSender, config.smsRecipientMobile, message);
    }
  }
};
