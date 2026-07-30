import React from 'react';
import { Sparkles, Crown, Zap, ShieldCheck, X, Check, Lock, ArrowRight, Clock } from 'lucide-react';
import { SchoolInfo, UserRole } from '../types';
import { computeSchoolSubscription } from '../lib/subscription';

interface UnlockPremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  schoolInfo: SchoolInfo | null;
  currentUserRole: UserRole;
  featureName?: string;
  onStartTrial: () => void;
  onUpgradePremium: () => void;
}

export const UnlockPremiumModal: React.FC<UnlockPremiumModalProps> = ({
  isOpen,
  onClose,
  schoolInfo,
  currentUserRole,
  featureName,
  onStartTrial,
  onUpgradePremium,
}) => {
  if (!isOpen) return null;

  const sub = computeSchoolSubscription(schoolInfo);
  const isAdmin =
  currentUserRole === 'Administrator' ||
  currentUserRole === 'School Admin';

  const premiumFeatures = [
    'AI Timetable Optimizer & Auto Repair',
    'Smart Proxy Engine & Candidate Ranking',
    'AI Explainability & Decision Audit Trace',
    'PDF, Excel & CSV Export Capabilities',
    'Teacher Workload & Classroom Utilization Analytics',
    'Health Dashboards & Optimization Scores',
    'All Future Premium ERP Modules',
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-indigo-500/30 text-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl relative space-y-6 my-auto">
        
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Icon & Title */}
        <div className="text-center space-y-3 pt-2">
          <div className="inline-flex relative">
            <span className="absolute inset-0 rounded-2xl bg-amber-500/20 animate-ping scale-110" />
            <div className="relative w-14 h-14 bg-gradient-to-tr from-amber-500 via-indigo-600 to-indigo-700 rounded-2xl flex items-center justify-center text-white shadow-lg border border-amber-400/30">
              <Crown className="w-7 h-7 text-amber-300 fill-amber-300" />
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-amber-300 mb-2 font-mono">
              <Sparkles className="w-3 h-3 text-amber-300" />
              {featureName ? `Locked: ${featureName}` : 'Premium Feature'}
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">
              Unlock Premium Features
            </h2>
          </div>
        </div>

        {/* Professional Message */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 text-xs md:text-sm text-slate-300 font-medium leading-relaxed">
          <p className="text-center">
            This feature is available with the <strong className="text-white font-bold">School Shuffle Premium Plan</strong>. Start your Free Trial or upgrade to Premium to unlock AI-powered timetable optimization, intelligent proxy management, advanced reporting, enterprise analytics, and all future Premium features.
          </p>
        </div>

        {/* Features Checklist */}
        <div className="space-y-2">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider font-mono block">
            Included in Premium & Free Trial:
          </span>
          <div className="grid grid-cols-1 gap-2 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            {premiumFeatures.map((feat, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <div className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Admin vs Non-Admin Actions */}
        {isAdmin ? (
          <div className="space-y-3 pt-2">
            {!sub.trialUsed ? (
              <button
                type="button"
                id="modal-start-free-trial-btn"
                onClick={() => {
                  onStartTrial();
                  onClose();
                }}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white font-black rounded-xl text-xs md:text-sm shadow-lg shadow-blue-900/30 transition-all flex items-center justify-center gap-2 cursor-pointer border border-blue-400/30"
              >
                <Clock className="w-4 h-4 text-blue-300" />
                <span>Start 14-Day Free Trial (No Card Required)</span>
                <ArrowRight className="w-4 h-4 text-blue-300" />
              </button>
            ) : null}

            <button
              type="button"
              id="modal-upgrade-premium-btn"
              onClick={() => {
                onUpgradePremium();
                onClose();
              }}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-emerald-600 to-emerald-700 hover:from-amber-400 hover:to-emerald-600 text-white font-black rounded-xl text-xs md:text-sm shadow-lg shadow-emerald-900/30 transition-all flex items-center justify-center gap-2 cursor-pointer border border-amber-300/30"
            >
              <Zap className="w-4 h-4 fill-amber-300 text-amber-300" />
              <span>Upgrade to Premium</span>
            </button>

            <button
              type="button"
              id="modal-maybe-later-btn"
              onClick={onClose}
              className="w-full py-2.5 bg-transparent hover:bg-slate-800 text-slate-400 hover:text-white font-bold rounded-xl text-xs transition-colors cursor-pointer text-center"
            >
              Maybe Later
            </button>
          </div>
        ) : (
          <div className="space-y-3 pt-2 text-center">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300 font-medium">
              Only School Administrators may activate Free Trial or manage Premium subscriptions. Please contact your school administrator.
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
