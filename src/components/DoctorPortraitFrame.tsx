import React, { useState } from 'react';
import { ShieldCheck, Stethoscope, UserCheck } from 'lucide-react';

interface DoctorPortraitFrameProps {
  doctorName: string;
  qualification: string;
  specialization: string;
  hospitalName: string;
  doctorPhoto: string;
  variant?: 'hero' | 'about';
  onOpenAdmin?: () => void;
}

export const DoctorPortraitFrame: React.FC<DoctorPortraitFrameProps> = ({
  doctorName,
  qualification,
  specialization,
  hospitalName,
  doctorPhoto,
  variant = 'hero',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hasPhoto = Boolean(doctorPhoto) && !imgFailed;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/85 shadow-sm backdrop-blur-md ${
        variant === 'about' ? 'h-full min-h-[380px]' : 'h-full min-h-[420px]'
      }`}
    >
      {hasPhoto ? (
        <div className="relative h-full w-full min-h-[420px]">
          <img
            src={doctorPhoto}
            alt={`${doctorName} — ${qualification}, ${specialization} at ${hospitalName}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-6 pt-20 text-white">
            <p className="font-display text-xl font-bold tracking-tight">{doctorName}</p>
            <p className="mt-0.5 text-sm text-sky-200">
              {qualification} · {specialization}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative flex h-full min-h-[420px] flex-col justify-between bg-gradient-to-br from-slate-50 via-white to-sky-50/80 p-8">
          {/* Clinical Grid Pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(14, 165, 233, 0.18) 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-xs font-medium text-slate-600">
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              <span>{hospitalName}</span>
            </div>
            <span className="font-mono text-xs text-slate-400">DERMATOLOGY</span>
          </div>

          {/* Dignified Clinical Emblem Frame (No synthetic faces) */}
          <div className="relative my-auto flex flex-col items-center py-8 text-center">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-sky-200 bg-white shadow-sm">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-blue-700 to-cyan-600 text-white">
                <Stethoscope className="h-12 w-12 stroke-[1.75]" />
              </div>
            </div>
            <h3 className="mt-6 font-display text-2xl font-bold tracking-tight text-slate-900">
              {doctorName}
            </h3>
            <p className="mt-1 text-sm font-medium text-blue-700">
              {qualification} · {specialization}
            </p>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-500">
              Verified clinic profile frame. Upload Dr. Akshay Chavan&apos;s genuine portrait inside the
              Admin Portal to display it here.
            </p>
          </div>

          <div className="relative flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-cyan-600" />
              Direct Doctor Consultation
            </span>
            <span>Mumbra</span>
          </div>
        </div>
      )}
    </div>
  );
};
