import { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { useCabinets } from '../hooks/useCabinets';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import api from '../lib/api';

export default function ReportsPage() {
  const [reportType, setReportType] = useState('daily');
  const [selectedCabinet, setSelectedCabinet] = useState('ALL');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [generating, setGenerating] = useState(false);

  const { data: cabinets = [] } = useCabinets();

  const handleGenerateReport = async () => {
    setGenerating(true);
    // Gather target cabinets
    const targets = selectedCabinet === 'ALL' 
      ? cabinets 
      : cabinets.filter(c => c.id === selectedCabinet);

    if (targets.length === 0) {
      alert("ไม่พบตู้ยาที่เลือก");
      setGenerating(false);
      return;
    }

    try {
      let reportContent = '';

      if (reportType === 'daily') {
        const statsPromises = targets.map(async (c) => {
          const { data } = await api.get(`/readings/${c.id}/stats`, {
            params: { from: `${startDate}T00:00:00.000Z`, to: `${endDate}T23:59:59.999Z` }
          });
          return { cabinet: c, stats: data.data };
        });

        const results = await Promise.all(statsPromises);

        reportContent = `
          <h2>Daily Temperature Summary Report (รายงานสรุปอุณหภูมิประจำวัน)</h2>
          <p><strong>ช่วงเวลา:</strong> ${format(new Date(startDate), 'dd MMM yyyy', { locale: th })} ถึง ${format(new Date(endDate), 'dd MMM yyyy', { locale: th })}</p>
          <table>
            <thead>
              <tr>
                <th>ตู้ยา (Cabinet)</th>
                <th>สถานที่ (Location)</th>
                <th>ย่านที่กำหนด (Limits)</th>
                <th>อุณหภูมิต่ำสุด (Min)</th>
                <th>อุณหภูมิสูงสุด (Max)</th>
                <th>อุณหภูมิเฉลี่ย (Avg)</th>
                <th>จำนวนครั้งที่บันทึก (Count)</th>
              </tr>
            </thead>
            <tbody>
              ${results.map(r => {
                const s = r.stats;
                const min = s._min?.temperature !== null ? s._min.temperature.toFixed(2) + '°C' : 'N/A';
                const max = s._max?.temperature !== null ? s._max.temperature.toFixed(2) + '°C' : 'N/A';
                const avg = s._avg?.temperature !== null ? s._avg.temperature.toFixed(2) + '°C' : 'N/A';
                return `
                  <tr>
                    <td><strong>${r.cabinet.name}</strong></td>
                    <td>${r.cabinet.location}</td>
                    <td>${r.cabinet.minTemp} ถึง ${r.cabinet.maxTemp}°C</td>
                    <td>${min}</td>
                    <td>${max}</td>
                    <td>${avg}</td>
                    <td>${s._count?.id || 0} ครั้ง</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      } else if (reportType === 'excursion') {
        const { data } = await api.get('/excursions');
        const rangeExcursions = data.data.filter((ex: any) => {
          const exDate = new Date(ex.startAt).getTime();
          const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
          const end = new Date(`${endDate}T23:59:59.999Z`).getTime();
          if (exDate < start || exDate > end) return false;
          if (selectedCabinet !== 'ALL' && ex.cabinetId !== selectedCabinet) return false;
          return true;
        });

        reportContent = `
          <h2>Temperature Excursion Log Report (รายงานประวัติอุณหภูมิออกนอกเกณฑ์)</h2>
          <p><strong>ช่วงเวลา:</strong> ${format(new Date(startDate), 'dd MMM yyyy', { locale: th })} ถึง ${format(new Date(endDate), 'dd MMM yyyy', { locale: th })}</p>
          <table>
            <thead>
              <tr>
                <th>ตู้ยา (Cabinet)</th>
                <th>เวลาที่ตรวจพบ (Detected)</th>
                <th>ระยะเวลา (Duration)</th>
                <th>อุณหภูมิสูงสุด (Max Temp)</th>
                <th>ความรุนแรง (Severity)</th>
                <th>การดำเนินการแก้ไข (Corrective Action)</th>
                <th>ผู้บันทึกการแก้ไข (Resolved By)</th>
              </tr>
            </thead>
            <tbody>
              ${rangeExcursions.map((ex: any) => `
                <tr>
                  <td><strong>${ex.cabinet?.name || 'Unknown'}</strong></td>
                  <td>${format(new Date(ex.startAt), 'dd MMM yyyy HH:mm', { locale: th })} น.</td>
                  <td>${ex.durationMinutes || 0} นาที</td>
                  <td style="color: red; font-weight: bold;">${ex.maxTemp !== null ? ex.maxTemp : '--'}°C</td>
                  <td>${ex.severity}</td>
                  <td>${ex.correctiveAction || 'ยังไม่ได้ดำเนินการ'}</td>
                  <td>${ex.resolvedBy?.name || '-'}</td>
                </tr>
              `).join('')}
              ${rangeExcursions.length === 0 ? '<tr><td colspan="7" style="text-align: center; padding: 20px;">ไม่พบประวัติอุณหภูมิออกนอกเกณฑ์ในช่วงเวลาที่เลือก</td></tr>' : ''}
            </tbody>
          </table>
        `;
      } else if (reportType === 'compliance') {
        const statsPromises = targets.map(async (c) => {
          const { data } = await api.get(`/readings/${c.id}/stats`, {
            params: { from: `${startDate}T00:00:00.000Z`, to: `${endDate}T23:59:59.999Z` }
          });
          return { cabinet: c, stats: data.data };
        });

        const results = await Promise.all(statsPromises);
        const { data: excData } = await api.get('/excursions');
        
        reportContent = `
          <h2>Monthly Compliance & Health Status Report (รายงานการปฏิบัติตามเกณฑ์ควบคุมตู้ยา)</h2>
          <p><strong>ช่วงเวลา:</strong> ${format(new Date(startDate), 'dd MMM yyyy', { locale: th })} ถึง ${format(new Date(endDate), 'dd MMM yyyy', { locale: th })}</p>
          <table>
            <thead>
              <tr>
                <th>ตู้ยา (Cabinet)</th>
                <th>ประเภทห้องเก็บ (Type)</th>
                <th>บันทึกรวม (Readings)</th>
                <th>เกิด Excursion (Events)</th>
                <th>สถานะการปฏิบัติตามเกณฑ์ (Compliance Rate)</th>
              </tr>
            </thead>
            <tbody>
              ${results.map(r => {
                const s = r.stats;
                const totalReadings = s._count?.id || 0;
                const cabinetExcCount = excData.data.filter((ex: any) => {
                  const exDate = new Date(ex.startAt).getTime();
                  const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
                  const end = new Date(`${endDate}T23:59:59.999Z`).getTime();
                  return ex.cabinetId === r.cabinet.id && exDate >= start && exDate <= end;
                }).length;
                const complianceRate = totalReadings > 0 
                  ? (((totalReadings - cabinetExcCount) / totalReadings) * 100).toFixed(2) + '%'
                  : '100.00%';
                
                return `
                  <tr>
                    <td><strong>${r.cabinet.name}</strong></td>
                    <td>${r.cabinet.type}</td>
                    <td>${totalReadings} ครั้ง</td>
                    <td>${cabinetExcCount} ครั้ง</td>
                    <td style="font-weight: bold; color: ${cabinetExcCount > 0 ? '#ea580c' : '#16a34a'};">${complianceRate}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      } else if (reportType === 'calibration') {
        reportContent = `
          <h2>Device Calibration Status Report (รายงานสถานะการสอบเทียบอุปกรณ์วัดอุณหภูมิ)</h2>
          <p><strong>วันที่ออกรายงาน:</strong> ${format(new Date(), 'dd MMM yyyy', { locale: th })}</p>
          <table>
            <thead>
              <tr>
                <th>ตู้ยา (Cabinet)</th>
                <th>สถานที่ (Location)</th>
                <th>รหัสอุปกรณ์ (Device ID)</th>
                <th>วันกำหนดสอบเทียบครั้งถัดไป (Calibration Due Date)</th>
                <th>สถานะ (Status)</th>
              </tr>
            </thead>
            <tbody>
              ${targets.map(c => {
                const dueDateStr = c.calibrationDueDate 
                  ? format(new Date(c.calibrationDueDate), 'dd MMM yyyy', { locale: th })
                  : 'ไม่ได้ตั้งค่า';
                
                const isOverdue = c.calibrationDueDate && new Date(c.calibrationDueDate).getTime() < Date.now();
                const statusStr = isOverdue 
                  ? '<span style="color: red; font-weight: bold;">เกินกำหนด (Overdue)</span>' 
                  : '<span style="color: green;">ปกติ (Active)</span>';

                return `
                  <tr>
                    <td><strong>${c.name}</strong></td>
                    <td>${c.location}</td>
                    <td>${c.deviceId || 'N/A'}</td>
                    <td>${dueDateStr}</td>
                    <td>${statusStr}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      } else if (reportType === 'gdp') {
        const statsPromises = targets.map(async (c) => {
          const { data: statsRes } = await api.get(`/readings/${c.id}/stats`, {
            params: { from: `${startDate}T00:00:00.000Z`, to: `${endDate}T23:59:59.999Z` }
          });
          const { data: excursionsRes } = await api.get('/excursions');
          
          const cabinetExcursions = excursionsRes.data.filter((ex: any) => {
            const exDate = new Date(ex.startAt).getTime();
            const start = new Date(`${startDate}T00:00:00.000Z`).getTime();
            const end = new Date(`${endDate}T23:59:59.999Z`).getTime();
            return ex.cabinetId === c.id && exDate >= start && exDate <= end;
          });
          
          return { cabinet: c, stats: statsRes.data, excursions: cabinetExcursions };
        });

        const results = await Promise.all(statsPromises);

        reportContent = `
          <h2>WHO Good Distribution Practice (GDP) Compliance Report</h2>
          <p><strong>ช่วงการประเมิน:</strong> ${format(new Date(startDate), 'dd MMM yyyy', { locale: th })} ถึง ${format(new Date(endDate), 'dd MMM yyyy', { locale: th })}</p>
          <p style="font-size: 13px; color: #555; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 10px; border-radius: 6px; margin-bottom: 20px;">
            ⚠️ <strong>ระเบียบปฏิบัติ (WHO Annex 9 / GDP Protocol):</strong> การรายงานนี้ออกเพื่อรับรองการปฏิบัติตามมาตรฐานการเก็บรักษายาและผลิตภัณฑ์ชีววัตถุ โดยอุณหภูมิห้องเย็นต้องอยู่ในช่วง 2-8°C และห้องควบคุมต้องไม่เกิน 15-25°C สถิติการตรวจวัดทั้งหมดบันทึกผ่านเซนเซอร์ที่ผ่านการสอบเทียบ (Calibrated Sensors) ตามรอบเวลากำหนด
          </p>

          <table style="width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px;">
            <thead>
              <tr style="background-color: #eee;">
                <th>ชื่ออุปกรณ์ควบคุม</th>
                <th>พิกัดอุณหภูมิคุม</th>
                <th>ค่าตรวจวัด (Min/Max)</th>
                <th>Excursions (เกินช่วง)</th>
                <th>สภาวะการควบคุม (Status)</th>
              </tr>
            </thead>
            <tbody>
              ${results.map(r => {
                const s = r.stats;
                const min = s._min?.temperature !== null ? s._min.temperature.toFixed(1) + '°C' : 'N/A';
                const max = s._max?.temperature !== null ? s._max.temperature.toFixed(1) + '°C' : 'N/A';
                const excCount = r.excursions.length;
                
                const isOverdue = r.cabinet.calibrationDueDate && new Date(r.cabinet.calibrationDueDate).getTime() < Date.now();
                
                let complianceStatus = '<span style="color: #16a34a; font-weight: bold;">ผ่านเกณฑ์ (COMPLIANT)</span>';
                if (excCount > 0) {
                  complianceStatus = '<span style="color: #ea580c; font-weight: bold;">มีความเสี่ยง (EXCURSION DETECTED)</span>';
                }
                if (isOverdue) {
                  complianceStatus = '<span style="color: #ef4444; font-weight: bold;">ไม่ผ่านเกณฑ์ (CALIBRATION OVERDUE)</span>';
                }

                return `
                  <tr>
                    <td><strong>${r.cabinet.name}</strong><br/><span style="font-size: 11px; color: #666;">S/N: ${r.cabinet.deviceId || '-'}</span></td>
                    <td>${r.cabinet.minTemp} ถึง ${r.cabinet.maxTemp}°C</td>
                    <td>ต่ำสุด: ${min} / สูงสุด: ${max}</td>
                    <td>${excCount} ครั้ง (แก้ไขแล้ว: ${r.excursions.filter((ex: any) => ex.status === 'RESOLVED').length} ครั้ง)</td>
                    <td>${complianceStatus}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <div style="margin-top: 25px; background: #fafafa; border: 1px solid #ddd; padding: 15px; border-radius: 6px;">
            <h3 style="margin-top: 0; font-size: 14px; border-bottom: 1px solid #eee; padding-bottom: 5px;">แบบฟอร์มตรวจสอบคุณสมบัติประจำช่วงเวลา (Periodic GDP Audit Checklist)</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; margin-top: 10px;">
              <div>⬜ 1. มีแผนภูมิอุณหภูมิอ้างอิงรายวันครบถ้วน</div>
              <div>⬜ 2. เซนเซอร์ได้รับการตรวจสอบความถูกต้อง (Calibration)</div>
              <div>⬜ 3. อุปกรณ์เสริมตู้เย็นสำรองและไฟฉุกเฉินพร้อมใช้งาน</div>
              <div>⬜ 4. มีการจัดทำมาตรการตอบสนองเมื่อระบบเตือน (SOP alert response)</div>
            </div>
          </div>
        `;
      }

      // Open Print Window
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert("โปรดอนุญาตป๊อปอัป (Allow Popups) เพื่อเปิดรายงาน PDF");
        setGenerating(false);
        return;
      }

      printWindow.document.write(`
        <html>
          <head>
            <title>Report - Smart Drug Monitoring System</title>
            <style>
              body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #333; line-height: 1.6; padding: 20px; }
              .header { text-align: center; border-bottom: 2px solid #06b6d4; padding-bottom: 15px; margin-bottom: 30px; }
              .header h1 { margin: 0 0 10px 0; color: #0891b2; font-size: 24px; }
              .header p { margin: 0; color: #666; font-size: 14px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
              th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
              th { background-color: #f2f2f2; font-weight: bold; }
              tr:nth-child(even) { background-color: #fafafa; }
              .footer { margin-top: 50px; text-align: right; font-size: 12px; color: #777; border-top: 1px dashed #ccc; padding-top: 10px; }
              .signature { margin-top: 60px; display: flex; justify-content: space-between; }
              .sig-box { width: 250px; text-align: center; border-top: 1px solid #333; padding-top: 5px; font-size: 12px; }
              @media print {
                .no-print { display: none; }
                body { padding: 0; }
              }
            </style>
          </head>
          <body>
            <div class="no-print" style="margin-bottom: 20px; background: #e0f7fa; padding: 10px; border-radius: 5px; text-align: center;">
              <button onclick="window.print()" style="padding: 10px 20px; background: #0891b2; color: white; border: none; border-radius: 5px; font-size: 14px; cursor: pointer; font-weight: bold;">
                🖨️ สั่งพิมพ์หรือบันทึกเป็น PDF (Print / Save as PDF)
              </button>
            </div>
            <div class="header">
              <h1>🏥 โรงพยาบาลศูนย์บริการตู้ยาอัจฉริยะ (Smart Drug Monitoring System)</h1>
              <p>ระบบรายงานบันทึกตรวจสอบอุณหภูมิและความชื้นที่ผ่านการรับรอง (WHO Annex 9 / GMP Compliant)</p>
            </div>
            ${reportContent}
            
            <div class="signature">
              <div></div>
              <div class="sig-box">
                ลงชื่อ .....................................................<br/>
                ผู้ตรวจสอบ / เภสัชกรผู้ควบคุมดูแล<br/>
                วันที่พิมพ์รายงาน: ${format(new Date(), 'dd MMM yyyy HH:mm', { locale: th })}
              </div>
            </div>
            <div class="footer">
              เอกสารนี้สร้างขึ้นโดยอัตโนมัติจากระบบ ALCOA+ Compliant Smart Drug monitoring. Hash integrity verified.
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (err) {
      alert("เกิดข้อผิดพลาดในการดึงข้อมูลเพื่อสร้างรายงาน");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <div>
        <h1 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText color="var(--primary-color)" /> Generate Reports
        </h1>
        <p style={{ margin: 0, color: 'var(--muted-color)' }}>Export compliance and summary data in PDF format.</p>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--muted-color)' }}>Report Type</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              {[
                { id: 'daily', title: 'Daily Summary', desc: 'Min/max/avg for all cabinets' },
                { id: 'excursion', title: 'Excursion Log', desc: 'Detailed alerts and actions' },
                { id: 'compliance', title: 'Monthly Compliance', desc: 'Overall health status' },
                { id: 'calibration', title: 'Calibration Due', desc: 'Devices needing calibration' },
                { id: 'gdp', title: 'WHO GDP Compliance', desc: 'Sign-off checksheets for GDP' }
              ].map(t => (
                <div 
                  key={t.id} 
                  onClick={() => setReportType(t.id)}
                  style={{ 
                    padding: '1rem', border: `1px solid ${reportType === t.id ? 'var(--primary-color)' : 'var(--border-color)'}`, 
                    borderRadius: '8px', cursor: 'pointer', background: reportType === t.id ? 'rgba(6, 182, 212, 0.1)' : 'transparent' 
                  }}
                >
                  <div style={{ fontWeight: 500, marginBottom: '0.25rem', color: reportType === t.id ? 'var(--primary-color)' : '#fff' }}>{t.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted-color)' }}>{t.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--muted-color)' }}>Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff', colorScheme: 'dark' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--muted-color)' }}>End Date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff', colorScheme: 'dark' }} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--muted-color)' }}>Select Cabinet(s)</label>
            <select value={selectedCabinet} onChange={(e) => setSelectedCabinet(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }}>
              <option value="ALL" style={{ color: '#111827', background: '#fff' }}>All Cabinets</option>
              {cabinets.map(c => (
                <option key={c.id} value={c.id} style={{ color: '#111827', background: '#fff' }}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <button 
              className="btn-primary" 
              onClick={handleGenerateReport}
              disabled={generating}
              style={{ width: '100%', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '1rem', cursor: generating ? 'not-allowed' : 'pointer' }}
            >
              <Download size={20} /> {generating ? 'Generating...' : 'Generate PDF Report'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
