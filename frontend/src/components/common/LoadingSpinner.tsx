import { motion } from 'framer-motion';

export default function LoadingSpinner({ text = 'Loading...' }: { text?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '2rem' }}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        style={{
          width: '40px',
          height: '40px',
          border: '3px solid rgba(6, 182, 212, 0.2)',
          borderTopColor: 'var(--primary-color)',
          borderRadius: '50%',
          marginBottom: '1rem'
        }}
      />
      <div style={{ color: 'var(--muted-color)', fontSize: '0.875rem' }}>{text}</div>
    </div>
  );
}
