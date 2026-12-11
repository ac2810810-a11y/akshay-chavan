import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  Stethoscope,
  X,
} from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal.tsx';
import { AiHealthAssistant } from './components/AiHealthAssistant.tsx';
import { AppointmentSection } from './components/AppointmentSection.tsx';
import { DoctorPortraitFrame } from './components/DoctorPortraitFrame.tsx';
import { LegalModals, type LegalModalType } from './components/LegalModals.tsx';
import { MedicalBackground } from './components/MedicalBackground.tsx';
import { ServiceIllustration } from './components/ServiceIllustration.tsx';
import type { PublicConfig } from './types/hospital.ts';

const FALLBACK_CONFIG: PublicConfig = {
  settings: {
    hospitalName: 'A.Tech Hospital',
    doctorName: 'Dr. Akshay Chavan',
    qualification: 'MBBS',
    specialization: 'Dermatologist',
    phone: '8591326244',
    email: 'ac2810810@gmail.com',
    doctorBio:
      'Dr. Akshay Chavan is an MBBS qualified Dermatologist at A.Tech Hospital dedicated to clear, evidence-informed dermatology consultations and approachable patient education across skin, hair, and scalp concerns.',
    carePhilosophy:
      'Every skin concern deserves unhurried listening, transparent explanation of everyday skincare habits, and thoughtful medical evaluation tailored to the individual patient.',
    clinicAddress: 'Mumbra',
    clinicTimings: {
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
    },
    doctorPhoto: '/assets/aistudio/Confident_Doctor_in_a_Modern_Clinic_10fe7aed.png',
  },
  services: [],
  faqs: [],
  announcements: [],
  testimonials: [],
};

export default function App() {
  const [config, setConfig] = useState<PublicConfig>(FALLBACK_CONFIG);
  const [selectedReason, setSelectedReason] = useState<string>('Acne and Pimple Care');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactMobile, setContactMobile] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactConsent, setContactConsent] = useState(false);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/public/config');
      if (!res.ok) return;
      const data = (await res.json()) as PublicConfig;
      setConfig(data);
      if (data.services.length > 0) {
        setSelectedReason((prev) =>
          data.services.some((s) => s.title === prev) ? prev : data.services[0].title
        );
      }
      if (data.faqs.length > 0) {
        setOpenFaqId((prev) => prev ?? data.faqs[0].id);
      }
    } catch {
      // keep fallback config cleanly
    }
  }, []);

  useEffect(() => {
    void loadPublicConfig();
  }, [loadPublicConfig]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBookCategory = (categoryTitle: string) => {
    setSelectedReason(categoryTitle);
    scrollToSection('booking');
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactFeedback(null);
    setContactSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          mobile: contactMobile,
          email: contactEmail,
          subject: contactSubject,
          message: contactMessage,
          consentAccepted: contactConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setContactFeedback({
          type: 'error',
          text: data.error || 'Please verify all required contact fields.',
        });
        return;
      }
      setContactFeedback({
        type: 'success',
        text: data.message || 'Your message has been sent to A.Tech Hospital.',
      });
      setContactName('');
      setContactMobile('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
      setContactConsent(false);
    } catch {
      setContactFeedback({
        type: 'error',
        text: 'Network error while sending message. Please try again.',
      });
    } finally {
      setContactSubmitting(false);
    }
  };

  const { settings, services, faqs, announcements, testimonials } = config;
  const cleanPhoneDigits = settings.phone.replace(/\D/g, '');
  const whatsappNumber = cleanPhoneDigits.length === 10 ? `91${cleanPhoneDigits}` : cleanPhoneDigits;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Optional Live Clinic Announcement */}
      {announcements.length > 0 && (
        <div className="border-b border-sky-200 bg-sky-50 px-4 py-2 text-center text-xs text-blue-950">
          <span className="font-semibold">{announcements[0].title}:</span>{' '}
          <span>{announcements[0].message}</span>
        </div>
      )}

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand mark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {settings.hospitalName}
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
            >
              Home
            </a>
            <a
              href="#doctor"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('doctor');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
            >
              Doctor
            </a>
            <a
              href="#services"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('services');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
            >
              Services
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('contact');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
            >
              Admin
            </button>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('booking')}
              className="hidden rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 sm:inline-flex"
            >
              Book Appointment
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
              <button
                type="button"
                onClick={() => scrollToSection('home')}
                className="rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('doctor')}
                className="rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                About Doctor
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('services')}
                className="rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                Dermatology Services
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('contact')}
                className="rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAdminOpen(true);
                }}
                className="rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                Admin Portal
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('booking')}
                className="mt-2 rounded-xl bg-blue-700 px-4 py-2.5 text-center font-semibold text-white"
              >
                Book Appointment
              </button>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section
        id="home"
        className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-sky-50/40 to-slate-50 pt-14 pb-20 lg:pt-20 lg:pb-24"
      >
        <MedicalBackground />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            {/* Left Copy & 3 Premium Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="flex flex-col justify-center lg:col-span-7"
            >
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                {settings.hospitalName} · Dermatology & Skin Care
              </p>

              <h1 className="mt-3 max-w-xl font-display text-[clamp(2.25rem,4vw,3.75rem)] leading-[1.08] font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Healthy Skin. Confident You.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Professional dermatology care and personalized skin-health guidance.
              </p>

              {/* Verified Doctor Credential Block */}
              <div className="mt-7 inline-flex w-fit flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-slate-200/90 bg-white/80 px-5 py-3.5 shadow-xs backdrop-blur-md">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-base font-bold text-slate-900">
                    {settings.doctorName}
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    {settings.qualification} | {settings.specialization}
                  </p>
                </div>
              </div>

              {/* Three Premium Buttons */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('booking')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-blue-800 whitespace-nowrap"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Book an Appointment</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAiDrawerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-200 bg-cyan-50/80 px-5 py-3.5 text-sm font-semibold text-blue-900 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-cyan-100/80 whitespace-nowrap"
                >
                  <Bot className="h-4 w-4 text-cyan-700" />
                  <span>Chat with AI Assistant</span>
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/90 px-5 py-3.5 text-sm font-semibold text-slate-800 transition-all hover:-translate-y-0.5 hover:border-slate-400 hover:bg-white whitespace-nowrap"
                >
                  <Phone className="h-4 w-4 text-blue-700" />
                  <span>Contact Doctor</span>
                </button>
              </div>

              {/* Clean Unboxed Quick Metadata Strip */}
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-700" />
                  {settings.clinicTimings.displayHours}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-cyan-700" />
                  {settings.clinicAddress || 'Mumbra'}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>No login needed for booking</span>
              </div>
            </motion.div>

            {/* Right Doctor Portrait Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-5"
            >
              <DoctorPortraitFrame
                doctorName={settings.doctorName}
                qualification={settings.qualification}
                specialization={settings.specialization}
                hospitalName={settings.hospitalName}
                doctorPhoto={settings.doctorPhoto}
                variant="hero"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE OUR CLINIC */}
      <section className="border-b border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            {[
              {
                icon: Stethoscope,
                title: 'Qualified Dermatology Care',
                desc: `Consult directly with ${settings.doctorName} (${settings.qualification}, ${settings.specialization}) for skin, hair, and scalp concerns.`,
              },
              {
                icon: Calendar,
                title: 'Frictionless Online Booking',
                desc: 'Pick your preferred date and real-time slot in under a minute without creating an account.',
              },
              {
                icon: HeartPulse,
                title: 'Bilingual AI Guidance',
                desc: 'Explore general skin-care knowledge in English or Hindi with voice support anytime.',
              },
              {
                icon: ShieldCheck,
                title: 'Private & Transparent',
                desc: 'Clear consultation categories, patient data privacy, and instant reference numbers.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-blue-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT THE DOCTOR */}
      <section id="doctor" className="scroll-mt-24 bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-3xl border border-slate-200 bg-white p-8">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white">
                    <Stethoscope className="h-6 w-6" />
                  </div>
                  <p className="mt-6 text-xs font-semibold tracking-wide text-blue-700">
                    Verified Clinic Profile
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
                    {settings.doctorName}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-cyan-700">
                    {settings.qualification} · {settings.specialization}
                  </p>
                </div>

                <dl className="my-8 space-y-4 border-y border-slate-200 py-6 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Hospital</dt>
                    <dd className="font-medium text-slate-900">{settings.hospitalName}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Qualification</dt>
                    <dd className="font-medium text-slate-900">{settings.qualification}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Specialization</dt>
                    <dd className="font-medium text-slate-900">{settings.specialization}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Location</dt>
                    <dd className="font-medium text-slate-900">{settings.clinicAddress || 'Mumbra'}</dd>
                  </div>
                </dl>

                <div className="text-xs leading-relaxed text-slate-500">
                  {settings.clinicTimings.displayHours}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                About the Doctor
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {settings.doctorName}
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-cyan-700">
                {settings.qualification} · {settings.specialization} · {settings.hospitalName}
              </p>

              <p className="mt-5 text-base leading-relaxed text-slate-600">
                {settings.doctorBio}
              </p>

              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Patient-Care Philosophy
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {settings.carePhilosophy}
                </p>
              </div>

              <div className="mt-6">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Verified Areas of Consultation
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {services.slice(0, 8).map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-700" />
                      <span className="truncate">{srv.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('booking')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href={`tel:${cleanPhoneDigits}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Phone className="h-4 w-4 text-blue-700" />
                  <span>Call {settings.phone}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DERMATOLOGY SERVICES (10 CONSULTATION CATEGORIES) */}
      <section id="services" className="scroll-mt-24 border-t border-slate-200 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-700">
              Dermatology Consultation Categories
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Focused skin, hair, and scalp consultations
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Select a consultation category below to schedule an evaluation with{' '}
              {settings.doctorName}. Categories represent areas of clinical consultation rather than
              guaranteed outcomes.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service, index) => (
              <div
                key={service.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition-all hover:border-sky-300 hover:bg-white hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <ServiceIllustration illustrationKey={service.illustration_key} />
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {service.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-200/80 pt-4">
                  <button
                    type="button"
                    onClick={() => handleBookCategory(service.title)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-900"
                  >
                    <span>Book Consultation</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Clinical Pharmacy & Dermatology Formulations Showcase (Single AI Medicines Photo) */}
          <div className="mt-16 grid items-stretch overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/70 lg:grid-cols-12">
            <div className="relative min-h-[280px] overflow-hidden bg-sky-50 lg:col-span-7">
              <img
                src="/src/assets/images/ai_dermatology_medicines_showcase_1796996678509.jpg"
                alt="Clinical dermatology serums, topical care bottles, and pharmaceutical capsules"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-center p-8 lg:col-span-5 lg:p-10">
              <p className="text-xs font-semibold text-blue-700">
                Evidence-Informed Formulations
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
                Guided Dermatological Care & Safe Medication
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Personalized dermatology guidance on gentle cleansers, barrier moisturizers,
                sunscreens, and clinical medicines prescribed strictly after in-person evaluation
                with {settings.doctorName}.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => scrollToSection('booking')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Schedule Skin Assessment</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ONLINE APPOINTMENT BOOKING */}
      <AppointmentSection
        services={services}
        timings={settings.clinicTimings}
        doctorName={settings.doctorName}
        selectedReason={selectedReason}
        onSelectReason={setSelectedReason}
        onOpenPrivacy={() => setLegalModal('privacy')}
      />

      {/* AI HEALTHCARE CHATBOT PREVIEW & DRAWER */}
      <AiHealthAssistant
        isOpen={aiDrawerOpen}
        onOpen={() => setAiDrawerOpen(true)}
        onClose={() => setAiDrawerOpen(false)}
        onJumpToBooking={() => scrollToSection('booking')}
      />

      {/* FAQS & GENUINE PATIENT FEEDBACK */}
      <section id="testimonials" className="border-t border-slate-200 bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* FAQs */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                Patient Questions
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Frequently Asked Questions
              </h2>

              <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                {faqs.map((faq) => {
                  const isFaqOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isFaqOpen ? null : faq.id)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                            isFaqOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isFaqOpen && (
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Genuine Patient Feedback */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                Verified Patient Reviews
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Patient Feedback
              </h2>

              {testimonials.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-8">
                  <p className="text-sm font-semibold text-slate-900">
                    Authentic reviews only
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {settings.hospitalName} does not display fabricated ratings or placeholder
                    testimonials. Verified patient feedback added through the clinic administration
                    portal will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {testimonials.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-semibold text-slate-900">
                            {t.patient_name}
                          </p>
                          <p className="text-xs text-slate-500">{t.consultation_type}</p>
                        </div>
                        <div className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: t.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        &ldquo;{t.comment}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="scroll-mt-24 border-t border-slate-200 bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-blue-700">
              Get in Touch
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Contact {settings.hospitalName}
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Reach out directly by phone, WhatsApp, email, or submit an enquiry below.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Left Info + Map */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {settings.hospitalName}
                </h3>
                <p className="mt-1 text-sm font-medium text-blue-700">
                  {settings.doctorName} · {settings.qualification} · {settings.specialization}
                </p>

                <div className="mt-5 space-y-3 text-sm text-slate-700">
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-blue-700" />
                    <span className="font-mono tabular-nums">{settings.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-blue-700" />
                    <span>{settings.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-cyan-700" />
                    <span>{settings.clinicAddress || 'Address configurable in Admin Portal'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-slate-500" />
                    <span className="text-xs text-slate-600">
                      {settings.clinicTimings.displayHours}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <a
                    href={`tel:${cleanPhoneDigits}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call Clinic
                  </a>
                  <a
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`mailto:${settings.email}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </a>
                </div>
              </div>

              {/* Google Maps Section for Editable Clinic Address */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                  <span className="text-xs font-semibold text-slate-800">
                    Location Map {settings.clinicAddress ? `· ${settings.clinicAddress}` : ''}
                  </span>
                  {settings.clinicAddress && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        settings.clinicAddress
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-blue-700 hover:underline"
                    >
                      Open in Maps
                    </a>
                  )}
                </div>
                {settings.clinicAddress ? (
                  <iframe
                    title={`Google Map for ${settings.hospitalName} - ${settings.clinicAddress}`}
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(
                      settings.clinicAddress
                    )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                    className="h-60 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="flex h-52 items-center justify-center p-6 text-center text-xs text-slate-500">
                    Clinic address can be configured inside Website Management in the Admin Portal.
                  </div>
                )}
              </div>
            </div>

            {/* Right Contact Enquiry Form */}
            <form
              onSubmit={handleContactSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
            >
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Send a Patient Enquiry
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Have a general question about appointments or consultation categories? Send us a
                message.
              </p>

              {contactFeedback && (
                <div
                  role="status"
                  className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                    contactFeedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {contactFeedback.text}
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your full name"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="contact-mobile" className="block text-sm font-medium text-slate-700">
                    Mobile Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-mobile"
                    type="tel"
                    required
                    value={contactMobile}
                    onChange={(e) => setContactMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700">
                    Email Address (optional)
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-700"
                  />
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-700">
                    Subject <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    placeholder="e.g. Consultation timings"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700">
                    Message <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Write your question or enquiry..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-start gap-2.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={contactConsent}
                      onChange={(e) => setContactConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                    />
                    <span>
                      I agree to A.Tech Hospital contacting me regarding this enquiry under the{' '}
                      <button
                        type="button"
                        onClick={() => setLegalModal('privacy')}
                        className="font-medium text-blue-700 underline"
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                >
                  {contactSubmitting ? 'Sending...' : 'Send Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <p className="font-display text-lg font-bold text-slate-900">
                {settings.hospitalName}
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Dermatology and skin-health consultations with {settings.doctorName} (
                {settings.qualification}, {settings.specialization}).
              </p>
              <div className="mt-4 space-y-1 text-xs text-slate-600">
                <p>
                  Phone: <span className="font-mono tabular-nums">{settings.phone}</span> · Email:{' '}
                  {settings.email}
                </p>
                {settings.clinicAddress && <p>Location: {settings.clinicAddress}</p>}
              </div>
            </div>

            <div>
              <h4 className="font-display text-xs font-semibold tracking-wide text-slate-900">
                Navigation
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <button type="button" onClick={() => scrollToSection('doctor')} className="hover:text-blue-700">
                    About the Doctor
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('services')} className="hover:text-blue-700">
                    Dermatology Services
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('booking')} className="hover:text-blue-700">
                    Appointment Booking
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setAiDrawerOpen(true)} className="hover:text-blue-700">
                    AI Health Assistant
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('contact')} className="hover:text-blue-700">
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-display text-xs font-semibold tracking-wide text-slate-900">
                Policies & Administration
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-blue-700">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('disclaimer')} className="hover:text-blue-700">
                    Medical Disclaimer
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-blue-700">
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setAdminOpen(true)}
                    className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Admin Portal</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} {settings.hospitalName}. All rights reserved.
            </p>
            <p>
              General skin-health content and AI responses are educational and do not replace medical
              consultation.
            </p>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LegalModals
        activeModal={legalModal}
        onClose={() => setLegalModal(null)}
        hospitalName={settings.hospitalName}
        doctorName={settings.doctorName}
        email={settings.email}
        phone={settings.phone}
      />

      <AdminDashboardModal
        isOpen={adminOpen}
        onClose={() => setAdminOpen(false)}
        onPublicDataChanged={() => void loadPublicConfig()}
      />
    </div>
  );
}
