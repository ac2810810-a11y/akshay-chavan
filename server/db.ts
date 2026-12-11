import { db } from '../db/index.ts';
import { siteSettings } from '../db/schema.ts';

export { db };

export interface ServiceRecord {
  id: number;
  slug: string;
  title: string;
  description: string;
  illustration_key: string;
  active: number;
  sort_order: number;
}

export interface FaqRecord {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
}

export interface ClinicTimingsConfig {
  workingDays: number[]; // 0=Sun .. 6=Sat
  slots: string[];
  displayHours: string;
}

export const DEFAULT_TIMINGS: ClinicTimingsConfig = {
  workingDays: [1, 2, 3, 4, 5, 6], // Monday to Saturday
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

export const DEFAULT_SERVICES: Array<Omit<ServiceRecord, 'id'>> = [
  {
    slug: 'acne-pimple-care',
    title: 'Acne and Pimple Care',
    description:
      'Consultation for breakouts, blackheads, whiteheads, and acne-prone skin routines tailored to your skin type.',
    illustration_key: 'acne',
    active: 1,
    sort_order: 1,
  },
  {
    slug: 'skin-allergy-consultation',
    title: 'Skin Allergy Consultation',
    description:
      'Evaluation of itching, hives, contact reactions, and seasonal flare-ups to identify triggers and soothing care.',
    illustration_key: 'allergy',
    active: 1,
    sort_order: 2,
  },
  {
    slug: 'eczema-dermatitis',
    title: 'Eczema and Dermatitis',
    description:
      'Supportive dermatology guidance for dry, inflamed, or recurring irritated patches and barrier recovery.',
    illustration_key: 'eczema',
    active: 1,
    sort_order: 3,
  },
  {
    slug: 'hair-scalp-concerns',
    title: 'Hair and Scalp Concerns',
    description:
      'Personalized assessment for hair shedding, thinning concerns, and overall scalp comfort and hygiene.',
    illustration_key: 'hair',
    active: 1,
    sort_order: 4,
  },
  {
    slug: 'dandruff-care',
    title: 'Dandruff Care',
    description:
      'Consultation for flaky, oily, or itchy scalp conditions with gentle, structured scalp-care guidance.',
    illustration_key: 'dandruff',
    active: 1,
    sort_order: 5,
  },
  {
    slug: 'pigmentation-concerns',
    title: 'Pigmentation Concerns',
    description:
      'Clinical discussion of uneven skin tone, sun-induced spots, and melasma-related discoloration with sun-protection guidance.',
    illustration_key: 'pigmentation',
    active: 1,
    sort_order: 6,
  },
  {
    slug: 'general-skin-health',
    title: 'General Skin-Health Consultation',
    description:
      'Comprehensive skin check-up, daily cleansing and sunscreen selection, and preventive dermatology guidance.',
    illustration_key: 'general',
    active: 1,
    sort_order: 7,
  },
  {
    slug: 'dry-sensitive-skin',
    title: 'Dry and Sensitive Skin',
    description:
      'Gentle barrier-care strategies for easily irritated, reactive, or dehydrated skin across changing weather.',
    illustration_key: 'sensitive',
    active: 1,
    sort_order: 8,
  },
  {
    slug: 'skin-infection-consultation',
    title: 'Skin Infection Consultation',
    description:
      'Medical assessment of localized fungal, bacterial, or viral skin concerns for timely clinical evaluation.',
    illustration_key: 'infection',
    active: 1,
    sort_order: 9,
  },
  {
    slug: 'general-dermatology-advice',
    title: 'General Dermatology Advice',
    description:
      'Clear answers for everyday skin, nail, and hair questions, routine reviews, and follow-up consultation guidance.',
    illustration_key: 'advice',
    active: 1,
    sort_order: 10,
  },
];

export const DEFAULT_FAQS: Array<Omit<FaqRecord, 'id'>> = [
  {
    question: 'Do I need to create an account to book an appointment?',
    answer:
      'No. Visitors can book a dermatology consultation directly online without creating an account or logging in. You will receive an appointment reference number immediately after booking.',
    sort_order: 1,
  },
  {
    question: 'How do I check, reschedule, or cancel my appointment?',
    answer:
      'Use the "Manage Booking" tab inside the Online Appointment Booking section by entering your Appointment Reference Number and the mobile number used during booking.',
    sort_order: 2,
  },
  {
    question: 'Can the AI Health Assistant diagnose my skin condition or prescribe medicines?',
    answer:
      'No. A.Tech AI Health Assistant provides general skin-health education and website guidance in English and Hindi, but it is not a doctor and cannot diagnose conditions or prescribe medications. Please consult Dr. Akshay Chavan for personal medical evaluation.',
    sort_order: 3,
  },
  {
    question: 'What consultation categories are available with Dr. Akshay Chavan?',
    answer:
      'Dr. Akshay Chavan (MBBS, Dermatologist) offers consultations covering acne and pimple care, skin allergies, eczema and dermatitis, hair and scalp concerns, dandruff, pigmentation, dry and sensitive skin, skin infections, and general skin-health advice.',
    sort_order: 4,
  },
];

// Default content is inserted once by the seed migration in netlify/database/migrations.
export const DEFAULT_SETTINGS: Record<string, string> = {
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
  clinicTimings: JSON.stringify(DEFAULT_TIMINGS),
  doctorPhoto: '/assets/aistudio/Confident_Doctor_in_a_Modern_Clinic_10fe7aed.png',
};

export async function getAllSiteSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(siteSettings);
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}

export async function setSiteSetting(key: string, value: string): Promise<void> {
  await db
    .insert(siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
}
