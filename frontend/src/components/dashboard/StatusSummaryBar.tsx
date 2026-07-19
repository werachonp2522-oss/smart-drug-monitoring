import { Thermometer, CheckCircle, AlertTriangle, XOctagon, WifiOff } from 'lucide-react';
import { DashboardSummary } from '../../types';

export default function StatusSummaryBar({ summary }: { summary: DashboardSummary }) {
  const cards = [
    { label: 'Total Cabinets', value: summary.total, icon: Thermometer, color: 'var(--primary-color)' },
    { label: 'Normal', value: summary.normal, icon: CheckCircle, color: 'var(--success-color)' },
    { label: 'Warning', value: summary.warning, icon: AlertTriangle, color: 'var(--warning-color)' },
    { label: 'Critical', value: summary.critical, icon: XOctagon, color: 'var(--critical-color)' },
    { label: 'Offline', value: summary.offline, icon: WifiOff, color: 'var(--muted-color)' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
      {cards.map((card, i) => (
        <div key={i} className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: `${card.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <card.icon size={24} color={card.color} />
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-color)' }}>{card.value}</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>{card.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
