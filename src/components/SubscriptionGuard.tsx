import React, { useMemo } from 'react';
import { 
  Lock, 
  Zap, 
  Check, 
  ShieldAlert, 
  Sparkles, 
  Clock, 
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  GraduationCap
} from 'lucide-react';

interface GuardUser {
  isLoggedIn: boolean;
  hasActivatedTrial: boolean;
  trialStartDate: string | null;
  isPremiumPaid: boolean;
}

interface SubscriptionGuardProps {
  user: GuardUser;
  activeTab?: string;
  onActivateTrial: () => void;
  onSelectPayment: () => void;
  children: React.ReactNode;
}

export default function SubscriptionGuard({ 
  user, 
  activeTab,
  onActivateTrial, 
  onSelectPayment, 
  children 
}: SubscriptionGuardProps) {
  
  // Calculate if access is allowed
  const hasAccess = useMemo(() => {
    if (!user.isLoggedIn) {
      return true; // Let non-logged in or guest view see login screen (Login handles inside App.tsx)
    }
    if (activeTab === 'billing') {
      return true; // Always allow user to view the billing/checkout screen to upgrade
    }
    if (user.isPremiumPaid) {
      return true;
    }
    if (user.hasActivatedTrial && user.trialStartDate) {
      const start = new Date(user.trialStartDate);
      const now = new Date();
      const diffTime = now.getTime() - start.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      // Trial is valid for exactly 7 days (including fraction)
      return diffDays >= 0 && diffDays <= 7;
    }
    return false;
  }, [user, activeTab]);

  // If user has access, render children directly
  if (hasAccess) {
    return <>{children}</>;
  }

  // Calculate if the trial is already used/expired
  const isTrialExpired = user.hasActivatedTrial && (!user.trialStartDate || (() => {
    const start = new Date(user.trialStartDate);
    const now = new Date();
    const diffTime = now.getTime() - start.getTime();
    return diffTime / (1000 * 60 * 60 * 24) > 7;
  })());

  return (
    <div className="fixed inset-0 bg-[#0f172a] text-slate-100 z-50 flex flex-col justify-center items-center p-4 md:p-8 overflow-y-auto selection:bg-blue-500/20 selection:text-blue-200">
      {/* Background soft glowing ambient highlights */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />

      <div className="max-w-4xl w-full space-y-8 relative z-10 my-auto py-8">
        
        {/* Top Lock Badge & Main Header Section */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex relative">
            {/* Pulsing ring indicator */}
            <span className="absolute inset-0 rounded-2xl bg-blue-500/20 animate-ping scale-110 duration-1000" />
            <div className="relative w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg border border-blue-400/30">
              <Lock className="w-6 h-6 animate-pulse" />
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-950/80 border border-blue-800/60 rounded-full text-[10px] font-black uppercase tracking-wider text-blue-400 font-mono">
              <ShieldAlert className="w-3 h-3 text-blue-400" /> Subscription Required
            </span>
            <h2 className="text-2xl md:text-3.5xl font-black text-white tracking-tight leading-tight">
              Institutional Access Suspended
            </h2>
            <p className="text-xs md:text-sm text-slate-400 font-medium leading-relaxed">
              Your school ERP portal substitute management database is currently locked. Activate your 7-Day Free Trial or configure your Premium subscription key to continue.
            </p>
          </div>
        </div>

        {/* Option Cards Layout (Card A vs Card B Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          
          {/* Card A: 7-Day Free Trial Option */}
          <div className={`bg-[#1e293b]/90 border rounded-3xl p-6 md:p-8 flex flex-col justify-between transition-all duration-300 relative ${
            isTrialExpired 
              ? 'border-slate-800 opacity-60' 
              : 'border-slate-800 hover:border-slate-700 hover:bg-[#1e293b] hover:shadow-lg'
          }`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-blue-950 text-blue-400 rounded-2xl border border-blue-900/50">
                  <Clock className="w-5 h-5" />
                </div>
                {!isTrialExpired ? (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-400 bg-blue-950/60 border border-blue-900 px-2 py-0.5 rounded-full">
                    No card required
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400 bg-red-950/60 border border-red-900/50 px-2 py-0.5 rounded-full">
                    Expired
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-black text-white tracking-tight">7-Day Free Trial</h3>
                <p className="text-xs text-slate-400 font-medium leading-relaxed">
                  Evaluate complete timetable resolvers, smart substitution recommendations, and administrative control panels completely free of charge.
                </p>
              </div>

              {/* Free Trial Feature list */}
              <div className="space-y-2.5 pt-2">
                {[
                  'Full database diagnostics access',
                  'High-fidelity timetabling matrix',
                  'Unlimited scheduling proxies',
                  'SMS, Email, WhatsApp alert simulators'
                ].map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[11px] font-medium text-slate-300">
                    <Check className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8">
              {isTrialExpired ? (
                <button
                  disabled
                  className="w-full py-3 bg-slate-800/50 text-slate-500 rounded-xl text-xs font-bold border border-slate-700/30 flex items-center justify-center gap-2 cursor-not-allowed"
                >
                  <AlertCircle className="w-4 h-4" /> 7-Day Free Trial Expired
                </button>
              ) : (
                <button
                  onClick={onActivateTrial}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md hover:shadow-blue-500/15"
                >
                  Activate 7-Day Trial <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <p className="text-[10px] text-slate-500 text-center mt-2.5 font-medium">
                Limit: One trial activation per institution database.
              </p>
            </div>
          </div>

          {/* Card B: Premium Institutional License */}
          <div className="bg-[#1e293b]/90 border-2 border-emerald-500 rounded-3xl p-6 md:p-8 flex flex-col justify-between transition-all duration-300 relative shadow-xl shadow-emerald-950/10 hover:shadow-emerald-950/20">
            {/* Best choice badge */}
            <div className="absolute -top-3.5 left-8 bg-emerald-600 text-white px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-md flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 fill-white text-white" /> Recommended Choice
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-emerald-950 text-emerald-400 rounded-2xl border border-emerald-900/50">
                  <Zap className="w-5 h-5 fill-emerald-400" />
                </div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-900 px-2 py-0.5 rounded-full">
                  Instant Activation
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-black text-white tracking-tight flex items-center gap-2">
                  Institutional Premium Plan
                </h3>
                <p className="text-xs text-slate-400 font-medium leading-relaxed">
                  Unlock permanent premium capabilities mapped directly to your Razorpay database ledger with instant PDF receipt documentation.
                </p>
              </div>

              {/* Pricing breakdown info */}
              <div className="bg-[#0f172a]/60 border border-slate-850 p-3 rounded-xl flex justify-between items-baseline">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">License Fee</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-black text-white">₹1,999</span>
                  <span className="text-[10px] text-slate-400 font-bold">/ Month</span>
                </div>
              </div>

              {/* Premium Features Checklist */}
              <div className="space-y-2.5 pt-1">
                {[
                  'Standard Razorpay checkouts',
                  'HMAC-SHA256 signature security',
                  'Printable PDF Transaction Receipts',
                  '24/7 dedicated system support'
                ].map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[11px] font-medium text-slate-300">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8">
              <button
                onClick={onSelectPayment}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-900/10 hover:shadow-emerald-500/15"
              >
                <Zap className="w-3.5 h-3.5 fill-white" /> Unlock Premium Access
              </button>
              <p className="text-[10px] text-slate-500 text-center mt-2.5 font-medium">
                Verified dynamically in sandbox simulation or live modes.
              </p>
            </div>
          </div>

        </div>

        {/* Small Footer Branding / Credits */}
        <div className="text-center pt-4 text-[10px] text-slate-500 font-medium flex items-center justify-center gap-1.5">
          <GraduationCap className="w-3.5 h-3.5 text-slate-600" />
          <span>ERP Substitute Management System</span>
          <span className="text-slate-700">•</span>
          <span>Enterprise Secured Shield</span>
        </div>

      </div>
    </div>
  );
}
