import React, { useMemo } from 'react';
import { Crown, Sparkles, Check, Clock, Zap, ShieldCheck, ArrowRight, Lock, AlertCircle } from 'lucide-react';
import { SchoolInfo, UserRole } from '../types';
import { computeSchoolSubscription } from '../lib/subscription';

interface SubscriptionCardProps {
  schoolInfo: SchoolInfo | null;
  currentUserRole: UserRole;
  onStartTrial: () => void;
  onUpgradePremium: () => void;
  onManageSubscription?: () => void;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  schoolInfo,
  currentUserRole,
  onStartTrial,
  onUpgradePremium,
  onManageSubscription,
}) => {
  const sub = useMemo(() => computeSchoolSubscription(schoolInfo), [schoolInfo]);
  const isAdmin =
  currentUserRole === 'Administrator';

  const expiryFormatted = sub.trialEndDate
    ? new Date(sub.trialEndDate).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : sub.subscriptionExpiry
    ? new Date(sub.subscriptionExpiry).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'N/A';

  const trialStatusText = !sub.trialUsed
    ? 'Not Started'
    : sub.trialActive
    ? 'Active'
    : 'Expired';

  const features = [
    'AI Timetable Optimizer & Auto Repair',
    'Smart Proxy Engine & Candidate Ranking',
    'PDF, Excel & CSV Export Suite',
    'AI Explainability & Decision Audit Logs',
    'Teacher Workload & Utilization Reports',
  ];

  return (
    <div id="admin-subscription-card" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 relative overflow-hidden">
      {/* Top Header Badge */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm ${
            sub.plan === 'Premium'
              ? 'bg-gradient-to-tr from-amber-500 to-amber-600'
              : sub.trialActive
              ? 'bg-gradient-to-tr from-blue-600 to-indigo-600'
              : 'bg-slate-800'
          }`}>
            {sub.plan === 'Premium' ? (
              <Crown className="w-6 h-6 fill-white text-white" />
            ) : sub.trialActive ? (
              <Clock className="w-6 h-6 text-white animate-pulse" />
            ) : (
              <Lock className="w-6 h-6 text-amber-400" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base text-slate-900">Institutional Subscription Status</h3>
              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                sub.plan === 'Premium'
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : sub.trialActive
                  ? 'bg-blue-100 text-blue-800 border-blue-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}>
                {sub.plan === 'Premium' ? 'Premium Plan' : sub.trialActive ? 'Free Trial Active' : 'Free Plan'}
              </span>
            </div>
            <p className="text-xs text-slate-700 font-medium mt-0.5">
              Multi-Tenant Subscription Ledger • {schoolInfo?.name || 'School Tenant'}
            </p>
          </div>
        </div>

        {sub.isPremium && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Premium Active
          </span>
        )}
      </div>

      {/* Grid of Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
        <div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Current Plan</span>
          <span className="text-sm font-black text-slate-800 mt-0.5 block">{sub.plan}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Trial Status</span>
          <span className={`text-sm font-black mt-0.5 block ${
            sub.trialActive ? 'text-blue-600' : sub.trialUsed ? 'text-slate-700' : 'text-emerald-600'
          }`}>
            {trialStatusText}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Remaining Trial Days</span>
          <span className="text-sm font-black text-slate-800 mt-0.5 block font-mono">
            {sub.remainingTrialDays} {sub.remainingTrialDays === 1 ? 'Day' : 'Days'}
          </span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Expiry Date</span>
          <span className="text-sm font-black text-slate-800 mt-0.5 block font-mono">
            {expiryFormatted}
          </span>
        </div>
      </div>

      {/* Included Features List */}
      <div>
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2 font-mono">
          Unlocked Capabilities ({sub.isPremium ? 'All Features Active' : 'Basic ERP Active'})
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {features.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                sub.isPremium
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border-slate-300'
              }`}>
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </div>
              <span className={sub.isPremium ? 'text-slate-800 font-bold' : 'text-slate-700'}>{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      {isAdmin && (
        <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-slate-100">
          {!sub.trialUsed && !sub.isPremium && (
            <button
              type="button"
              id="subscription-card-trial-btn"
              onClick={onStartTrial}
              className="flex-1 min-w-[160px] py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Clock className="w-4 h-4 text-blue-200" />
              <span>Start 14-Day Free Trial</span>
            </button>
          )}

          {sub.plan !== 'Premium' && (
            <button
              type="button"
              id="subscription-card-upgrade-btn"
              onClick={onUpgradePremium}
              className="flex-1 min-w-[160px] py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs border border-amber-400/40"
            >
              <Zap className="w-4 h-4 fill-slate-950" />
              <span>Upgrade to Premium</span>
            </button>
          )}

          {onManageSubscription && (
            <button
              type="button"
              id="subscription-card-manage-btn"
              onClick={onManageSubscription}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Manage Subscription</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
