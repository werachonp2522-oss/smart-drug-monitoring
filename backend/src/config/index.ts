import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const configFilePath = process.env.DYNAMIC_CONFIG_PATH || path.join(__dirname, 'dynamic_config.json');

// Ensure parent folder structure exists
const configDir = path.dirname(configFilePath);
if (!fs.existsSync(configDir)) {
  try {
    fs.mkdirSync(configDir, { recursive: true });
  } catch (err) {
    // Ignore error
  }
}

let dynamicConfig: any = {};
if (fs.existsSync(configFilePath)) {
  try {
    dynamicConfig = JSON.parse(fs.readFileSync(configFilePath, 'utf-8'));
  } catch (err) {
    // Ignore error
  }
}

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'supersecretkey',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/sdm?schema=public',
  mqttBrokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
  enableSimulator: process.env.ENABLE_SIMULATOR === 'true',
  simulatorIntervalMs: parseInt(process.env.SIMULATOR_INTERVAL_MS || '60000', 10),
  
  // Dynamic credentials with dynamic config override
  lineNotifyToken: dynamicConfig.lineNotifyToken || process.env.LINE_NOTIFY_TOKEN || '',
  telegramBotToken: dynamicConfig.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: dynamicConfig.telegramChatId || process.env.TELEGRAM_CHAT_ID || '',
  
  // SMS configurations
  smsApiKey: dynamicConfig.smsApiKey || process.env.SMS_API_KEY || '',
  smsApiSecret: dynamicConfig.smsApiSecret || process.env.SMS_API_SECRET || '',
  smsSender: dynamicConfig.smsSender || process.env.SMS_SENDER || 'SDM_ALERT',
  smsRecipientMobile: dynamicConfig.smsRecipientMobile || process.env.SMS_RECIPIENT_MOBILE || '',

  // Data retention configuration
  dataRetentionDays: parseInt(dynamicConfig.dataRetentionDays || process.env.DATA_RETENTION_DAYS || '30', 10),

  emailSmtpHost: process.env.EMAIL_SMTP_HOST || '',
  emailSmtpPort: parseInt(process.env.EMAIL_SMTP_PORT || '587', 10),
  emailSmtpUser: process.env.EMAIL_SMTP_USER || '',
  emailSmtpPass: process.env.EMAIL_SMTP_PASS || '',
  alertEmailFrom: process.env.ALERT_EMAIL_FROM || 'noreply@drugmonitor.local',
  alertEmailTo: process.env.ALERT_EMAIL_TO || 'admin@hospital.com',
};

export const saveDynamicConfig = (newConfig: { 
  lineNotifyToken?: string; 
  telegramBotToken?: string; 
  telegramChatId?: string;
  smsApiKey?: string;
  smsApiSecret?: string;
  smsSender?: string;
  smsRecipientMobile?: string;
  dataRetentionDays?: number;
}) => {
  try {
    const updated = {
      lineNotifyToken: newConfig.lineNotifyToken !== undefined ? newConfig.lineNotifyToken : config.lineNotifyToken,
      telegramBotToken: newConfig.telegramBotToken !== undefined ? newConfig.telegramBotToken : config.telegramBotToken,
      telegramChatId: newConfig.telegramChatId !== undefined ? newConfig.telegramChatId : config.telegramChatId,
      smsApiKey: newConfig.smsApiKey !== undefined ? newConfig.smsApiKey : config.smsApiKey,
      smsApiSecret: newConfig.smsApiSecret !== undefined ? newConfig.smsApiSecret : config.smsApiSecret,
      smsSender: newConfig.smsSender !== undefined ? newConfig.smsSender : config.smsSender,
      smsRecipientMobile: newConfig.smsRecipientMobile !== undefined ? newConfig.smsRecipientMobile : config.smsRecipientMobile,
      dataRetentionDays: newConfig.dataRetentionDays !== undefined ? newConfig.dataRetentionDays : config.dataRetentionDays,
    };
    
    fs.writeFileSync(configFilePath, JSON.stringify(updated, null, 2), 'utf-8');
    
    // Update active config in memory
    config.lineNotifyToken = updated.lineNotifyToken;
    config.telegramBotToken = updated.telegramBotToken;
    config.telegramChatId = updated.telegramChatId;
    config.smsApiKey = updated.smsApiKey;
    config.smsApiSecret = updated.smsApiSecret;
    config.smsSender = updated.smsSender;
    config.smsRecipientMobile = updated.smsRecipientMobile;
    config.dataRetentionDays = updated.dataRetentionDays;
    
    return true;
  } catch (err) {
    return false;
  }
};
