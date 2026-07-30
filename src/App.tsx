/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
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
import { 
  INITIAL_TEACHERS, 
  INITIAL_LEAVES, 
  INITIAL_PROXIES, 
  INITIAL_NOTIFICATIONS, 
  INITIAL_RULES,
  INITIAL_SESSIONS
} from './data/mockData';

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
import About from './pages/About';
import Features from './pages/Features';
import Pricing from './pages/Pricing';
import Contact from './pages/Contact';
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
  GraduationCap,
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
    return localStorage.getItem('school_subscription_status') || 'unsubscribed';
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
    schoolId: (schoolInfo as any)?.schoolId || (schoolInfo as any)?.id || currentUser?.schoolId || 'SCH001',
    name: schoolInfo?.name || 'School Shuffle ERP',
    schoolCode: schoolInfo?.schoolCode || 'SCH001',
    address: schoolInfo?.address || 'Main Campus',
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

  // --- SYSTEM PREFERENCE STATE ---
  const [activeRole, setActiveRole] = useState<'Admin' | 'Teacher'>('Admin');
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);
  const [adminRoleLevel, setAdminRoleLevel] = useState<Role>('Principal');
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedSection, setSelectedSection] = useState<'All' | Section>('All');
  
  // Date & Day simulation
  const [dateString, setDateString] = useState('2026-07-17'); 
  const [dayOfWeek, setDayOfWeek] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Friday');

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

  // Auto-activate billing tab when redirected from Stripe
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('session') || window.location.pathname.includes('/billing')) {
      setActiveTab('billing');
    }
  }, []);

  // Sync simulated weekday when dateString changes
  const handleDateChange = (newDateVal: string) => {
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
      // By default: EMP109 is absent, EMP101 has some sessions
      if (t.id === 'EMP109') {
        return { ...t, status: 'Absent' as const };
      }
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
        console.log(`[Auth Log] Auth state changed | Verified UID: ${authVerifiedUser.uid} | Email: ${authVerifiedUser.email} | School ID: ${authVerifiedUser.schoolId}`);
        setCurrentUser(authVerifiedUser);
      }
    });
    return () => unsubscribe();
  }, []);

  // --- RECONCILE LOGGED USER SESSION & REAL-TIME SYNC ---
  useEffect(() => {
    if (currentUser) {
      console.log(`[Auth Log] Logged in active user | UID: ${currentUser.uid} | Email: ${currentUser.email} | School ID: ${currentUser.schoolId}`);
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
      fetch('/api/billing/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.uid, schoolId: currentUser.schoolId })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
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
        }
      })
      .catch(err => console.warn("Failed to fetch initial billing status in App:", err));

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

  return () => unsubscribe();
}
    } else {
      localStorage.removeItem('school_logged_user');
      setSchoolInfo(null);
      setTeachers([]);
      setSessions([]);
      setSessionAttendance([]);
      setLeaves([]);
      setProxies([]);
      setNotifications([]);
    }
  }, [currentUser?.uid, currentUser?.schoolId, currentUser?.role]);

  const handleLogout = async () => {
    console.log(`[Auth Log] Logging out active session | UID: ${currentUser?.uid} | School ID: ${currentUser?.schoolId}`);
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

    // Opt-in background update to server if possible
    fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: currentUser.uid,
        schoolId: currentUser.schoolId,
        razorpay_order_id: 'order_trial_opt_in',
        razorpay_payment_id: 'pay_trial_opt_in',
        razorpay_signature: 'trial_signature_hash',
        trial_start: nowStr
      })
    }).catch(err => console.warn("Background trial start sync warning:", err));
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
      console.error('Backend order creation failed:', err);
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
          console.error('Error verifying payment:', err);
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
      console.error('Error opening Razorpay checkout in SubscriptionGuard:', err);
      alert('Failed to launch Razorpay checkout modal.');
    }
  };

  // --- MULTI-TENANT DATABASE STATE MUTATORS ---
  const handleAddTeacher = async (newTeacher: Teacher) => {
    if (!currentUser) return;
    const mapped = {
      ...newTeacher,
      sessions: newTeacher.sessions || (newTeacher.id === 'EMP101' ? ['SES001', 'SES002'] : (newTeacher.section === 'Secondary' ? ['SES002'] : ['SES001']))
    };
    await saveSchoolData(currentUser.schoolId, 'teachers', newTeacher.id, mapped);
  };

  const handleBulkAddTeachers = async (newTeachers: Teacher[]) => {
    if (!currentUser) return;
    for (const t of newTeachers) {
      const mapped = {
        ...t,
        sessions: t.sessions || (t.id === 'EMP101' ? ['SES001', 'SES002'] : (t.section === 'Secondary' ? ['SES002'] : ['SES001']))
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
    for (const t of teachers) {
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
      const t = teachers.find(item => item.id === pr.proxyTeacherId);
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
    const id = `NT${Math.floor(104 + Math.random() * 900)}`;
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
    if (window.confirm('Are you sure you want to restore default demo school database? Your custom edits will be cleared.')) {
      await resetSchoolDatabase(currentUser.schoolId);
      setDateString('2026-07-17');
      setDayOfWeek('Friday');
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

const isMarketingRoute = ['/', '/about', '/features', '/pricing', '/contact', '/privacy', '/terms'].includes(location.pathname)

if (isMarketingRoute) {
  return (
    <Routes>
      <Route element={<WebsiteLayout />}>
        <Route path="/" element={<About />} /> {/* Your public home/about page */}
        <Route path="/about" element={<About />} />
        <Route path="/features" element={<Features />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
      </Route>
    </Routes>
  );
}

  // --- UNAUTHORIZED / LOGIN SCREEN RENDER ---
  if (!currentUser || (currentUser.role === 'School Admin' && !currentUser.schoolId)) {
    return <LoginScreen currentUser={currentUser} onLoginSuccess={(user) => setCurrentUser(user)} />;
  }

  // If a Teacher is logged in, wait for teachers array to sync first so we can check onboarding state
  if (currentUser.role === 'Teacher' && teachers.length === 0) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Syncing School Registry...</p>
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
      id: currentUser.teacherId || 'SCH-EMP-001',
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
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased selection:bg-blue-500/10 selection:text-blue-900">
          <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40 shadow-xs">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 bg-slate-900 rounded-xl flex items-center justify-center text-white shrink-0">
                <GraduationCap className="w-5.5 h-5.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-sm font-extrabold text-slate-900 tracking-tight">{schoolInfo?.name || 'School Portal'}</h1>
                  {isPremium && (
                    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide border ${
                      subscriptionStatus === 'active_trial'
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}>
                      {subscriptionStatus === 'active_trial' ? (
                        <>
                          <Clock className="w-2.5 h-2.5 text-blue-500" /> Trial
                        </>
                      ) : (
                        <>
                          <Crown className="w-2.5 h-2.5 text-amber-500 fill-amber-500" /> Premium
                        </>
                      )}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">CODE: {schoolInfo?.schoolCode || 'TENANT'}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-slate-600 hidden sm:inline">Logged in: <strong className="text-slate-900">{currentUser.name}</strong></span>
              <button 
                onClick={handleLogout}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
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
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased selection:bg-blue-500/10 selection:text-blue-900">
      
      {/* GLOBAL HEADER BAR */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-40 shadow-xs">
        
        {/* Brand logo & title */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              ERP Substitute Management System
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xs font-semibold text-blue-600 flex items-center gap-1">
                <SchoolIcon className="w-3 h-3 text-blue-500" /> {schoolInfo?.name || 'School Tenant'}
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
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:border-blue-300 border border-slate-200 text-[10px] font-mono font-bold text-slate-700 transition-all cursor-pointer shadow-3xs"
                >
                  <Key className="w-2.5 h-2.5 text-slate-400" />
                  <span>CODE: <strong className="text-blue-700">{schoolInfo.schoolCode}</strong></span>
                  {codeCopied ? (
                    <span className="text-[9px] text-emerald-600 font-extrabold flex items-center gap-0.5 ml-0.5">
                      <Check className="w-2.5 h-2.5 text-emerald-600" /> Copied!
                    </span>
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-slate-400 hover:text-blue-600 ml-0.5" />
                  )}
                </button>
              )}
              {isPremium && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shadow-3xs animate-pulse ${
                  subscriptionStatus === 'active_trial'
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-amber-100 text-amber-800 border-amber-200'
                }`}>
                  {subscriptionStatus === 'active_trial' ? (
                    <>
                      <Clock className="w-3 h-3 text-blue-500" />
                      Trial Member
                    </>
                  ) : (
                    <>
                      <Crown className="w-3 h-3 text-amber-500 fill-amber-500" />
                      Premium Member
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
          <div className="flex items-center bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-xs gap-1">
            <span className="font-bold text-slate-400 uppercase tracking-wider px-2 shrink-0">Date Simulation:</span>
            
            <button
              type="button"
              id="toggle-real-time-sync-btn"
              onClick={() => handleToggleRealTimeSync(!isRealTimeSync)}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1 ${
                isRealTimeSync
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-250'
              }`}
              title={isRealTimeSync ? "Real-time auto sync is ACTIVE" : "Click to activate real-time auto sync"}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isRealTimeSync ? 'bg-white animate-pulse' : 'bg-slate-400'}`}></span>
              {isRealTimeSync ? 'Real-Time Sync: ON' : 'Real-Time Sync: OFF'}
            </button>

            {!isRealTimeSync && (
              <input
                id="global-sim-date"
                type="date"
                value={dateString}
                onChange={(e) => handleDateChange(e.target.value)}
                className="bg-white border border-slate-200 rounded-md py-1 px-2 font-semibold text-slate-700 focus:outline-none max-w-[130px]"
              />
            )}

            <span className="font-bold text-blue-700 bg-blue-50 border border-blue-100 rounded-md px-2.5 py-1 ml-1 shrink-0 font-mono">
              {dayOfWeek.toUpperCase()}
            </span>
          </div>

          {/* Perspective Role Toggle (Locked if the actual logged-in user is a Teacher) */}
          <div className="flex bg-slate-100 p-1 rounded-xl shadow-xs shrink-0 text-xs border border-slate-200">
            {currentUser.role !== 'Teacher' ? (
              <>
                <button
                  id="switch-role-admin"
                  onClick={() => {
                    setActiveRole('Admin');
                    setActiveTab('dashboard');
                  }}
                  className={`px-3.5 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeRole === 'Admin'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  Admin Portal
                </button>
                <button
                  id="switch-role-teacher"
                  onClick={() => setActiveRole('Teacher')}
                  className={`px-3.5 py-1.5 font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeRole === 'Teacher'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Teacher App
                </button>
              </>
            ) : (
              <span className="px-3.5 py-1.5 text-slate-600 font-bold flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" /> Teacher Portal
              </span>
            )}
          </div>

        </div>
      </header>

      {/* CORE CONTENT LAYOUT */}
      <div className="flex flex-1 flex-col md:flex-row">
        
        {/* SIDEBAR NAVIGATION - ADMIN PORTAL ONLY */}
        {activeRole === 'Admin' && (
          <aside className="w-full md:w-64 bg-white border-r border-slate-200 p-5 shrink-0 flex flex-col justify-between md:min-h-[calc(100vh-73px)]">
            <div className="space-y-6">
              {/* Profile card of logged admin */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col gap-2 relative">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-700 shrink-0 font-bold text-xs">
                    {adminRoleLevel.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800 truncate max-w-[120px]" title={currentUser.name}>{currentUser.name}</span>
                      {isPremium && (
                        <span title="Premium School subscription is active" className="inline-flex items-center">
  <Crown className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0 animate-pulse" />
</span>
                      )}
                    </div>
                    {/* Super admin role switcher dropdown */}
                    <div className="flex flex-col gap-1 mt-0.5">
                      <select
                        id="admin-role-select"
                        value={adminRoleLevel}
                        onChange={(e) => setAdminRoleLevel(e.target.value as Role)}
                        className="text-[10px] font-bold text-blue-700 bg-blue-50 border-0 rounded p-0.5 focus:ring-0 cursor-pointer self-start"
                      >
                        <option value="Super Admin">Super Admin</option>
                        <option value="Principal">Principal</option>
                        <option value="Vice Principal">Vice Principal</option>
                        <option value="Coordinator">Coordinator</option>
                        <option value="HR">HR</option>
                      </select>
                      {isPremium && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded uppercase tracking-wider self-start shadow-3xs">
                          Premium License
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleLogout}
                  className="w-full mt-2 py-1.5 text-center text-[10px] bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-150 font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                >
                  <LogOut className="w-3 h-3" /> Sign Out
                </button>
              </div>

              {/* Sidebar Live Digital Clock */}
              <div className="p-4 bg-slate-900 text-white rounded-xl border border-slate-800 flex flex-col gap-1 relative overflow-hidden shadow-sm">
                <div className="absolute top-2 right-2 flex items-center gap-1">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest font-mono">LIVE CLOCK</span>
                </div>
                
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono">OPERATIONS HOUR</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-xl font-extrabold tracking-tight font-mono text-white">
                    {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase font-mono">
                    {currentTime.toLocaleTimeString('en-US', { hour12: true }).slice(-2)}
                  </span>
                </div>
                
                <p className="text-[9px] font-semibold text-blue-400 font-mono tracking-wide">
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
                      className={`w-full py-2.5 px-4 text-xs font-bold rounded-xl flex items-center space-x-3 transition-all border ${
                        isActive
                          ? 'bg-blue-50 text-blue-800 border-blue-100'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 border-transparent'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Quick configuration resets & Diagnostic tools */}
            <div className="pt-6 border-t border-slate-200 shrink-0 space-y-2">
              <button
                id="open-diagnostic-btn"
                onClick={() => setIsDiagnosticOpen(true)}
                className="w-full py-2.5 bg-blue-50 hover:bg-blue-100 text-[10px] font-bold text-blue-700 rounded-lg border border-blue-200 hover:border-blue-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5 animate-pulse" />
                ERP Database Diagnostics
              </button>

              <button
                id="reset-demo-db-btn"
                onClick={handleResetDatabase}
                className="w-full py-2 bg-slate-50 hover:bg-red-50 text-[10px] font-bold text-slate-400 hover:text-red-600 rounded-lg border border-slate-200 hover:border-red-100 transition-colors cursor-pointer"
              >
                Reset School Database
              </button>
            </div>
          </aside>
        )}

        {/* MAIN PANEL CONTENT VIEW */}
        <main className="flex-1 p-6 overflow-y-auto">
          {activeRole === 'Teacher' ? (
            /* TEACHER PORTAL SIMULATOR VIEW */
            <div className="space-y-4">
              {currentUser.role === 'School Admin' && (
                <div className="bg-blue-50 border border-blue-150 p-3 rounded-xl flex items-center justify-between text-xs font-semibold text-blue-700">
                  <span>Logged in as Admin. Viewing Teacher Portal Simulator perspective.</span>
                  <button 
                    onClick={() => setActiveRole('Admin')}
                    className="px-2.5 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all font-bold cursor-pointer"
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
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-3xs"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out from Teacher Account
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* ADMIN VIEW COMPONENT SWAP */
            <div className="animate-in fade-in duration-200">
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
      console.error(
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

      {/* DIAGNOSTIC WINDOW MODAL */}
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
      />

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
