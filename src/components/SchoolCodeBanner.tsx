import React, { useState } from 'react';
import { SchoolInfo } from '../types';
import { Key, Copy, Check } from 'lucide-react';

interface SchoolCodeBannerProps {
  schoolInfo: SchoolInfo;
}

export function SchoolCodeBanner({ schoolInfo }: SchoolCodeBannerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(schoolInfo.schoolCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white p-4 rounded-2xl shadow-sm border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/20 flex items-center justify-center text-blue-400 shrink-0">
          <Key className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-blue-300 uppercase tracking-wide">School Linking Code</span>
            <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-md border border-emerald-500/30">
              Active & Ready
            </span>
          </div>
          <p className="text-xs text-slate-300 font-medium mt-0.5">
            Share this unique code with teachers to auto-link them to{' '}
            <strong className="text-white">{schoolInfo.name}</strong> during signup.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0">
        <div className="bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-sm font-mono font-black text-blue-400 tracking-wider">
          {schoolInfo.schoolCode}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-3.5 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
