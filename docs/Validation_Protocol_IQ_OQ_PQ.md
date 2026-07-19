# Validation Protocol: IQ / OQ / PQ
## Smart Drug Cabinet Temperature Monitoring System
**ระบบมอนิเตอร์อุณหภูมิตู้ยาอัจฉริยะ — โปรโตคอลการ Validate**

| รายการ | รายละเอียด |
|-------|----------|
| **เอกสารหมายเลข** | VP-TMP-001 |
| **เวอร์ชัน** | 1.0 |
| **มาตรฐานอ้างอิง** | WHO TRS 992, GAMP 5, 21 CFR Part 11 |
| **วันที่มีผลบังคับ** | 2026-07-18 |

---

## PHASE 1: Installation Qualification (IQ)
### การตรวจสอบการติดตั้ง

#### IQ-001: ตรวจสอบ Hardware Components
| รายการตรวจสอบ | เกณฑ์ยอมรับ | ผล | หมายเหตุ |
|------------|-----------|---|--------|
| Server OS Version | Ubuntu 22.04 LTS หรือ Windows Server 2022 | ☐ Pass / ☐ Fail | |
| Docker Engine Version | ≥ 24.0.0 | ☐ Pass / ☐ Fail | |
| Docker Compose Version | ≥ 2.20.0 | ☐ Pass / ☐ Fail | |
| PostgreSQL Version | 16.x | ☐ Pass / ☐ Fail | |
| Node.js Version | 20.x LTS | ☐ Pass / ☐ Fail | |
| RAM ≥ 4 GB | สำหรับ Production | ☐ Pass / ☐ Fail | |
| Storage ≥ 50 GB | สำหรับ Log 1 ปี | ☐ Pass / ☐ Fail | |

#### IQ-002: ตรวจสอบ Network
| รายการตรวจสอบ | เกณฑ์ยอมรับ | ผล |
|------------|-----------|---|
| Backend Port 4000 เปิดได้ | `curl http://localhost:4000/health` ได้ 200 | ☐ Pass / ☐ Fail |
| Frontend Port 3000 เปิดได้ | Browser เข้า http://localhost:3000 ได้ | ☐ Pass / ☐ Fail |
| MQTT Port 1883 เปิดได้ | MQTT client เชื่อมต่อได้ | ☐ Pass / ☐ Fail |
| Database Port 5432 เปิดได้ | Prisma connect ได้ | ☐ Pass / ☐ Fail |

#### IQ-003: ตรวจสอบ Software Installation
| รายการ | ผล |
|-------|---|
| Database schema migrate สำเร็จ | ☐ Pass / ☐ Fail |
| Seed data สร้าง Cabinet ครบ 5 ตู้ | ☐ Pass / ☐ Fail |
| Admin user สร้างสำเร็จ | ☐ Pass / ☐ Fail |
| MQTT Broker ทำงาน | ☐ Pass / ☐ Fail |
| Sensor Simulator เริ่มทำงาน | ☐ Pass / ☐ Fail |

---

## PHASE 2: Operational Qualification (OQ)
### การตรวจสอบการทำงาน

#### OQ-001: Authentication System
| Test Case | ขั้นตอน | เกณฑ์ยอมรับ | ผล |
|----------|--------|-----------|---|
| Login Success | Login ด้วย admin@hospital.com / Admin@123456 | ได้รับ JWT token, redirect to Dashboard | ☐ |
| Login Failed | Login ด้วย password ผิด | ได้รับ 401, แสดง error message | ☐ |
| Unauthorized Access | เข้า /dashboard โดยไม่ login | Redirect to /login | ☐ |
| Token Expiry | ใช้ token ที่หมดอายุ | ได้รับ 401, auto logout | ☐ |
| Role Restriction | Login เป็น Viewer, เข้า cabinet management | ได้รับ 403 Forbidden | ☐ |

#### OQ-002: Real-time Monitoring
| Test Case | ขั้นตอน | เกณฑ์ยอมรับ | ผล |
|----------|--------|-----------|---|
| Simulator Active | เปิด Dashboard | เห็นค่าอุณหภูมิอัปเดตทุก 10 วินาที | ☐ |
| Live Update Speed | จับเวลาตั้งแต่ Simulator publish จนถึง UI update | < 2 วินาที | ☐ |
| Multiple Cabinets | เปิด Dashboard | เห็นทุกตู้อัปเดตพร้อมกัน | ☐ |
| Chart Update | เปิด Cabinet Detail | กราฟเพิ่มจุดใหม่ Real-time | ☐ |

#### OQ-003: Excursion Detection
| Test Case | ขั้นตอน | เกณฑ์ยอมรับ | ผล |
|----------|--------|-----------|---|
| LOW Excursion | Temp เบี่ยงเบน ±1°C | สร้าง ExcursionEvent, แสดงใน Dashboard | ☐ |
| HIGH Excursion | Temp เบี่ยงเบน ±3°C นาน 30 นาที | แจ้งเตือน LINE + Telegram + Dashboard | ☐ |
| Auto-resolve | Temp กลับสู่ปกติ | ExcursionEvent ปิดอัตโนมัติ | ☐ |
| Manual Resolve | Pharmacist กด Resolve + บันทึก CA | Status เปลี่ยนเป็น RESOLVED | ☐ |

#### OQ-004: Audit Trail (ALCOA+)
| Test Case | ขั้นตอน | เกณฑ์ยอมรับ | ผล |
|----------|--------|-----------|---|
| Login Logged | Login เข้าระบบ | AuditLog บันทึก action=LOGIN | ☐ |
| Cabinet Edit Logged | แก้ไข threshold ตู้ยา | บันทึก old_value + new_value | ☐ |
| Hash Chain Integrity | กด "Verify Integrity" | แสดง ✅ All logs verified | ☐ |
| Excursion Resolve Logged | Resolve excursion | บันทึก action=EXCURSION_RESOLVED | ☐ |
| Immutability | พยายามแก้ไข audit log โดยตรง | Hash chain verify ล้มเหลว | ☐ |

#### OQ-005: Report Generation
| Test Case | ขั้นตอน | เกณฑ์ยอมรับ | ผล |
|----------|--------|-----------|---|
| Daily Report PDF | เลือก Daily, กด Generate | PDF ดาวน์โหลดสำเร็จ มีข้อมูลครบ | ☐ |
| Audit Trail Export | กด Export CSV | CSV มีทุก column ครบ | ☐ |
| Date Range Filter | เลือก date range แล้ว filter | ข้อมูลกรองตาม range ที่เลือก | ☐ |

---

## PHASE 3: Performance Qualification (PQ)
### การตรวจสอบประสิทธิภาพในการใช้งานจริง

#### PQ-001: Continuous Operation (72-hour Test)
```
เปิดระบบทำงานต่อเนื่อง 72 ชั่วโมง
ตรวจสอบทุก 24 ชั่วโมง:
  ☐ ระบบยังทำงานอยู่
  ☐ ข้อมูลถูกบันทึกต่อเนื่องโดยไม่มี gap
  ☐ Memory usage ไม่เพิ่มขึ้นเกิน 20% (Memory leak)
  ☐ Database size เพิ่มขึ้นตาม prediction
```

#### PQ-002: Alert Delivery Test
| Test Case | เกณฑ์ยอมรับ | ผล |
|----------|-----------|---|
| LINE Alert Delivery | ได้รับภายใน 30 วินาที | ☐ |
| Telegram Alert Delivery | ได้รับภายใน 30 วินาที | ☐ |
| Alert Cooldown | ไม่ส่งซ้ำภายใน 30 นาที | ☐ |

#### PQ-003: Data Accuracy Verification
| Test Case | เกณฑ์ยอมรับ | ผล |
|----------|-----------|---|
| Sensor Accuracy | Simulator values match DB stored values | ☐ |
| Time Accuracy | Timestamps ใช้ UTC, แสดงผลเป็น UTC+7 | ☐ |
| Chart Data Matches Table | ค่าใน chart ตรงกับ raw data | ☐ |

---

## Summary Sign-off

| บทบาท | ชื่อ | ลายมือชื่อ | วันที่ |
|------|-----|---------|------|
| IQ Performed by | | | |
| OQ Performed by | | | |
| PQ Performed by | | | |
| Reviewed by | | | |
| Approved by | | | |

**ผลการ Validate: ☐ PASS ☐ FAIL ☐ CONDITIONAL PASS**

หากมีรายการที่ FAIL ต้องแก้ไขและ Re-test ก่อนนำไปใช้งานจริง
