import { useCabinets, getCabinetStatus } from '../hooks/useCabinets';
import { useSocket } from '../hooks/useSocket';
import StatusSummaryBar from '../components/dashboard/StatusSummaryBar';
import CabinetCard from '../components/dashboard/CabinetCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { DashboardSummary } from '../types';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function DashboardPage() {
  const { data: cabinets, isLoading, isError } = useCabinets();
  const { readings } = useSocket();

  // Fetch past 24 hours readings for all cabinets
  const { data: rawReadings = [], isLoading: isReadingsLoading } = useQuery({
    queryKey: ['global-readings'],
    queryFn: async () => {
      const { data } = await api.get('/readings?hours=24');
      return data.data;
    },
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  if (isLoading) return <LoadingSpinner text="Loading dashboard..." />;
  if (isError) return <div>Error loading dashboard. Please try again.</div>;

  const cabinetList = cabinets || [];

  const liveCabinets = cabinetList.map(cabinet => {
    const liveReading = readings[cabinet.id] || cabinet.lastReading;
    const status = getCabinetStatus(liveReading, cabinet.minTemp, cabinet.maxTemp);
    return {
      ...cabinet,
      status
    };
  });

  const summary: DashboardSummary = {
    total: liveCabinets.length,
    normal: liveCabinets.filter(c => c.status === 'NORMAL').length,
    warning: liveCabinets.filter(c => c.status === 'WARNING').length,
    critical: liveCabinets.filter(c => c.status === 'CRITICAL').length,
    offline: liveCabinets.filter(c => c.status === 'OFFLINE').length,
  };

  // Group readings by timestamp (bucketed to 30 mins)
  const parseChartData = () => {
    const groups: { [key: string]: { [cabinetName: string]: number } } = {};
    rawReadings.forEach((r: any) => {
      if (!r.cabinet?.name) return;
      const date = new Date(r.recordedAt);
      const minutes = date.getMinutes();
      const roundedMinutes = Math.floor(minutes / 30) * 30;
      date.setMinutes(roundedMinutes, 0, 0);
      const key = date.toISOString();

      if (!groups[key]) groups[key] = {};
      groups[key][r.cabinet.name] = r.temperature;
    });

    return Object.keys(groups).sort().map(key => ({
      timestamp: key,
      ...groups[key]
    }));
  };

  const chartData = parseChartData();
  const cabinetNames = Array.from(new Set(rawReadings.map((r: any) => r.cabinet?.name).filter(Boolean))) as string[];

  return (
    <div>
      {/* Global Historical Trend Section */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.125rem', margin: '0 0 1.25rem 0', fontWeight: 600 }}>ภาพรวมแนวโน้มอุณหภูมิตู้ยา (24h Trend Overview)</h2>
        {isReadingsLoading && chartData.length === 0 ? (
          <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted-color)' }}>
            กำลังโหลดข้อมูลแนวโน้มอุณหภูมิ...
          </div>
        ) : (
          <div style={{ width: '100%', height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={(tick) => format(new Date(tick), 'HH:mm')}
                  stroke="rgba(255,255,255,0.5)"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis 
                  stroke="rgba(255,255,255,0.5)"
                  fontSize={12}
                  tickLine={false}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', color: '#fff' }}
                  labelFormatter={(label) => format(new Date(label), 'dd MMM yyyy HH:mm', { locale: th })}
                />
                {cabinetNames.map((name, index) => {
                  const colors = ['#06b6d4', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6'];
                  const color = colors[index % colors.length];
                  return (
                    <Line 
                      key={name}
                      type="monotone" 
                      dataKey={name} 
                      stroke={color} 
                      strokeWidth={2.5}
                      dot={false}
                      connectNulls
                      activeDot={{ r: 5 }}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <StatusSummaryBar summary={summary} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
        {liveCabinets.map((cabinet) => (
          <CabinetCard 
            key={cabinet.id} 
            cabinet={cabinet} 
            liveReading={readings[cabinet.id]} 
          />
        ))}
      </div>
      
      {liveCabinets.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--muted-color)' }}>
          No cabinets configured yet.
        </div>
      )}
    </div>
  );
}
