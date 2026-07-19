import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useAlertStore } from '../../stores/alertStore';

export default function AlertBanner() {
  const { activeAlerts, dismissAlert } = useAlertStore();

  return (
    <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 100, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <AnimatePresence>
        {activeAlerts.map(alert => (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            style={{
              background: alert.severity === 'CRITICAL' ? 'var(--critical-color)' : 'var(--warning-color)',
              color: '#fff',
              padding: '1rem 1.5rem',
              borderRadius: '8px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              minWidth: '350px'
            }}
          >
            <AlertTriangle size={24} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>Excursion Alert!</div>
              <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                {alert.cabinetName}: {alert.temperature}°C ({alert.severity})
              </div>
            </div>
            <button 
              onClick={() => dismissAlert(alert.id)}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: '0.25rem' }}
            >
              <X size={20} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
