import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Thermometer, AlertTriangle, ShieldCheck, FileText, Settings, HeartPulse } from 'lucide-react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/excursions', icon: AlertTriangle, label: 'Excursions' },
  { to: '/audit', icon: ShieldCheck, label: 'Audit Trail' },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose} 
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)', zIndex: 45 }}
        />
      )}
      <div 
        style={{ width: '260px', height: '100vh', position: 'fixed', left: 0, top: 0, display: 'flex', flexDirection: 'column' }} 
        className={clsx("card !border-y-0 !border-l-0 !rounded-none z-50 sidebar-container", isOpen && "open")}
      >
      <div style={{ padding: '2rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <HeartPulse size={32} color="var(--primary-color)" />
        <div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--primary-color)' }}>Drug Monitor</h1>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted-color)', margin: 0 }}>Smart Cabinet System</p>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '0 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => clsx(
              'nav-link',
              isActive ? 'active' : ''
            )}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              textDecoration: 'none',
              color: isActive ? 'var(--primary-color)' : 'var(--text-color)',
              background: isActive ? 'rgba(6, 182, 212, 0.1)' : 'transparent',
              transition: 'all 0.2s'
            })}
          >
            <item.icon size={20} />
            <span style={{ fontWeight: 500 }}>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '2rem 1.5rem' }}>
        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted-color)', margin: 0 }}>General Hospital</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted-color)', margin: '0.25rem 0 0' }}>Pharmacy Dept.</p>
        </div>
      </div>
    </div>
  </>
);
}
