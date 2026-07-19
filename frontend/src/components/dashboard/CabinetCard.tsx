import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { Droplets, ThermometerSnowflake } from 'lucide-react';
import { Cabinet, SensorReading } from '../../types';
import StatusBadge from '../common/StatusBadge';
import { STORAGE_TYPE_LABELS, TEMP_LIMITS } from '../../lib/constants';
import { getCabinetStatus } from '../../hooks/useCabinets';

interface Props {
  cabinet: Cabinet;
  liveReading?: SensorReading;
}

export default function CabinetCard({ cabinet, liveReading }: Props) {
  const navigate = useNavigate();
  const reading = liveReading || cabinet.lastReading;
  const temp = reading?.temperature ?? '--';
  const humidity = reading?.humidity ?? '--';
  
  const liveStatus = getCabinetStatus(reading, cabinet.minTemp, cabinet.maxTemp);
  const isCritical = liveStatus === 'CRITICAL';
  
  // Calculate bar position
  const limits = TEMP_LIMITS[cabinet.type];
  const range = limits.max - limits.min;
  const padding = range * 0.5; // Visual padding outside limits
  const minDisplay = limits.min - padding;
  const maxDisplay = limits.max + padding;
  
  let tempPercent = 50;
  if (typeof temp === 'number') {
    tempPercent = Math.max(0, Math.min(100, ((temp - minDisplay) / (maxDisplay - minDisplay)) * 100));
  }

  return (
    <motion.div
      whileHover={{ y: -5 }}
      onClick={() => navigate(`/cabinet/${cabinet.id}`)}
      className="card"
      style={{
        padding: '1.5rem',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        border: isCritical ? '1px solid var(--critical-color)' : undefined
      }}
    >
      {isCritical && (
        <div style={{ position: 'absolute', inset: 0, background: 'var(--critical-color)', opacity: 0.05 }} className="animate-pulse-critical" />
      )}
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>{cabinet.name}</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted-color)', margin: 0 }}>{cabinet.location}</p>
        </div>
        <StatusBadge status={liveStatus} />
      </div>

      <div style={{ display: 'inline-block', fontSize: '0.75rem', padding: '0.25rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', marginBottom: '1.5rem' }}>
        {STORAGE_TYPE_LABELS[cabinet.type]}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <span style={{ fontSize: '3rem', fontWeight: 700, lineHeight: 1 }}>{temp}</span>
        <span style={{ fontSize: '1.25rem', color: 'var(--muted-color)' }}>°C</span>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--muted-color)', marginBottom: '0.5rem' }}>
          <span>{limits.min}°C</span>
          <span>{limits.max}°C</span>
        </div>
        <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', position: 'relative' }}>
          {/* Target Range Indicator */}
          <div style={{
            position: 'absolute',
            left: `${((limits.min - minDisplay) / (maxDisplay - minDisplay)) * 100}%`,
            width: `${((limits.max - limits.min) / (maxDisplay - minDisplay)) * 100}%`,
            height: '100%',
            background: 'rgba(16, 185, 129, 0.3)',
            borderRadius: '3px'
          }} />
          {/* Current Temp Marker */}
          {typeof temp === 'number' && (
            <div style={{
              position: 'absolute',
              left: `${tempPercent}%`,
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: '12px',
              height: '12px',
              background: '#fff',
              borderRadius: '50%',
              boxShadow: '0 0 10px rgba(255,255,255,0.5)'
            }} />
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--muted-color)' }}>
          <Droplets size={16} />
          <span style={{ fontSize: '0.875rem' }}>{humidity}% RH</span>
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--muted-color)' }}>
          {reading?.timestamp ? formatDistanceToNow(new Date(reading.timestamp), { addSuffix: true }) : 'No data'}
        </div>
      </div>
    </motion.div>
  );
}
