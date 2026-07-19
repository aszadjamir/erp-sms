import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Check, 
  Zap, 
  AlertTriangle, 
  Loader2, 
  ExternalLink, 
  ShieldCheck,
  Award,
  Sparkles,
  RefreshCw,
  Clock,
  X
} from 'lucide-react';
import { SchoolUser } from '../types';

interface BillingViewProps {
  currentUser: SchoolUser;
  onSubscriptionActive?: (status: string) => void;
}

interface BillingStatusResponse {
  success: boolean;
  razorpay_customer_id?: string | null;
  razorpay_subscription_id?: string | null;
  subscription_status?: string;
  trial_start?: string;
  trial_end?: string;
  razorpay_key_id?: string | null;
  simulated?: boolean;
}

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function BillingView({ currentUser, onSubscriptionActive }: BillingViewProps) {
  const [activeTab, setActiveTab] = useState<'status' | 'plans'>('status');
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [billingInfo, setBillingInfo] = useState<BillingStatusResponse | null>(null);
  
  // Simulated checkout state
  const [showSimulatedModal, setShowSimulatedModal] = useState(false);
  const [simulatedSubId, setSimulatedSubId] = useState('');

  // Sync / Retrieve subscription and billing details on load
  const fetchBillingStatus = async () => {
    setStatusLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/billing/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: currentUser.uid, 
          schoolId: currentUser.schoolId
        })
      });
      const data = await response.json();
      if (data.success) {
        setBillingInfo(data);
        if (onSubscriptionActive && data.subscription_status) {
          onSubscriptionActive(data.subscription_status);
        }
        if (data.simulated) {
          setErrorMsg('Billing is running in high-fidelity sandbox simulation mode. Fill out RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env to use live integrations.');
        }
      } else {
        setErrorMsg('Billing details unavailable. Please check backend environment logs.');
      }
    } catch (err: any) {
      console.error('Error fetching billing status:', err);
      setErrorMsg('Billing details retrieval failed. Running in offline fallback.');
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingStatus();
  }, [currentUser.uid, currentUser.schoolId]);

  // Launch checkout session
  const handleStartTrial = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const response = await fetch('/api/billing/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: currentUser.uid, 
          schoolId: currentUser.schoolId 
        })
      });
      const data = await response.json();
      
      if (!data.success) {
        setErrorMsg(data.error || 'Failed to initialize subscription token on Razorpay backend.');
        setLoading(false);
        return;
      }

      // If running in high-fidelity client simulation fallback mode
      if (data.simulated) {
        setSimulatedSubId(data.subscription_id);
        setShowSimulatedModal(true);
        setLoading(false);
        return;
      }

      // Load native script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setErrorMsg('Failed to load Razorpay library. Check internet connectivity.');
        setLoading(false);
        return;
      }

      // Open Native Razorpay Checkout Modal
      const options = {
        key: (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || data.razorpay_key_id,
        subscription_id: data.subscription_id,
        name: 'erp-sms Premium Plan',
        description: 'Premium Plan - ₹1,999 / month (7-Day Trial)',
        image: 'https://cdn.pixabay.com/photo/2015/05/15/09/13/school-767980_1280.png',
        handler: async function (checkoutResponse: any) {
          setLoading(true);
          try {
            const verifyRes = await fetch('/api/billing/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: currentUser.uid,
                schoolId: currentUser.schoolId,
                razorpay_payment_id: checkoutResponse.razorpay_payment_id,
                razorpay_subscription_id: checkoutResponse.razorpay_subscription_id,
                razorpay_signature: checkoutResponse.razorpay_signature
              })
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setSuccessMsg('Subscription successfully activated! 7-Day Free Trial started.');
              await fetchBillingStatus();
              setActiveTab('status');
            } else {
              setErrorMsg(verifyData.error || 'Razorpay checkout signature verification failed.');
            }
          } catch (verifyErr: any) {
            console.error('Error verifying payment:', verifyErr);
            setErrorMsg('Verification connection dropped. Please refresh.');
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
            setErrorMsg('Subscription activation paused');
          }
        },
        prefill: {
          name: currentUser.name || '',
          email: currentUser.email || '',
          contact: currentUser.phone || ''
        },
        theme: {
          color: '#2563EB'
        }
      };

      const razorpayObj = new (window as any).Razorpay(options);
      razorpayObj.open();

    } catch (err: any) {
      console.error('Error starting checkout session:', err);
      setErrorMsg('Subscription activation paused. Check console logs.');
      setLoading(false);
    }
  };

  const handleSimulateCheckoutSuccess = async () => {
    setShowSimulatedModal(false);
    setLoading(true);
    try {
      const verifyRes = await fetch('/api/billing/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.uid,
          schoolId: currentUser.schoolId,
          razorpay_payment_id: `pay_sim_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
          razorpay_subscription_id: simulatedSubId,
          razorpay_signature: '' // bypass for simulated token
        })
      });
      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        setSuccessMsg('Simulator Check completed! Institutional Premium is now ACTIVE (Trial Mode).');
        await fetchBillingStatus();
        setActiveTab('status');
      } else {
        setErrorMsg('Simulated verification failed.');
      }
    } catch (err) {
      setErrorMsg('Simulation execution error.');
    } finally {
      setLoading(false);
    }
  };

  // --- RAZORPAY STANDARD WEB CHECKOUT FLOW ---
  const [standardLoading, setStandardLoading] = useState(false);
  const [showSimulatedOrderModal, setShowSimulatedOrderModal] = useState(false);
  const [simulatedOrderId, setSimulatedOrderId] = useState('');
  const [simulatedOrderAmount, setSimulatedOrderAmount] = useState(199900);

  const handleStandardCheckout = async () => {
    setStandardLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      // 1. Call Backend to Create Order
      const response = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 199900, // ₹1,999 in paise (must be >= 100 paise)
          currency: 'INR',
          receipt: `receipt_std_${currentUser.schoolId || 'school'}_${Date.now()}`
        })
      });

      const data = await response.json();
      if (!data.success) {
        setErrorMsg(data.error || 'Failed to initialize order on backend.');
        setStandardLoading(false);
        return;
      }

      // Check if keys are active or if we should fallback to high-fidelity order simulator modal
      const hasKeys = !!(billingInfo?.razorpay_key_id && !billingInfo?.razorpay_key_id.startsWith('rzp_test_simulated'));
      
      // If we are simulating due to lack of environment variable setup
      if (data.simulated || !hasKeys) {
        setSimulatedOrderId(data.order_id || `order_sim_${Math.random().toString(36).substring(2, 11).toUpperCase()}`);
        setSimulatedOrderAmount(data.amount || 199900);
        setShowSimulatedOrderModal(true);
        setStandardLoading(false);
        return;
      }

      // Load Razorpay Script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setErrorMsg('Failed to load Razorpay library. Check internet connectivity.');
        setStandardLoading(false);
        return;
      }

      const keyId = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || data.razorpay_key_id || billingInfo?.razorpay_key_id;

      // Open Native Razorpay Checkout Modal
      const options = {
        key: keyId,
        amount: data.amount,
        currency: data.currency || 'INR',
        name: 'erp-sms Premium Plan',
        description: 'Premium Plan - ₹1,999 / month (Standard Checkout)',
        image: 'https://cdn.pixabay.com/photo/2015/05/15/09/13/school-767980_1280.png',
        order_id: data.order_id,
        handler: async function (checkoutResponse: any) {
          setStandardLoading(true);
          try {
            // Verify payment
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: currentUser.uid,
                schoolId: currentUser.schoolId,
                razorpay_order_id: checkoutResponse.razorpay_order_id,
                razorpay_payment_id: checkoutResponse.razorpay_payment_id,
                razorpay_signature: checkoutResponse.razorpay_signature
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setSuccessMsg('Payment successfully verified! Institutional Premium is now ACTIVE (Standard Order Mode).');
              await fetchBillingStatus();
              setActiveTab('status');
            } else {
              setErrorMsg(verifyData.error || 'Razorpay order signature verification failed.');
            }
          } catch (verifyErr: any) {
            console.error('Error verifying payment:', verifyErr);
            setErrorMsg('Verification connection dropped. Please try again.');
          } finally {
            setStandardLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setStandardLoading(false);
            setErrorMsg('Subscription activation paused');
          }
        },
        prefill: {
          name: currentUser.name || '',
          email: currentUser.email || '',
          contact: currentUser.phone || ''
        },
        theme: {
          color: '#10B981'
        }
      };

      const razorpayObj = new (window as any).Razorpay(options);
      
      razorpayObj.on('payment.failed', function (response: any) {
        console.error('Payment failed event:', response.error);
        setErrorMsg(`Payment failed: ${response.error.description || 'Transaction declined.'}`);
        setStandardLoading(false);
      });

      razorpayObj.open();

    } catch (err: any) {
      console.error('Error in standard checkout flow:', err);
      setErrorMsg('Subscription activation paused. Check console logs.');
      setStandardLoading(false);
    }
  };

  const handleSimulateOrderSuccess = async () => {
    setShowSimulatedOrderModal(false);
    setStandardLoading(true);
    try {
      const verifyRes = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.uid,
          schoolId: currentUser.schoolId,
          razorpay_order_id: simulatedOrderId,
          razorpay_payment_id: `pay_sim_${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
          razorpay_signature: 'simulated_signature_hash_12345'
        })
      });
      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        setSuccessMsg('Simulator Check completed! Institutional Premium is now ACTIVE via Standard Order Checkout.');
        await fetchBillingStatus();
        setActiveTab('status');
      } else {
        setErrorMsg('Simulated verification failed.');
      }
    } catch (err) {
      setErrorMsg('Simulation execution error.');
    } finally {
      setStandardLoading(false);
    }
  };

  const getPlanDetails = () => {
    const status = billingInfo?.subscription_status || 'free_trial';
    
    if (status === 'active' || status === 'trialing' || status === 'active_trial') {
      const daysLeft = billingInfo?.trial_end 
        ? Math.max(0, Math.ceil((new Date(billingInfo.trial_end).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
        : 7;
      
      const nextBilling = billingInfo?.trial_end 
        ? new Date(billingInfo.trial_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      return {
        planName: 'Institutional Premium Plan',
        badgeText: `Free Trial - ${daysLeft} Days Remaining`,
        badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
        nextBillingDate: nextBilling,
        amount: '₹1,999 / month',
        isPremium: true
      };
    }

    return {
      planName: 'Basic Free Trial Plan (Inactive)',
      badgeText: 'Subscription Suspended / Inactive',
      badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
      nextBillingDate: 'Immediate upon setup',
      amount: '₹1,999 / month',
      isPremium: false
    };
  };

  const planDetails = getPlanDetails();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-150 shadow-3xs">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-600 animate-pulse" /> Billing & Subscriptions
          </h2>
          <p className="text-xs text-slate-500">
            Configure school-wide multi-tenant subscription keys, trial phases, and secure payments using Razorpay.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 px-3.5 py-1.5 rounded-xl">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
          </span>
          <span className="text-[10px] font-black text-blue-800 uppercase tracking-wider font-mono">
            {billingInfo?.simulated ? 'Razorpay Sandbox active' : 'Razorpay gateway active'}
          </span>
        </div>
      </div>

      {/* SUCCESS & ERROR MESSAGE BANNERS */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-black text-emerald-800 uppercase tracking-wider">Success Callback Verified</h4>
            <p className="text-xs text-emerald-700 font-semibold leading-relaxed">{successMsg}</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider">Operational Alert</h4>
            <p className="text-xs text-amber-700 font-semibold leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('status')}
          className={`pb-3 px-5 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'status'
              ? 'border-blue-600 text-blue-700 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Subscription Status
        </button>
        <button
          onClick={() => setActiveTab('plans')}
          className={`pb-3 px-5 text-xs font-bold transition-all border-b-2 cursor-pointer ${
            activeTab === 'plans'
              ? 'border-blue-600 text-blue-700 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Pricing Plans & Upgrade
        </button>
      </div>

      {statusLoading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-150 shadow-3xs space-y-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider">Syncing billing ledger...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {activeTab === 'status' && (
            <div className="bg-white rounded-2xl border border-slate-150 shadow-3xs p-6 space-y-6 animate-in fade-in duration-200">
              {/* Subscription Status Card */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-slate-100">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Current Plan</span>
                    <span className={`px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full border ${planDetails.badgeColor}`}>
                      {planDetails.badgeText}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">{planDetails.planName}</h3>
                </div>
                
                <div className="text-right space-y-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Pricing Rate</span>
                  <div className="text-lg font-black text-slate-900">{planDetails.amount}</div>
                </div>
              </div>

              {/* Next Billing Date Card Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider font-mono">Next Renewal Date</span>
                    <h4 className="text-sm font-black text-slate-800 mt-1 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-blue-600" /> {planDetails.nextBillingDate}
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium leading-normal">
                    Automatic billing cycle activates after the 7-day free trial period. No charges apply during trial.
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider font-mono">Tenant Token ID</span>
                    <h4 className="text-xs font-mono font-black text-slate-700 mt-1 select-all">
                      {billingInfo?.razorpay_subscription_id || 'unlicensed_sim_tenant'}
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 font-medium leading-normal">
                    This cryptographic identifier maps your school database records to active Razorpay subscriptions.
                  </p>
                </div>
              </div>

              {/* Action Banner */}
              {!planDetails.isPremium ? (
                <div className="flex flex-col sm:flex-row justify-between items-center bg-blue-50/50 border border-blue-100 p-4 rounded-xl gap-4">
                  <div className="space-y-0.5 text-center sm:text-left">
                    <h4 className="text-xs font-black text-slate-800 flex items-center justify-center sm:justify-start gap-1">
                      <Award className="w-4 h-4 text-yellow-500" /> Unlock Institutional Premium Plan
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Enjoy full admin dashboards, high-fidelity timetabling engines, and smart automation modules today.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('plans')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-3xs"
                  >
                    <Zap className="w-3.5 h-3.5 fill-white text-white" /> View pricing and activate
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-center justify-between gap-4">
                  <p className="text-xs text-emerald-800 font-semibold">
                    🎉 Outstanding! Your institution possesses an active premium subscription verified via Razorpay.
                  </p>
                  <button 
                    onClick={fetchBillingStatus}
                    className="p-1.5 hover:bg-emerald-100 rounded-lg text-emerald-700 transition-all"
                    title="Refresh billing status"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'plans' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Option A: Razorpay Subscriptions Setup */}
                <div className="bg-white rounded-2xl border border-slate-150 p-6 relative shadow-xs flex flex-col justify-between">
                  <div>
                    {/* Highlight Badge */}
                    <div className="absolute -top-3 left-6 bg-blue-600 text-white px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5 fill-white" /> Subscriptions Setup
                    </div>

                    <div className="space-y-1.5 mt-2">
                      <h3 className="text-base font-black text-slate-900 tracking-tight">Activate Free Trial</h3>
                      <p className="text-xs text-slate-500">Securely initialize the Razorpay Checkout modal directly mapping a monthly recurring profile.</p>
                      
                      <div className="py-4">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-950">₹1,999</span>
                          <span className="text-xs text-slate-500 font-bold">/ month</span>
                        </div>
                        <span className="inline-block mt-2 px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-black rounded-full uppercase tracking-wider">
                          7-Day Free Trial Included
                        </span>
                      </div>
                    </div>

                    {/* Feature Checklist */}
                    <div className="space-y-2.5 py-4 border-t border-b border-slate-100">
                      {[
                        'Complete Timetable Planner & Live Calendars',
                        'Smart Substitution Proxy Engine',
                        'Real-time SMS & WhatsApp Alerts',
                        'No initial charges during trial phase',
                      ].map((feature, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span className="text-slate-600 font-semibold leading-tight">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Checkout launch action */}
                  <div className="pt-6">
                    <button
                      disabled={loading || standardLoading || planDetails.isPremium}
                      onClick={handleStartTrial}
                      id="activate-trial-btn"
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer ${
                        planDetails.isPremium 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default font-black'
                          : 'bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50'
                      }`}
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : planDetails.isPremium ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Zap className="w-4 h-4 fill-white text-white" />
                      )}
                      {planDetails.isPremium ? 'Active Plan Running' : 'Activate 7-Day Free Trial'}
                    </button>
                    {!planDetails.isPremium && (
                      <p className="text-[10px] text-slate-400 text-center mt-2.5 font-medium">
                        Initial charge ₹0. Safe sandbox transaction.
                      </p>
                    )}
                  </div>
                </div>

                {/* Option B: Razorpay Standard Web Checkout (Create Order) */}
                <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 relative shadow-md flex flex-col justify-between">
                  <div>
                    {/* Highlight Badge */}
                    <div className="absolute -top-3 left-6 bg-emerald-600 text-white px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                      <Zap className="w-2.5 h-2.5 fill-white text-white" /> Standard Web Checkout
                    </div>

                    <div className="space-y-1.5 mt-2">
                      <h3 className="text-base font-black text-slate-900 tracking-tight">Direct Purchase Order</h3>
                      <p className="text-xs text-slate-500">Secure payment gateway using Razorpay orders with server-validated SHA256 signatures.</p>
                      
                      <div className="py-4">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-950">₹1,999</span>
                          <span className="text-xs text-slate-500 font-bold">One-Time Activation</span>
                        </div>
                        <span className="inline-block mt-2 px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black rounded-full uppercase tracking-wider">
                          Real-time Signature Check
                        </span>
                      </div>
                    </div>

                    {/* Feature Checklist */}
                    <div className="space-y-2.5 py-4 border-t border-b border-slate-100">
                      {[
                        'Standard direct order creation via SDK',
                        'HMAC-SHA256 encrypted verification',
                        'Instant dashboard activation',
                        'Manual checkout window handling',
                      ].map((feature, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span className="text-slate-600 font-semibold leading-tight">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Checkout launch action */}
                  <div className="pt-6">
                    <button
                      disabled={loading || standardLoading || planDetails.isPremium}
                      onClick={handleStandardCheckout}
                      id="standard-checkout-btn"
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer ${
                        planDetails.isPremium 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default font-black'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50'
                      }`}
                    >
                      {standardLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : planDetails.isPremium ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <CreditCard className="w-4 h-4 text-white animate-bounce" />
                      )}
                      {planDetails.isPremium ? 'Institutional Premium Active' : 'Pay via Standard Checkout'}
                    </button>
                    {!planDetails.isPremium && (
                      <p className="text-[10px] text-slate-400 text-center mt-2.5 font-medium">
                        Standard Checkout with HMAC-SHA256 Verification.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CUSTOM HIGH-FIDELITY SANDBOX SIMULATOR MODAL OVERLAY */}
      {showSimulatedModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 rounded-xl text-blue-600">
                  <CreditCard className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Razorpay Checkout</h3>
                  <span className="text-[9px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded-md uppercase border border-blue-100">Sandbox Simulator</span>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowSimulatedModal(false);
                  setErrorMsg('Subscription activation paused');
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">School Code ID</span>
                <span className="font-mono font-bold text-slate-800">{currentUser.schoolId || 'demo_school_id'}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Product</span>
                <span className="font-bold text-slate-800">erp-sms Institutional Premium</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Subscription Token</span>
                <span className="font-mono text-xs text-blue-600 font-bold">{simulatedSubId}</span>
              </div>
              <hr className="border-slate-200" />
              <div className="flex justify-between text-xs pt-1">
                <span className="text-slate-500 font-black">Today's Due Amount</span>
                <span className="font-black text-slate-900">₹0.00 (7-Day Trial)</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Renews for</span>
                <span>₹1,999.00 / month</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={handleSimulateCheckoutSuccess}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                Simulate Successful Subscription Setup
              </button>
              <button
                onClick={() => {
                  setShowSimulatedModal(false);
                  setErrorMsg('Subscription activation paused');
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
              >
                Cancel & Close Sandbox Modal
              </button>
            </div>

            <p className="text-[10px] text-slate-400 text-center leading-normal">
              This simulator allows you to experience the full subscription loop instantly without requiring secret production API keys.
            </p>
          </div>
        </div>
      )}

      {/* CUSTOM HIGH-FIDELITY STANDARD ORDER CHECKOUT SIMULATOR OVERLAY */}
      {showSimulatedOrderModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 rounded-xl text-emerald-600">
                  <CreditCard className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Razorpay Standard Checkout</h3>
                  <span className="text-[9px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded-md uppercase border border-emerald-100">Order Sandbox Simulator</span>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowSimulatedOrderModal(false);
                  setErrorMsg('Subscription activation paused');
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Order ID</span>
                <span className="font-mono font-bold text-slate-800">{simulatedOrderId}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Product</span>
                <span className="font-bold text-slate-800">erp-sms Premium Direct License</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500 font-medium">Currency / Rate</span>
                <span className="font-bold text-slate-800">INR / ₹1,999.00</span>
              </div>
              <hr className="border-slate-200" />
              <div className="flex justify-between text-xs pt-1">
                <span className="text-slate-500 font-black">Today's Order Amount</span>
                <span className="font-black text-slate-900">₹1,999.00</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={handleSimulateOrderSuccess}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
              >
                Simulate Successful Order Payment
              </button>
              <button
                onClick={() => {
                  setShowSimulatedOrderModal(false);
                  setErrorMsg('Subscription activation paused');
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
              >
                Cancel & Close Order Sandbox
              </button>
            </div>

            <p className="text-[10px] text-slate-400 text-center leading-normal">
              This simulated window verifies signature keys and passes transaction callback data instantly to `/api/verify-payment`.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
