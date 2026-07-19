import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { Bell, User as UserIcon, LogOut, Menu, Sun, Moon } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useAlertStore } from '../../stores/alertStore';
import api from '../../lib/api';

export default function Header({ onToggleMenu }: { onToggleMenu: () => void }) {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const activeAlerts = useAlertStore((state) => state.activeAlerts);
  const [time, setTime] = useState(new Date());

  // Theme states
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    document.body.classList.toggle('light', theme === 'light');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = async () => {
    try {
      const { refreshToken } = useAuthStore.getState();
      await api.post('/auth/logout', { refreshToken });
    } catch (err) {
      // Ignore
    }
    logout();
  };

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/dashboard')) return 'Dashboard';
    if (path.startsWith('/cabinet')) return 'Cabinet Details';
    if (path.startsWith('/excursions')) return 'Excursions';
    if (path.startsWith('/audit')) return 'Audit Trail';
    if (path.startsWith('/reports')) return 'Reports';
    if (path.startsWith('/settings')) return 'Settings';
    return '';
  };

  const hasCritical = activeAlerts.some(a => a.severity === 'CRITICAL');
  const statusColor = hasCritical ? 'var(--critical-color)' : activeAlerts.length > 0 ? 'var(--warning-color)' : 'var(--success-color)';

  return (
    <header className="card !border-t-0 !border-x-0 !rounded-none" style={{ height: '70px', padding: '0 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 40 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button 
          onClick={onToggleMenu} 
          style={{ padding: '0.5rem', border: 'none', background: 'transparent', color: 'var(--text-color)', cursor: 'pointer' }}
          className="hamburger-menu-btn"
        >
          <Menu size={20} />
        </button>
        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>{getPageTitle()}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.05)', padding: '0.25rem 0.75rem', borderRadius: '999px' }} className="no-print">
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: statusColor, boxShadow: `0 0 10px ${statusColor}` }} className={hasCritical ? 'animate-pulse-critical' : ''} />
          <span style={{ fontSize: '0.75rem', color: 'var(--muted-color)' }}>
            System Status: {hasCritical ? 'Critical' : activeAlerts.length > 0 ? 'Warning' : 'Normal'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <div style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }} className="no-print">
          {format(time, 'dd MMM yyyy HH:mm:ss', { locale: th })}
        </div>
        
        <button 
          onClick={toggleTheme} 
          style={{ padding: '0.5rem', background: 'transparent', border: 'none', color: 'var(--text-color)', cursor: 'pointer', display: 'flex', alignItems: 'center' }} 
          title="Toggle Light/Dark Theme"
          className="no-print"
        >
          {theme === 'dark' ? <Sun size={20} color="var(--primary-color)" /> : <Moon size={20} color="var(--primary-color)" />}
        </button>

        <div style={{ position: 'relative', cursor: 'pointer' }} className="no-print">
          <Bell size={20} color="var(--muted-color)" />
          {activeAlerts.length > 0 && (
            <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--critical-color)', color: '#fff', fontSize: '0.65rem', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
              {activeAlerts.length}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1.5rem' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 500 }}>{user?.name || 'Pharmacist'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted-color)' }}>{user?.role || 'User'}</div>
          </div>
          <button onClick={handleLogout} className="btn-ghost no-print" style={{ padding: '0.5rem', display: 'flex', alignItems: 'center' }}>
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
