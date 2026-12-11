import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ClinicTimingsConfig, ServiceItem } from '../types/hospital.ts';

interface AppointmentSectionProps {
  services: ServiceItem[];
  timings: ClinicTimingsConfig;
  doctorName: string;
  selectedReason: string;
  onSelectReason: (reason: string) => void;
  onOpenPrivacy: () => void;
}

interface ConfirmedBooking {
  referenceNumber: string;
  patientName: string;
  reason: string;
  appointmentDate: string;
  timeSlot: string;
  status: string;
}

interface LookupBooking {
  referenceNumber: string;
  patientName: string;
  reason: string;
  appointmentDate: string;
  timeSlot: string;
  status: 'Pending' | 'Confirmed' | 'Rescheduled' | 'Cancelled';
  patientRequest: string;
  updatedAt: string;
}

function toIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const AppointmentSection: React.FC<AppointmentSectionProps> = ({
  services,
  timings,
  doctorName,
  selectedReason,
  onSelectReason,
  onOpenPrivacy,
}) => {
  const [activeTab, setActiveTab] = useState<'book' | 'manage'>('book');

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const initialWorkingDate = useMemo(() => {
    const cursor = new Date(today);
    for (let i = 0; i < 14; i++) {
      if (timings.workingDays.includes(cursor.getDay())) {
        return toIsoDate(cursor);
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return toIsoDate(today);
  }, [today, timings.workingDays]);

  const [calendarMonth, setCalendarMonth] = useState(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));

  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(initialWorkingDate);
  const [timeSlot, setTimeSlot] = useState('');
  const [message, setMessage] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [slotsLoading, setSlotsLoading] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<string[]>(timings.slots);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [isWorkingDay, setIsWorkingDay] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBooking | null>(null);

  // Manage / Lookup state
  const [lookupRef, setLookupRef] = useState('');
  const [lookupMobile, setLookupMobile] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<LookupBooking | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [changeMessage, setChangeMessage] = useState('');
  const [changeSubmitting, setChangeSubmitting] = useState(false);

  const loadSlots = useCallback(async (dateStr: string) => {
    if (!dateStr) return;
    setSlotsLoading(true);
    try {
      const res = await fetch(`/api/appointments/slots?date=${encodeURIComponent(dateStr)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          isWorkingDay: boolean;
          slots: string[];
          bookedSlots: string[];
        };
        setIsWorkingDay(data.isWorkingDay);
        setAvailableSlots(data.slots);
        setBookedSlots(data.bookedSlots);
        setTimeSlot((prev) => (data.bookedSlots.includes(prev) ? '' : prev));
      }
    } catch {
      // ignore transient error; user can retry
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSlots(appointmentDate);
  }, [appointmentDate, loadSlots]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(calendarMonth.year, calendarMonth.month, 1);
    const startWeekday = firstDayOfMonth.getDay();
    const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; day: number; disabled: boolean } | null> = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }
    const todayIso = toIsoDate(today);
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(calendarMonth.year, calendarMonth.month, day);
      const dateStr = toIsoDate(d);
      const isPast = dateStr < todayIso;
      const isClosed = !timings.workingDays.includes(d.getDay());
      cells.push({ dateStr, day, disabled: isPast || isClosed });
    }
    return cells;
  }, [calendarMonth, today, timings.workingDays]);

  const monthLabel = useMemo(() => {
    return new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [calendarMonth]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!timeSlot) {
      setFormError('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName,
          age: Number(age),
          gender,
          mobile,
          email,
          reason: selectedReason,
          appointmentDate,
          timeSlot,
          message,
          consentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not confirm appointment. Please verify your details.');
        await loadSlots(appointmentDate);
        return;
      }

      setConfirmedBooking(data.appointment as ConfirmedBooking);
      setLookupRef(data.appointment.referenceNumber);
      setLookupMobile(mobile);
      await loadSlots(appointmentDate);
    } catch {
      setFormError('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetBookingForm = () => {
    setConfirmedBooking(null);
    setPatientName('');
    setAge('');
    setGender('');
    setMobile('');
    setEmail('');
    setTimeSlot('');
    setMessage('');
    setConsentAccepted(false);
    setFormError('');
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setChangeMessage('');
    setLookupLoading(true);
    try {
      const res = await fetch('/api/appointments/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referenceNumber: lookupRef, mobile: lookupMobile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLookupResult(null);
        setLookupError(data.error || 'Booking not found.');
        return;
      }
      setLookupResult(data.appointment as LookupBooking);
    } catch {
      setLookupError('Unable to check booking right now.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleChangeRequest = async (requestType: 'cancel' | 'reschedule') => {
    if (!lookupResult) return;
    setChangeSubmitting(true);
    setLookupError('');
    setChangeMessage('');
    try {
      const res = await fetch('/api/appointments/request-change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceNumber: lookupResult.referenceNumber,
          mobile: lookupMobile,
          requestType,
          note: changeNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'Unable to process request.');
        return;
      }
      setLookupResult((prev) =>
        prev
          ? {
              ...prev,
              status: data.status,
              patientRequest: data.patientRequest,
            }
          : null
      );
      setChangeMessage(data.message);
      setChangeNote('');
      await loadSlots(appointmentDate);
    } catch {
      setLookupError('Network error while submitting request.');
    } finally {
      setChangeSubmitting(false);
    }
  };

  return (
    <section id="booking" className="scroll-mt-24 bg-white py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-700">
              Online Appointment Scheduling
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Book your dermatology consultation
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Schedule directly with {doctorName} with zero account registration required. Real-time
              slot availability prevents double bookings.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Appointment options"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'book'}
              onClick={() => setActiveTab('book')}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'book'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Book Appointment
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'manage'}
              onClick={() => setActiveTab('manage')}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'manage'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Manage Booking
            </button>
          </div>
        </div>

        {activeTab === 'book' ? (
          confirmedBooking ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="mt-10 rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50/80 via-white to-cyan-50/60 p-8 shadow-sm sm:p-10"
            >
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-white">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-blue-700">
                      Appointment Request Submitted
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold text-slate-900">
                      Thank you, {confirmedBooking.patientName}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Your slot with {doctorName} has been reserved and is currently{' '}
                      <span className="font-semibold text-slate-900">
                        {confirmedBooking.status}
                      </span>{' '}
                      clinic confirmation.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-sky-200 bg-white px-5 py-4">
                  <p className="text-xs text-slate-500">Appointment Reference Number</p>
                  <p className="mt-1 font-mono text-xl font-semibold tracking-tight text-blue-700 tabular-nums">
                    {confirmedBooking.referenceNumber}
                  </p>
                </div>
              </div>

              <div className="mt-8 grid gap-4 border-t border-slate-200/80 pt-6 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Date</p>
                  <p className="mt-1 font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {confirmedBooking.appointmentDate}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Time Slot</p>
                  <p className="mt-1 font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {confirmedBooking.timeSlot}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Consultation Category</p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {confirmedBooking.reason}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Booking Status</p>
                  <p className="mt-1 text-sm font-semibold text-amber-700">
                    {confirmedBooking.status}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('manage')}
                  className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800"
                >
                  View or Manage Booking
                </button>
                <button
                  type="button"
                  onClick={resetBookingForm}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Book Another Appointment
                </button>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleBookSubmit} className="mt-10 grid gap-8 lg:grid-cols-12">
              {/* Left Column: Interactive Calendar & Live Time Slots */}
              <div className="space-y-6 lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-blue-700" />
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        1. Preferred Date
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous month"
                        onClick={() =>
                          setCalendarMonth((prev) =>
                            prev.month === 0
                              ? { year: prev.year - 1, month: 11 }
                              : { year: prev.year, month: prev.month - 1 }
                          )
                        }
                        className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="min-w-[120px] text-center text-sm font-medium text-slate-800">
                        {monthLabel}
                      </span>
                      <button
                        type="button"
                        aria-label="Next month"
                        onClick={() =>
                          setCalendarMonth((prev) =>
                            prev.month === 11
                              ? { year: prev.year + 1, month: 0 }
                              : { year: prev.year, month: prev.month + 1 }
                          )
                        }
                        className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 grid grid-cols-7 gap-1">
                    {calendarDays.map((cell, idx) =>
                      cell ? (
                        <button
                          key={cell.dateStr}
                          type="button"
                          disabled={cell.disabled}
                          onClick={() => setAppointmentDate(cell.dateStr)}
                          className={`h-10 rounded-lg font-mono text-xs transition-colors tabular-nums ${
                            cell.disabled
                              ? 'cursor-not-allowed text-slate-300'
                              : appointmentDate === cell.dateStr
                              ? 'bg-blue-700 font-semibold text-white'
                              : 'bg-white text-slate-700 hover:bg-sky-50 hover:text-blue-700'
                          }`}
                        >
                          {cell.day}
                        </button>
                      ) : (
                        <div key={`empty-${idx}`} />
                      )
                    )}
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{timings.displayHours}</p>
                </div>

                {/* Available Time Slots */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-700" />
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        2. Available Time Slot
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {appointmentDate}
                    </span>
                  </div>

                  {slotsLoading ? (
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className="h-10 animate-pulse rounded-lg bg-slate-200" />
                      ))}
                    </div>
                  ) : !isWorkingDay ? (
                    <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                      The clinic is closed on this date. Please pick another working day from the
                      calendar.
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {availableSlots.map((slot) => {
                        const isBooked = bookedSlots.includes(slot);
                        const isSelected = timeSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={isBooked}
                            onClick={() => setTimeSlot(slot)}
                            className={`rounded-xl border px-3 py-2.5 font-mono text-xs font-medium transition-colors tabular-nums ${
                              isBooked
                                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                                : isSelected
                                ? 'border-blue-700 bg-blue-700 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Patient Information Form */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  3. Patient Details
                </h3>

                {formError && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="patient-name" className="block text-sm font-medium text-slate-700">
                      Patient Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Enter patient's full name"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label htmlFor="patient-age" className="block text-sm font-medium text-slate-700">
                      Age <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="patient-age"
                      type="number"
                      min={1}
                      max={120}
                      required
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 28"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label htmlFor="patient-gender" className="block text-sm font-medium text-slate-700">
                      Gender (optional)
                    </label>
                    <select
                      id="patient-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">Prefer not to specify</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="patient-mobile" className="block text-sm font-medium text-slate-700">
                      Mobile Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="patient-mobile"
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label htmlFor="patient-email" className="block text-sm font-medium text-slate-700">
                      Email Address (optional)
                    </label>
                    <input
                      id="patient-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="appointment-reason" className="block text-sm font-medium text-slate-700">
                      Reason for Appointment <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="appointment-reason"
                      required
                      value={selectedReason}
                      onChange={(e) => onSelectReason(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                      <option value="Other Skin / Hair Concern">Other Skin / Hair Concern</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="patient-message" className="block text-sm font-medium text-slate-700">
                      Additional Message (optional)
                    </label>
                    <textarea
                      id="patient-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Briefly describe your skin or hair concern or preferred notes..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(e) => setConsentAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span>
                        I consent to {doctorName} and A.Tech Hospital using these details to
                        coordinate my appointment in accordance with the{' '}
                        <button
                          type="button"
                          onClick={onOpenPrivacy}
                          className="font-medium text-blue-700 underline hover:text-blue-800"
                        >
                          Privacy Policy
                        </button>
                        .
                      </span>
                    </label>
                  </div>
                </div>

                <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck className="h-4 w-4 text-cyan-600" />
                    <span>No patient login required · Instant reference number</span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="whitespace-nowrap rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'Confirming Slot...' : 'Confirm Appointment Request'}
                  </button>
                </div>
              </div>
            </form>
          )
        ) : (
          /* Manage / Lookup Tab */
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleLookupSubmit}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 lg:col-span-5"
            >
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Check or Update Existing Booking
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Enter your Appointment Reference Number and the mobile number used during booking.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="lookup-ref" className="block text-sm font-medium text-slate-700">
                    Reference Number
                  </label>
                  <input
                    id="lookup-ref"
                    type="text"
                    required
                    value={lookupRef}
                    onChange={(e) => setLookupRef(e.target.value)}
                    placeholder="e.g. AT-2026-4812A"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label htmlFor="lookup-mobile" className="block text-sm font-medium text-slate-700">
                    Mobile Number
                  </label>
                  <input
                    id="lookup-mobile"
                    type="tel"
                    required
                    value={lookupMobile}
                    onChange={(e) => setLookupMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                >
                  <Search className="h-4 w-4" />
                  {lookupLoading ? 'Checking...' : 'Check Booking Status'}
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
              {lookupError && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{lookupError}</span>
                </div>
              )}
              {changeMessage && (
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{changeMessage}</span>
                </div>
              )}

              {lookupResult ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                        {lookupResult.referenceNumber}
                      </p>
                      <h4 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                        {lookupResult.patientName}
                      </h4>
                    </div>
                    <span
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        lookupResult.status === 'Confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : lookupResult.status === 'Cancelled'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      Status: {lookupResult.status}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">Appointment Date</p>
                      <p className="mt-1 font-mono text-sm font-medium text-slate-900 tabular-nums">
                        {lookupResult.appointmentDate}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Time Slot</p>
                      <p className="mt-1 font-mono text-sm font-medium text-slate-900 tabular-nums">
                        {lookupResult.timeSlot}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Consultation</p>
                      <p className="mt-1 text-sm font-medium text-slate-900">{lookupResult.reason}</p>
                    </div>
                  </div>

                  {lookupResult.patientRequest && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                      <span className="font-semibold">Latest Note:</span> {lookupResult.patientRequest}
                    </div>
                  )}

                  {lookupResult.status !== 'Cancelled' && (
                    <div className="mt-6 border-t border-slate-200 pt-5">
                      <label htmlFor="change-note" className="block text-sm font-medium text-slate-700">
                        Reschedule preference or cancellation note
                      </label>
                      <input
                        id="change-note"
                        type="text"
                        value={changeNote}
                        onChange={(e) => setChangeNote(e.target.value)}
                        placeholder="e.g. Prefer next Saturday 11:00 AM slot"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700"
                      />

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={changeSubmitting}
                          onClick={() => handleChangeRequest('reschedule')}
                          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-sky-50 px-4 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-sky-100 disabled:opacity-60"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Request Reschedule
                        </button>
                        <button
                          type="button"
                          disabled={changeSubmitting}
                          onClick={() => handleChangeRequest('cancel')}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                        >
                          <XCircle className="h-4 w-4" />
                          Cancel Appointment
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center text-slate-500">
                  <Calendar className="h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Your booking details will appear here
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    Enter your Reference Number and Mobile Number on the left to view live confirmation
                    status or request changes.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
