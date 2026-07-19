import { useState, useEffect } from 'react';
import { Settings, Bell, Users, Database, Edit2, User as UserIcon } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCabinets } from '../hooks/useCabinets';
import { useAuthStore } from '../stores/authStore';
import { toast } from '../stores/toastStore';
import api from '../lib/api';
import { STORAGE_TYPE_LABELS } from '../lib/constants';
import { format } from 'date-fns';

export default function SettingsPage() {
  const { user, updateUser, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState('cabinets');

  // Profile states
  const [profileName, setProfileName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Sync profile name when user loads
  useEffect(() => {
    if (user) {
      setProfileName(user.name);
    }
  }, [user]);
  
  // Cabinet Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCabinetId, setEditingCabinetId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [storageType, setStorageType] = useState('ROOM_TEMP');
  const [tempMin, setTempMin] = useState('15');
  const [tempMax, setTempMax] = useState('25');
  const [humidityMin, setHumidityMin] = useState('30');
  const [humidityMax, setHumidityMax] = useState('60');
  const [deviceId, setDeviceId] = useState('');
  const [calibrationDueDate, setCalibrationDueDate] = useState('');

  // User Form states
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState('VIEWER');

  // LINE & Telegram config states
  const [lineNotifyToken, setLineNotifyToken] = useState('');
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [testingLine, setTestingLine] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);

  // SMS & Retention configurations
  const [smsApiKey, setSmsApiKey] = useState('');
  const [smsApiSecret, setSmsApiSecret] = useState('');
  const [smsSender, setSmsSender] = useState('SDM_ALERT');
  const [smsRecipientMobile, setSmsRecipientMobile] = useState('');
  const [dataRetentionDays, setDataRetentionDays] = useState('30');
  const [testingSMS, setTestingSMS] = useState(false);

  const { data: cabinets = [] } = useCabinets();
  const queryClient = useQueryClient();

  // Queries
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await api.get('/users');
      return data.data;
    },
    enabled: activeTab === 'users'
  });

  const { data: configData } = useQuery({
    queryKey: ['dynamicConfig'],
    queryFn: async () => {
      const { data } = await api.get('/users/config');
      return data.data;
    },
    enabled: activeTab === 'alerts'
  });

  useEffect(() => {
    if (configData) {
      setLineNotifyToken(configData.lineNotifyToken || '');
      setTelegramBotToken(configData.telegramBotToken || '');
      setTelegramChatId(configData.telegramChatId || '');
      setSmsApiKey(configData.smsApiKey || '');
      setSmsApiSecret(configData.smsApiSecret || '');
      setSmsSender(configData.smsSender || 'SDM_ALERT');
      setSmsRecipientMobile(configData.smsRecipientMobile || '');
      setDataRetentionDays(configData.dataRetentionDays !== undefined ? String(configData.dataRetentionDays) : '30');
    }
  }, [configData]);

  const handleStorageTypeChange = (type: string) => {
    setStorageType(type);
    if (type === 'ROOM_TEMP') {
      setTempMin('15');
      setTempMax('25');
    } else if (type === 'REFRIGERATED') {
      setTempMin('2');
      setTempMax('8');
    } else if (type === 'FROZEN') {
      setTempMin('-25');
      setTempMax('-15');
    }
  };

  const createCabinetMutation = useMutation({
    mutationFn: async (newCabinet: any) => {
      const { data } = await api.post('/cabinets', newCabinet);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cabinets'] });
      setShowAddForm(false);
      resetCabinetForm();
    }
  });

  const updateCabinetMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/cabinets/${id}`, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cabinets'] });
      setShowAddForm(false);
      resetCabinetForm();
    }
  });

  const deleteCabinetMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(`/cabinets/${id}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cabinets'] });
    }
  });

  const resetCabinetForm = () => {
    setEditingCabinetId(null);
    setName('');
    setLocation('');
    setDescription('');
    setDeviceId('');
    setCalibrationDueDate('');
    setTempMin('15');
    setTempMax('25');
    setHumidityMin('30');
    setHumidityMax('60');
    setStorageType('ROOM_TEMP');
  };

  const createUserMutation = useMutation({
    mutationFn: async (newUser: any) => {
      const { data } = await api.post('/users', newUser);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setShowAddUserForm(false);
      resetUserForm();
    }
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/users/${id}`, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setShowAddUserForm(false);
      resetUserForm();
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete(`/users/${id}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });

  const resetUserForm = () => {
    setEditingUserId(null);
    setUserName('');
    setUserEmail('');
    setUserPassword('');
    setUserRole('VIEWER');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !location || !deviceId) {
      toast.error("กรุณากรอกข้อมูลสำคัญให้ครบถ้วน (ชื่อ, สถานที่, Device ID)");
      return;
    }

    const payload = {
      name,
      location,
      description: description || null,
      type: storageType,
      minTemp: parseFloat(tempMin),
      maxTemp: parseFloat(tempMax),
      minHumidity: humidityMin ? parseFloat(humidityMin) : null,
      maxHumidity: humidityMax ? parseFloat(humidityMax) : null,
      calibrationDueDate: calibrationDueDate ? new Date(calibrationDueDate).toISOString() : null,
      deviceId,
      status: 'ACTIVE'
    };

    try {
      if (editingCabinetId) {
        await updateCabinetMutation.mutateAsync({ id: editingCabinetId, data: payload });
        toast.success("แก้ไขตู้ยาเรียบร้อยแล้ว");
      } else {
        await createCabinetMutation.mutateAsync(payload);
        toast.success("เพิ่มตู้ยาเรียบร้อยแล้ว");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถเพิ่ม/แก้ไข ตู้ยาได้");
    }
  };

  const handleEdit = (c: any) => {
    setEditingCabinetId(c.id);
    setName(c.name);
    setLocation(c.location);
    setDescription(c.description || '');
    setStorageType(c.type === 'ROOM' ? 'ROOM_TEMP' : c.type);
    setTempMin(c.minTemp.toString());
    setTempMax(c.maxTemp.toString());
    setHumidityMin(c.minHumidity ? c.minHumidity.toString() : '');
    setHumidityMax(c.maxHumidity ? c.maxHumidity.toString() : '');
    setDeviceId(c.deviceId);
    setCalibrationDueDate(c.calibrationDueDate ? format(new Date(c.calibrationDueDate), 'yyyy-MM-dd') : '');
    setShowAddForm(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบตู้ยา "${name}"?`)) {
      try {
        await deleteCabinetMutation.mutateAsync(id);
        toast.success("ลบตู้ยาเรียบร้อยแล้ว");
      } catch (err) {
        toast.error("ไม่สามารถลบตู้ยาได้");
      }
    }
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !userEmail) {
      toast.error("กรุณากรอกข้อมูลผู้ใช้งานให้ครบถ้วน");
      return;
    }

    try {
      if (editingUserId) {
        await updateUserMutation.mutateAsync({
          id: editingUserId,
          data: {
            name: userName,
            role: userRole,
            password: userPassword,
            isActive: true
          }
        });
        toast.success("แก้ไขผู้ใช้งานเรียบร้อยแล้ว");
      } else {
        if (!userPassword) {
          toast.error("กรุณากรอกรหัสผ่านสำหรับผู้ใช้งานใหม่");
          return;
        }
        await createUserMutation.mutateAsync({
          email: userEmail,
          name: userName,
          password: userPassword,
          role: userRole
        });
        toast.success("เพิ่มผู้ใช้งานใหม่เรียบร้อยแล้ว");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถเพิ่ม/แก้ไข ผู้ใช้งานได้");
    }
  };

  const handleUserEdit = (u: any) => {
    setEditingUserId(u.id);
    setUserName(u.name);
    setUserEmail(u.email);
    setUserPassword('••••••••');
    setUserRole(u.role);
    setShowAddUserForm(true);
  };

  const handleUserDelete = async (id: string, name: string) => {
    if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบผู้ใช้ "${name}"?`)) {
      try {
        await deleteUserMutation.mutateAsync(id);
        toast.success("ลบผู้ใช้เรียบร้อยแล้ว");
      } catch (err: any) {
        toast.error(err.response?.data?.error || "ไม่สามารถลบผู้ใช้ได้");
      }
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await api.post('/users/config', {
        lineNotifyToken,
        telegramBotToken,
        telegramChatId,
        smsApiKey,
        smsApiSecret,
        smsSender,
        smsRecipientMobile,
        dataRetentionDays: parseInt(dataRetentionDays, 10)
      });
      toast.success("บันทึกการตั้งค่าเรียบร้อยแล้ว");
      queryClient.invalidateQueries({ queryKey: ['dynamicConfig'] });
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถบันทึกการตั้งค่าได้");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTestLineAlert = async () => {
    setTestingLine(true);
    try {
      await api.post('/users/test-line');
      toast.success("ส่งข้อความทดสอบไปยัง LINE Notify สำเร็จแล้ว");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถส่งข้อความแจ้งเตือนได้");
    } finally {
      setTestingLine(false);
    }
  };

  const handleTestTelegramAlert = async () => {
    setTestingTelegram(true);
    try {
      await api.post('/users/test-telegram');
      toast.success("ส่งข้อความทดสอบไปยัง Telegram สำเร็จแล้ว");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถส่งข้อความแจ้งเตือน Telegram ได้");
    } finally {
      setTestingTelegram(false);
    }
  };

  const handleTestSMSAlert = async () => {
    setTestingSMS(true);
    try {
      await api.post('/users/test-sms');
      toast.success("ส่ง SMS จำลองสำเร็จแล้ว (ตรวจสอบ logs บน backend)");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถส่ง SMS ได้");
    } finally {
      setTestingSMS(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      toast.error("กรุณาระบุชื่อผู้ใช้งาน");
      return;
    }
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', { name: profileName });
      if (data.success && token) {
        updateUser(data.data);
        toast.success("อัปเดตข้อมูลโปรไฟล์สำเร็จแล้ว");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถอัปเดตข้อมูลโปรไฟล์ได้");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("กรุณากรอกข้อมูลรหัสผ่านให้ครบถ้วน");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("รหัสผ่านใหม่ไม่ตรงกัน");
      return;
    }
    try {
      await api.put('/auth/change-password', {
        oldPassword: currentPassword,
        newPassword
      });
      toast.success("เปลี่ยนรหัสผ่านเรียบร้อยแล้ว");
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.response?.data?.error || "ไม่สามารถเปลี่ยนรหัสผ่านได้");
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Settings color="var(--primary-color)" /> System Settings
        </h1>
        <p style={{ margin: 0, color: 'var(--muted-color)' }}>Configure system parameters and alert notifications.</p>
      </div>

      <div style={{ display: 'flex', gap: '2rem' }}>
        <div style={{ width: '250px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {[
            { id: 'cabinets', icon: Settings, label: 'Cabinet Management' },
            (user?.role === 'ADMIN' ? { id: 'alerts', icon: Bell, label: 'Alert Configuration' } : null),
            (user?.role === 'ADMIN' ? { id: 'users', icon: Users, label: 'User Management' } : null),
            { id: 'profile', icon: UserIcon, label: 'My Profile' },
            { id: 'system', icon: Database, label: 'System Info' }
          ].filter((tab): tab is any => tab !== null).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', border: 'none', borderRadius: '8px',
                background: activeTab === tab.id ? 'var(--card-bg)' : 'transparent',
                color: activeTab === tab.id ? 'var(--primary-color)' : 'var(--text-color)',
                textAlign: 'left', cursor: 'pointer', borderLeft: activeTab === tab.id ? '3px solid var(--primary-color)' : '3px solid transparent',
                transition: 'all 0.2s'
              }}
            >
              <tab.icon size={18} /> {tab.label}
            </button>
          ))}
        </div>

        <div className="card" style={{ flex: 1, padding: '2rem', minHeight: '400px' }}>
          {activeTab === 'cabinets' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Cabinet Management</h2>
                  <p style={{ color: 'var(--muted-color)', margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>Add or configure monitoring endpoints.</p>
                </div>
                <button 
                  className="btn-primary" 
                  onClick={() => {
                    if (showAddForm) {
                      resetCabinetForm();
                    }
                    setShowAddForm(!showAddForm);
                  }}
                >
                  {showAddForm ? 'Close Form' : '+ Add New Cabinet'}
                </button>
              </div>

              {showAddForm && (
                <form onSubmit={handleSubmit} className="card" style={{ padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--border-color)', display: 'grid', gap: '1rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: 0 }}>
                    {editingCabinetId ? 'Edit Cabinet (แก้ไขข้อมูลตู้ยา)' : 'Add New Cabinet (เพิ่มตู้ยาใหม่)'}
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Cabinet Name *</label>
                      <input type="text" value={name} onChange={e => setName(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} required placeholder="Cabinet C1" />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Location *</label>
                      <input type="text" value={location} onChange={e => setLocation(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} required placeholder="Ward C" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Storage Type</label>
                      <select value={storageType} onChange={e => handleStorageTypeChange(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }}>
                        <option value="ROOM_TEMP" style={{ color: '#111827', background: '#fff' }}>อุณหภูมิห้อง (Room Temp)</option>
                        <option value="REFRIGERATED" style={{ color: '#111827', background: '#fff' }}>ตู้เย็น (Refrigerated)</option>
                        <option value="FROZEN" style={{ color: '#111827', background: '#fff' }}>ช่องแช่แข็ง (Frozen)</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Device ID / Serial * (ต้องตรงกับ Simulator)</label>
                      <input type="text" value={deviceId} onChange={e => setDeviceId(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} required placeholder="sdm_cabinet_c1" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Min Temperature (°C) *</label>
                      <input type="number" step="0.1" value={tempMin} onChange={e => setTempMin(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} required />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Max Temperature (°C) *</label>
                      <input type="number" step="0.1" value={tempMax} onChange={e => setTempMax(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} required />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Calibration Due Date</label>
                      <input type="date" value={calibrationDueDate} onChange={e => setCalibrationDueDate(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff', colorScheme: 'dark' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Description (รายละเอียด)</label>
                      <input type="text" value={description} onChange={e => setDescription(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} placeholder="ตู้ยาเบาหวาน" />
                    </div>
                  </div>

                  <button type="submit" className="btn-primary" style={{ padding: '0.75rem', width: '100%' }}>
                    {editingCabinetId ? 'Update Cabinet (บันทึกข้อมูลตู้ยา)' : 'Submit'}
                  </button>
                </form>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>ตู้ยา (Cabinet)</th>
                      <th>สถานที่ (Location)</th>
                      <th>ประเภท (Storage Type)</th>
                      <th>ย่านจำกัดอุณหภูมิ (Limits)</th>
                      <th>Device ID / Serial</th>
                      <th>จัดการ (Actions)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cabinets.map(c => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 500 }}>{c.name}</td>
                        <td>{c.location}</td>
                        <td>{STORAGE_TYPE_LABELS[c.type] || c.type}</td>
                        <td>{c.minTemp} ถึง {c.maxTemp}°C</td>
                        <td style={{ fontFamily: 'monospace' }}>{c.deviceId}</td>
                        <td style={{ display: 'flex', gap: '0.5rem' }}>
                          <button 
                            onClick={() => handleEdit(c)} 
                            className="btn-ghost" 
                            style={{ padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--primary-color)' }}
                          >
                            <Edit2 size={12} /> Edit
                          </button>
                          <button 
                            onClick={() => handleDelete(c.id, c.name)} 
                            className="btn-ghost" 
                            style={{ padding: '0.25rem 0.5rem', color: 'var(--critical-color)' }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {cabinets.length === 0 && (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted-color)' }}>No cabinets registered yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === 'alerts' && (
            <div>
              <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>Alert Configuration (ตั้งค่าการแจ้งเตือน)</h2>
              <p style={{ color: 'var(--muted-color)', marginBottom: '2rem' }}>Setup LINE Notify and Telegram webhooks.</p>
              
              <form onSubmit={handleSaveConfig} style={{ display: 'grid', gap: '1.5rem' }}>
                <div>
                  <h3 style={{ fontSize: '1rem', margin: '0 0 1rem 0', color: 'var(--primary-color)' }}>1. LINE Notify Settings</h3>
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>LINE Notify Token</label>
                    <input 
                      type="text" 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                      value={lineNotifyToken} 
                      onChange={e => setLineNotifyToken(e.target.value)} 
                      placeholder="ใส่ LINE Notify Token ของคุณที่นี่..." 
                    />
                  </div>
                  <div style={{ marginTop: '0.75rem' }}>
                    <button 
                      type="button" 
                      className="btn-ghost" 
                      onClick={handleTestLineAlert}
                      disabled={testingLine}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: testingLine ? 'not-allowed' : 'pointer' }}
                    >
                      {testingLine ? 'Sending...' : 'Test LINE Alert'}
                    </button>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: '0 0 1rem 0', color: 'var(--primary-color)' }}>2. Telegram Bot Settings</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Telegram Bot Token</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={telegramBotToken} 
                        onChange={e => setTelegramBotToken(e.target.value)} 
                        placeholder="Bot Token (e.g. 123456:ABC-DEF...)" 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Telegram Chat ID</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={telegramChatId} 
                        onChange={e => setTelegramChatId(e.target.value)} 
                        placeholder="Chat ID (e.g. -1001234567)" 
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: '0.75rem' }}>
                    <button 
                      type="button" 
                      className="btn-ghost" 
                      onClick={handleTestTelegramAlert}
                      disabled={testingTelegram}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: testingTelegram ? 'not-allowed' : 'pointer' }}
                    >
                      {testingTelegram ? 'Sending...' : 'Test Telegram Alert'}
                    </button>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: '0 0 1rem 0', color: 'var(--primary-color)' }}>3. SMS Gateway Settings (ระบบส่งข้อความ SMS)</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>SMS API Key</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={smsApiKey} 
                        onChange={e => setSmsApiKey(e.target.value)} 
                        placeholder="SMS Service API Key" 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>SMS API Secret</label>
                      <input 
                        type="password" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={smsApiSecret} 
                        onChange={e => setSmsApiSecret(e.target.value)} 
                        placeholder="SMS Service API Secret" 
                      />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Sender ID (ชื่อผู้ส่ง)</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={smsSender} 
                        onChange={e => setSmsSender(e.target.value)} 
                        placeholder="e.g. SDM_ALERT" 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>เบอร์โทรศัพท์ผู้รับ (Recipient Mobile)</label>
                      <input 
                        type="text" 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={smsRecipientMobile} 
                        onChange={e => setSmsRecipientMobile(e.target.value)} 
                        placeholder="e.g. 0812345678" 
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: '0.75rem' }}>
                    <button 
                      type="button" 
                      className="btn-ghost" 
                      onClick={handleTestSMSAlert}
                      disabled={testingSMS}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: testingSMS ? 'not-allowed' : 'pointer' }}
                    >
                      {testingSMS ? 'Sending...' : 'Test SMS Alert'}
                    </button>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: '0 0 1rem 0', color: 'var(--primary-color)' }}>4. Data Retention Settings (การเก็บรักษาข้อมูล)</h3>
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>ระยะเวลาเก็บรักษาบันทึกข้อมูลอุณหภูมิ (Data Retention Days)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <input 
                        type="number" 
                        min="7"
                        max="365"
                        style={{ width: '120px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                        value={dataRetentionDays} 
                        onChange={e => setDataRetentionDays(e.target.value)} 
                        required
                      />
                      <span style={{ fontSize: '0.875rem', color: 'var(--muted-color)' }}>วัน (ข้อมูลอุณหภูมิที่เก่ากว่าที่กำหนดจะถูกทำความสะอาดแบบอัตโนมัติเวลา 02:00 น. ของทุกวัน)</span>
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '1rem' }}>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={savingConfig}
                    style={{ width: '100%', padding: '1rem', cursor: savingConfig ? 'not-allowed' : 'pointer' }}
                  >
                    {savingConfig ? 'Saving Settings...' : 'Save Configuration (บันทึกการตั้งค่า)'}
                  </button>
                </div>
              </form>
            </div>
          )}
          {activeTab === 'system' && (
            <div>
              <h2 style={{ fontSize: '1.25rem', marginTop: 0 }}>System Information</h2>
              <div style={{ display: 'grid', gap: '1rem', marginTop: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--muted-color)' }}>Version</span>
                  <span>1.0.0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--muted-color)' }}>Database Status</span>
                  <span style={{ color: 'var(--success-color)' }}>Connected</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--muted-color)' }}>MQTT Broker</span>
                  <span style={{ color: 'var(--success-color)' }}>Connected</span>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', marginTop: 0, marginBottom: '0.25rem' }}>ข้อมูลส่วนตัวของฉัน (My Profile)</h2>
                <p style={{ color: 'var(--muted-color)', margin: 0, fontSize: '0.875rem' }}>จัดการชื่อและตั้งรหัสผ่านใหม่ของคุณ</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                {/* Profile Form */}
                <form onSubmit={handleUpdateProfile} className="card" style={{ padding: '1.5rem', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: 0, color: 'var(--primary-color)' }}>อัปเดตข้อมูลทั่วไป</h3>
                  
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>ชื่อผู้ใช้งาน (Full Name)</label>
                    <input 
                      type="text" 
                      value={profileName} 
                      onChange={e => setProfileName(e.target.value)} 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                      required 
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>อีเมล (Email)</label>
                    <input 
                      type="text" 
                      value={user?.email || ''} 
                      disabled 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: 'var(--muted-color)', cursor: 'not-allowed' }} 
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>บทบาท (System Role)</label>
                    <input 
                      type="text" 
                      value={user?.role || ''} 
                      disabled 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: 'var(--muted-color)', cursor: 'not-allowed' }} 
                    />
                  </div>

                  {user?.organization && (
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>องค์กร / โรงพยาบาล (Organization)</label>
                      <input 
                        type="text" 
                        value={user.organization.name} 
                        disabled 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: 'var(--muted-color)', cursor: 'not-allowed' }} 
                      />
                    </div>
                  )}

                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={savingProfile}
                    style={{ padding: '0.75rem', width: '100%', marginTop: '0.5rem', cursor: savingProfile ? 'not-allowed' : 'pointer' }}
                  >
                    {savingProfile ? 'กำลังบันทึก...' : 'บันทึกข้อมูลส่วนตัว'}
                  </button>
                </form>

                {/* Password Form */}
                <form onSubmit={handleChangeOwnPassword} className="card" style={{ padding: '1.5rem', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: 0, color: 'var(--primary-color)' }}>เปลี่ยนรหัสผ่านใหม่ (Change Password)</h3>
                  
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>รหัสผ่านปัจจุบัน (Current Password)</label>
                    <input 
                      type="password" 
                      value={currentPassword} 
                      onChange={e => setCurrentPassword(e.target.value)} 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                      placeholder="••••••••" 
                      required 
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>รหัสผ่านใหม่ (New Password)</label>
                    <input 
                      type="password" 
                      value={newPassword} 
                      onChange={e => setNewPassword(e.target.value)} 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                      placeholder="••••••••" 
                      required 
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>ยืนยันรหัสผ่านใหม่ (Confirm Password)</label>
                    <input 
                      type="password" 
                      value={confirmPassword} 
                      onChange={e => setConfirmPassword(e.target.value)} 
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.75rem', color: '#fff' }} 
                      placeholder="••••••••" 
                      required 
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="btn-primary" 
                    style={{ padding: '0.75rem', width: '100%', marginTop: '0.5rem' }}
                  >
                    เปลี่ยนรหัสผ่าน
                  </button>
                </form>
              </div>
            </div>
          )}
          {activeTab === 'users' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', margin: 0 }}>User Management</h2>
                  <p style={{ color: 'var(--muted-color)', margin: '0.25rem 0 0 0', fontSize: '0.875rem' }}>Admin access required to modify users.</p>
                </div>
                <button 
                  className="btn-primary" 
                  onClick={() => {
                    if (showAddUserForm) {
                      resetUserForm();
                    }
                    setShowAddUserForm(!showAddUserForm);
                  }}
                >
                  {showAddUserForm ? 'Close Form' : '+ Add New User'}
                </button>
              </div>

              {showAddUserForm && (
                <form onSubmit={handleUserSubmit} className="card" style={{ padding: '1.5rem', marginBottom: '2rem', border: '1px solid var(--border-color)', display: 'grid', gap: '1rem' }}>
                  <h3 style={{ fontSize: '1rem', margin: 0 }}>
                    {editingUserId ? 'Edit User (แก้ไขข้อมูลผู้ใช้)' : 'Add New User (เพิ่มผู้ใช้งานใหม่)'}
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Full Name *</label>
                      <input type="text" value={userName} onChange={e => setUserName(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} required placeholder="Pharmacist Jane" />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Email Address *</label>
                      <input 
                        type="email" 
                        value={userEmail} 
                        onChange={e => setUserEmail(e.target.value)} 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: editingUserId ? 'var(--muted-color)' : '#fff', cursor: editingUserId ? 'not-allowed' : 'text' }} 
                        required={!editingUserId} 
                        disabled={!!editingUserId} 
                        placeholder="jane@hospital.com" 
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>Password {editingUserId ? '(เว้นว่างไว้เพื่อใช้รหัสผ่านเดิม)' : '*'}</label>
                      <input 
                        type="password" 
                        value={userPassword} 
                        onChange={e => setUserPassword(e.target.value)} 
                        style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }} 
                        required={!editingUserId} 
                        placeholder="••••••••" 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: 'var(--muted-color)' }}>System Role</label>
                      <select value={userRole} onChange={e => setUserRole(e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.5rem', color: '#fff' }}>
                        <option value="VIEWER" style={{ color: '#111827', background: '#fff' }}>Viewer (ผู้เข้าชม)</option>
                        <option value="PHARMACIST" style={{ color: '#111827', background: '#fff' }}>Pharmacist (เภสัชกร)</option>
                        <option value="ADMIN" style={{ color: '#111827', background: '#fff' }}>Admin (ผู้ดูแลระบบ)</option>
                      </select>
                    </div>
                  </div>

                  <button type="submit" className="btn-primary" style={{ padding: '0.75rem', width: '100%' }}>
                    {editingUserId ? 'Update User (บันทึกข้อมูลผู้ใช้)' : 'Submit'}
                  </button>
                </form>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>ชื่อผู้ใช้ (Name)</th>
                      <th>อีเมล (Email)</th>
                      <th>บทบาท (Role)</th>
                      <th>สถานะ (Status)</th>
                      <th>จัดการ (Actions)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u: any) => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 500 }}>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span style={{ padding: '0.125rem 0.375rem', background: u.role === 'ADMIN' ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '0.75rem', color: u.role === 'ADMIN' ? 'var(--primary-color)' : '#fff' }}>
                            {u.role}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: u.isActive ? 'var(--success-color)' : 'var(--muted-color)' }}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ display: 'flex', gap: '0.5rem' }}>
                          <button 
                            onClick={() => handleUserEdit(u)} 
                            className="btn-ghost" 
                            style={{ padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--primary-color)' }}
                          >
                            <Edit2 size={12} /> Edit
                          </button>
                          <button 
                            onClick={() => handleUserDelete(u.id, u.name)} 
                            className="btn-ghost" 
                            style={{ padding: '0.25rem 0.5rem', color: 'var(--critical-color)' }}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted-color)' }}>No users found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
