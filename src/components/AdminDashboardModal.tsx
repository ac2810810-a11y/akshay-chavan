import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdminOverviewData,
  AnnouncementItem,
  AppointmentRecord,
  ClinicTimingsConfig,
  EnquiryRecord,
  FaqItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
} from '../types/hospital.ts';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublicDataChanged: () => void;
}

type AdminTab = 'overview' | 'appointments' | 'enquiries' | 'website';

interface AdminSiteData {
  settings: SiteSettings;
  services: ServiceItem[];
  faqs: FaqItem[];
  announcements: AnnouncementItem[];
  testimonials: TestimonialItem[];
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  onPublicDataChanged,
}) => {
  // Token kept strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string>('');
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsSetup: boolean;
    envConfigured: boolean;
  }>({ loading: true, needsSetup: false, envConfigured: false });

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Data states
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [apptFilter, setApptFilter] = useState<string>('All');
  const [apptSearch, setApptSearch] = useState<string>('');
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentRecord | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('');

  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const [siteData, setSiteData] = useState<AdminSiteData | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);
  const [slotsText, setSlotsText] = useState('');

  // Quick-add forms for website management
  const [newServiceTitle, setNewServiceTitle] = useState('');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const [newAnnouncementTitle, setNewAnnouncementTitle] = useState('');
  const [newAnnouncementMsg, setNewAnnouncementMsg] = useState('');
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewType, setNewReviewType] = useState('Acne and Pimple Care');
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      if (res.status === 401) {
        setToken('');
      }
      return res;
    },
    [token]
  );

  const checkAuthStatus = useCallback(async () => {
    setAuthStatus((prev) => ({ ...prev, loading: true }));
    try {
      const res = await fetch('/api/admin/auth/status');
      const data = await res.json();
      setAuthStatus({
        loading: false,
        needsSetup: Boolean(data.needsSetup),
        envConfigured: Boolean(data.envConfigured),
      });
    } catch {
      setAuthStatus({ loading: false, needsSetup: false, envConfigured: false });
    }
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!token) return;
    try {
      const [ovRes, apRes, enqRes, siteRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/appointments'),
        authFetch('/api/admin/enquiries'),
        authFetch('/api/admin/site'),
      ]);

      if (ovRes.ok) {
        setOverview((await ovRes.json()) as AdminOverviewData);
      }
      if (apRes.ok) {
        const apData = (await apRes.json()) as { appointments: AppointmentRecord[] };
        setAppointments(apData.appointments);
      }
      if (enqRes.ok) {
        const enqData = (await enqRes.json()) as { enquiries: EnquiryRecord[] };
        setEnquiries(enqData.enquiries);
        const drafts: Record<number, string> = {};
        for (const item of enqData.enquiries) {
          drafts[item.id] = item.admin_reply || '';
        }
        setReplyDrafts(drafts);
      }
      if (siteRes.ok) {
        const site = (await siteRes.json()) as AdminSiteData;
        setSiteData(site);
        setSettingsDraft(site.settings);
        setSlotsText((site.settings.clinicTimings?.slots || []).join(', '));
      }
    } catch {
      setErrorMessage('Failed to load some dashboard sections.');
    }
  }, [token, authFetch]);

  useEffect(() => {
    if (isOpen) {
      void checkAuthStatus();
    }
  }, [isOpen, checkAuthStatus]);

  useEffect(() => {
    if (isOpen && token) {
      void loadAllAdminData();
    }
  }, [isOpen, token, loadAllAdminData]);

  const showNotice = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (authStatus.needsSetup && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = authStatus.needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setAuthStatus((prev) => ({ ...prev, needsSetup: false }));
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleUpdateAppointment = async (
    id: number,
    updates: { status?: string; appointmentDate?: string; timeSlot?: string }
  ) => {
    setErrorMessage('');
    const res = await authFetch(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Could not update appointment.');
      return;
    }
    setRescheduleTarget(null);
    await loadAllAdminData();
    showNotice('Appointment updated.');
  };

  const handleDeleteAppointment = async (id: number) => {
    const res = await authFetch(`/api/admin/appointments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAllAdminData();
      showNotice('Appointment removed.');
    }
  };

  const handleDownloadCsv = async () => {
    const res = await authFetch('/api/admin/appointments/export');
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'atech-hospital-appointments.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDemoToggle = async (action: 'load' | 'clear') => {
    const res = await authFetch(`/api/admin/demo/${action}`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      await loadAllAdminData();
      showNotice(data.message);
    }
  };

  const handleSaveEnquiry = async (id: number, status: string) => {
    const res = await authFetch(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, adminReply: replyDrafts[id] || '' }),
    });
    if (res.ok) {
      await loadAllAdminData();
      showNotice('Enquiry updated.');
    }
  };

  const handleDeleteEnquiry = async (id: number) => {
    const res = await authFetch(`/api/admin/enquiries/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAllAdminData();
      showNotice('Enquiry deleted.');
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMessage('Please select a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 3_500_000) {
      setErrorMessage('Image file size must be under 3.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      setSettingsDraft((prev) => (prev ? { ...prev, doctorPhoto: dataUrl } : null));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    setErrorMessage('');

    const parsedSlots = slotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Partial<SiteSettings> & { clinicTimings: ClinicTimingsConfig } = {
      ...settingsDraft,
      clinicTimings: {
        ...settingsDraft.clinicTimings,
        slots: parsedSlots.length > 0 ? parsedSlots : settingsDraft.clinicTimings.slots,
      },
    };

    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Could not save settings.');
      return;
    }
    await loadAllAdminData();
    onPublicDataChanged();
    showNotice('Website & doctor settings saved.');
  };

  const handleToggleWorkingDay = (dayIndex: number) => {
    setSettingsDraft((prev) => {
      if (!prev) return null;
      const current = prev.clinicTimings.workingDays;
      const next = current.includes(dayIndex)
        ? current.filter((d) => d !== dayIndex)
        : [...current, dayIndex].sort((a, b) => a - b);
      return {
        ...prev,
        clinicTimings: { ...prev.clinicTimings, workingDays: next },
      };
    });
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newServiceTitle, description: newServiceDesc }),
    });
    if (res.ok) {
      setNewServiceTitle('');
      setNewServiceDesc('');
      await loadAllAdminData();
      onPublicDataChanged();
      showNotice('Consultation category added.');
    }
  };

  const handleToggleService = async (service: ServiceItem) => {
    await authFetch(`/api/admin/services/${service.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !service.active }),
    });
    await loadAllAdminData();
    onPublicDataChanged();
  };

  const handleDeleteService = async (id: number) => {
    await authFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    await loadAllAdminData();
    onPublicDataChanged();
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newAnnouncementTitle, message: newAnnouncementMsg }),
    });
    if (res.ok) {
      setNewAnnouncementTitle('');
      setNewAnnouncementMsg('');
      await loadAllAdminData();
      onPublicDataChanged();
      showNotice('Announcement published.');
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    await authFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
    await loadAllAdminData();
    onPublicDataChanged();
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: newFaqQ, answer: newFaqA }),
    });
    if (res.ok) {
      setNewFaqQ('');
      setNewFaqA('');
      await loadAllAdminData();
      onPublicDataChanged();
      showNotice('FAQ added.');
    }
  };

  const handleDeleteFaq = async (id: number) => {
    await authFetch(`/api/admin/faqs/${id}`, { method: 'DELETE' });
    await loadAllAdminData();
    onPublicDataChanged();
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: newReviewName,
        consultationType: newReviewType,
        comment: newReviewComment,
        rating: newReviewRating,
      }),
    });
    if (res.ok) {
      setNewReviewName('');
      setNewReviewComment('');
      await loadAllAdminData();
      onPublicDataChanged();
      showNotice('Patient review added.');
    }
  };

  const handleToggleTestimonial = async (item: TestimonialItem) => {
    await authFetch(`/api/admin/testimonials/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !item.published }),
    });
    await loadAllAdminData();
    onPublicDataChanged();
  };

  const handleDeleteTestimonial = async (id: number) => {
    await authFetch(`/api/admin/testimonials/${id}`, { method: 'DELETE' });
    await loadAllAdminData();
    onPublicDataChanged();
  };

  if (!isOpen) return null;

  const filteredAppointments = appointments.filter((a) => {
    if (apptFilter !== 'All' && a.status !== apptFilter) return false;
    if (apptSearch.trim()) {
      const q = apptSearch.toLowerCase();
      return `${a.reference_number} ${a.patient_name} ${a.mobile} ${a.reason} ${a.appointment_date}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  const maxWeeklyCount = Math.max(
    1,
    ...(overview?.charts.weeklyStats.map((d) => d.count) || [1])
  );
  const maxMonthlyCount = Math.max(
    1,
    ...(overview?.charts.monthlyStats.map((d) => d.count) || [1])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="A.Tech Hospital Private Administrator Portal"
    >
      {!token ? (
        /* Private Admin Authentication Gate */
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {authStatus.needsSetup ? 'Claim Admin Access' : 'Clinic Admin Sign-In'}
                  </h2>
                  <p className="text-xs text-slate-500">A.Tech Hospital Private Portal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close admin portal"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {authStatus.loading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Verifying portal status...
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                {authStatus.needsSetup && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs leading-relaxed text-blue-900">
                    First-run setup: create a secure administrator password (minimum 8 characters) to
                    protect patient appointments and clinic management controls.
                  </div>
                )}

                {authError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
                    Administrator Password
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={authStatus.needsSetup ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {authStatus.needsSetup && (
                  <div>
                    <label
                      htmlFor="admin-password-confirm"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Confirm Administrator Password
                    </label>
                    <input
                      id="admin-password-confirm"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : authStatus.needsSetup
                    ? 'Set Password & Enter Dashboard'
                    : 'Sign In to Dashboard'}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        /* Authenticated Admin Workspace */
        <div className="flex h-full w-full flex-col bg-slate-50 lg:flex-row">
          {/* Sidebar */}
          <aside className="flex w-full shrink-0 flex-col justify-between border-b border-slate-200 bg-white lg:w-64 lg:border-r lg:border-b-0">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <p className="font-display text-base font-bold text-slate-900">A.Tech Admin</p>
                  <p className="text-xs text-slate-500">Dr. Akshay Chavan</p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
                {[
                  { id: 'overview' as const, label: 'Overview & Analytics', icon: BarChart3 },
                  { id: 'appointments' as const, label: 'Appointments', icon: Calendar },
                  { id: 'enquiries' as const, label: 'Patient Enquiries', icon: MessageSquare },
                  { id: 'website' as const, label: 'Website Management', icon: Globe },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-50 text-blue-800'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="hidden border-t border-slate-200 p-4 lg:block">
              <button
                type="button"
                onClick={() => setToken('')}
                className="flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                <span>Lock Admin Session</span>
              </button>
            </div>
          </aside>

          {/* Main Admin Viewport */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Top Bar */}
            <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
              <div className="text-sm text-slate-500">
                A.Tech Hospital <span className="mx-1.5">/</span>
                <span className="font-semibold text-slate-900 capitalize">{activeTab}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Back to Website
                </button>
              </div>
            </header>

            <main className="flex-1 overflow-y-auto p-6">
              {statusMessage && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}
              {errorMessage && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* TAB 1: OVERVIEW & ANALYTICS */}
              {activeTab === 'overview' && overview && (
                <div className="space-y-6">
                  {/* Demo Data Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Demonstration Data Preview
                      </p>
                      <p className="text-xs text-slate-500">
                        Only real patient bookings are stored by default. You can optionally load or
                        clear clearly flagged demonstration records to test analytics.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDemoToggle('load')}
                        className="rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-sky-100"
                      >
                        Load Demo Data
                      </button>
                      {overview.metrics.demoAppointmentsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleDemoToggle('clear')}
                          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Clear Demo Data
                        </button>
                      )}
                    </div>
                  </div>

                  {/* KPI Grid */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                    {[
                      { label: 'Total Appointments', value: overview.metrics.totalAppointments, tone: 'text-slate-900' },
                      { label: "Today's Active", value: overview.metrics.todayAppointments, tone: 'text-blue-700' },
                      { label: 'Pending', value: overview.metrics.pendingAppointments, tone: 'text-amber-700' },
                      { label: 'Confirmed', value: overview.metrics.confirmedAppointments, tone: 'text-emerald-700' },
                      { label: 'Cancelled', value: overview.metrics.cancelledAppointments, tone: 'text-red-700' },
                      { label: 'Total Enquiries', value: overview.metrics.totalEnquiries, tone: 'text-cyan-700' },
                    ].map((kpi) => (
                      <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                        <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${kpi.tone}`}>
                          {kpi.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Charts */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        Daily & Weekly Appointment Volume
                      </h3>
                      {overview.charts.weeklyStats.length === 0 ? (
                        <p className="py-12 text-center text-sm text-slate-500">
                          No appointment data recorded yet.
                        </p>
                      ) : (
                        <div className="mt-6 flex h-44 items-end gap-3 border-b border-slate-200 pb-2">
                          {overview.charts.weeklyStats.map((item) => (
                            <div key={item.date} className="flex flex-1 flex-col items-center gap-1.5">
                              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                                {item.count}
                              </span>
                              <div
                                className="w-full max-w-[36px] rounded-t-lg bg-blue-600 transition-all"
                                style={{
                                  height: `${Math.max(12, Math.round((item.count / maxWeeklyCount) * 120))}px`,
                                }}
                              />
                              <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                                {item.date.slice(5)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        Monthly Trends & Consultation Categories
                      </h3>
                      {overview.charts.reasonStats.length === 0 ? (
                        <p className="py-12 text-center text-sm text-slate-500">
                          Consultation trends will appear as appointments arrive.
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {overview.charts.reasonStats.map((row) => (
                            <div key={row.reason}>
                              <div className="flex justify-between text-xs">
                                <span className="truncate pr-3 font-medium text-slate-700">
                                  {row.reason}
                                </span>
                                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                  {row.count}
                                </span>
                              </div>
                              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-cyan-600"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.round((row.count / Math.max(1, overview.metrics.totalAppointments)) * 100)
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {overview.charts.monthlyStats.length > 0 && (
                        <div className="mt-6 border-t border-slate-200 pt-4">
                          <p className="text-xs font-medium text-slate-500">Monthly Totals</p>
                          <div className="mt-2 flex flex-wrap gap-3">
                            {overview.charts.monthlyStats.map((m) => (
                              <div
                                key={m.month}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                              >
                                <span className="font-mono text-slate-600">{m.month}</span>
                                <span className="mx-1.5 text-slate-400">·</span>
                                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                                  {m.count} ({Math.round((m.count / maxMonthlyCount) * 100)}%)
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: APPOINTMENTS */}
              {activeTab === 'appointments' && (
                <div className="space-y-5">
                  <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={apptSearch}
                        onChange={(e) => setApptSearch(e.target.value)}
                        placeholder="Search by reference, patient name, mobile, or category..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-700 focus:bg-white"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                      {['All', 'Pending', 'Confirmed', 'Rescheduled', 'Cancelled'].map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setApptFilter(status)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            apptFilter === status
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {rescheduleTarget && (
                    <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-display text-sm font-semibold text-slate-900">
                          Reschedule {rescheduleTarget.patient_name} ({rescheduleTarget.reference_number})
                        </h4>
                        <button
                          type="button"
                          onClick={() => setRescheduleTarget(null)}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          Cancel Edit
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap items-end gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">New Date</label>
                          <input
                            type="date"
                            value={rescheduleDate}
                            onChange={(e) => setRescheduleDate(e.target.value)}
                            className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">New Slot</label>
                          <select
                            value={rescheduleSlot}
                            onChange={(e) => setRescheduleSlot(e.target.value)}
                            className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs"
                          >
                            {(siteData?.settings.clinicTimings?.slots || []).map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateAppointment(rescheduleTarget.id, {
                              status: 'Rescheduled',
                              appointmentDate: rescheduleDate,
                              timeSlot: rescheduleSlot,
                            })
                          }
                          className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                        >
                          Save Reschedule
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">Patient</th>
                          <th className="px-4 py-3">Consultation</th>
                          <th className="px-4 py-3">Schedule</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredAppointments.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                              No appointments match this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredAppointments.map((appt) => (
                            <tr key={appt.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3.5 align-top">
                                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                                  {appt.reference_number}
                                </span>
                                {appt.is_demo === 1 && (
                                  <p className="mt-1 text-[11px] font-semibold text-amber-700">
                                    Demo Record
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5 align-top">
                                <p className="font-medium text-slate-900">{appt.patient_name}</p>
                                <p className="font-mono text-xs text-slate-500 tabular-nums">
                                  Age {appt.age} {appt.gender ? `· ${appt.gender}` : ''} · {appt.mobile}
                                </p>
                                {appt.email && <p className="text-xs text-slate-500">{appt.email}</p>}
                                {appt.message && (
                                  <p className="mt-1 max-w-xs text-xs text-slate-600">
                                    Note: {appt.message}
                                  </p>
                                )}
                                {appt.patient_request && (
                                  <p className="mt-1 max-w-xs text-xs font-medium text-amber-700">
                                    Patient Request: {appt.patient_request}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5 align-top text-xs text-slate-700">
                                {appt.reason}
                              </td>
                              <td className="px-4 py-3.5 align-top font-mono text-xs text-slate-700 tabular-nums">
                                <p>{appt.appointment_date}</p>
                                <p className="text-slate-500">{appt.time_slot}</p>
                              </td>
                              <td className="px-4 py-3.5 align-top">
                                <span
                                  className={`text-xs font-semibold ${
                                    appt.status === 'Confirmed'
                                      ? 'text-emerald-700'
                                      : appt.status === 'Cancelled'
                                      ? 'text-red-700'
                                      : appt.status === 'Rescheduled'
                                      ? 'text-blue-700'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {appt.status}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right align-top">
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {appt.status !== 'Confirmed' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleUpdateAppointment(appt.id, { status: 'Confirmed' })
                                      }
                                      className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                    >
                                      Confirm
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRescheduleTarget(appt);
                                      setRescheduleDate(appt.appointment_date);
                                      setRescheduleSlot(appt.time_slot);
                                    }}
                                    className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-sky-100"
                                  >
                                    Reschedule
                                  </button>
                                  {appt.status !== 'Cancelled' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleUpdateAppointment(appt.id, { status: 'Cancelled' })
                                      }
                                      className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                                    >
                                      Cancel
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteAppointment(appt.id)}
                                    aria-label="Delete appointment"
                                    className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: PATIENT ENQUIRIES */}
              {activeTab === 'enquiries' && (
                <div className="space-y-4">
                  {enquiries.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                      No patient enquiries received yet.
                    </div>
                  ) : (
                    enquiries.map((enq) => (
                      <div key={enq.id} className="rounded-2xl border border-slate-200 bg-white p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <h4 className="font-display text-base font-semibold text-slate-900">
                                {enq.subject}
                              </h4>
                              {enq.is_demo === 1 && (
                                <span className="text-xs font-semibold text-amber-700">
                                  Demo Record
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {enq.name} · {enq.mobile} {enq.email ? `· ${enq.email}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-semibold ${
                                enq.status === 'Replied'
                                  ? 'text-emerald-700'
                                  : enq.status === 'Archived'
                                  ? 'text-slate-500'
                                  : 'text-blue-700'
                              }`}
                            >
                              {enq.status}
                            </span>
                            {enq.email && (
                              <a
                                href={`mailto:${enq.email}?subject=${encodeURIComponent(`Re: ${enq.subject}`)}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Email
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteEnquiry(enq.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-slate-700">{enq.message}</p>

                        <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                          <input
                            type="text"
                            value={replyDrafts[enq.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                            }
                            placeholder="Write clinic reply or internal resolution note..."
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-700"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveEnquiry(enq.id, 'Replied')}
                            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                          >
                            Save Reply & Mark Replied
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveEnquiry(enq.id, 'Archived')}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Archive
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: WEBSITE MANAGEMENT */}
              {activeTab === 'website' && siteData && settingsDraft && (
                <div className="space-y-8">
                  {/* Doctor Profile & Photograph */}
                  <form
                    onSubmit={handleSaveSettings}
                    className="rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          Doctor Profile, Photograph & Clinic Timings
                        </h3>
                        <p className="text-xs text-slate-500">
                          Upload Dr. Akshay Chavan&apos;s genuine portrait and manage clinic details.
                        </p>
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                      >
                        <Check className="h-4 w-4" />
                        Save Changes
                      </button>
                    </div>

                    <div className="mt-6 grid gap-6 lg:grid-cols-12">
                      {/* Genuine Photo Upload */}
                      <div className="lg:col-span-4">
                        <label className="block text-xs font-semibold text-slate-700">
                          Genuine Doctor Photograph
                        </label>
                        <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                          {settingsDraft.doctorPhoto ? (
                            <img
                              src={settingsDraft.doctorPhoto}
                              alt="Doctor portrait preview"
                              className="h-56 w-full object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-56 flex-col items-center justify-center p-4 text-center text-xs text-slate-500">
                              <Upload className="h-7 w-7 text-slate-300" />
                              <p className="mt-2 font-medium text-slate-700">No photograph uploaded</p>
                              <p className="mt-1">Upload PNG, JPG, or WEBP (max 3.5 MB)</p>
                            </div>
                          )}
                        </div>
                        <div className="mt-3 flex items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            <Upload className="h-3.5 w-3.5" />
                            <span>Choose Photo</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                          </label>
                          {settingsDraft.doctorPhoto && (
                            <button
                              type="button"
                              onClick={() =>
                                setSettingsDraft((prev) =>
                                  prev ? { ...prev, doctorPhoto: '' } : null
                                )
                              }
                              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Text Settings */}
                      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Doctor Name
                          </label>
                          <input
                            type="text"
                            value={settingsDraft.doctorName}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, doctorName: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Qualification & Specialization
                          </label>
                          <div className="mt-1 grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={settingsDraft.qualification}
                              onChange={(e) =>
                                setSettingsDraft({ ...settingsDraft, qualification: e.target.value })
                              }
                              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                            />
                            <input
                              type="text"
                              value={settingsDraft.specialization}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  specialization: e.target.value,
                                })
                              }
                              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Phone</label>
                          <input
                            type="text"
                            value={settingsDraft.phone}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, phone: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Email</label>
                          <input
                            type="email"
                            value={settingsDraft.email}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, email: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700">
                            Clinic Address (shown in Contact & Google Maps)
                          </label>
                          <input
                            type="text"
                            value={settingsDraft.clinicAddress}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, clinicAddress: e.target.value })
                            }
                            placeholder="e.g. Mumbra"
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700">
                            Doctor Profile Introduction
                          </label>
                          <textarea
                            rows={2}
                            value={settingsDraft.doctorBio}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, doctorBio: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700">
                            Patient-Care Philosophy
                          </label>
                          <textarea
                            rows={2}
                            value={settingsDraft.carePhilosophy}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, carePhilosophy: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>

                        {/* Clinic Timings */}
                        <div className="sm:col-span-2 border-t border-slate-200 pt-4">
                          <label className="block text-xs font-semibold text-slate-700">
                            Working Days & Appointment Time Slots
                          </label>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, idx) => {
                              const active = settingsDraft.clinicTimings.workingDays.includes(idx);
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => handleToggleWorkingDay(idx)}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                                    active
                                      ? 'bg-blue-700 text-white'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                          <input
                            type="text"
                            value={settingsDraft.clinicTimings.displayHours}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                clinicTimings: {
                                  ...settingsDraft.clinicTimings,
                                  displayHours: e.target.value,
                                },
                              })
                            }
                            className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                            placeholder="Display hours text"
                          />
                          <input
                            type="text"
                            value={slotsText}
                            onChange={(e) => setSlotsText(e.target.value)}
                            className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                            placeholder="Comma-separated slots e.g. 10:00 AM, 10:30 AM"
                          />
                        </div>
                      </div>
                    </div>
                  </form>

                  {/* Dermatology Services Manager */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      Dermatology Consultation Categories
                    </h3>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {siteData.services.map((srv) => (
                        <div
                          key={srv.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{srv.title}</p>
                            <p className="mt-1 text-xs text-slate-600">{srv.description}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleService(srv)}
                              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                                srv.active
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {srv.active ? 'Active' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteService(srv.id)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddService} className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        required
                        value={newServiceTitle}
                        onChange={(e) => setNewServiceTitle(e.target.value)}
                        placeholder="New consultation category title"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:w-64"
                      />
                      <input
                        type="text"
                        required
                        value={newServiceDesc}
                        onChange={(e) => setNewServiceDesc(e.target.value)}
                        placeholder="Short consultation description"
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Service
                      </button>
                    </form>
                  </div>

                  {/* Announcements & FAQs */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        Website Announcements
                      </h3>
                      <div className="mt-3 space-y-2">
                        {siteData.announcements.length === 0 ? (
                          <p className="text-xs text-slate-500">No active announcements.</p>
                        ) : (
                          siteData.announcements.map((ann) => (
                            <div
                              key={ann.id}
                              className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-slate-900">{ann.title}</p>
                                <p className="mt-0.5 text-slate-600">{ann.message}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleDeleteAnnouncement(ann.id)}
                                className="rounded p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                      <form onSubmit={handleAddAnnouncement} className="mt-4 space-y-2">
                        <input
                          type="text"
                          required
                          value={newAnnouncementTitle}
                          onChange={(e) => setNewAnnouncementTitle(e.target.value)}
                          placeholder="Announcement title"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={newAnnouncementMsg}
                          onChange={(e) => setNewAnnouncementMsg(e.target.value)}
                          placeholder="Announcement message shown at top of site"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                        >
                          Publish Announcement
                        </button>
                      </form>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        Clinic FAQs
                      </h3>
                      <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                        {siteData.faqs.map((faq) => (
                          <div
                            key={faq.id}
                            className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-slate-900">{faq.question}</p>
                              <p className="mt-0.5 text-slate-600">{faq.answer}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteFaq(faq.id)}
                              className="rounded p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <form onSubmit={handleAddFaq} className="mt-4 space-y-2">
                        <input
                          type="text"
                          required
                          value={newFaqQ}
                          onChange={(e) => setNewFaqQ(e.target.value)}
                          placeholder="FAQ question"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={newFaqA}
                          onChange={(e) => setNewFaqA(e.target.value)}
                          placeholder="FAQ answer"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                        >
                          Add FAQ
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Genuine Patient Testimonials Manager */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-700" />
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        Genuine Patient Reviews & Feedback
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Only authentic patient reviews added and published here appear on the website.
                    </p>

                    <div className="mt-4 space-y-2">
                      {siteData.testimonials.length === 0 ? (
                        <p className="text-xs text-slate-500">No genuine patient reviews added yet.</p>
                      ) : (
                        siteData.testimonials.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-900">{t.patient_name}</span>
                                <span className="text-slate-400">·</span>
                                <span className="text-slate-600">{t.consultation_type}</span>
                                <span className="text-slate-400">·</span>
                                <span className="inline-flex items-center gap-0.5 text-amber-600">
                                  <Star className="h-3 w-3 fill-current" />
                                  {t.rating}/5
                                </span>
                              </div>
                              <p className="mt-1 text-slate-700">{t.comment}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleToggleTestimonial(t)}
                                className={`rounded-lg px-2.5 py-1 font-medium ${
                                  t.published
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {t.published ? 'Published' : 'Hidden'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteTestimonial(t.id)}
                                className="rounded p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form onSubmit={handleAddTestimonial} className="mt-4 grid gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        required
                        value={newReviewName}
                        onChange={(e) => setNewReviewName(e.target.value)}
                        placeholder="Patient full name"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={newReviewType}
                        onChange={(e) => setNewReviewType(e.target.value)}
                        placeholder="Consultation category"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />
                      <select
                        value={newReviewRating}
                        onChange={(e) => setNewReviewRating(Number(e.target.value))}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} Stars
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                      >
                        Add Genuine Review
                      </button>
                      <textarea
                        rows={2}
                        required
                        value={newReviewComment}
                        onChange={(e) => setNewReviewComment(e.target.value)}
                        placeholder="Genuine patient feedback comment..."
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-4"
                      />
                    </form>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
};
