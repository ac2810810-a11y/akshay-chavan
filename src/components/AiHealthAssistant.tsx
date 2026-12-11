import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  CalendarCheck,
  Languages,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Square,
  Volume2,
  X,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: 'en' | 'hi';
}

interface AiHealthAssistantProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onJumpToBooking: () => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const INITIAL_GREETING_EN =
  'Hello! Welcome to A.Tech Hospital. I am your AI Health Assistant. How can I help you today?';
const INITIAL_GREETING_HI =
  'नमस्ते! A.Tech Hospital में आपका स्वागत है। मैं आपका AI Health Assistant हूँ। आज मैं आपकी त्वचा या बालों की देखभाल से जुड़ी किस जानकारी में मदद कर सकता हूँ?';

export const AiHealthAssistant: React.FC<AiHealthAssistantProps> = ({
  isOpen,
  onOpen,
  onClose,
  onJumpToBooking,
}) => {
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text: INITIAL_GREETING_EN,
      language: 'en',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Voice AI states
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakWithBrowserFallback = (text: string, lang: 'en' | 'hi') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const speakText = async (text: string, lang: 'en' | 'hi') => {
    stopSpeaking();
    setIsSpeaking(true);
    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: lang }),
      });
      if (!res.ok) {
        speakWithBrowserFallback(text, lang);
        return;
      }
      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) {
        speakWithBrowserFallback(text, lang);
        return;
      }
      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => speakWithBrowserFallback(text, lang);
      await audio.play();
    } catch {
      speakWithBrowserFallback(text, lang);
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      language,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'AI Assistant could not respond right now.');
        return;
      }
      const replyText = String(data.reply || '').trim();
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        language,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (autoSpeak && replyText) {
        void speakText(replyText, language);
      }
    } catch {
      setErrorMsg('Network error while connecting to A.Tech AI Health Assistant.');
    } finally {
      setSending(false);
    }
  };

  const startVoiceRecordingFallback = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone access is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsListening(false);
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;

        setIsTranscribing(true);
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onloadend = () => {
              const result = String(reader.result || '');
              resolve(result.split(',')[1] || '');
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: blob.type || 'audio/webm',
              language,
            }),
          });
          const data = await res.json();
          if (res.ok && data.transcript) {
            setInputText(data.transcript);
          } else {
            setErrorMsg(data.error || 'Could not transcribe voice input.');
          }
        } catch {
          setErrorMsg('Voice transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      setIsListening(true);
      recorder.start();
    } catch {
      setErrorMsg('Please allow microphone access to use voice input.');
      setIsListening(false);
    }
  };

  const toggleMicrophone = () => {
    setErrorMsg('');
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript || '';
          if (transcript) {
            setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        };
        recognition.onerror = () => {
          setIsListening(false);
          void startVoiceRecordingFallback();
        };
        recognition.onend = () => {
          setIsListening(false);
        };
        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
        return;
      } catch {
        // fall back to MediaRecorder
      }
    }

    void startVoiceRecordingFallback();
  };

  const handleLanguageSwitch = (nextLang: 'en' | 'hi') => {
    setLanguage(nextLang);
    if (messages.length === 1 && messages[0].id === 'welcome-1') {
      setMessages([
        {
          id: 'welcome-1',
          role: 'assistant',
          text: nextLang === 'hi' ? INITIAL_GREETING_HI : INITIAL_GREETING_EN,
          language: nextLang,
        },
      ]);
    }
  };

  const starterPrompts =
    language === 'hi'
      ? [
          'मुझे मुंहासों (Acne) के बारे में सामान्य जानकारी चाहिए।',
          'डैंड्रफ और स्कैल्प की देखभाल के टिप्स बताएं।',
          'डॉ. अक्षय चव्हाण से अपॉइंटमेंट कैसे बुक करें?',
        ]
      : [
          'I have a question about acne.',
          'What are basic tips for dry and sensitive skin?',
          'How do I book an appointment with Dr. Akshay Chavan?',
        ];

  return (
    <>
      {/* Homepage Preview Section */}
      <section id="ai-assistant" className="scroll-mt-24 bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                Bilingual Voice & Chat Guidance
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                A.Tech AI Health Assistant
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Ask general dermatology questions, understand skin and hair terminology, or get
                step-by-step help booking your consultation in English or Hindi—via text or hands-free
                voice interaction.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-900">English & हिंदी Support</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Switch seamlessly between English and Hindi with spoken AI voice replies.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-sm font-semibold text-slate-900">Safety-First Guidance</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Educational skin-care guidance only—never diagnoses or replaces Dr. Akshay Chavan.
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpen}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
                >
                  <MessageSquare className="h-4 w-4" />
                  Chat with AI Assistant
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpen();
                    setTimeout(() => toggleMicrophone(), 250);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Mic className="h-4 w-4 text-cyan-600" />
                  Try Voice Mode
                </button>
              </div>
            </div>

            {/* Interactive Sample Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-cyan-600 text-white">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-semibold text-slate-900">
                        A.Tech AI Health Assistant
                      </p>
                      <p className="text-xs text-slate-500">Skin & Hair Education · English / हिंदी</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpen}
                    className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-sky-100"
                  >
                    Launch Live Chat
                  </button>
                </div>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 text-slate-700">
                    {INITIAL_GREETING_EN}
                  </div>
                  <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-blue-700 px-4 py-3 text-white">
                    I have a question about acne.
                  </div>
                  <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-sky-50/90 px-4 py-3 text-slate-700">
                    I can share some general information about acne and common gentle skin-care
                    practices. Would you also like to book an appointment with Dr. Akshay Chavan?
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Educational guidance only. Does not diagnose conditions or prescribe medication.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Launcher Button (compact to stay well within mobile sticky budget) */}
      {!isOpen && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open A.Tech AI Health Assistant"
          className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2.5 rounded-2xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-blue-800"
        >
          <Bot className="h-5 w-5" />
          <span className="hidden sm:inline">AI Health Assistant</span>
        </button>
      )}

      {/* Expandable Chatbot Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="fixed right-4 bottom-4 z-50 flex h-[600px] max-h-[86vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white/95 shadow-2xl backdrop-blur-xl"
            role="dialog"
            aria-label="A.Tech AI Health Assistant"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-800 via-blue-700 to-cyan-600 px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold">
                    A.Tech AI Health Assistant
                  </h3>
                  <p className="text-xs text-sky-100">
                    {isListening
                      ? 'Listening to your voice...'
                      : isTranscribing
                      ? 'Transcribing audio...'
                      : isSpeaking
                      ? 'Speaking response...'
                      : 'English & हिंदी · Educational Support'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleLanguageSwitch(language === 'en' ? 'hi' : 'en')}
                  title="Switch English / Hindi"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
                >
                  <Languages className="h-3.5 w-3.5" />
                  <span>{language === 'en' ? 'EN' : 'हिंदी'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AI assistant"
                  className="rounded-lg p-1.5 text-white/90 transition-colors hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Medical Safety Bar & Voice Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
              <span>Not a doctor · General skin education</span>
              <div className="flex items-center gap-2">
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1 font-medium text-red-700 transition-colors hover:bg-red-200"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop Speaking
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAutoSpeak((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition-colors ${
                    autoSpeak ? 'bg-sky-100 text-blue-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{autoSpeak ? 'Voice On' : 'Voice Off'}</span>
                </button>
              </div>
            </div>

            {/* Speaking / Listening Animated Indicator */}
            {(isListening || isSpeaking) && (
              <div className="flex items-center justify-between border-b border-sky-100 bg-sky-50 px-4 py-2 text-xs font-medium text-blue-800">
                <div className="flex items-center gap-2">
                  <div className="flex h-4 items-center gap-0.5">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <span
                        key={bar}
                        style={{ animationDelay: `${bar * 120}ms` }}
                        className="animate-wave-bar inline-block h-3.5 w-1 rounded-full bg-blue-600"
                      />
                    ))}
                  </div>
                  <span>{isListening ? 'Listening... speak now' : 'Speaking AI voice reply...'}</span>
                </div>
                {isSpeaking ? (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="font-semibold text-red-700 underline"
                  >
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggleMicrophone}
                    className="font-semibold text-blue-700 underline"
                  >
                    Done
                  </button>
                )}
              </div>
            )}

            {/* Chat Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'rounded-tr-sm bg-blue-700 text-white'
                        : 'rounded-tl-sm border border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.role === 'assistant' && (
                    <div className="mt-1 flex items-center gap-3 px-1">
                      <button
                        type="button"
                        onClick={() => void speakText(msg.text, msg.language)}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-blue-700"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>Listen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onJumpToBooking();
                        }}
                        className="inline-flex items-center gap-1 text-xs text-blue-700 transition-colors hover:underline"
                      >
                        <CalendarCheck className="h-3 w-3" />
                        <span>Book Appointment</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
                    Preparing guidance...
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Starter Prompts */}
            {messages.length <= 2 && (
              <div className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(inputText);
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-3"
            >
              <button
                type="button"
                onClick={toggleMicrophone}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  isListening
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-blue-700'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  language === 'hi' ? 'अपना सवाल लिखें या माइक दबाएं...' : 'Ask about skin care or appointments...'
                }
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:bg-white"
              />

              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
