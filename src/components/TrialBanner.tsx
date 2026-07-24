import React from 'react';
import { Clock, Sparkles, Zap, Lock, Crown, ArrowRight } from 'lucide-react';
import { SchoolInfo, UserRole } from '../types';
import { computeSchoolSubscription } from '../lib/subscription';

interface TrialBannerProps {
  schoolInfo: SchoolInfo | null;
  currentUserRole: UserRole;
  onStartTrial: () => void;
  onUpgradePremium: () => void;
}

export const TrialBanner: React.FC<TrialBannerProps> = ({
  schoolInfo,
  currentUserRole,
  onStartTrial,
  onUpgradePremium,
}) => {
  const sub = computeSchoolSubscription(schoolInfo);
  const isAdmin = currentUserRole === 'School Admin' || currentUserRole === 'Super Admin';

  // Format expiry date
  const expiryFormatted = sub.trialEndDate
    ? new Date(sub.trialEndDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'N/A';

  const subExpiryFormatted = sub.subscriptionExpiry
    ? new Date(sub.subscriptionExpiry).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'N/A';

  if (sub.plan === 'Premium') {
    return (
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 border border-amber-500/30 text-white rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
            <Crown className="w-5 h-5 fill-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-white">⚡ Premium Subscription Active</span>
              <span className="text-[10px] bg-amber-400/20 text-amber-300 font-extrabold px-2 py-0.5 rounded-full border border-amber-400/30">
                Full Access
              </span>
            </div>
            <p className="text-xs text-amber-200/80 font-medium mt-0.5">
              All AI Optimizers, Smart Proxies, Analytics, and Exports are 100% unlocked for your school tenant. Expiry: {subExpiryFormatted}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (sub.trialActive) {
    return (
      <div className="bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border border-indigo-400/30 text-white rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-300 shrink-0 shadow-inner">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-sm text-white">🎉 Free Trial Active</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-extrabold px-2 py-0.5 rounded-full border border-emerald-400/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Premium Features Unlocked
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium mt-0.5 flex items-center gap-3 flex-wrap">
              <span>Plan: <strong>Free Trial</strong></span>
              <span>•</span>
              <span className="text-amber-300 font-bold">Remaining: {sub.remainingTrialDays} Days</span>
              <span>•</span>
              <span>Expiry: {expiryFormatted}</span>
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            id="banner-upgrade-premium-btn"
            onClick={onUpgradePremium}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black py-2 px-4 rounded-xl text-xs shadow-sm transition-all cursor-pointer shrink-0 self-stretch md:self-auto justify-center border border-amber-300/40"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-950" />
            <span>Upgrade to Premium</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  // Free Plan (Not trial / trial expired)
  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-700 text-white rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 shrink-0">
          <Lock className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm text-white">Free Plan Active</span>
            <span className="text-[10px] bg-amber-400/20 text-amber-300 font-extrabold px-2 py-0.5 rounded-full border border-amber-400/30">
              {sub.trialUsed ? 'Trial Expired' : 'Trial Available'}
            </span>
          </div>
          <p className="text-xs text-slate-300 font-medium mt-0.5">
            Core ERP functionality is enabled. Activate your 14-Day Free Trial or Upgrade to Premium to unlock AI Timetable Optimizer, Smart Proxy Engine, PDF/Excel Exports & Advanced Analytics.
          </p>
        </div>
      </div>

      {isAdmin && (
        <div className="flex items-center gap-2 shrink-0 self-stretch md:self-auto justify-center">
          {!sub.trialUsed && (
            <button
              type="button"
              id="banner-start-trial-btn"
              onClick={onStartTrial}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-3.5 rounded-xl text-xs shadow-xs transition-all cursor-pointer shrink-0 border border-blue-400/30"
            >
              <Clock className="w-3.5 h-3.5 text-blue-200" />
              <span>Start 14-Day Free Trial</span>
            </button>
          )}
          <button
            type="button"
            id="banner-free-upgrade-btn"
            onClick={onUpgradePremium}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black py-2 px-3.5 rounded-xl text-xs shadow-xs transition-all cursor-pointer shrink-0 border border-amber-300/30"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-950" />
            <span>Upgrade to Premium</span>
          </button>
        </div>
      )}
    </div>
  );
};
