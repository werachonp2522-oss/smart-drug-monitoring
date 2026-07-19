import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings2, ShieldCheck, Thermometer } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import LiveChart from '../components/dashboard/LiveChart';
import StatusBadge from '../components/common/StatusBadge';
import { getCabinetStatus } from '../hooks/useCabinets';
import api from '../lib/api';
import { STORAGE_TYPE_LABELS } from '../lib/constants';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function CabinetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Queries
  const { data: cabinet, isLoading: isCabinetLoading, isError: isCabinetError } = useQuery({
    queryKey: ['cabinet', id],
    queryFn: async () => {
      const { data } = await api.get(`/cabinets/${id}`);
      return data.data;
    }
  });

  const { data: readings = [], isLoading: isReadingsLoading } = useQuery({
    queryKey: ['readings', id],
    queryFn: async () => {
      const { data } = await api.get(`/readings/${id}`);
      return data.data;
    },
    refetchInterval: 10000 // Update chart every 10 seconds
  });

  const { data: excursions = [] } = useQuery({
    queryKey: ['cabinet-excursions', id],
    queryFn: async () => {
      const { data } = await api.get(`/excursions?cabinetId=${id}`);
      return data.data;
    }
  });

  if (isCabinetLoading) return <div>กำลังโหลดข้อมูลตู้ยา...</div>;
  if (isCabinetError || !cabinet) return <div>ไม่พบตู้ยาที่ระบุ หรือเกิดข้อผิดพลาด</div>;

  // Map backend recordedAt to frontend timestamp
  const chartData = readings.map((r: any) => ({
    timestamp: r.recordedAt,
    temperature: r.temperature,
    humidity: r.humidity
  }));

  const latestReading = chartData[chartData.length - 1];
  const liveStatus = getCabinetStatus(latestReading, cabinet.tempMin, cabinet.tempMax);

  // Computations
  const temps = chartData.map((r: any) => r.temperature);
  const minTemp24h = temps.length > 0 ? Math.min(...temps).toFixed(1) : '--';
  const maxTemp24h = temps.length > 0 ? Math.max(...temps).toFixed(1) : '--';
  const avgTemp24h = temps.length > 0 ? (temps.reduce((a: number, b: number) => a + b, 0) / temps.length).toFixed(1) : '--';
  
  const currentTemp = latestReading ? `${latestReading.temperature.toFixed(1)}°C` : '--';
  const currentHumidity = latestReading && latestReading.humidity ? `${latestReading.humidity.toFixed(0)}%` : '--';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button onClick={() => navigate('/dashboard')} className="btn-ghost" style={{ padding: '0.5rem', borderRadius: '50%' }}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {cabinet.name}
              <StatusBadge status={liveStatus} />
            </h1>
            <p style={{ margin: 0, color: 'var(--muted-color)' }}>{cabinet.location}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate('/settings')} className="btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Settings2 size={16} /> Configure
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--muted-color)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Current Temp</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: liveStatus === 'CRITICAL' ? 'var(--critical-color)' : liveStatus === 'WARNING' ? 'var(--warning-color)' : 'var(--success-color)' }}>
            {currentTemp}
          </div>
        </div>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--muted-color)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Avg (24h)</div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{avgTemp24h}°C</div>
        </div>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--muted-color)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Min/Max (24h)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{minTemp24h} / {maxTemp24h}°C</div>
        </div>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ color: 'var(--muted-color)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Humidity</div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{currentHumidity}</div>
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.125rem', margin: 0 }}>Temperature History (24h)</h2>
        </div>
        {isReadingsLoading ? (
          <div>กำลังโหลดกราฟข้อมูล...</div>
        ) : (
          <LiveChart data={chartData} thresholdMin={cabinet.tempMin} thresholdMax={cabinet.tempMax} />
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.125rem', margin: '0 0 1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Thermometer size={20} color="var(--primary-color)" /> Cabinet Info
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted-color)' }}>Storage Type</span>
              <span>{STORAGE_TYPE_LABELS[cabinet.storageType === 'ROOM_TEMP' ? 'ROOM' : cabinet.storageType] || cabinet.storageType}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted-color)' }}>Safe Range</span>
              <span>{cabinet.tempMin}°C to {cabinet.tempMax}°C</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted-color)' }}>Device ID</span>
              <span style={{ fontFamily: 'monospace' }}>{cabinet.deviceId}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted-color)' }}>Last Calibration</span>
              <span>
                {cabinet.calibrationDueDate ? format(new Date(cabinet.calibrationDueDate), 'dd MMM yyyy', { locale: th }) : 'ยังไม่เคยสอบเทียบ'}
              </span>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1.125rem', margin: '0 0 1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={20} color="var(--primary-color)" /> Recent Excursions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {excursions.slice(0, 3).map((ex: any) => (
              <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.5rem' }}>
                <div>
                  <div style={{ color: '#fff', fontWeight: 500, fontSize: '0.9rem' }}>{ex.severity} Excursion</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted-color)' }}>
                    {format(new Date(ex.startAt), 'dd MMM HH:mm', { locale: th })} ({ex.durationMinutes || 0} mins)
                  </div>
                </div>
                <StatusBadge status={ex.status === 'OPEN' ? 'CRITICAL' : 'NORMAL'} />
              </div>
            ))}
            {excursions.length === 0 && (
              <div style={{ color: 'var(--muted-color)', textAlign: 'center', padding: '2rem' }}>
                No recent excursions recorded.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
