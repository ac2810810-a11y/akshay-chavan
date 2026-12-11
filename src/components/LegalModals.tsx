import React from 'react';
import { X } from 'lucide-react';

export type LegalModalType = 'privacy' | 'disclaimer' | 'terms' | null;

interface LegalModalsProps {
  activeModal: LegalModalType;
  onClose: () => void;
  hospitalName: string;
  doctorName: string;
  email: string;
  phone: string;
}

export const LegalModals: React.FC<LegalModalsProps> = ({
  activeModal,
  onClose,
  hospitalName,
  doctorName,
  email,
  phone,
}) => {
  if (!activeModal) return null;

  const titles: Record<Exclude<LegalModalType, null>, string> = {
    privacy: 'Privacy Policy & Patient Data Notice',
    disclaimer: 'Medical & AI Assistant Disclaimer',
    terms: 'Terms & Appointment Conditions',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="relative max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 id="legal-modal-title" className="font-display text-lg font-semibold text-slate-900">
            {titles[activeModal]}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-600">
          {activeModal === 'privacy' && (
            <>
              <p>
                {hospitalName} collects only the patient information you voluntarily provide when
                booking an online consultation or submitting a contact enquiry (such as name, age,
                mobile number, optional email, preferred date/slot, and consultation reason).
              </p>
              <p>
                Submitted appointment records and enquiries are stored securely on the clinic server
                and accessed solely by authorized clinic administration to coordinate appointments and
                patient communication.
              </p>
              <p>
                Public visitors cannot view other patients&apos; appointment records. For privacy or
                record deletion requests, please contact {email} or call {phone}.
              </p>
            </>
          )}

          {activeModal === 'disclaimer' && (
            <>
              <p>
                All dermatology information and skin-care educational material provided on{' '}
                {hospitalName}—including responses from <strong>A.Tech AI Health Assistant</strong>
                —is intended solely for general informational and educational purposes.
              </p>
              <p>
                <strong>AI Safety Notice:</strong> A.Tech AI Health Assistant is not a licensed
                physician, does not diagnose medical conditions, does not prescribe medications or
                dosages, and never replaces an in-person clinical evaluation by {doctorName} (MBBS,
                Dermatologist).
              </p>
              <p>
                If you are experiencing severe or rapidly worsening symptoms—such as difficulty
                breathing, facial or throat swelling, high fever with spreading rash, or severe
                allergic reactions—please seek urgent emergency medical care immediately.
              </p>
            </>
          )}

          {activeModal === 'terms' && (
            <>
              <p>
                Online appointment requests submitted through {hospitalName} reserve a preferred
                time slot pending confirmation by the clinic team. You can review your booking status
                or submit a cancellation/reschedule request anytime using your Reference Number and
                mobile number.
              </p>
              <p>
                Please arrive 10 minutes ahead of your confirmed consultation time and inform the
                clinic in advance if you need to reschedule so the slot can be made available to
                other patients.
              </p>
              <p>
                Consultation categories listed on this website describe areas of dermatological
                consultation and do not represent guaranteed treatment outcomes.
              </p>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
