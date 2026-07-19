import { CheckCircle, AlertTriangle, XOctagon, WifiOff } from 'lucide-react';
import { STATUS_LABELS, SEVERITY_COLORS } from '../../lib/constants';

interface Props {
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE';
}

export default function StatusBadge({ status }: Props) {
  const color = SEVERITY_COLORS[status];
  const label = STATUS_LABELS[status];

  let Icon = CheckCircle;
  if (status === 'WARNING') Icon = AlertTriangle;
  if (status === 'CRITICAL') Icon = XOctagon;
  if (status === 'OFFLINE') Icon = WifiOff;

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.375rem',
      padding: '0.25rem 0.75rem',
      borderRadius: '999px',
      background: `${color}20`,
      color: color,
      border: `1px solid ${color}40`,
      fontSize: '0.75rem',
      fontWeight: 600
    }}>
      <Icon size={14} />
      {label}
    </div>
  );
}
