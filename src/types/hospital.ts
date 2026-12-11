export interface ClinicTimingsConfig {
  workingDays: number[];
  slots: string[];
  displayHours: string;
}

export interface SiteSettings {
  hospitalName: string;
  doctorName: string;
  qualification: string;
  specialization: string;
  phone: string;
  email: string;
  doctorBio: string;
  carePhilosophy: string;
  clinicAddress: string;
  clinicTimings: ClinicTimingsConfig;
  doctorPhoto: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  illustration_key: string;
  active?: number;
  sort_order: number;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
}

export interface AnnouncementItem {
  id: number;
  title: string;
  message: string;
  active?: number;
  created_at: string;
}

export interface TestimonialItem {
  id: number;
  patient_name: string;
  consultation_type: string;
  comment: string;
  rating: number;
  published?: number;
  created_at: string;
}

export interface PublicConfig {
  settings: SiteSettings;
  services: ServiceItem[];
  faqs: FaqItem[];
  announcements: AnnouncementItem[];
  testimonials: TestimonialItem[];
}

export interface AppointmentRecord {
  id: number;
  reference_number: string;
  patient_name: string;
  age: number;
  gender: string;
  mobile: string;
  email: string;
  reason: string;
  appointment_date: string;
  time_slot: string;
  message: string;
  status: 'Pending' | 'Confirmed' | 'Rescheduled' | 'Cancelled';
  patient_request: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
}

export interface EnquiryRecord {
  id: number;
  name: string;
  mobile: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Replied' | 'Archived';
  admin_reply: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
}

export interface AdminOverviewData {
  metrics: {
    totalAppointments: number;
    todayAppointments: number;
    pendingAppointments: number;
    confirmedAppointments: number;
    rescheduledAppointments: number;
    cancelledAppointments: number;
    totalEnquiries: number;
    openEnquiries: number;
    demoAppointmentsCount: number;
  };
  charts: {
    weeklyStats: Array<{ date: string; count: number }>;
    monthlyStats: Array<{ month: string; count: number }>;
    reasonStats: Array<{ reason: string; count: number }>;
  };
}
