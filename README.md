# 🏥 Smart Drug Cabinet Temperature Monitoring System
### ระบบมอนิเตอร์อุณหภูมิตู้ยาอัจฉริยะ

[![WHO Annex 9](https://img.shields.io/badge/WHO-Annex%209-blue)](https://www.who.int)
[![GMP Compliant](https://img.shields.io/badge/GMP-Compliant-green)](https://www.fda.moph.go.th)
[![21 CFR Part 11](https://img.shields.io/badge/21%20CFR-Part%2011-orange)](https://www.fda.gov)
[![ALCOA+](https://img.shields.io/badge/ALCOA%2B-Compliant-purple)](https://www.ich.org)

---

## 📋 ภาพรวมระบบ

ระบบ Real-time monitoring สำหรับตรวจสอบอุณหภูมิและความชื้นในตู้เก็บยา ออกแบบตามมาตรฐาน:
- **WHO Annex 9** — Continuous monitoring with validated systems
- **GDP / GMP** — Audit trail + Deviation SOP
- **21 CFR Part 11** — Electronic records & signatures
- **ALCOA+** — Hash-chained immutable audit logs
- **ISO/IEC 17025** — Calibration traceability (NIMT/NIST)

---

## 🚀 Quick Start (Docker Compose)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) ≥ 24.0
- Docker Compose ≥ 2.20

### 1. Clone & Configure
```bash
# Copy environment file
cp .env.example .env

# (Optional) Add LINE Notify Token and Telegram Bot Token in .env
```

### 2. Start All Services
```bash
docker compose up --build -d
```

### 3. Initialize Database
```bash
# Run migrations and seed data (first time only)
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npx ts-node prisma/seed.ts
```

### 4. Access the System
| Service | URL | Credentials |
|---------|-----|------------|
| 🖥️ Dashboard | http://localhost:3000 | See below |
| 🔧 API Server | http://localhost:4000 | — |
| 🗄️ pgAdmin | http://localhost:5050 | admin@drugmonitor.local / admin123 |

### Default Login Credentials
| Role | Email | Password |
|------|-------|---------|
| **Admin** | admin@hospital.com | Admin@123456 |
| **Pharmacist** | pharmacist@hospital.com | Pharma@123456 |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│  Browser Dashboard (React + Vite)           │
│  Port: 3000                                 │
└──────────────┬──────────────────────────────┘
               │ REST API + WebSocket
               ▼
┌─────────────────────────────────────────────┐
│  Backend API (Node.js + Express)            │
│  Port: 4000                                 │
│  ├── MQTT Subscriber                        │
│  ├── Mock Sensor Simulator                  │
│  ├── Excursion Detection Engine             │
│  ├── Alert Service (LINE + Telegram)        │
│  └── Audit Service (ALCOA+ Hash-chained)   │
└───────┬──────────────┬──────────────────────┘
        │              │
        ▼              ▼
┌──────────────┐  ┌──────────────────────────┐
│  Mosquitto   │  │  PostgreSQL 16            │
│  MQTT Broker │  │  ├── sensor_readings      │
│  Port: 1883  │  │  ├── excursion_events     │
└──────────────┘  │  ├── audit_logs           │
                  │  └── cabinets, users      │
                  └──────────────────────────┘
```

---

## 🌡️ Cabinet Types & Temperature Ranges

| Type | Thai | Range | Example Drugs |
|------|------|-------|---------------|
| Room Temperature | อุณหภูมิห้อง | 15–25°C | ยาเม็ดทั่วไป, ยาน้ำ |
| Refrigerated | ตู้เย็น | 2–8°C | Insulin, วัคซีน |
| Frozen | ตู้แช่แข็ง | -25 to -15°C | Some biologics |

---

## 🔔 Alert Severity Levels

| Level | Condition | Channels |
|-------|-----------|---------|
| 🟡 LOW | ±1°C deviation, < 15 min | In-App only |
| 🟠 MEDIUM | ±2°C deviation, 15–30 min | Email + In-App |
| 🔴 HIGH | ±3°C deviation, > 30 min | LINE + Telegram + Email |
| 🚨 CRITICAL | > ±5°C or Sensor offline | All channels |

---

## 📁 Project Structure

```
Smart Drug Monitoring/
├── docker-compose.yml          # Full stack orchestration
├── .env                        # Environment config
├── .env.example               # Config template
├── mosquitto/
│   └── config/mosquitto.conf  # MQTT broker config
├── backend/                   # Node.js + TypeScript
│   ├── Dockerfile
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   ├── seed.ts            # Initial data
│   │   └── init.sql           # Performance indexes
│   └── src/
│       ├── server.ts          # Main entry
│       ├── simulator/         # Mock sensor data
│       ├── mqtt/              # MQTT subscriber
│       ├── services/          # Business logic
│       ├── routes/            # REST API
│       └── socket/            # WebSocket
├── frontend/                  # React + Vite
│   ├── Dockerfile
│   └── src/
│       ├── pages/             # 7 pages
│       ├── components/        # UI components
│       ├── hooks/             # Custom hooks
│       ├── stores/            # Zustand state
│       └── lib/               # API + utils
└── docs/
    ├── SOP_Excursion_Handling.md
    ├── Validation_Protocol_IQ_OQ_PQ.md
    └── Calibration_Certificate_Template.md
```

---

## ⚙️ Configure LINE Notify & Telegram

### LINE Notify
1. ไปที่ https://notify-bot.line.me/my/
2. สร้าง Personal Access Token
3. ใส่ใน `.env`: `LINE_NOTIFY_TOKEN=your_token`

### Telegram Bot
1. เปิด Telegram → ค้นหา `@BotFather`
2. พิมพ์ `/newbot` → รับ `BOT_TOKEN`
3. เพิ่ม bot เข้า Group/Channel → รับ `CHAT_ID`
4. ใส่ใน `.env`:
   ```
   TELEGRAM_BOT_TOKEN=your_bot_token
   TELEGRAM_CHAT_ID=your_chat_id
   ```

---

## 🛑 Stop Services
```bash
docker compose down

# Remove all data (CAREFUL: deletes database)
docker compose down -v
```

---

## 🐳 Docker Hub & Production Deployment (การนำขึ้น Docker Hub และการใช้งานจริง)

### 1. Configure Docker Hub Settings
อัปเดตไฟล์ `.env` ของคุณด้วยการกำหนด Username ของ Docker Hub และ Tag ของรูปภาพ:
```env
DOCKER_HUB_USERNAME=your_docker_hub_username
DOCKER_IMAGE_TAG=latest
```

### 2. Build and Push to Docker Hub
ก่อนทำการรันสคริปต์ ให้ทำการล็อกอินเข้าสู่ระบบของ Docker Hub ก่อนด้วยคำสั่ง:
```bash
docker login
```

จากนั้นสามารถรันสคริปต์อัตโนมัติที่เราจัดเตรียมไว้ให้เพื่อทำการ Build, Tag และ Push ทั้งบริการ Frontend และ Backend ไปยัง Docker Hub:
- **บน Windows:**
  ```cmd
  .\build-and-push.bat
  ```
- **บน Linux / macOS:**
  ```bash
  chmod +x build-and-push.sh
  ./build-and-push.sh
  ```

### 3. Production Deployment (การ Deploy ในสภาวะจริง)
สำหรับเครื่องเซิร์ฟเวอร์ปลายทางหรือสภาพแวดล้อมจริง (Production Environment) สามารถใช้ไฟล์ `docker-compose.prod.yml` และ `.env` จากนั้นสั่งเริ่มระบบด้วยการดึงอิมเมจจาก Docker Hub โดยตรง:

```bash
# เริ่มการทำงานของระบบทั้งหมดแบบ Production
docker compose -f docker-compose.prod.yml up -d

# ทำการ Migrate Database และใส่ข้อมูลเริ่มต้น (สำหรับติดตั้งครั้งแรกเท่านั้น)
docker compose -f docker-compose.prod.yml exec backend npx prisma migrate deploy
```

ระบบที่รันบน Production จะทำการเสิร์ฟ Dashboard หน้าบ้านบนพอร์ต `80` (HTTP ทั่วไป) แทนพอร์ต `3000` (พอร์ตสำหรับ Development) เพื่อให้เหมาะสมกับการใช้งานจริง

---


## 📊 Compliance Features

| Feature | Implementation |
|---------|--------------|
| Continuous Monitoring | MQTT + Socket.io real-time, every 10 seconds |
| Audit Trail | Hash-chained SHA-256, immutable PostgreSQL records |
| Electronic Records | Timestamped, attributed to user, IP-logged |
| Deviation Management | Auto-detect, severity classify, alert, resolve workflow |
| Data Integrity | ALCOA+ compliant: Attributable, Legible, Contemporaneous |
| Report Generation | PDF export with hospital header, period, compliance data |
| Calibration Tracking | Due date per cabinet, reminder alerts |
| Role-based Access | ADMIN / PHARMACIST / VIEWER |

---

## 🔒 Security
- JWT Authentication (8h expiry)
- bcrypt password hashing
- Helmet.js security headers
- CORS configured for frontend origin
- Rate limiting on auth endpoints
- Audit log for all mutations

---

## 📄 License
Internal Use — Hospital/Pharmacy System. All rights reserved.

---

*Built with ❤️ for pharmaceutical compliance. Powered by WHO/GDP/GMP standards.*
