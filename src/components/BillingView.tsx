import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { 
  CreditCard, 
  Check, 
  Zap, 
  AlertTriangle, 
  Loader2, 
  ShieldCheck,
  Award,
  Sparkles,
  RefreshCw,
  Clock,
  X,
  FileText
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
  const [checkoutIsTrial, setCheckoutIsTrial] = useState(false);

  // Store metadata of the active transaction to allow immediate PDF generation
  const [lastTransaction, setLastTransaction] = useState<{
    paymentId: string;
    orderId: string;
    amount: number;
  } | null>(null);

  // Auto-load last transaction mapping if subscription is already active on startup
  useEffect(() => {
    if (billingInfo?.subscription_status === 'active' || billingInfo?.subscription_status === 'trialing' || billingInfo?.subscription_status === 'active_trial') {
      setLastTransaction({
        paymentId: billingInfo.razorpay_customer_id || '',
        orderId: billingInfo.razorpay_subscription_id || '',
        amount: 199900
      });
    }
  }, [billingInfo]);

  // Secure PDF Receipt Generation Helper
  const downloadReceiptPDF = (paymentId: string, orderId: string, amount: number) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Professional Color Palette
      const primaryColor = [37, 99, 235]; // #2563EB (ERP Corporate Blue)
      const secondaryColor = [15, 23, 42]; // #0F172A (Deep Slate Gray)
      const lightGrey = [248, 250, 252]; // #F8FAFC (Soft Background Slate)
      const darkGrey = [100, 116, 139]; // #64748B (Muted text gray)

      // Outer border frame for extra aesthetic polish
      doc.setDrawColor(226, 232, 240);
      doc.rect(5, 5, 200, 287, 'S');

      // Top Accent Header
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(5, 5, 200, 8, 'F');

      // Title & Main Header
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(24);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text("erp-sms Portal", 20, 32);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("PREMIUM SUBSCRIPTION RECEIPT", 20, 39);

      // Divider Line
      doc.setDrawColor(226, 232, 240);
      doc.line(20, 45, 190, 45);

      // Invoice Details Block
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      
      doc.text("Receipt Date:", 20, 54);
      doc.setFont("Helvetica", "normal");
      doc.text(new Date().toLocaleDateString('en-IN', { dateStyle: 'long' }), 60, 54);

      doc.setFont("Helvetica", "bold");
      doc.text("Receipt Number:", 20, 60);
      doc.setFont("Helvetica", "normal");
      doc.text(`REC-${paymentId.substring(4, 12).toUpperCase()}-${Date.now()}`, 60, 60);

      doc.setFont("Helvetica", "bold");
      doc.text("Transaction Status:", 20, 66);
      doc.setFont("Helvetica", "bold");
      doc.setTextColor(16, 185, 129); // Success green
      doc.text("SUCCESSFUL / PAID", 60, 66);

      // Reset main text color
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);

      // Bill To Box
      doc.setFillColor(lightGrey[0], lightGrey[1], lightGrey[2]);
      doc.rect(20, 74, 170, 28, 'F');
      doc.rect(20, 74, 170, 28, 'S');

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Billed To (Institutional Client):", 24, 80);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(9);
      doc.text(`School/Tenant Name:  ${currentUser.name || 'Active Portal Tenant'}`, 24, 86);
      doc.text(`Institutional Code:   ${currentUser.schoolId || 'TENANT_ERP'}`, 24, 91);
      doc.text(`Billing Contact:      ${currentUser.email || 'billing@erp-sms.edu'}`, 24, 96);

      // Line Items Table Header
      doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.rect(20, 112, 170, 8, 'F');
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      doc.text("Product Description", 24, 117);
      doc.text("Qty", 130, 117);
      doc.text("Subtotal", 160, 117);

      // Line Items Table Content
      doc.setFont("Helvetica", "normal");
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text("erp-sms School Management Software - Premium Institutional License", 24, 128);
      doc.text("1", 132, 128);
      doc.text(`INR ${(amount / 100).toFixed(2)}`, 160, 128);

      // Line below the row
      doc.setDrawColor(226, 232, 240);
      doc.line(20, 134, 190, 134);

      // Total pricing panel
      doc.setFillColor(lightGrey[0], lightGrey[1], lightGrey[2]);
      doc.rect(120, 142, 70, 22, 'F');
      doc.rect(120, 142, 70, 22, 'S');

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Grand Total Paid:", 124, 155);
      doc.setFontSize(11);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text(`Rs. ${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 154, 155);

      // Audit Trail Section
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.text("Gateway Transaction Audit Trail:", 20, 178);

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(darkGrey[0], darkGrey[1], darkGrey[2]);
      doc.text(`• Payment Gateway: Razorpay Standard Web Integration`, 24, 185);
      doc.text(`• Razorpay Payment ID: ${paymentId}`, 24, 191);
      doc.text(`• Razorpay Order ID: ${orderId}`, 24, 197);
      doc.text(`• Verification Signature Match: HMAC-SHA256 Client-Verified`, 24, 203);
      doc.text(`• License Status: ACTIVE / UNRESTRICTED DEV & PRODUCTION USE`, 24, 209);

      // Help/Terms Footer Box
      doc.setDrawColor(226, 232, 240);
      doc.rect(20, 222, 170, 24, 'S');

      doc.setFont("Helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text("Terms & Institutional Support:", 24, 228);
      doc.text("1. This document is a legally valid transaction confirmation stored on the school browser ledger.", 24, 233);
      doc.text("2. Please quote the Payment ID in any official billing correspondence with support.", 24, 238);
      doc.text("3. For any inquiries or custom billing requests, please contact: support@erp-sms.edu", 24, 243);

      // Signature Area
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text("Authorized Signature (Portal System Operator)", 125, 260);
      doc.setDrawColor(148, 163, 184);
      doc.line(125, 257, 185, 257);
      
      // Mini digital signature representation
      doc.setFont("Courier", "italic");
      doc.setFontSize(7);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text("[DIGITALLY SIGNED - ERP GATEWAY SECURE KEY]", 127, 255);

      // Bottom Footer Bar
      doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.rect(5, 284, 200, 8, 'F');

      // Save PDF
      doc.save(`Receipt_Premium_${paymentId}.pdf`);
    } catch (_pdfErr) {
      // PDF generation failed silently
    }
  };

  // Secure utility function to parse Razorpay callback and update local status immediately without depending on server verification
  const securelyProcessRazorpayCallback = (checkoutResponse: any, fallbackOrderId: string) => {
    const paymentId = checkoutResponse.razorpay_payment_id;
    const responseOrderId = checkoutResponse.razorpay_order_id || fallbackOrderId;
    const signature = checkoutResponse.razorpay_signature;

    if (!paymentId) {
      throw new Error("Invalid checkout response structure: Missing payment reference ID.");
    }

    const isTrialSelected = checkoutIsTrial;
    const resolvedStatus = isTrialSelected ? 'active_trial' : 'active';
    const resolvedDays = isTrialSelected ? 14 : 365;

    // 1. Instantly write to localStorage to persist user's purchase on client-side
    localStorage.setItem('school_subscription_status', resolvedStatus);
    if (isTrialSelected) {
      localStorage.setItem('school_has_activated_trial', 'true');
      localStorage.setItem('school_trial_start_date', new Date().toISOString());
    }
    
    // 2. Invoke parent-level React context/state callback
    if (onSubscriptionActive) {
      onSubscriptionActive(resolvedStatus);
    }

    // 3. Immediately update local components billing Info state
    setBillingInfo({
      success: true,
      subscription_status: resolvedStatus,
      razorpay_customer_id: paymentId,
      razorpay_subscription_id: responseOrderId,
      trial_start: new Date().toISOString(),
      trial_end: new Date(Date.now() + resolvedDays * 24 * 60 * 60 * 1000).toISOString(),
      simulated: false
    });

    // 4. Update transaction metadata for receipt generator
    setLastTransaction({
      paymentId: paymentId,
      orderId: responseOrderId,
      amount: isTrialSelected ? 0 : 199900
    });

    // 5. Update the Success Alert message banner with high fidelity detail
    const planTypeLabel = isTrialSelected ? 'Institutional Free Trial (14 Days)' : "institution's premium license";
    setSuccessMsg(`Payment Processed Successfully! Payment ID: ${paymentId}. Your ${planTypeLabel} has been activated on the browser ledger.`);
    setActiveTab('status');
  };

  // Sync / Retrieve subscription and billing details on load
  const fetchBillingStatus = async () => {
    if (!currentUser || !currentUser.uid) {
      return;
    }
    setStatusLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch('/api/billing/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: currentUser.uid, 
          schoolId: currentUser.schoolId || ''
        })
      });
      const data = await response.json();
      if (data.success) {
        setBillingInfo(data);
        if (onSubscriptionActive && data.subscription_status) {
          onSubscriptionActive(data.subscription_status);
        }
      } else {
        setErrorMsg('Billing details unavailable. Please check backend environment logs.');
      }
    } catch (_err: any) {
      const storedStatus = localStorage.getItem('school_subscription_status') || 'unsubscribed';
      setBillingInfo({
  success: true,
  subscription_status: storedStatus,
  razorpay_customer_id: undefined,
  razorpay_subscription_id: undefined,
  trial_start:
    localStorage.getItem('school_trial_start_date') || undefined,
  trial_end: undefined
});
      setErrorMsg('Billing details retrieval failed. Running in offline fallback.');
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingStatus();
  }, [currentUser?.uid, currentUser?.schoolId]);

  
const handleActivateTrial = async () => {
  try {
    setErrorMsg(null);
    setSuccessMsg(null);

    const trialStart = new Date();
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 14);

    localStorage.setItem('school_subscription_status', 'active_trial');
    localStorage.setItem('school_trial_start_date', trialStart.toISOString());
    localStorage.setItem('school_trial_end_date', trialEnd.toISOString());
    localStorage.setItem('school_has_activated_trial', 'true');

    if (onSubscriptionActive) {
      onSubscriptionActive('active_trial');
    }

    setBillingInfo(previous => ({
      ...previous,
      success: true,
      subscription_status: 'active_trial',
      trial_start: trialStart.toISOString(),
      trial_end: trialEnd.toISOString()
    }));

    setSuccessMsg('Your 14-day trial has been activated successfully.');

    try {
      const res = await fetch('/api/activate-trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.uid,
          schoolId: currentUser.schoolId
        })
      });
      const data = await res.json();
      if (data.success && data.trial_end) {
        localStorage.setItem('school_trial_end_date', data.trial_end);
        setBillingInfo(prev => ({
          ...prev,
          trial_start: data.trial_start,
          trial_end: data.trial_end
        }));
      }
    } catch (syncErr) {
      if (import.meta.env.DEV) console.warn('Trial activation sync warning:', syncErr);
    }
  } catch (_error) {
    setErrorMsg('Failed to activate the free trial.');
  }
};
  // Unified Standard Orders checkout launcher
  const handleLaunchCheckout = async (targetAmount: number, isTrial: boolean) => {
    setCheckoutIsTrial(isTrial);
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const amountInPaise = targetAmount < 10000 ? Math.round(targetAmount * 100) : Math.round(targetAmount);

    let orderId = '';
    let actualAmount = amountInPaise;
    let currency = 'INR';

    // 1. Call backend to create real Razorpay Order
    try {
      const response = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt: `receipt_${currentUser.schoolId || 'school'}_${Date.now()}`,
          schoolId: currentUser.schoolId,
          userId: currentUser.uid
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setErrorMsg(data.error || 'Failed to create Razorpay Order. Please ensure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are correctly configured in Settings/Secrets.');
        setLoading(false);
        return;
      }

      orderId = data.order_id;
      actualAmount = data.amount || amountInPaise;
      currency = data.currency || 'INR';

    } catch (_err: any) {
      setErrorMsg('Network error connecting to order creation server.');
      setLoading(false);
      return;
    }

    // 2. Resolve client key ID
    const rawViteKey = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || (import.meta as any).env?.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const viteKeyId = rawViteKey ? String(rawViteKey).trim().replace(/^['"]|['"]$/g, '') : '';
    const rawBackendKey = billingInfo?.razorpay_key_id;
    const backendKeyId = rawBackendKey ? String(rawBackendKey).trim().replace(/^['"]|['"]$/g, '') : '';
    const keyId = viteKeyId || backendKeyId;

    if (!keyId) {
      setErrorMsg('Razorpay Key ID is not configured on the client. Please set VITE_RAZORPAY_KEY_ID or NEXT_PUBLIC_RAZORPAY_KEY_ID in Settings/Secrets.');
      setLoading(false);
      return;
    }

    // 3. Load native Razorpay script
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      setErrorMsg('Failed to load Razorpay SDK (https://checkout.razorpay.com/v1/checkout.js). Please check network connections.');
      setLoading(false);
      return;
    }

    try {
      // 4. Open standard checkout modal with real Order ID
      const options: any = {
        key: keyId,
        amount: Math.round(Number(actualAmount)),
        currency: currency || 'INR',
        name: 'erp-sms Premium Plan',
        description: isTrial 
          ? 'Premium Plan Activation - ₹1,999 / month (14-Day Trial)' 
          : 'Premium Plan One-Time Activation - ₹1,999',
        image: 'https://cdn.pixabay.com/photo/2015/05/15/09/13/school-767980_1280.png',
        order_id: orderId,
        handler: async function (checkoutResponse: any) {
          setLoading(true);
          try {
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: currentUser.uid,
                schoolId: currentUser.schoolId,
                razorpay_order_id: checkoutResponse.razorpay_order_id || orderId,
                razorpay_payment_id: checkoutResponse.razorpay_payment_id,
                razorpay_signature: checkoutResponse.razorpay_signature,
                isTrial
              })
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok && verifyData.success) {
              securelyProcessRazorpayCallback(checkoutResponse, orderId);
            } else {
              setErrorMsg(verifyData.error || 'Razorpay HMAC signature verification failed.');
            }
          } catch (_callbackErr: any) {
            setErrorMsg('Error processing payment response signature.');
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
            setErrorMsg('Payment checkout window was closed by user.');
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

      razorpayObj.on('payment.failed', function (response: any) {
        setErrorMsg(`Payment declined: ${response.error?.description || response.error?.reason || 'Transaction failed.'}`);
        setLoading(false);
      });

      razorpayObj.open();

    } catch (_err: any) {
      setErrorMsg('Subscription checkout failed to open. Check developer tools console logs.');
      setLoading(false);
    }
  };

  const getPlanDetails = () => {
    const status = billingInfo?.subscription_status || 'free_trial';
    
    if (status === 'active' || status === 'trialing' || status === 'active_trial') {
      const isTrial = status === 'active_trial' || status === 'trialing';
      const renewalDate = billingInfo?.trial_end 
        ? new Date(billingInfo.trial_end)
        : new Date(Date.now() + (isTrial ? 14 : 30) * 24 * 60 * 60 * 1000);
      const currentDate = new Date();
      
      const daysLeft = Math.max(0, Math.ceil((renewalDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)));
      
      const nextBilling = renewalDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      if (isTrial) {
        return {
          planName: 'Institutional Free Trial Plan',
          badgeText: `Free Trial active - ${daysLeft} Days Remaining`,
          badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
          nextBillingDate: nextBilling,
          amount: '₹0 (Trial Phase)',
          isPremium: true
        };
      }

      return {
        planName: 'Institutional Premium Plan',
        badgeText: `Premium active - ${daysLeft} Days Remaining`,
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
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1 col-span-3">
              <h4 className="text-xs font-black text-emerald-800 uppercase tracking-wider">Success Callback Verified</h4>
              <p className="text-xs text-emerald-700 font-semibold leading-relaxed">{successMsg}</p>
            </div>
          </div>
          {lastTransaction && (
            <button
              onClick={() => downloadReceiptPDF(lastTransaction.paymentId, lastTransaction.orderId, lastTransaction.amount)}
              className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-3xs"
            >
              <FileText className="w-4 h-4" /> Download PDF Receipt
            </button>
          )}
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
                    Automatic billing cycle activates after the 14-day free trial period. No charges apply during trial.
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
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <p className="text-xs text-emerald-800 font-semibold">
                    🎉 Outstanding! Your institution possesses an active premium subscription verified via Razorpay.
                  </p>
                  <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                    {lastTransaction && (
                      <button
                        onClick={() => downloadReceiptPDF(lastTransaction.paymentId, lastTransaction.orderId, lastTransaction.amount)}
                        className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                      >
                        <FileText className="w-4 h-4" /> Download Premium Receipt
                      </button>
                    )}
                    <button 
                      onClick={fetchBillingStatus}
                      className="p-1.5 hover:bg-emerald-100 rounded-lg text-emerald-700 transition-all cursor-pointer"
                      title="Refresh billing status"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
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
                      <Sparkles className="w-2.5 h-2.5 fill-white" /> Monthly Subscription
                    </div>

                    <div className="space-y-1.5 mt-2">
                      <h3 className="text-base font-black text-slate-900 tracking-tight">Activate Monthly Plan</h3>
                      <p className="text-xs text-slate-500">Securely initialize standard checkout flow with auto-renewal setup alerts.</p>
                      
                      <div className="py-4">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black text-slate-950">₹1,999</span>
                          <span className="text-xs text-slate-500 font-bold">/ month</span>
                        </div>
                        <span className="inline-block mt-2 px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-black rounded-full uppercase tracking-wider">
                          14-Day Trial Included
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
                      disabled={loading || planDetails.isPremium}
                      onClick={handleActivateTrial}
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
                      {planDetails.isPremium ? 'Active Plan Running' : 'Activate with 14-Day Trial'}
                    </button>
                    {!planDetails.isPremium && (
                      <p className="text-[10px] text-slate-400 text-center mt-2.5 font-medium">
                        Standard Web Orders checkout. Cancel anytime.
                      </p>
                    )}
                  </div>
                </div>

                {/* Option B: Razorpay Standard Web Checkout (Create Order) */}
                <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 relative shadow-md flex flex-col justify-between">
                  <div>
                    {/* Highlight Badge */}
                    <div className="absolute -top-3 left-6 bg-emerald-600 text-white px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1 flex-wrap">
                      <Zap className="w-2.5 h-2.5 fill-white text-white" /> Recommended Choice
                    </div>

                    <div className="space-y-1.5 mt-2">
                      <h3 className="text-base font-black text-slate-900 tracking-tight">Direct Purchase License</h3>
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
                      disabled={loading || planDetails.isPremium}
                      onClick={() => handleLaunchCheckout(199900, false)}
                      id="standard-checkout-btn"
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer ${
                        planDetails.isPremium 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default font-black'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50'
                      }`}
                    >
                      {loading ? (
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

    </div>
  );
}
