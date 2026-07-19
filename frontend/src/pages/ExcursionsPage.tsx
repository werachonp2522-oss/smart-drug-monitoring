import { useState } from 'react';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { AlertTriangle, CheckCircle, Search } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { toast } from '../stores/toastStore';

export default function ExcursionsPage() {
  const [filter, setFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  
  const queryClient = useQueryClient();

  const { data: excursions = [] } = useQuery({
    queryKey: ['excursions'],
    queryFn: async () => {
      const { data } = await api.get('/excursions');
      return data.data;
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ id, correctiveAction }: { id: string; correctiveAction: string }) => {
      const { data } = await api.put(`/excursions/${id}/resolve`, { correctiveAction });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['excursions'] });
      queryClient.invalidateQueries({ queryKey: ['cabinets'] });
      toast.success("บันทึกการดำเนินการแก้ไขตู้ยาเรียบร้อยแล้ว");
    },
  });

  const [viewingExcursion, setViewingExcursion] = useState<any>(null);
  const [resolvingExcursionId, setResolvingExcursionId] = useState<string | null>(null);
  const [correctiveActionInput, setCorrectiveActionInput] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleResolve = (id: string) => {
    setResolvingExcursionId(id);
    setCorrectiveActionInput('');
    setSubmitError(null);
  };

  const submitResolve = async () => {
    if (!resolvingExcursionId || !correctiveActionInput.trim()) return;
    try {
      setSubmitError(null);
      await resolveMutation.mutateAsync({ id: resolvingExcursionId, correctiveAction: correctiveActionInput.trim() });
      setResolvingExcursionId(null);
      setCorrectiveActionInput('');
    } catch (err) {
      setSubmitError("ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง");
      toast.error("ไม่สามารถบันทึกข้อมูลได้");
    }
  };

  const handleView = (ex: any) => {
    setViewingExcursion(ex);
  };

  // Calculate dynamic stats
  const totalCount = excursions.length;
  const openCount = excursions.filter((ex: any) => ex.status === 'OPEN').length;
  const resolvedCount = excursions.filter((ex: any) => ex.status === 'RESOLVED').length;

  // Filter excursions
  const filteredExcursions = excursions.filter((ex: any) => {
    // 1. Status Filter
    if (filter === 'OPEN' && ex.status !== 'OPEN') return false;
    if (filter === 'RESOLVED' && ex.status !== 'RESOLVED') return false;

    // 2. Search Term Filter
    const cabinetName = ex.cabinet?.name || '';
    if (searchTerm && !cabinetName.toLowerCase().includes(searchTerm.toLowerCase())) return false;

    // 3. Severity Filter
    const severityMapped = (ex.severity === 'CRITICAL' || ex.severity === 'HIGH') ? 'CRITICAL' : 'WARNING';
    if (severityFilter === 'CRITICAL' && severityMapped !== 'CRITICAL') return false;
    if (severityFilter === 'WARNING' && severityMapped !== 'WARNING') return false;

    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
        <div className="card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={24} color="var(--text-color)" />
          </div>
          <div><div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalCount}</div><div style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>Total This Month</div></div>
        </div>
        <div className="card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', border: openCount > 0 ? '1px solid rgba(220, 38, 38, 0.3)' : undefined }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: openCount > 0 ? 'rgba(220, 38, 38, 0.1)' : 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={24} color={openCount > 0 ? 'var(--critical-color)' : 'var(--muted-color)'} />
          </div>
          <div><div style={{ fontSize: '1.5rem', fontWeight: 700, color: openCount > 0 ? 'var(--critical-color)' : '#fff' }}>{openCount}</div><div style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>Open Actions Required</div></div>
        </div>
        <div className="card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={24} color="var(--success-color)" />
          </div>
          <div><div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{resolvedCount}</div><div style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>Resolved</div></div>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-color)' }} />
              <input type="text" placeholder="Search cabinet..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem 1rem 0.5rem 2.25rem', color: '#fff' }} />
            </div>
            <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem 1rem', color: '#fff' }}>
              <option value="ALL" style={{ color: '#111827', background: '#fff' }}>All Severities</option>
              <option value="CRITICAL" style={{ color: '#111827', background: '#fff' }}>Critical</option>
              <option value="WARNING" style={{ color: '#111827', background: '#fff' }}>Warning</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem', borderRadius: '8px' }}>
            {['ALL', 'OPEN', 'RESOLVED'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{ padding: '0.25rem 0.75rem', borderRadius: '4px', border: 'none', background: filter === f ? 'var(--surface-color)' : 'transparent', color: filter === f ? '#fff' : 'var(--muted-color)', cursor: 'pointer' }}>
                {f}
              </button>
            ))}
          </div>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Cabinet</th>
                <th>Time Detected</th>
                <th>Duration</th>
                <th>Max Temp</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredExcursions.map(ex => {
                const badgeStatus = (ex.severity === 'CRITICAL' || ex.severity === 'HIGH') ? 'CRITICAL' : 'WARNING';
                return (
                  <tr key={ex.id}>
                    <td style={{ fontWeight: 500 }}>{ex.cabinet?.name || 'Unknown'}</td>
                    <td>{format(new Date(ex.startAt), 'dd MMM yyyy HH:mm', { locale: th })} น.</td>
                    <td>{ex.durationMinutes || 0} mins</td>
                    <td style={{ color: badgeStatus === 'CRITICAL' ? 'var(--critical-color)' : 'var(--warning-color)' }}>{ex.maxTemp !== null ? ex.maxTemp : '--'}°C</td>
                    <td><StatusBadge status={badgeStatus} /></td>
                    <td>
                      {ex.status === 'OPEN' ? 
                        <span style={{ color: 'var(--critical-color)', fontSize: '0.875rem' }}>Action Required</span> : 
                        <span style={{ color: 'var(--success-color)', fontSize: '0.875rem' }}>Resolved</span>
                      }
                    </td>
                    <td>
                      {ex.status === 'OPEN' ? (
                        <button onClick={() => handleResolve(ex.id)} className="btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>Resolve</button>
                      ) : (
                        <button onClick={() => handleView(ex)} className="btn-ghost" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>View</button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredExcursions.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted-color)' }}>No excursions found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for viewing excursion details */}
      {viewingExcursion && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem',
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '500px',
            padding: '2rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
            border: '1px solid var(--border-color)',
            background: 'var(--card-bg, #1f2937)',
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem', color: '#fff' }}>
              รายละเอียดความผิดปกติ (Excursion Details)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--muted-color)', fontSize: '0.95rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <span>ตู้ยา:</span>
                <strong style={{ color: '#fff' }}>{viewingExcursion.cabinet?.name || 'Unknown'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <span>เวลาที่ตรวจพบ:</span>
                <strong style={{ color: '#fff' }}>
                  {format(new Date(viewingExcursion.startAt), 'dd MMM yyyy HH:mm', { locale: th })} น.
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <span>ระยะเวลา:</span>
                <strong style={{ color: '#fff' }}>{viewingExcursion.durationMinutes || 0} นาที</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <span>อุณหภูมิสูงสุด:</span>
                <strong style={{ color: (viewingExcursion.severity === 'CRITICAL' || viewingExcursion.severity === 'HIGH') ? 'var(--critical-color)' : 'var(--warning-color)' }}>
                  {viewingExcursion.maxTemp !== null ? viewingExcursion.maxTemp : '--'}°C
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <span>ระดับความรุนแรง:</span>
                <strong>
                  <StatusBadge status={(viewingExcursion.severity === 'CRITICAL' || viewingExcursion.severity === 'HIGH') ? 'CRITICAL' : 'WARNING'} />
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <span>สถานะ:</span>
                <strong style={{ color: viewingExcursion.status === 'OPEN' ? 'var(--critical-color)' : 'var(--success-color)' }}>
                  {viewingExcursion.status === 'OPEN' ? 'รอดำเนินการแก้ไข' : 'แก้ไขแล้ว'}
                </strong>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
                <span>การดำเนินการแก้ไข (Corrective Action):</span>
                <div style={{
                  color: '#fff',
                  background: 'rgba(0, 0, 0, 0.2)',
                  padding: '1rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  maxHeight: '120px',
                  overflowY: 'auto',
                  whiteSpace: 'pre-wrap',
                  fontSize: '0.9rem',
                }}>
                  {viewingExcursion.correctiveAction || '-'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setViewingExcursion(null)} className="btn-primary" style={{ padding: '0.5rem 1.5rem', borderRadius: '6px' }}>
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for resolving excursion */}
      {resolvingExcursionId && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem',
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '500px',
            padding: '2rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
            border: '1px solid var(--border-color)',
            background: 'var(--card-bg, #1f2937)',
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem', color: '#fff' }}>
              ดำเนินการแก้ไขความผิดปกติ
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--muted-color)', marginBottom: '1.5rem' }}>
              กรุณาระบุรายละเอียดการดำเนินการแก้ไข (Corrective Action) เพื่อบันทึกเข้าสู่ออดิตล็อก
            </p>
            {submitError && (
              <div style={{ color: 'var(--critical-color)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                {submitError}
              </div>
            )}
            <textarea
              placeholder="ระบุการดำเนินการ เช่น ย้ายยาไปตู้สำรอง, แจ้งฝ่ายวิศวกรรมการแพทย์เข้ามาตรวจสอบแล้ว..."
              value={correctiveActionInput}
              onChange={(e) => setCorrectiveActionInput(e.target.value)}
              rows={4}
              style={{
                width: '100%',
                background: 'rgba(0, 0, 0, 0.2)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                padding: '0.75rem',
                color: '#fff',
                marginBottom: '1.5rem',
                fontFamily: 'inherit',
                fontSize: '0.95rem',
                resize: 'none',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                onClick={() => {
                  setResolvingExcursionId(null);
                  setCorrectiveActionInput('');
                  setSubmitError(null);
                }}
                className="btn-ghost"
                style={{ padding: '0.5rem 1.25rem', borderRadius: '6px' }}
              >
                ยกเลิก
              </button>
              <button
                onClick={submitResolve}
                disabled={!correctiveActionInput.trim() || resolveMutation.isPending}
                className="btn-primary"
                style={{ padding: '0.5rem 1.25rem', borderRadius: '6px' }}
              >
                {resolveMutation.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
