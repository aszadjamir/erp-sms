/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { 
  Teacher, 
  ProxyAssignment, 
  LeaveRequest, 
  AppNotification, 
  SchedulingRule, 
  Role, 
  Section,
  Session,
  SessionAttendance,
  SectionMapping,
  SchoolUser,
  SchoolInfo,
  TimetableEntry
} from './types';
import { DEFAULT_SECTION_MAPPING } from './utils/sectionDetector';
import { INITIAL_RULES } from './data/mockData';

// Subcomponents
import DashboardView from './components/DashboardView';
import TeacherListView from './components/TeacherListView';
import TimetableView from './components/TimetableView';
import ProxyEngineView from './components/ProxyEngineView';
import LeaveWorkflowView from './components/LeaveWorkflowView';
import ReportsView from './components/ReportsView';
import TeacherAppView from './components/TeacherAppView';
import TeacherOnboardingView from './components/TeacherOnboardingView';
import SessionManagementView from './components/SessionManagementView';
import DiagnosticModal from './components/DiagnosticModal';
import LoginScreen from './components/LoginScreen';
import StudentParentView from './components/StudentParentView';
import BillingView from './components/BillingView';
import SubscriptionGuard from './components/SubscriptionGuard';
import ProfileView from './components/ProfileView';
import { UnlockPremiumModal } from './components/UnlockPremiumModal';
import WebsiteLayout from './components/WebsiteLayout';

// Marketing Pages
import Landing from './pages/Landing';
import About from './pages/About';
import Features from './pages/Features';
import Pricing from './pages/Pricing';
import Contact from './pages/Contact';
import Team from './pages/Team';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

// Firebase & Multi-Tenant backend API
import { 
  subscribeToSchoolData, 
  subscribeToAuthChanges,
  saveSchoolData, 
  deleteSchoolData, 
  resetSchoolDatabase, 
  logoutUser,
  getSchoolInfo
} from './lib/firebase';

// Icons
import { 
  Layers, 
  Users, 
  Calendar, 
  Zap, 
  FileText, 
  Settings, 
  ShieldAlert, 
  Clock, 
  Lock, 
  ShieldCheck,
  Menu,
  Activity,
  LogOut,
  Sparkles,
  School as SchoolIcon,
  User as UserIcon,
  CreditCard,
  Crown,
  Copy,
  Check,
  Key
} from 'lucide-react';

export default function App() {
  // --- AUTHENTICATION STATE ---
  const [currentUser, setCurrentUser] = useState<SchoolUser | null>(() => {
    const local = localStorage.getItem('school_logged_user');
    return local ? JSON.parse(local) : null;
  });

  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);

  const [subscriptionStatus, setSubscriptionStatus] = useState<string>(() => {
    const stored = localStorage.getItem('school_subscription_status') || 'unsubscribed';
    if (stored === 'active_trial') {
      const trialEnd = localStorage.getItem('school_trial_end_date');
      if (trialEnd && new Date(trialEnd) < new Date()) {
        localStorage.setItem('school_subscription_status', 'expired');
        return 'expired';
      }
    }
    return stored;
  });

  const [hasActivatedTrial, setHasActivatedTrial] = useState<boolean>(() => {
    return localStorage.getItem('school_has_activated_trial') === 'true';
  });

  const [trialStartDate, setTrialStartDate] = useState<string | null>(() => {
    return localStorage.getItem('school_trial_start_date');
  });

  const isPremium = useMemo(() => {
    return subscriptionStatus === 'active_trial' || subscriptionStatus === 'active';
  }, [subscriptionStatus]);

  const fullSchoolInfo: SchoolInfo | null = useMemo(() => {
  if (!schoolInfo && !currentUser?.schoolId) return null;
  return {
    schoolId: (schoolInfo as any)?.schoolId || (schoolInfo as any)?.id || currentUser?.schoolId || '',
    name: schoolInfo?.name || 'School',
    schoolCode: schoolInfo?.schoolCode || '',
    address: schoolInfo?.address || '',
    createdAt: (schoolInfo as any)?.createdAt || new Date().toISOString(),
    plan: (subscriptionStatus === 'active' ? 'Premium' : 'Free') as any,
    trialActive: subscriptionStatus === 'active_trial',
    trialUsed: hasActivatedTrial,
    trialStartDate: trialStartDate || undefined,
    subscriptionStatus: subscriptionStatus as any,
  } as SchoolInfo;
}, [schoolInfo, currentUser, subscriptionStatus, hasActivatedTrial, trialStartDate]);

  const [premiumModalState, setPremiumModalState] = useState<{
    isOpen: boolean;
    featureName?: string;
  }>({ isOpen: false });

  const handleRequirePremium = (featureName?: string) => {
    setPremiumModalState({ isOpen: true, featureName });
  };

  const guardUser = useMemo(() => {
    return {
      isLoggedIn: !!currentUser,
      hasSchoolId: !!currentUser?.schoolId,
      hasActivatedTrial: hasActivatedTrial,
      trialStartDate: trialStartDate,
      isPremiumPaid: subscriptionStatus === 'active'
    };
  }, [currentUser, hasActivatedTrial, trialStartDate, subscriptionStatus]);

  // --- SCHOOL DATABASE STATE ---
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionAttendance, setSessionAttendance] = useState<SessionAttendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [proxies, setProxies] = useState<ProxyAssignment[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [rules, setRules] = useState<SchedulingRule>(INITIAL_RULES);
  const [sectionMappings, setSectionMappings] = useState<SectionMapping>(() => {
    const local = localStorage.getItem('school_sub_section_mappings');
    return local ? JSON.parse(local) : DEFAULT_SECTION_MAPPING;
  });

  useEffect(() => {
    localStorage.setItem('school_sub_section_mappings', JSON.stringify(sectionMappings));
  }, [sectionMappings]);

  const teachersRef = useRef<Teacher[]>(teachers);
  useEffect(() => { teachersRef.current = teachers; }, [teachers]);

  // --- SYSTEM PREFERENCE STATE ---
  const [activeRole, setActiveRole] = useState<'Admin' | 'Teacher'>('Admin');
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [adminRoleLevel, setAdminRoleLevel] = useState<Role>('Principal');
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedSection, setSelectedSection] = useState<'All' | Section>('All');
  
  // Date & Day simulation
  const [dateString, setDateString] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [dayOfWeek, setDayOfWeek] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>(() => {
    const days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday')[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const d = days[new Date().getDay()];
    return d === 'Sunday' ? 'Monday' : d;
  });

  // Real-time operations and digital clock state
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [isRealTimeSync, setIsRealTimeSync] = useState(() => {
    return localStorage.getItem('school_real_time_sync') === 'true';
  });

  // Track ticking seconds for the digital clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-activate billing tab when redirected from Stripe (only for admin roles)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if ((params.get('session') || window.location.pathname.includes('/billing')) && (currentUser?.role === 'Administrator' || currentUser?.role === 'School Admin')) {
      setActiveTab('billing');
    }
  }, []);

  // Sync simulated weekday when dateString changes
  const handleDateChange = (newDateVal: string) => {
    if (!newDateVal || isNaN(new Date(newDateVal).getTime())) return;
    setDateString(newDateVal);
    const dateObj = new Date(newDateVal);
    const dayIndex = dateObj.getDay();
    const daysArr: ('Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
      'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
    ];
    
    let activeDay = daysArr[dayIndex];
    if (activeDay === 'Sunday') activeDay = 'Monday';
    setDayOfWeek(activeDay as any);
  };

  // Handle toggle for real-time automatic validation and synchronization
  const handleToggleRealTimeSync = (enabled: boolean) => {
    setIsRealTimeSync(enabled);
    localStorage.setItem('school_real_time_sync', enabled ? 'true' : 'false');
    if (enabled) {
      const today = new Date();
      const y = today.getFullYear();
      const m = String(today.getMonth() + 1).padStart(2, '0');
      const d = String(today.getDate()).padStart(2, '0');
      handleDateChange(`${y}-${m}-${d}`);
    }
  };

  // Reconcile and automatic validate teacher status dynamically based on current selected dateString, leaves, and attendance records
  const reconciledTeachers = useMemo(() => {
    return teachers.map(t => {
      // 1. Check if there is an approved leave for this date
      const hasApprovedLeave = leaves.some(l => 
        l.teacherId === t.id && 
        l.status === 'Approved' && 
        ((l as any).date || l.startDate) === dateString
      );
      if (hasApprovedLeave) {
        return { ...t, status: 'On Leave' as const };
      }

      // 2. Check if there are explicit session-wise attendance records for this date
      const relevantAtt = sessionAttendance.filter(a => 
        a.teacherId === t.id && 
        a.date === dateString
      );

      if (relevantAtt.length > 0) {
        if (relevantAtt.some(a => a.status === 'On Leave')) {
          return { ...t, status: 'On Leave' as const };
        }
        if (relevantAtt.some(a => a.status === 'Absent')) {
          return { ...t, status: 'Absent' as const };
        }
        if (relevantAtt.some(a => a.status === 'Half Day')) {
          return { ...t, status: 'Half Day' as const };
        }
        return { ...t, status: 'Present' as const };
      }

      // 3. Fallback/Default simulated projections for empty dates (so there's data to test with on any date!)
      // Default: all teachers present
      return { ...t, status: 'Present' as const };
    });
  }, [teachers, leaves, sessionAttendance, dateString]);

  // Periodically check and enforce real-time date if Real-Time Sync is toggled on
  useEffect(() => {
    if (isRealTimeSync) {
      const today = new Date();
      const y = today.getFullYear();
      const m = String(today.getMonth() + 1).padStart(2, '0');
      const d = String(today.getDate()).padStart(2, '0');
      const todayStr = `${y}-${m}-${d}`;
      if (dateString !== todayStr) {
        handleDateChange(todayStr);
      }
    }
  }, [isRealTimeSync, currentTime.getMinutes(), dateString]);

  // --- SUBSCRIBE TO FIREBASE AUTH CHANGES ---
  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((authVerifiedUser) => {
      if (authVerifiedUser) {
        if (import.meta.env.DEV) console.log(`[Auth Log] Auth state changed | Verified UID: ${authVerifiedUser.uid} | Email: ${authVerifiedUser.email} | School ID: ${authVerifiedUser.schoolId}`);
        setCurrentUser(authVerifiedUser);
      } else {
        // Auth signed out — clear user state
        setCurrentUser(null);
      }
    });
  return () => {
    unsubscribe();
  };
  }, []);

  // --- RECONCILE LOGGED USER SESSION & REAL-TIME SYNC ---
  useEffect(() => {
    if (currentUser) {
      if (import.meta.env.DEV) console.log(`[Auth Log] Logged in active user | UID: ${currentUser.uid} | Email: ${currentUser.email} | School ID: ${currentUser.schoolId}`);
      localStorage.setItem('school_logged_user', JSON.stringify(currentUser));
      
      // Auto routing based on user roles
      if (currentUser.role === 'Teacher') {
        setActiveRole('Teacher');
      } else if (currentUser.role === 'Student' || currentUser.role === 'Parent') {
        // Handled in view render block
      } else {
        setActiveRole('Admin');
        // Map user role level to local display role
        setAdminRoleLevel('Principal');
      }

      // Fetch School details only if a school exists
if (currentUser.schoolId) {
  getSchoolInfo(currentUser.schoolId).then(info => {
    if (info) setSchoolInfo(info);
  });
}

      // Fetch Billing/Subscription details
      const billingController = new AbortController();
      fetch('/api/billing/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.uid, schoolId: currentUser.schoolId }),
        signal: billingController.signal
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          if (data.subscription_status === 'active_trial' && data.trial_end) {
            localStorage.setItem('school_trial_end_date', data.trial_end);
            if (new Date(data.trial_end) < new Date()) {
              setSubscriptionStatus('expired');
              localStorage.setItem('school_subscription_status', 'expired');
              return;
            }
          }
          if (data.subscription_status) {
            setSubscriptionStatus(data.subscription_status);
            localStorage.setItem('school_subscription_status', data.subscription_status);
          }
          if (data.trial_start) {
            setTrialStartDate(data.trial_start);
            localStorage.setItem('school_trial_start_date', data.trial_start);
            setHasActivatedTrial(true);
            localStorage.setItem('school_has_activated_trial', 'true');
          }
          if (data.trial_end) {
            localStorage.setItem('school_trial_end_date', data.trial_end);
          }
        }
      })
      .catch(err => {
        if (err.name !== 'AbortError' && import.meta.env.DEV) console.warn('Billing status fetch error:', err);
      });

      // Launch Real-Time Multi-Tenant Database Listener only after school creation
if (currentUser.schoolId) {
  const unsubscribe = subscribeToSchoolData(currentUser.schoolId, (state) => {
    setTeachers(state.teachers);
    setSessions(state.sessions);
    setSessionAttendance(state.attendance);
    setLeaves(state.leaves);
    setProxies(state.proxies);
    setNotifications(state.notifications);
    setRules(state.rules || INITIAL_RULES);
  });

  return () => {
    unsubscribe();
    billingController.abort();
  };
}
return () => billingController.abort();
    } else {
      localStorage.removeItem('school_logged_user');
      setSchoolInfo(null);
      setTeachers([]);
      setSessions([]);
      setSessionAttendance([]);
      setLeaves([]);
      setProxies([]);
      setNotifications([]);
      setRules(INITIAL_RULES);
    }
  }, [currentUser?.uid, currentUser?.schoolId, currentUser?.role]);

  const handleLogout = async () => {
    if (import.meta.env.DEV) console.log(`[Auth Log] Logging out active session | UID: ${currentUser?.uid} | School ID: ${currentUser?.schoolId}`);
    await logoutUser();
    localStorage.removeItem('school_logged_user');
    setCurrentUser(null);
    setSchoolInfo(null);
    setTeachers([]);
    setSessions([]);
    setSessionAttendance([]);
    setLeaves([]);
    setProxies([]);
    setNotifications([]);
  };

  // --- SUBSCRIPTION & FREE TRIAL ACTION HANDLERS ---
  const handleActivateTrial = async () => {
    if (!currentUser) return;
    const nowStr = new Date().toISOString();
    setHasActivatedTrial(true);
    setTrialStartDate(nowStr);
    setSubscriptionStatus('active_trial');
    
    localStorage.setItem('school_has_activated_trial', 'true');
    localStorage.setItem('school_trial_start_date', nowStr);
    localStorage.setItem('school_subscription_status', 'active_trial');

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
      }
    } catch (err) {
      if (import.meta.env.DEV) console.warn("Trial activation sync warning:", err);
    }
  };

  const handleSelectPayment = async () => {
    if (!currentUser) return;

    // Resolve client key ID
    const rawViteKey = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || (import.meta as any).env?.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const viteKeyId = rawViteKey ? String(rawViteKey).trim().replace(/^['"]|['"]$/g, '') : '';

    if (!viteKeyId) {
      alert('Razorpay Key ID is missing. Please set VITE_RAZORPAY_KEY_ID in Settings/Secrets.');
      return;
    }

    let orderId = '';
    let actualAmount = 199900; // ₹1,999 in paise
    let currency = 'INR';

    try {
      const response = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 199900,
          currency: 'INR',
          receipt: `receipt_${currentUser.schoolId || 'school'}_${Date.now()}`,
          schoolId: currentUser.schoolId,
          userId: currentUser.uid
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(`Order Creation Failed: ${data.error || 'Server error creating Razorpay Order.'}`);
        return;
      }

      orderId = data.order_id;
      actualAmount = data.amount || 199900;
      currency = data.currency || 'INR';

    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Backend order creation failed:', err);
      alert('Network error connecting to payment gateway service.');
      return;
    }

    // Dynamic Razorpay Loader
    const loadScript = () => {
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

    const loaded = await loadScript();
    if (!loaded) {
      alert('Failed to load Razorpay Checkout SDK script.');
      return;
    }

    const options: any = {
      key: viteKeyId,
      amount: Math.round(Number(actualAmount)),
      currency: currency || 'INR',
      name: 'erp-sms Premium Plan',
      description: 'Premium Plan One-Time Activation - ₹1,999',
      image: 'https://cdn.pixabay.com/photo/2015/05/15/09/13/school-767980_1280.png',
      order_id: orderId,
      handler: async function (response: any) {
        try {
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: currentUser.uid,
              schoolId: currentUser.schoolId,
              razorpay_order_id: response.razorpay_order_id || orderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });

          const verifyData = await verifyRes.json();

          if (verifyRes.ok && verifyData.success) {
            setSubscriptionStatus('active');
            localStorage.setItem('school_subscription_status', 'active');
          } else {
            alert(`Payment Verification Failed: ${verifyData.error || 'Invalid signature'}`);
          }
        } catch (err: any) {
          if (import.meta.env.DEV) console.error('Error verifying payment:', err);
          alert('Network error verifying payment signature.');
        }
      },
      prefill: {
        name: currentUser.name || '',
        email: currentUser.email || '',
        contact: currentUser.phone || (currentUser as any).mobile || ''
      },
      theme: {
        color: '#2563EB'
      }
    };

    try {
      const razorpayObj = new (window as any).Razorpay(options);
      razorpayObj.open();
    } catch (err) {
      if (import.meta.env.DEV) console.error('Error opening Razorpay checkout in SubscriptionGuard:', err);
      alert('Failed to launch Razorpay checkout modal.');
    }
  };

  // --- MULTI-TENANT DATABASE STATE MUTATORS ---
  const handleAddTeacher = async (newTeacher: Teacher) => {
    if (!currentUser) return;
    const mapped = {
      ...newTeacher,
      sessions: newTeacher.sessions || (newTeacher.section === 'Secondary' ? ['SES002'] : ['SES001'])
    };
    await saveSchoolData(currentUser.schoolId, 'teachers', newTeacher.id, mapped);
  };

  const handleBulkAddTeachers = async (newTeachers: Teacher[]) => {
    if (!currentUser) return;
    for (const t of newTeachers) {
      const mapped = {
        ...t,
        sessions: t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001'])
      };
      await saveSchoolData(currentUser.schoolId, 'teachers', t.id, mapped);
    }
  };

  const handleUpdateTeacher = async (updatedTeacher: Teacher) => {
    if (!currentUser) return;
    await saveSchoolData(currentUser.schoolId, 'teachers', updatedTeacher.id, updatedTeacher);
  };


  const handleUpdateMyTimetable = async (
  teacher: Teacher,
  updatedTimetable: TimetableEntry[]
) => {
  if (!currentUser) return;

  const updatedTeacher: Teacher = {
    ...teacher,
    timetable: updatedTimetable,
  };

  await saveSchoolData(
    currentUser.schoolId,
    'teachers',
    teacher.id,
    updatedTeacher
  );
};

  const handleBulkUpdateTeachers = async (updatedList: Teacher[]) => {
    if (!currentUser) return;
    for (const t of updatedList) {
      await saveSchoolData(currentUser.schoolId, 'teachers', t.id, t);
    }
  };

  const handleAddProxies = async (newProxies: ProxyAssignment[]) => {
    if (!currentUser) return;
    // Save proxy schedules to database
    for (const p of newProxies) {
      await saveSchoolData(currentUser.schoolId, 'proxies', p.id, p);
    }

    // Re-calculate and update teachers load stats
    for (const t of teachersRef.current) {
      const addedCovers = newProxies.filter(p => p.proxyTeacherId === t.id).length;
      const addedAbsences = newProxies.filter(p => p.absentTeacherId === t.id).length;
      if (addedCovers > 0 || addedAbsences > 0) {
        await saveSchoolData(currentUser.schoolId, 'teachers', t.id, {
          ...t,
          proxyCount: t.proxyCount + addedCovers,
          proxyReceived: t.proxyReceived + addedAbsences,
        });
      }
    }
  };

  const handleUpdateProxyStatus = async (proxyId: string, status: 'Accepted' | 'Rejected' | 'Completed') => {
    if (!currentUser) return;
    const pr = proxies.find(p => p.id === proxyId);
    if (!pr) return;

    await saveSchoolData(currentUser.schoolId, 'proxies', proxyId, { ...pr, status });

    if (status === 'Accepted') {
      const t = teachersRef.current.find(item => item.id === pr.proxyTeacherId);
      if (t) {
        await saveSchoolData(currentUser.schoolId, 'teachers', t.id, {
          ...t,
          extraClasses: t.extraClasses + 1,
          totalTeachingHours: t.totalTeachingHours + 1
        });
      }
    }
  };

  const handleSendAdminNotification = async (title: string, message: string, channels: ('App' | 'SMS' | 'WhatsApp' | 'Email')[]) => {
    if (!currentUser) return;
    const id = `NT${Date.now()}`;
    const newNotif: AppNotification = {
      id,
      userId: 'admin',
      title,
      message,
      channels,
      sentAt: new Date().toLocaleDateString('en-US') + ' ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      isRead: false
    };
    await saveSchoolData(currentUser.schoolId, 'notifications', id, newNotif);
  };

  const handleApproveLeave = async (
  leaveId: string,
  approvedBy: string,
  autoProxies: ProxyAssignment[]
) => {
  if (!currentUser) return;

  const affectedLeave = leaves.find(l => l.id === leaveId);
  if (!affectedLeave) return;

  const teacher = teachers.find(
    item => item.id === affectedLeave.teacherId
  );

  const now = new Date().toISOString();

  // 1. Approve leave
  await saveSchoolData(
    currentUser.schoolId,
    'leaves',
    leaveId,
    {
      ...affectedLeave,
      status: 'Approved',
      processedBy: approvedBy
    }
  );

  if (teacher) {
    // 2. Mark teacher as on leave
    await saveSchoolData(
      currentUser.schoolId,
      'teachers',
      teacher.id,
      {
        ...teacher,
        status: 'On Leave',
        leaveBalance: Math.max(0, teacher.leaveBalance - 1)
      }
    );

    // 3. Use teacher's assigned sessions,
    // or all active school sessions as fallback
    const teacherSessionIds =
      teacher.sessions && teacher.sessions.length > 0
        ? teacher.sessions
        : sessions
            .filter(session => session.status === 'Active')
            .map(session => session.id);

    // 4. Create all dates from startDate to endDate
    const leaveDates: string[] = [];

    const currentDate = new Date(
      `${affectedLeave.startDate}T00:00:00`
    );

    const endDate = new Date(
      `${affectedLeave.endDate}T00:00:00`
    );

    while (currentDate <= endDate) {
      const year = currentDate.getFullYear();
      const month = String(
        currentDate.getMonth() + 1
      ).padStart(2, '0');
      const day = String(
        currentDate.getDate()
      ).padStart(2, '0');

      leaveDates.push(`${year}-${month}-${day}`);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // 5. Save attendance for each leave date and session
    const newAttendanceRecords: SessionAttendance[] = [];

    for (const leaveDate of leaveDates) {
      for (const sessionId of teacherSessionIds) {
        const attendanceId =
          `ATT_${teacher.id}_${sessionId}_${leaveDate}`;

        const existingAttendance = sessionAttendance.find(
          attendance =>
            attendance.teacherId === teacher.id &&
            attendance.sessionId === sessionId &&
            attendance.date === leaveDate
        );

        const attendanceRecord: SessionAttendance = {
          ...existingAttendance,
          id: attendanceId,
          schoolId: currentUser.schoolId,
          teacherId: teacher.id,
          teacherName: teacher.name,
          sessionId,
          date: leaveDate,
          status: 'On Leave',
          remarks: `Automatically marked after approval of leave ${leaveId}`,
          markedBy: currentUser.uid,
          markedByName:
            currentUser.name ||
            currentUser.email ||
            approvedBy,
          createdAt: existingAttendance?.createdAt || now,
          updatedAt: now
        };

        await saveSchoolData(
          currentUser.schoolId,
          'attendance',
          attendanceId,
          attendanceRecord
        );

        newAttendanceRecords.push(attendanceRecord);
      }
    }

    // 6. Update the page immediately without waiting for refresh
    setSessionAttendance(previous => {
      const newIds = new Set(
        newAttendanceRecords.map(record => record.id)
      );

      return [
        ...previous.filter(record => !newIds.has(record.id)),
        ...newAttendanceRecords
      ];
    });
  }

  // 7. Save generated proxy assignments
  if (autoProxies.length > 0) {
    await handleAddProxies(autoProxies);
  }
};

  const handleRejectLeave = async (leaveId: string) => {
    if (!currentUser) return;
    const affectedLeave = leaves.find(l => l.id === leaveId);
    if (affectedLeave) {
      await saveSchoolData(currentUser.schoolId, 'leaves', leaveId, { ...affectedLeave, status: 'Rejected' });
    }
  };

  const handleApplyLeave = async (newLeave: LeaveRequest) => {
    if (!currentUser) return;
    await saveSchoolData(currentUser.schoolId, 'leaves', newLeave.id, newLeave);
  };

  const handleResetDatabase = async () => {
    if (!currentUser) return;
    if (window.confirm('Are you sure you want to restore default school database? Your custom edits will be cleared.')) {
      await resetSchoolDatabase(currentUser.schoolId);
      handleDateChange(new Date().toISOString().split('T')[0]);
      setActiveTab('dashboard');
    }
  };

  // --- WRAPPED SETTERS FOR THE DIAGNOSTIC MODAL WORKFLOWS ---
  const wrappedSetTeachers = (updater: any) => {
    if (!currentUser) return;
    const next = typeof updater === 'function' ? updater(teachers) : updater;
    const deleted = teachers.filter(t => !next.some((n: any) => n.id === t.id));
    deleted.forEach(t => deleteSchoolData(currentUser.schoolId, 'teachers', t.id));
  };

  const wrappedSetSessions = (updater: any) => {
    if (!currentUser) return;
    const next = typeof updater === 'function' ? updater(sessions) : updater;
    const deleted = sessions.filter(s => !next.some((n: any) => n.id === s.id));
    deleted.forEach(s => deleteSchoolData(currentUser.schoolId, 'sessions', s.id));
  };

  const wrappedSetSessionAttendance = (updater: any) => {
    if (!currentUser) return;
    const next = typeof updater === 'function' ? updater(sessionAttendance) : updater;
    const deleted = sessionAttendance.filter(a => !next.some((n: any) => n.id === a.id));
    deleted.forEach(a => deleteSchoolData(currentUser.schoolId, 'attendance', a.id));
  };

  const wrappedSetLeaves = (updater: any) => {
    if (!currentUser) return;
    const next = typeof updater === 'function' ? updater(leaves) : updater;
    const deleted = leaves.filter(l => !next.some((n: any) => n.id === l.id));
    deleted.forEach(l => deleteSchoolData(currentUser.schoolId, 'leaves', l.id));
  };

  const wrappedSetProxies = (updater: any) => {
    if (!currentUser) return;
    const next = typeof updater === 'function' ? updater(proxies) : updater;
    const deleted = proxies.filter(p => !next.some((n: any) => n.id === p.id));
    deleted.forEach(p => deleteSchoolData(currentUser.schoolId, 'proxies', p.id));
  };

  // --- PUBLIC MARKETING WEBSITE ROUTE RENDER ---
const location = useLocation();

const isMarketingRoute = ['/', '/about', '/features', '/pricing', '/contact', '/privacy', '/terms', '/team'].includes(location.pathname)

if (isMarketingRoute) {
  if (currentUser) {
    // Logged-in user hitting marketing page — show app instead
    // Fall through to the normal app render below
} else {
    return (
      <Routes>
        <Route element={<WebsiteLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route path="/features" element={<Features />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/team" element={<Team />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
        </Route>
      </Routes>
    );
  }
}

  // --- UNAUTHORIZED / LOGIN SCREEN RENDER ---
  if (!currentUser || ((currentUser.role === 'School Admin' || currentUser.role === 'Administrator') && !currentUser.schoolId)) {
    return <LoginScreen currentUser={currentUser} onLoginSuccess={(user) => setCurrentUser(user)} />;
  }

  // If a Teacher is logged in, wait for teachers array to sync first so we can check onboarding state
  if (currentUser.role === 'Teacher' && teachers.length === 0) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-6 font-sans">
        {/* Smooth animated logo */}
        <div className="relative mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600/30 to-violet-600/30 border border-indigo-500/20 flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" style={{ animationDuration: '0.9s' }}></div>
          </div>
          <div className="absolute -inset-3 rounded-3xl bg-indigo-500/5 animate-pulse" style={{ animationDuration: '2s' }}></div>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gray-500 animate-pulse">Syncing School Registry</p>
      </div>
    );
  }

  // Evaluate if onboarding is required for the Teacher
  const loggedInTeacher = currentUser.role === 'Teacher'
    ? teachers.find(t => t.id === currentUser.teacherId)
    : null;

  const needsOnboarding = currentUser.role === 'Teacher' && (
    !loggedInTeacher || loggedInTeacher.isOnboarded === false
  );

  if (needsOnboarding) {
    const skeleton: Teacher = loggedInTeacher || {
      id: currentUser.teacherId || `EMP-${Date.now()}`,
      name: currentUser.name,
      department: 'General',
      mobile: currentUser.phone || '',
      email: currentUser.email,
      subjects: [],
      section: 'Primary',
      status: 'Present',
      leaveBalance: 15,
      proxyCount: 0,
      proxyReceived: 0,
      attendanceRate: 100,
      lateArrivals: 0,
      totalTeachingHours: 0,
      averageWeeklyHours: 0,
      extraClasses: 0,
      isOnboarded: false,
      timetable: []
    };

    return (
      <TeacherOnboardingView
        currentUser={currentUser}
        skeletonTeacher={skeleton}
        sessions={sessions}
        onSave={async (updatedTeacher) => {
          await saveSchoolData(currentUser.schoolId, 'teachers', updatedTeacher.id, updatedTeacher);
        }}
        onLogout={handleLogout}
      />
    );
  }

  // --- STUDENT & PARENT SECURE INTERFACES ---
  if (currentUser.role === 'Student' || currentUser.role === 'Parent') {
    return (
      <SubscriptionGuard
        user={guardUser}
        activeTab={activeTab}
        onActivateTrial={handleActivateTrial}
        onSelectPayment={handleSelectPayment}
      >
        <div className="min-h-screen bg-[#fafbfc] flex flex-col font-sans text-gray-900 antialiased selection:bg-gray-900/10 selection:text-gray-900">
          <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
            <div className="flex items-center space-x-3">
              <img src="/logo.png" alt="SchoolShuffle" className="w-8 h-8 rounded-lg object-contain shrink-0" />
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-[13px] font-semibold text-gray-900 tracking-tight">{schoolInfo?.name || 'School Portal'}</h1>
                  {isPremium && (
                    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wide border ${
                      subscriptionStatus === 'active_trial'
                        ? 'bg-gray-100 text-gray-700 border-gray-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {subscriptionStatus === 'active_trial' ? (
                        <>
                          <Clock className="w-2.5 h-2.5 text-gray-500" /> Trial
                        </>
                      ) : (
                        <>
                          <Crown className="w-2.5 h-2.5 text-amber-500 fill-amber-500" /> Premium
                        </>
                      )}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider font-mono">CODE: {schoolInfo?.schoolCode || 'TENANT'}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[12px] font-medium text-gray-600 hidden sm:inline">Logged in: <strong className="text-gray-900">{currentUser.name}</strong></span>
              <button 
                onClick={handleLogout}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[12px] font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </header>

          <main className="flex-1 p-6 overflow-y-auto">
            <StudentParentView
              currentUser={currentUser}
              schoolName={schoolInfo?.name || 'Your School'}
              proxies={proxies}
              notifications={notifications}
              teachers={reconciledTeachers}
              dateString={dateString}
            />
          </main>
        </div>
      </SubscriptionGuard>
    );
  }

  return (
    <SubscriptionGuard
      user={guardUser}
      activeTab={activeTab}
      onActivateTrial={handleActivateTrial}
      onSelectPayment={handleSelectPayment}
    >
      <div className="min-h-screen bg-[#fafbfc] flex flex-col font-sans text-gray-900 antialiased selection:bg-gray-900/10 selection:text-gray-900">
      
      {/* GLOBAL HEADER BAR */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-40">
        
        {/* Brand logo & title */}
        <div className="flex items-center space-x-3">
          <img src="/logo.png" alt="SchoolShuffle" className="w-9 h-9 rounded-lg object-contain shrink-0" />
          <div>
            <h1 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
              ERP Substitute Management System
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-[12px] font-medium text-gray-500 flex items-center gap-1">
                <SchoolIcon className="w-3 h-3 text-gray-400" /> {schoolInfo?.name || 'School Tenant'}
              </p>
              {schoolInfo?.schoolCode && (
                <button
                  type="button"
                  id="header-copy-school-code-btn"
                  onClick={() => {
                    navigator.clipboard.writeText(schoolInfo.schoolCode);
                    setCodeCopied(true);
                    setTimeout(() => setCodeCopied(false), 2000);
                  }}
                  title="Click to copy School Code to share with teachers"
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 border border-gray-200 text-[11px] font-mono font-medium text-gray-600 transition-all cursor-pointer"
                >
                  <Key className="w-3 h-3 text-gray-400" />
                  <span>CODE: <strong className="text-gray-900">{schoolInfo.schoolCode}</strong></span>
                  {codeCopied ? (
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5 ml-0.5">
                      <Check className="w-3 h-3 text-emerald-600" /> Copied!
                    </span>
                  ) : (
                    <Copy className="w-3 h-3 text-gray-400 hover:text-gray-600 ml-0.5" />
                  )}
                </button>
              )}
              {isPremium && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  subscriptionStatus === 'active_trial'
                    ? 'bg-gray-100 text-gray-700 border-gray-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {subscriptionStatus === 'active_trial' ? (
                    <>
                      <Clock className="w-3 h-3 text-gray-500" />
                      Trial
                    </>
                  ) : (
                    <>
                      <Crown className="w-3 h-3 text-amber-500 fill-amber-500" />
                      Premium
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic simulation and role settings */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Simulation Time Machine Panel */}
          <div className="flex items-center bg-gray-50 p-1.5 rounded-lg border border-gray-200 text-[12px] gap-1">
            <span className="font-medium text-gray-500 px-2 shrink-0">Date:</span>
            
            <button
              type="button"
              id="toggle-real-time-sync-btn"
              onClick={() => handleToggleRealTimeSync(!isRealTimeSync)}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                isRealTimeSync
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
              }`}
              title={isRealTimeSync ? "Real-time auto sync is ACTIVE" : "Click to activate real-time auto sync"}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isRealTimeSync ? 'bg-white animate-pulse' : 'bg-gray-400'}`}></span>
              {isRealTimeSync ? 'Live' : 'Manual'}
            </button>

            {!isRealTimeSync && (
              <input
                id="global-sim-date"
                type="date"
                value={dateString}
                onChange={(e) => handleDateChange(e.target.value)}
                className="bg-white border border-gray-200 rounded-md py-1 px-2 font-medium text-gray-700 focus:outline-none max-w-[130px] text-[12px]"
              />
            )}

            <span className="font-semibold text-gray-700 bg-gray-200 rounded-md px-2.5 py-1 ml-1 shrink-0 font-mono text-[11px]">
              {dayOfWeek.toUpperCase()}
            </span>
          </div>

          {/* Perspective Role Toggle (Locked if the actual logged-in user is a Teacher) */}
          <div className="flex bg-gray-100 p-1 rounded-lg shrink-0 text-[12px] border border-gray-200">
            {currentUser.role !== 'Teacher' ? (
              <>
                <button
                  id="switch-role-admin"
                  onClick={() => {
                    setActiveRole('Admin');
                    setActiveTab('dashboard');
                  }}
                  className={`px-3.5 py-1.5 font-semibold rounded-md flex items-center gap-1.5 ${
                    activeRole === 'Admin'
                      ? 'bg-gray-900 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  style={{ transition: 'background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease' }}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Admin Portal
                </button>
                <button
                  id="switch-role-teacher"
                  onClick={() => setActiveRole('Teacher')}
                  className={`px-3.5 py-1.5 font-semibold rounded-md flex items-center gap-1.5 ${
                    activeRole === 'Teacher'
                      ? 'bg-gray-900 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  style={{ transition: 'background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease' }}
                >
                  <img src="/logo.png" alt="" className="w-3.5 h-3.5 rounded" />
                  Teacher App
                </button>
              </>
            ) : (
              <span className="px-3.5 py-1.5 text-gray-600 font-semibold flex items-center gap-1">
                <img src="/logo.png" alt="" className="w-3.5 h-3.5 rounded" /> Teacher Portal
              </span>
            )}
          </div>

        </div>
      </header>

      {/* CORE CONTENT LAYOUT */}
      <div className="flex flex-1 flex-col md:flex-row">
        
        {/* SIDEBAR NAVIGATION - ADMIN PORTAL ONLY */}
        {activeRole === 'Admin' && (
          <aside className="w-full md:w-60 bg-white border-r border-gray-200 p-5 shrink-0 flex flex-col justify-between md:min-h-[calc(100vh-73px)]">
            <div className="space-y-6">
              {/* Profile card of logged admin */}
              <div className="p-3.5 bg-gray-50 rounded-lg border border-gray-200 flex flex-col gap-2 relative">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center text-gray-700 shrink-0 font-semibold text-[11px]">
                    {adminRoleLevel.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-gray-800 truncate max-w-[120px]" title={currentUser.name}>{currentUser.name}</span>
                      {isPremium && (
                        <span title="Premium School subscription is active" className="inline-flex items-center">
  <Crown className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
</span>
                      )}
                    </div>
                    {/* Super admin role switcher dropdown */}
                    <div className="flex flex-col gap-1 mt-0.5">
                      <select
                        id="admin-role-select"
                        value={adminRoleLevel}
                        onChange={(e) => setAdminRoleLevel(e.target.value as Role)}
                        className="text-[10px] font-semibold text-gray-600 bg-gray-100 border-0 rounded p-0.5 focus:ring-0 cursor-pointer self-start"
                      >
                        <option value="Super Admin">Super Admin</option>
                        <option value="Principal">Principal</option>
                        <option value="Coordinator">Coordinator</option>
                      </select>
                      {isPremium && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded uppercase tracking-wider self-start">
                          Premium License
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleLogout}
                  className="w-full mt-2 py-1.5 text-center text-[11px] bg-white hover:bg-red-50 text-gray-500 hover:text-red-600 border border-gray-200 hover:border-red-200 font-semibold rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3 h-3" /> Sign Out
                </button>
              </div>

              {/* Sidebar Live Digital Clock */}
              <div className="p-4 bg-gray-900 text-white rounded-lg border border-gray-800 flex flex-col gap-1 relative overflow-hidden">
                <div className="absolute top-2 right-2 flex items-center gap-1">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span className="text-[8px] font-semibold text-emerald-400 uppercase tracking-widest font-mono">LIVE</span>
                </div>
                
                <span className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider font-mono">OPERATIONS HOUR</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-xl font-bold tracking-tight font-mono text-white">
                    {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
                  </span>
                  <span className="text-[9px] font-semibold text-gray-400 uppercase font-mono">
                    {currentTime.toLocaleTimeString('en-US', { hour12: true }).slice(-2)}
                  </span>
                </div>
                
                <p className="text-[9px] font-medium text-gray-400 font-mono tracking-wide">
                  {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>

              {/* Sidebar Menu Items */}
              <nav className="space-y-1">
                {[
                  { id: 'dashboard', label: 'Admin Dashboard', icon: Layers },
                  { id: 'teachers', label: 'Teacher Management', icon: Users },
                  { id: 'timetable', label: 'Timetable Planner', icon: Calendar },
                  { id: 'sessions', label: 'Session Management', icon: Clock },
                  { id: 'proxy', label: 'Proxy Resolver Engine', icon: Zap },
                  { id: 'leaves', label: 'Leaves Pipeline', icon: ShieldAlert },
                  { id: 'reports', label: 'Reports & Exports', icon: FileText },
                  { id: 'billing', label: 'Billing & Subscriptions', icon: CreditCard },
                  { id: 'profile', label: 'School & Admin Profile', icon: UserIcon },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`sidebar-tab-${item.id}`}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full py-2.5 px-3 text-[12px] font-medium rounded-lg flex items-center space-x-3 border transition-all duration-200 ${
                        isActive
                          ? 'bg-gray-100 text-gray-900 border-gray-200 shadow-sm'
                          : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 border-transparent hover:border-gray-100'
                      }`}
                      style={{
                        transform: isActive ? 'translateX(2px)' : undefined,
                        transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                      }}
                    >
                      <Icon className={`w-4 h-4 shrink-0 transition-colors duration-150 ${isActive ? 'text-gray-700' : 'text-gray-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick configuration resets & Diagnostic tools (dev only) */}
            {import.meta.env.DEV && (
              <div className="pt-6 border-t border-gray-200 shrink-0 space-y-2">
                <button
                  id="open-diagnostic-btn"
                  onClick={() => setIsDiagnosticOpen(true)}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-[11px] font-semibold text-gray-700 rounded-md border border-gray-200 hover:border-gray-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5" />
                  ERP Database Diagnostics
                </button>

                <button
                  id="reset-demo-db-btn"
                  onClick={handleResetDatabase}
                  className="w-full py-2 bg-gray-50 hover:bg-red-50 text-[11px] font-semibold text-gray-400 hover:text-red-600 rounded-md border border-gray-200 hover:border-red-200 transition-colors cursor-pointer"
                >
                  Reset School Database
                </button>
              </div>
            )}
          </aside>
        )}

        {/* MAIN PANEL CONTENT VIEW */}
        <main className="flex-1 p-6 overflow-y-auto scroll-smooth" style={{ scrollbarGutter: 'stable' }}>
          {activeRole === 'Teacher' ? (
            /* TEACHER PORTAL SIMULATOR VIEW */
            <div className="space-y-4">
              {currentUser.role === 'School Admin' && (
                <div className="bg-gray-100 border border-gray-200 p-3 rounded-lg flex items-center justify-between text-[12px] font-medium text-gray-700">
                  <span>Logged in as Admin. Viewing Teacher Portal Simulator perspective.</span>
                  <button 
                    onClick={() => setActiveRole('Admin')}
                    className="px-2.5 py-1 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-all font-semibold cursor-pointer"
                  >
                    Back to Admin
                  </button>
                </div>
              )}
             <TeacherAppView
  teachers={reconciledTeachers}
  proxies={proxies}
  leaves={leaves}

  sessionOptions={sessions}
  schoolId={currentUser.schoolId}

  onApplyLeave={handleApplyLeave}
  onUpdateProxyStatus={handleUpdateProxyStatus}
  onSendAdminNotification={handleSendAdminNotification}
  onUpdateMyTimetable={handleUpdateMyTimetable}

  dateString={dateString}
  loggedInTeacherId={
    currentUser.role === 'Teacher'
      ? currentUser.teacherId
      : undefined
  }
  schoolName={schoolInfo?.name || 'School Portal'}
/>
              {currentUser.role === 'Teacher' && (
                <div className="flex justify-center pt-6">
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 text-[12px] font-semibold rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out from Teacher Account
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* ADMIN VIEW COMPONENT SWAP */
            <div
              key={activeTab}
              style={{
                animation: 'pageEnterSmooth 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
                willChange: 'transform, opacity',
              }}
            >
              {activeTab === 'dashboard' && (
                <DashboardView
                  teachers={reconciledTeachers}
                  proxies={proxies}
                  notifications={notifications}
                  selectedSection={selectedSection}
                  setSelectedSection={setSelectedSection}
                  onNavigate={(tab) => setActiveTab(tab)}
                  dayOfWeek={dayOfWeek}
                  dateString={dateString}
                  sessions={sessions}
                  sessionAttendance={sessionAttendance}
                  isRealTimeSync={isRealTimeSync}
                  onToggleRealTimeSync={handleToggleRealTimeSync}
                  schoolInfo={fullSchoolInfo}
                  currentUserRole={currentUser.role}
                  onStartTrial={handleActivateTrial}
                  onUpgradePremium={handleSelectPayment}
                />
              )}

              {activeTab === 'teachers' && (
                <TeacherListView
                  teachers={reconciledTeachers}
                  onAddTeacher={handleAddTeacher}
                  onUpdateTeacher={handleUpdateTeacher}
                  selectedSection={selectedSection}
                  setSelectedSection={setSelectedSection}
                  dayOfWeek={dayOfWeek}
                  sessions={sessions}
                  onBulkAddTeachers={handleBulkAddTeachers}
                  sectionMappings={sectionMappings}
                  onUpdateSectionMappings={setSectionMappings}
                />
              )}

              {activeTab === 'timetable' && (
                <TimetableView
                  teachers={reconciledTeachers}
                  onUpdateTeacher={handleUpdateTeacher}
                  onBulkUpdateTeachers={handleBulkUpdateTeachers}
                  sessions={sessions}
                  schoolInfo={fullSchoolInfo}
                  currentUserRole={currentUser.role}
                  onRequirePremium={handleRequirePremium}
                />
              )}

              {activeTab === 'sessions' && (
                <SessionManagementView
                  sessions={sessions}
                  onUpdateSessions={(updated) => {
                    setSessions(updated);
                    updated.forEach(s => saveSchoolData(currentUser.schoolId, 'sessions', s.id, s));
                  }}
                  teachers={reconciledTeachers}
                  onUpdateTeacher={handleUpdateTeacher}
                  sessionAttendance={sessionAttendance}
                  onUpdateAttendance={(updated) => {
  const attendanceWithDetails = updated.map(att => ({
    ...att,

    schoolId: currentUser.schoolId,

    teacherName:
      reconciledTeachers.find(
        teacher => teacher.id === att.teacherId
      )?.name || '',

    markedBy: currentUser.uid,

    markedByName: currentUser.name || currentUser.email || '',

    createdAt: att.createdAt || new Date().toISOString(),

    updatedAt: new Date().toISOString()
  }));

  setSessionAttendance(attendanceWithDetails);

  attendanceWithDetails.forEach(att => {
    saveSchoolData(
      currentUser.schoolId,
      'attendance',
      att.id,
      att
    ).catch(error => {
      if (import.meta.env.DEV) console.error(
        `Failed to save attendance ${att.id}:`,
        error
      );
    });
  });
}}
                  dateString={dateString}
                  currentUserRole={currentUser?.role}
                  currentUser={currentUser}
                  onRequirePremium={handleRequirePremium}
                />
              )}

              {activeTab === 'proxy' && (
                <ProxyEngineView
                  teachers={reconciledTeachers}
                  proxies={proxies}
                  onAddProxies={handleAddProxies}
                  onUpdateProxyStatus={handleUpdateProxyStatus}
                  onSendAdminNotification={handleSendAdminNotification}
                  rules={rules}
                  onUpdateRules={async (updatedRules) => {
                    await saveSchoolData(currentUser.schoolId, 'rules', 'rules', updatedRules);
                  }}
                  dayOfWeek={dayOfWeek}
                  dateString={dateString}
                  sessions={sessions}
                  schoolInfo={fullSchoolInfo}
                  currentUserRole={currentUser.role}
                  onRequirePremium={handleRequirePremium}
                />
              )}

              {activeTab === 'leaves' && (
                <LeaveWorkflowView
                  teachers={reconciledTeachers}
                  leaves={leaves}
                  onApproveLeave={handleApproveLeave}
                  onRejectLeave={handleRejectLeave}
                  onApplyLeave={handleApplyLeave}
                  rules={rules}
                  proxies={proxies}
                  dayOfWeek={dayOfWeek}
                  dateString={dateString}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsView
                  teachers={reconciledTeachers}
                  proxies={proxies}
                  leaves={leaves}
                  sessions={sessions}
                  schoolInfo={fullSchoolInfo}
                  currentUserRole={currentUser.role}
                  onRequirePremium={handleRequirePremium}
                />
              )}

              {activeTab === 'billing' && (
                <BillingView 
                  currentUser={currentUser} 
                  onSubscriptionActive={(status) => {
                    setSubscriptionStatus(status);
                    localStorage.setItem('school_subscription_status', status);
                  }} 
                />
              )}

              {activeTab === 'profile' && (
                <ProfileView
                  currentUser={currentUser}
                  onUpdateCurrentUser={(updated) => {
                    setCurrentUser(updated);
                  }}
                />
              )}
            </div>
          )}
        </main>

      </div>

      {/* DIAGNOSTIC WINDOW MODAL (dev only) */}
      {import.meta.env.DEV && isDiagnosticOpen && (
        <DiagnosticModal
          isOpen={isDiagnosticOpen}
          onClose={() => setIsDiagnosticOpen(false)}
          teachers={teachers}
          sessions={sessions}
          sessionAttendance={sessionAttendance}
          leaves={leaves}
          proxies={proxies}
          setTeachers={wrappedSetTeachers}
          setSessions={wrappedSetSessions}
          setSessionAttendance={wrappedSetSessionAttendance}
          setLeaves={wrappedSetLeaves}
          setProxies={wrappedSetProxies}
          schoolId={currentUser?.schoolId}
        />
      )}

      {/* UNLOCK PREMIUM FEATURE MODAL */}
      <UnlockPremiumModal
        isOpen={premiumModalState.isOpen}
        onClose={() => setPremiumModalState({ isOpen: false })}
        featureName={premiumModalState.featureName}
        schoolInfo={fullSchoolInfo}
        currentUserRole={currentUser?.role}
        onStartTrial={handleActivateTrial}
        onUpgradePremium={handleSelectPayment}
      />
    </div>
  </SubscriptionGuard>
  );
}
