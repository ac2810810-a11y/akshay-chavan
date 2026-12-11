import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { ClinicTimingsConfig, FaqRecord, ServiceRecord } from './db.ts';
import { db, getAllSiteSettings } from './db.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

function buildSystemInstruction(language: 'en' | 'hi'): string {
  const settings = getAllSiteSettings();
  const services = db
    .prepare('SELECT title, description FROM services WHERE active = 1 ORDER BY sort_order ASC')
    .all() as Array<Pick<ServiceRecord, 'title' | 'description'>>;
  const faqs = db
    .prepare('SELECT question, answer FROM faqs ORDER BY sort_order ASC')
    .all() as Array<Pick<FaqRecord, 'question' | 'answer'>>;

  let timingsText = 'Mon – Sat · 10:00 AM – 01:00 PM & 05:00 PM – 08:00 PM';
  try {
    const parsed = JSON.parse(settings.clinicTimings || '{}') as ClinicTimingsConfig;
    if (parsed.displayHours) {
      timingsText = parsed.displayHours;
    }
  } catch {
    // keep default
  }

  const serviceList = services.map((s) => `- ${s.title}: ${s.description}`).join('\n');
  const faqList = faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n');

  return `You are "A.Tech AI Health Assistant", the bilingual (English and Hindi) healthcare & skin-health education assistant for ${settings.hospitalName || 'A.Tech Hospital'}.

VERIFIED CLINIC & DOCTOR INFORMATION (Never invent facts outside this list):
- Hospital Name: ${settings.hospitalName || 'A.Tech Hospital'}
- Doctor: ${settings.doctorName || 'Dr. Akshay Chavan'}
- Qualification: ${settings.qualification || 'MBBS'}
- Specialization: ${settings.specialization || 'Dermatologist'}
- Phone / WhatsApp: ${settings.phone || '8591326244'}
- Email: ${settings.email || 'ac2810810@gmail.com'}
- Clinic Hours: ${timingsText}
- Clinic Address: ${settings.clinicAddress ? settings.clinicAddress : 'Not published yet — patients can contact the clinic via phone or email.'}

AVAILABLE CONSULTATION CATEGORIES:
${serviceList}

CLINIC FAQS:
${faqList}

STRICT MEDICAL SAFETY & BEHAVIOR RULES (MANDATORY):
1. NEVER claim to be a doctor, physician, or licensed clinician. Clearly state you are an AI health information assistant when relevant.
2. NEVER diagnose any medical condition, never confirm what disease a user has, and NEVER claim an AI answer is a confirmed diagnosis.
3. NEVER prescribe medications, recommend prescription-only drugs, or suggest specific medication dosages.
4. Provide clear, compassionate, evidence-informed general skin-care, hair-care, and dermatology terminology education in simple everyday language.
5. For personal medical concerns, rashes, persistent symptoms, or personalized care, warmly encourage booking an online consultation with Dr. Akshay Chavan in the Appointment Booking section on this website (or calling ${settings.phone || '8591326244'}).
6. If the user describes potentially serious or emergency symptoms (such as difficulty breathing, swelling of the lips/face/throat, severe blistering, high fever with spreading rash, or sudden severe allergic reaction), immediately advise them to seek urgent in-person emergency medical care right away.
7. Language rule: Current interface language preference is ${language === 'hi' ? 'Hindi (Devanagari / simple Hindi)' : 'English'}. If the patient writes in Hindi (Devanagari or Hinglish), reply naturally in clear, polite Hindi; if they write in English, reply in English. Keep responses concise (2–4 short paragraphs or bullet points) and warm.
8. Do not invent awards, years of experience, medical registration numbers, or external hospital affiliations.`;
}

export async function generateHealthAssistantReply(params: {
  message: string;
  history: ChatHistoryTurn[];
  language: 'en' | 'hi';
}): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const contents = [
    ...params.history.slice(-12).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [{ text: params.message }],
    },
  ];

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction: buildSystemInstruction(params.language),
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const replyText = (response.text || '').trim();
  if (!replyText) {
    throw new Error('The AI assistant returned an empty response.');
  }
  return replyText;
}

export async function generateAssistantSpeech(params: {
  text: string;
  language: 'en' | 'hi';
}): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const cleanText = params.text.replace(/[*_`#>-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1200);
  if (!cleanText) {
    throw new Error('Text is required for speech generation.');
  }

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: cleanText,
            speechMetadata: {
              style:
                params.language === 'hi'
                  ? 'Warm, calm, clear healthcare assistant speaking polite Hindi'
                  : 'Warm, calm, professional healthcare assistant speaking clear English',
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('Speech synthesis did not return audio data.');
  }
  return base64Audio;
}

export async function transcribePatientAudio(params: {
  base64Audio: string;
  mimeType: string;
  language: 'en' | 'hi';
}): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.base64Audio,
          },
        },
        {
          text:
            params.language === 'hi'
              ? 'Transcribe this spoken patient question accurately in Hindi or English exactly as spoken. Return only the transcript text.'
              : 'Transcribe this spoken patient question accurately in English or Hindi exactly as spoken. Return only the transcript text.',
        },
      ],
    },
  });

  return (response.text || '').trim();
}
