import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  generateAssistantSpeech,
  generateHealthAssistantReply,
  transcribePatientAudio,
  type ChatHistoryTurn,
} from './server/ai.ts';
import {
  getAdminAuthStatus,
  hashPassword,
  requireAdminAuth,
  signAdminToken,
  verifyAdminCredentials,
} from './server/auth.ts';
import {
  db,
  getAllSiteSettings,
  initDatabase,
  setSiteSetting,
  type ClinicTimingsConfig,
} from './server/db.ts';

initDatabase();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

// Helpers
function sanitizeText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function normalizePhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[^\d+]/g, '').slice(0, 16);
}

function isValidEmail(email: string): boolean {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

function generateReferenceNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  const tag = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `AT-${year}-${suffix}${tag}`;
}

function getClinicTimings(): ClinicTimingsConfig {
  const settings = getAllSiteSettings();
  try {
    const parsed = JSON.parse(settings.clinicTimings || '{}') as ClinicTimingsConfig;
    if (Array.isArray(parsed.slots) && Array.isArray(parsed.workingDays)) {
      return parsed;
    }
  } catch {
    // fallback below
  }
  return {
    workingDays: [1, 2, 3, 4, 5, 6],
    slots: [
      '10:00 AM',
      '10:30 AM',
      '11:00 AM',
      '11:30 AM',
      '12:00 PM',
      '12:30 PM',
      '05:00 PM',
      '05:30 PM',
      '06:00 PM',
      '06:30 PM',
      '07:00 PM',
      '07:30 PM',
    ],
    displayHours: 'Mon – Sat · 10:00 AM – 01:00 PM & 05:00 PM – 08:00 PM',
  };
}

function csvSafeCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

// ---------- PUBLIC ROUTES ----------

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'atech-hospital' });
});

app.get('/api/public/config', (_req, res) => {
  const settings = getAllSiteSettings();
  const services = db
    .prepare('SELECT id, slug, title, description, illustration_key, sort_order FROM services WHERE active = 1 ORDER BY sort_order ASC, id ASC')
    .all();
  const faqs = db
    .prepare('SELECT id, question, answer, sort_order FROM faqs ORDER BY sort_order ASC, id ASC')
    .all();
  const announcements = db
    .prepare('SELECT id, title, message, created_at FROM announcements WHERE active = 1 ORDER BY id DESC')
    .all();
  const testimonials = db
    .prepare('SELECT id, patient_name, consultation_type, comment, rating, created_at FROM testimonials WHERE published = 1 ORDER BY id DESC')
    .all();

  res.json({
    settings: {
      hospitalName: settings.hospitalName || 'A.Tech Hospital',
      doctorName: settings.doctorName || 'Dr. Akshay Chavan',
      qualification: settings.qualification || 'MBBS',
      specialization: settings.specialization || 'Dermatologist',
      phone: settings.phone || '8591326244',
      email: settings.email || 'ac2810810@gmail.com',
      doctorBio: settings.doctorBio || '',
      carePhilosophy: settings.carePhilosophy || '',
      clinicAddress: settings.clinicAddress || '',
      clinicTimings: getClinicTimings(),
      doctorPhoto: settings.doctorPhoto || '',
    },
    services,
    faqs,
    announcements,
    testimonials,
  });
});

app.get('/api/appointments/slots', (req, res) => {
  const date = sanitizeText(req.query.date, 20);
  if (!isValidDateString(date)) {
    res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
    return;
  }

  const timings = getClinicTimings();
  const dayOfWeek = new Date(`${date}T00:00:00`).getDay();
  const isWorkingDay = timings.workingDays.includes(dayOfWeek);

  const bookedRows = db
    .prepare(
      "SELECT time_slot FROM appointments WHERE appointment_date = ? AND status != 'Cancelled'"
    )
    .all(date) as Array<{ time_slot: string }>;
  const bookedSlots = bookedRows.map((r) => r.time_slot);

  res.json({
    date,
    isWorkingDay,
    slots: timings.slots,
    bookedSlots,
  });
});

app.post('/api/appointments', (req, res) => {
  const body = req.body ?? {};
  const patientName = sanitizeText(body.patientName, 120);
  const age = Number(body.age);
  const gender = sanitizeText(body.gender, 30);
  const mobile = normalizePhone(body.mobile);
  const email = sanitizeText(body.email, 160);
  const reason = sanitizeText(body.reason, 160);
  const appointmentDate = sanitizeText(body.appointmentDate, 20);
  const timeSlot = sanitizeText(body.timeSlot, 30);
  const message = sanitizeText(body.message, 800);
  const consentAccepted = Boolean(body.consentAccepted);

  if (!patientName || patientName.length < 2) {
    res.status(400).json({ error: 'Please enter the patient full name.' });
    return;
  }
  if (!Number.isInteger(age) || age < 1 || age > 120) {
    res.status(400).json({ error: 'Please enter a valid age between 1 and 120.' });
    return;
  }
  if (mobile.replace(/\D/g, '').length < 10) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!reason) {
    res.status(400).json({ error: 'Please select a reason for the appointment.' });
    return;
  }
  if (!isValidDateString(appointmentDate)) {
    res.status(400).json({ error: 'Please select a valid appointment date.' });
    return;
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (appointmentDate < todayStr) {
    res.status(400).json({ error: 'Appointment date cannot be in the past.' });
    return;
  }

  const timings = getClinicTimings();
  const dayOfWeek = new Date(`${appointmentDate}T00:00:00`).getDay();
  if (!timings.workingDays.includes(dayOfWeek)) {
    res.status(400).json({ error: 'The clinic is closed on the selected day.' });
    return;
  }
  if (!timings.slots.includes(timeSlot)) {
    res.status(400).json({ error: 'Please select a valid clinic time slot.' });
    return;
  }
  if (!consentAccepted) {
    res.status(400).json({ error: 'Please accept the privacy and medical consultation notice.' });
    return;
  }

  const now = new Date().toISOString();
  const referenceNumber = generateReferenceNumber();

  try {
    const insert = db.prepare(`
      INSERT INTO appointments (
        reference_number, patient_name, age, gender, mobile, email,
        reason, appointment_date, time_slot, message, status,
        patient_request, is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', '', 0, ?, ?)
    `);

    const info = insert.run(
      referenceNumber,
      patientName,
      age,
      gender,
      mobile,
      email,
      reason,
      appointmentDate,
      timeSlot,
      message,
      now,
      now
    );

    res.status(201).json({
      appointment: {
        id: info.lastInsertRowid,
        referenceNumber,
        patientName,
        reason,
        appointmentDate,
        timeSlot,
        status: 'Pending',
        createdAt: now,
      },
    });
  } catch (err: unknown) {
    const sqliteErr = err as { code?: string };
    if (sqliteErr.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({
        error: 'This time slot has just been booked. Please select another available slot.',
      });
      return;
    }
    res.status(500).json({ error: 'Unable to save appointment right now.' });
  }
});

app.post('/api/appointments/lookup', (req, res) => {
  const referenceNumber = sanitizeText(req.body?.referenceNumber, 40).toUpperCase();
  const mobile = normalizePhone(req.body?.mobile).replace(/\D/g, '');

  if (!referenceNumber || mobile.length < 10) {
    res.status(400).json({ error: 'Enter both your Reference Number and Mobile Number.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT reference_number, patient_name, reason, appointment_date, time_slot, status, patient_request, updated_at
       FROM appointments
       WHERE UPPER(reference_number) = ?`
    )
    .get(referenceNumber) as
    | {
        reference_number: string;
        patient_name: string;
        reason: string;
        appointment_date: string;
        time_slot: string;
        status: string;
        patient_request: string;
        updated_at: string;
      }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'No appointment found matching that reference and mobile number.' });
    return;
  }

  const fullRow = db
    .prepare('SELECT mobile FROM appointments WHERE UPPER(reference_number) = ?')
    .get(referenceNumber) as { mobile: string };
  const storedDigits = fullRow.mobile.replace(/\D/g, '');
  if (storedDigits.slice(-10) !== mobile.slice(-10)) {
    res.status(404).json({ error: 'No appointment found matching that reference and mobile number.' });
    return;
  }

  res.json({
    appointment: {
      referenceNumber: row.reference_number,
      patientName: row.patient_name,
      reason: row.reason,
      appointmentDate: row.appointment_date,
      timeSlot: row.time_slot,
      status: row.status,
      patientRequest: row.patient_request,
      updatedAt: row.updated_at,
    },
  });
});

app.post('/api/appointments/request-change', (req, res) => {
  const referenceNumber = sanitizeText(req.body?.referenceNumber, 40).toUpperCase();
  const mobile = normalizePhone(req.body?.mobile).replace(/\D/g, '');
  const requestType = sanitizeText(req.body?.requestType, 30); // 'cancel' | 'reschedule'
  const note = sanitizeText(req.body?.note, 400);

  if (!referenceNumber || mobile.length < 10 || !['cancel', 'reschedule'].includes(requestType)) {
    res.status(400).json({ error: 'Invalid cancellation or reschedule request details.' });
    return;
  }

  const existing = db
    .prepare('SELECT id, mobile, status FROM appointments WHERE UPPER(reference_number) = ?')
    .get(referenceNumber) as { id: number; mobile: string; status: string } | undefined;

  if (!existing || existing.mobile.replace(/\D/g, '').slice(-10) !== mobile.slice(-10)) {
    res.status(404).json({ error: 'Appointment not found for that reference and mobile number.' });
    return;
  }

  if (existing.status === 'Cancelled') {
    res.status(400).json({ error: 'This appointment has already been cancelled.' });
    return;
  }

  const now = new Date().toISOString();
  if (requestType === 'cancel') {
    const requestSummary = `Patient cancelled online${note ? `: ${note}` : ''}`;
    db.prepare(
      "UPDATE appointments SET status = 'Cancelled', patient_request = ?, updated_at = ? WHERE id = ?"
    ).run(requestSummary, now, existing.id);
    res.json({
      status: 'Cancelled',
      patientRequest: requestSummary,
      message: 'Your appointment has been cancelled and the slot is now released.',
    });
    return;
  }

  const requestSummary = `Reschedule requested${note ? `: ${note}` : ''}`;
  db.prepare('UPDATE appointments SET patient_request = ?, updated_at = ? WHERE id = ?').run(
    requestSummary,
    now,
    existing.id
  );
  res.json({
    status: existing.status,
    patientRequest: requestSummary,
    message: 'Your rescheduling request has been sent to A.Tech Hospital.',
  });
});

app.post('/api/enquiries', (req, res) => {
  const name = sanitizeText(req.body?.name, 120);
  const mobile = normalizePhone(req.body?.mobile);
  const email = sanitizeText(req.body?.email, 160);
  const subject = sanitizeText(req.body?.subject, 160);
  const message = sanitizeText(req.body?.message, 1200);
  const consentAccepted = Boolean(req.body?.consentAccepted);

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (mobile.replace(/\D/g, '').length < 10) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!subject || !message) {
    res.status(400).json({ error: 'Please enter both a subject and your message.' });
    return;
  }
  if (!consentAccepted) {
    res.status(400).json({ error: 'Please confirm the privacy consent notice.' });
    return;
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO enquiries (name, mobile, email, subject, message, status, admin_reply, is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'New', '', 0, ?, ?)`
    )
    .run(name, mobile, email, subject, message, now, now);

  res.status(201).json({
    id: info.lastInsertRowid,
    message: 'Your enquiry has been sent to A.Tech Hospital.',
  });
});

// ---------- AI ASSISTANT ROUTES ----------

app.post('/api/ai/chat', async (req, res) => {
  const message = sanitizeText(req.body?.message, 1500);
  const language: 'en' | 'hi' = req.body?.language === 'hi' ? 'hi' : 'en';
  const rawHistory: unknown[] = Array.isArray(req.body?.history) ? req.body.history : [];

  if (!message) {
    res.status(400).json({ error: 'Please enter a message for the AI Health Assistant.' });
    return;
  }

  const history: ChatHistoryTurn[] = rawHistory
    .filter(
      (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as { role?: string }).role === 'user' ||
          (item as { role?: string }).role === 'assistant') &&
        typeof (item as { text?: unknown }).text === 'string'
    )
    .map((item: { role: 'user' | 'assistant'; text: string }) => ({
      role: item.role,
      text: item.text.slice(0, 1500),
    }));

  try {
    const reply = await generateHealthAssistantReply({ message, history, language });
    res.json({ reply });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Unable to reach AI assistant right now.';
    res.status(502).json({ error: errMsg });
  }
});

app.post('/api/ai/tts', async (req, res) => {
  const text = sanitizeText(req.body?.text, 1200);
  const language: 'en' | 'hi' = req.body?.language === 'hi' ? 'hi' : 'en';

  if (!text) {
    res.status(400).json({ error: 'Text is required for voice playback.' });
    return;
  }

  try {
    const audioBase64 = await generateAssistantSpeech({ text, language });
    res.json({ audioBase64, mimeType: 'audio/wav' });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Speech synthesis unavailable.';
    res.status(502).json({ error: errMsg });
  }
});

app.post('/api/ai/transcribe', async (req, res) => {
  const base64Audio = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
  const mimeType = sanitizeText(req.body?.mimeType, 50) || 'audio/webm';
  const language: 'en' | 'hi' = req.body?.language === 'hi' ? 'hi' : 'en';

  if (!base64Audio || base64Audio.length > 5_000_000) {
    res.status(400).json({ error: 'Invalid or oversized audio recording.' });
    return;
  }

  const allowedMimes = ['audio/webm', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/mpeg'];
  const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
  if (!allowedMimes.includes(cleanMime)) {
    res.status(400).json({ error: 'Unsupported audio format.' });
    return;
  }

  try {
    const transcript = await transcribePatientAudio({
      base64Audio,
      mimeType: cleanMime,
      language,
    });
    res.json({ transcript });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Audio transcription unavailable.';
    res.status(502).json({ error: errMsg });
  }
});

// ---------- ADMIN AUTH ROUTES ----------

app.get('/api/admin/auth/status', (_req, res) => {
  res.json(getAdminAuthStatus());
});

app.post('/api/admin/auth/setup', (req, res) => {
  const status = getAdminAuthStatus();
  if (!status.needsSetup) {
    res.status(403).json({ error: 'Administrator password is already configured.' });
    return;
  }

  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Administrator password must be between 8 and 128 characters.' });
    return;
  }

  const hash = hashPassword(password);
  const now = new Date().toISOString();

  try {
    db.prepare('INSERT INTO admin_credentials (id, password_hash, created_at) VALUES (1, ?, ?)').run(
      hash,
      now
    );
    const token = signAdminToken();
    res.status(201).json({ token });
  } catch {
    res.status(403).json({ error: 'Administrator account has already been claimed.' });
  }
});

app.post('/api/admin/auth/login', (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!verifyAdminCredentials(password)) {
    res.status(401).json({ error: 'Incorrect administrator password.' });
    return;
  }
  const token = signAdminToken();
  res.json({ token });
});

// ---------- PROTECTED ADMIN ROUTES ----------

app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  const totalAppointments = (
    db.prepare('SELECT COUNT(*) as count FROM appointments').get() as { count: number }
  ).count;
  const todayAppointments = (
    db
      .prepare("SELECT COUNT(*) as count FROM appointments WHERE appointment_date = ? AND status != 'Cancelled'")
      .get(today) as { count: number }
  ).count;
  const pendingAppointments = (
    db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'Pending'").get() as {
      count: number;
    }
  ).count;
  const confirmedAppointments = (
    db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'Confirmed'").get() as {
      count: number;
    }
  ).count;
  const rescheduledAppointments = (
    db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'Rescheduled'").get() as {
      count: number;
    }
  ).count;
  const cancelledAppointments = (
    db.prepare("SELECT COUNT(*) as count FROM appointments WHERE status = 'Cancelled'").get() as {
      count: number;
    }
  ).count;
  const totalEnquiries = (
    db.prepare('SELECT COUNT(*) as count FROM enquiries').get() as { count: number }
  ).count;
  const openEnquiries = (
    db.prepare("SELECT COUNT(*) as count FROM enquiries WHERE status = 'New'").get() as {
      count: number;
    }
  ).count;
  const demoAppointmentsCount = (
    db.prepare('SELECT COUNT(*) as count FROM appointments WHERE is_demo = 1').get() as {
      count: number;
    }
  ).count;

  const weeklyStats = db
    .prepare(
      `SELECT appointment_date as date, COUNT(*) as count
       FROM appointments
       GROUP BY appointment_date
       ORDER BY appointment_date ASC
       LIMIT 14`
    )
    .all();

  const monthlyStats = db
    .prepare(
      `SELECT substr(appointment_date, 1, 7) as month, COUNT(*) as count
       FROM appointments
       GROUP BY substr(appointment_date, 1, 7)
       ORDER BY month ASC
       LIMIT 12`
    )
    .all();

  const reasonStats = db
    .prepare(
      `SELECT reason, COUNT(*) as count
       FROM appointments
       GROUP BY reason
       ORDER BY count DESC
       LIMIT 8`
    )
    .all();

  res.json({
    metrics: {
      totalAppointments,
      todayAppointments,
      pendingAppointments,
      confirmedAppointments,
      rescheduledAppointments,
      cancelledAppointments,
      totalEnquiries,
      openEnquiries,
      demoAppointmentsCount,
    },
    charts: {
      weeklyStats,
      monthlyStats,
      reasonStats,
    },
  });
});

app.get('/api/admin/appointments', requireAdminAuth, (req, res) => {
  const status = sanitizeText(req.query.status, 30);
  const search = sanitizeText(req.query.search, 120).toLowerCase();

  let rows = db
    .prepare('SELECT * FROM appointments ORDER BY appointment_date DESC, time_slot ASC, id DESC')
    .all() as Array<Record<string, unknown>>;

  if (status && status !== 'All') {
    rows = rows.filter((r) => r.status === status);
  }
  if (search) {
    rows = rows.filter((r) => {
      const haystack = `${r.reference_number} ${r.patient_name} ${r.mobile} ${r.reason} ${r.appointment_date}`.toLowerCase();
      return haystack.includes(search);
    });
  }

  res.json({ appointments: rows });
});

app.get('/api/admin/appointments/export', requireAdminAuth, (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM appointments ORDER BY appointment_date DESC, id DESC')
    .all() as Array<Record<string, unknown>>;

  const headers = [
    'Reference Number',
    'Patient Name',
    'Age',
    'Gender',
    'Mobile',
    'Email',
    'Reason',
    'Appointment Date',
    'Time Slot',
    'Status',
    'Patient Request',
    'Demo Record',
    'Created At',
  ];

  const lines = [
    headers.map(csvSafeCell).join(','),
    ...rows.map((r) =>
      [
        r.reference_number,
        r.patient_name,
        r.age,
        r.gender,
        r.mobile,
        r.email,
        r.reason,
        r.appointment_date,
        r.time_slot,
        r.status,
        r.patient_request,
        r.is_demo ? 'YES (Demo)' : 'NO (Real)',
        r.created_at,
      ]
        .map(csvSafeCell)
        .join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="atech-hospital-appointments.csv"');
  res.send(lines.join('\n'));
});

app.patch('/api/admin/appointments/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const nextStatus = sanitizeText(req.body?.status, 30) || String(existing.status);
  if (!['Pending', 'Confirmed', 'Rescheduled', 'Cancelled'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid appointment status.' });
    return;
  }

  const nextDate = sanitizeText(req.body?.appointmentDate, 20) || String(existing.appointment_date);
  const nextSlot = sanitizeText(req.body?.timeSlot, 30) || String(existing.time_slot);
  if (!isValidDateString(nextDate)) {
    res.status(400).json({ error: 'Invalid appointment date.' });
    return;
  }

  const now = new Date().toISOString();
  try {
    db.prepare(
      `UPDATE appointments
       SET status = ?, appointment_date = ?, time_slot = ?, updated_at = ?
       WHERE id = ?`
    ).run(nextStatus, nextDate, nextSlot, now, id);
    const updated = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
    res.json({ appointment: updated });
  } catch (err: unknown) {
    const sqliteErr = err as { code?: string };
    if (sqliteErr.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({
        error: 'Target date and time slot already has an active appointment.',
      });
      return;
    }
    res.status(500).json({ error: 'Failed to update appointment.' });
  }
});

app.delete('/api/admin/appointments/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }
  db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.get('/api/admin/enquiries', requireAdminAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM enquiries ORDER BY id DESC').all();
  res.json({ enquiries: rows });
});

app.patch('/api/admin/enquiries/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid enquiry ID.' });
    return;
  }
  const status = sanitizeText(req.body?.status, 30);
  const adminReply = sanitizeText(req.body?.adminReply, 1500);
  if (status && !['New', 'Replied', 'Archived'].includes(status)) {
    res.status(400).json({ error: 'Invalid enquiry status.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id) as
    | { status: string; admin_reply: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE enquiries SET status = ?, admin_reply = ?, updated_at = ? WHERE id = ?').run(
    status || existing.status,
    adminReply !== undefined ? adminReply : existing.admin_reply,
    now,
    id
  );
  const updated = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
  res.json({ enquiry: updated });
});

app.delete('/api/admin/enquiries/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid enquiry ID.' });
    return;
  }
  db.prepare('DELETE FROM enquiries WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// Explicit Demonstration Data Controls (clearly flagged is_demo = 1)
app.post('/api/admin/demo/load', requireAdminAuth, (_req, res) => {
  const existingDemo = (
    db.prepare('SELECT COUNT(*) as count FROM appointments WHERE is_demo = 1').get() as {
      count: number;
    }
  ).count;

  if (existingDemo > 0) {
    res.json({ message: 'Demonstration records are already loaded.' });
    return;
  }

  const now = new Date().toISOString();
  const baseDate = new Date();
  const formatOffsetDate = (offsetDays: number): string => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + offsetDays);
    // Avoid Sunday (0)
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  };

  const demoAppointments = [
    {
      ref: 'DEMO-2026-101A',
      name: 'Demo Patient A',
      age: 26,
      gender: 'Female',
      mobile: '9000000001',
      email: 'demo.patient.a@example.com',
      reason: 'Acne and Pimple Care',
      date: formatOffsetDate(1),
      slot: '10:00 AM',
      status: 'Confirmed',
    },
    {
      ref: 'DEMO-2026-102B',
      name: 'Demo Patient B',
      age: 34,
      gender: 'Male',
      mobile: '9000000002',
      email: 'demo.patient.b@example.com',
      reason: 'Hair and Scalp Concerns',
      date: formatOffsetDate(1),
      slot: '11:00 AM',
      status: 'Pending',
    },
    {
      ref: 'DEMO-2026-103C',
      name: 'Demo Patient C',
      age: 41,
      gender: 'Female',
      mobile: '9000000003',
      email: 'demo.patient.c@example.com',
      reason: 'Pigmentation Concerns',
      date: formatOffsetDate(2),
      slot: '05:30 PM',
      status: 'Confirmed',
    },
    {
      ref: 'DEMO-2026-104D',
      name: 'Demo Patient D',
      age: 29,
      gender: 'Male',
      mobile: '9000000004',
      email: 'demo.patient.d@example.com',
      reason: 'Eczema and Dermatitis',
      date: formatOffsetDate(3),
      slot: '06:00 PM',
      status: 'Cancelled',
    },
  ];

  const insertAppt = db.prepare(`
    INSERT OR IGNORE INTO appointments (
      reference_number, patient_name, age, gender, mobile, email,
      reason, appointment_date, time_slot, message, status,
      patient_request, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Demonstration record for dashboard preview.', ?, '', 1, ?, ?)
  `);

  const insertEnquiry = db.prepare(`
    INSERT INTO enquiries (name, mobile, email, subject, message, status, admin_reply, is_demo, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'New', '', 1, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const d of demoAppointments) {
      insertAppt.run(d.ref, d.name, d.age, d.gender, d.mobile, d.email, d.reason, d.date, d.slot, d.status, now, now);
    }
    insertEnquiry.run(
      'Demo Visitor Enquiry',
      '9000000009',
      'demo.visitor@example.com',
      'Demo Consultation Question',
      'Sample enquiry message marked as demonstration data.',
      now,
      now
    );
  });
  tx();

  res.json({ message: 'Demonstration data loaded and clearly labeled as Demo.' });
});

app.post('/api/admin/demo/clear', requireAdminAuth, (_req, res) => {
  db.prepare('DELETE FROM appointments WHERE is_demo = 1').run();
  db.prepare('DELETE FROM enquiries WHERE is_demo = 1').run();
  res.json({ message: 'All demonstration records cleared.' });
});

// Website Management Routes
app.get('/api/admin/site', requireAdminAuth, (_req, res) => {
  const settings = getAllSiteSettings();
  const services = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  const faqs = db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC').all();
  const announcements = db.prepare('SELECT * FROM announcements ORDER BY id DESC').all();
  const testimonials = db.prepare('SELECT * FROM testimonials ORDER BY id DESC').all();

  res.json({
    settings: {
      ...settings,
      clinicTimings: getClinicTimings(),
    },
    services,
    faqs,
    announcements,
    testimonials,
  });
});

app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
  const body = req.body ?? {};
  const allowedKeys = [
    'hospitalName',
    'doctorName',
    'qualification',
    'specialization',
    'phone',
    'email',
    'doctorBio',
    'carePhilosophy',
    'clinicAddress',
  ];

  for (const key of allowedKeys) {
    if (typeof body[key] === 'string') {
      setSiteSetting(key, body[key].trim().slice(0, 2000));
    }
  }

  if (body.clinicTimings && typeof body.clinicTimings === 'object') {
    const raw = body.clinicTimings as Partial<ClinicTimingsConfig>;
    const workingDays = Array.isArray(raw.workingDays)
      ? raw.workingDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : getClinicTimings().workingDays;
    const slots = Array.isArray(raw.slots)
      ? raw.slots.map((s) => sanitizeText(s, 25)).filter(Boolean).slice(0, 30)
      : getClinicTimings().slots;
    const displayHours = sanitizeText(raw.displayHours, 160) || getClinicTimings().displayHours;
    setSiteSetting('clinicTimings', JSON.stringify({ workingDays, slots, displayHours }));
  }

  if (typeof body.doctorPhoto === 'string') {
    if (body.doctorPhoto === '') {
      setSiteSetting('doctorPhoto', '');
    } else if (
      body.doctorPhoto === '/assets/aistudio/Confident_Doctor_in_a_Modern_Clinic_10fe7aed.png' ||
      /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(body.doctorPhoto)
    ) {
      if (body.doctorPhoto.length > 5_200_000) {
        res.status(400).json({ error: 'Profile photograph must be under 3.8 MB.' });
        return;
      }
      setSiteSetting('doctorPhoto', body.doctorPhoto);
    } else {
      res.status(400).json({ error: 'Invalid image format. Please upload PNG, JPEG, or WEBP.' });
      return;
    }
  }

  res.json({ ok: true });
});

app.post('/api/admin/services', requireAdminAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 120);
  const description = sanitizeText(req.body?.description, 500);
  const illustrationKey = sanitizeText(req.body?.illustrationKey, 40) || 'general';

  if (!title || !description) {
    res.status(400).json({ error: 'Service title and description are required.' });
    return;
  }

  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomInt(100, 999)}`;
  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(sort_order), 0) as maxOrder FROM services').get() as {
      maxOrder: number;
    }
  ).maxOrder;

  const info = db
    .prepare(
      'INSERT INTO services (slug, title, description, illustration_key, active, sort_order) VALUES (?, ?, ?, ?, 1, ?)'
    )
    .run(slug, title, description, illustrationKey, maxOrder + 1);

  const created = db.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ service: created });
});

app.put('/api/admin/services/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid service ID.' });
    return;
  }
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as
    | { title: string; description: string; active: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }

  const title = sanitizeText(req.body?.title, 120) || existing.title;
  const description = sanitizeText(req.body?.description, 500) || existing.description;
  const active = typeof req.body?.active === 'boolean' ? (req.body.active ? 1 : 0) : existing.active;

  db.prepare('UPDATE services SET title = ?, description = ?, active = ? WHERE id = ?').run(
    title,
    description,
    active,
    id
  );
  res.json({ service: db.prepare('SELECT * FROM services WHERE id = ?').get(id) });
});

app.delete('/api/admin/services/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid service ID.' });
    return;
  }
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.post('/api/admin/faqs', requireAdminAuth, (req, res) => {
  const question = sanitizeText(req.body?.question, 300);
  const answer = sanitizeText(req.body?.answer, 1000);
  if (!question || !answer) {
    res.status(400).json({ error: 'Question and answer are required.' });
    return;
  }
  const maxOrder = (
    db.prepare('SELECT COALESCE(MAX(sort_order), 0) as maxOrder FROM faqs').get() as {
      maxOrder: number;
    }
  ).maxOrder;
  const info = db
    .prepare('INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)')
    .run(question, answer, maxOrder + 1);
  res.status(201).json({ faq: db.prepare('SELECT * FROM faqs WHERE id = ?').get(info.lastInsertRowid) });
});

app.delete('/api/admin/faqs/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid FAQ ID.' });
    return;
  }
  db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.post('/api/admin/announcements', requireAdminAuth, (req, res) => {
  const title = sanitizeText(req.body?.title, 120);
  const message = sanitizeText(req.body?.message, 400);
  if (!title || !message) {
    res.status(400).json({ error: 'Title and message are required.' });
    return;
  }
  const now = new Date().toISOString();
  const info = db
    .prepare('INSERT INTO announcements (title, message, active, created_at) VALUES (?, ?, 1, ?)')
    .run(title, message, now);
  res.status(201).json({
    announcement: db.prepare('SELECT * FROM announcements WHERE id = ?').get(info.lastInsertRowid),
  });
});

app.patch('/api/admin/announcements/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const active = Boolean(req.body?.active) ? 1 : 0;
  db.prepare('UPDATE announcements SET active = ? WHERE id = ?').run(active, id);
  res.json({ announcement: db.prepare('SELECT * FROM announcements WHERE id = ?').get(id) });
});

app.delete('/api/admin/announcements/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  res.json({ deleted: true });
});

app.post('/api/admin/testimonials', requireAdminAuth, (req, res) => {
  const patientName = sanitizeText(req.body?.patientName, 100);
  const consultationType = sanitizeText(req.body?.consultationType, 120);
  const comment = sanitizeText(req.body?.comment, 800);
  const rating = Math.min(5, Math.max(1, Number(req.body?.rating) || 5));

  if (!patientName || !consultationType || !comment) {
    res.status(400).json({ error: 'Patient name, consultation category, and review text are required.' });
    return;
  }

  const now = new Date().toISOString();
  const info = db
    .prepare(
      'INSERT INTO testimonials (patient_name, consultation_type, comment, rating, published, created_at) VALUES (?, ?, ?, ?, 1, ?)'
    )
    .run(patientName, consultationType, comment, rating, now);

  res.status(201).json({
    testimonial: db.prepare('SELECT * FROM testimonials WHERE id = ?').get(info.lastInsertRowid),
  });
});

app.patch('/api/admin/testimonials/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const published = Boolean(req.body?.published) ? 1 : 0;
  db.prepare('UPDATE testimonials SET published = ? WHERE id = ?').run(published, id);
  res.json({ testimonial: db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id) });
});

app.delete('/api/admin/testimonials/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// ---------- VITE / STATIC SERVING ----------

async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`A.Tech Hospital server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start A.Tech Hospital server:', err);
  process.exit(1);
});
