import { useState } from 'react';
import { ShieldCheck, Download, Search } from 'lucide-react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function AuditTrailPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['auditLogs'],
    queryFn: async () => {
      const { data } = await api.get('/audit');
      return data.data;
    },
  });

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const { data } = await api.get('/audit/verify');
      if (data.data.isIntact) {
        alert("🔒 การตรวจสอบความถูกต้องสำเร็จ:\n\nห่วงโซ่แฮช (Hash Chain) ถูกต้องครบถ้วนและไม่ถูกดัดแปลง ข้อมูลมีความน่าเชื่อถือและตรวจสอบย้อนกลับได้ตามมาตรฐาน ALCOA+");
      } else {
        alert("⚠️ การตรวจสอบล้มเหลว:\n\nห่วงโซ่แฮชเสียหายหรือข้อมูลบางส่วนถูกดัดแปลง!");
      }
    } catch (err) {
      alert("เกิดข้อผิดพลาดในการตรวจสอบความโปร่งใสของข้อมูล");
    } finally {
      setVerifying(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.get('/audit/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `audit_logs_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("เกิดข้อผิดพลาดในการส่งออกไฟล์ CSV");
    } finally {
      setExporting(false);
    }
  };

  // Extract unique actions dynamically
  const uniqueActions = ['ALL', ...Array.from(new Set(logs.map((l: any) => l.action)))] as string[];

  // Filter logs
  const filteredLogs = logs.filter((log: any) => {
    // 1. Action Filter
    if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;

    // 2. Date Filter
    if (dateFilter) {
      const logDate = format(new Date(log.timestamp), 'yyyy-MM-dd');
      if (logDate !== dateFilter) return false;
    }

    // 3. Search Term Filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const user = (log.userEmail || 'System').toLowerCase();
      const action = log.action.toLowerCase();
      const entity = `${log.entityType} ${log.entityId}`.toLowerCase();
      if (!user.includes(term) && !action.includes(term) && !entity.includes(term)) return false;
    }

    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck color="var(--primary-color)" /> System Audit Trail
          </h1>
          <p style={{ margin: 0, color: 'var(--muted-color)', fontSize: '0.875rem' }}>ALCOA+ Compliant unalterable system logs</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn-ghost" 
            onClick={handleVerify} 
            disabled={verifying}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: verifying ? 'not-allowed' : 'pointer' }}
          >
            <ShieldCheck size={16} /> 
            {verifying ? 'Verifying...' : 'Verify Integrity'}
          </button>
          <button 
            className="btn-primary" 
            onClick={handleExport} 
            disabled={exporting}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: exporting ? 'not-allowed' : 'pointer' }}
          >
            <Download size={16} /> 
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px', maxWidth: '300px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-color)' }} />
            <input 
              type="text" 
              placeholder="Search logs..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem 1rem 0.5rem 2.25rem', color: '#fff' }} 
            />
          </div>
          <select 
            value={actionFilter} 
            onChange={(e) => setActionFilter(e.target.value)}
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem 1rem', color: '#fff' }}
          >
            {uniqueActions.map(action => (
              <option key={action} value={action} style={{ color: '#111827', background: '#fff' }}>
                {action === 'ALL' ? 'All Actions' : action}
              </option>
            ))}
          </select>
          <input 
            type="date" 
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem 1rem', color: '#fff', colorScheme: 'dark' }} 
          />
        </div>

        {isLoading ? (
          <div style={{ padding: '4rem' }}><LoadingSpinner text="Loading audit trail..." /></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ fontSize: '0.875rem' }}>
              <thead>
                <tr>
                  <th>Timestamp (UTC+7)</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity / Details</th>
                  <th>IP Address</th>
                  <th>Hash (chain)</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log: any) => (
                  <tr key={log.id}>
                    <td>{format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}</td>
                    <td style={{ fontWeight: 500 }}>{log.userEmail || 'System'}</td>
                    <td>
                      <span style={{ padding: '0.125rem 0.375rem', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '0.75rem' }}>
                        {log.action}
                      </span>
                    </td>
                    <td>{log.entityType} ({log.entityId.slice(0, 8)}...)</td>
                    <td style={{ color: 'var(--muted-color)' }}>{log.ipAddress || 'unknown'}</td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--muted-color)' }}>
                      ...{log.hashChain ? log.hashChain.slice(-16) : ''}
                    </td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted-color)' }}>No logs found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
