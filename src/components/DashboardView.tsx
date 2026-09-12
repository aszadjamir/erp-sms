import React, { useState, useEffect } from 'react';
import { Teacher, ProxyAssignment, AppNotification, Section, Session, SessionAttendance, SchoolInfo, UserRole } from '../types';
import { TrialBanner } from './TrialBanner';
import { SubscriptionCard } from './SubscriptionCard';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle, 
  Layers, 
  Bell, 
  Calendar,
  Zap,
  ArrowRight,
  School,
  Activity,
  ShieldCheck,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Key,
  Share2,
  Brain,
  Sparkles
} from 'lucide-react';
import { AIExplainabilityPanel } from './AIExplainabilityPanel';

interface DashboardViewProps {
  teachers: Teacher[];
  proxies: ProxyAssignment[];
  notifications: AppNotification[];
  selectedSection: 'All' | Section;
  setSelectedSection: (section: 'All' | Section) => void;
  onNavigate: (tab: string) => void;
  dayOfWeek: string;
  dateString: string;
  sessions: Session[];
  sessionAttendance: SessionAttendance[];
  isRealTimeSync?: boolean;
  onToggleRealTimeSync?: (enabled: boolean) => void;
  schoolInfo?: SchoolInfo | null;
  currentUserRole?: UserRole;
  onStartTrial?: () => void;
  onUpgradePremium?: () => void;
}

export default function DashboardView({
  teachers,
  proxies,
  notifications,
  selectedSection,
  setSelectedSection,
  onNavigate,
  dayOfWeek,
  dateString,
  sessions,
  sessionAttendance,
  isRealTimeSync = false,
  onToggleRealTimeSync,
  schoolInfo,
  currentUserRole = 'School Admin',
  onStartTrial = () => {},
  onUpgradePremium = () => {},
}: DashboardViewProps) {
  
  // Active sessions
  const activeSessions = sessions.filter(s => s.status === 'Active');
  const [focusedSessionId, setFocusedSessionId] = useState<string>(activeSessions[0]?.id || 'SES001');

  // Local state for live ticking hour, minute, second
  const [liveTime, setLiveTime] = useState(new Date());
  const [isValidationExpanded, setIsValidationExpanded] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [isExplainabilityOpen, setIsExplainabilityOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- AUTOMATIC REAL-TIME VALIDATION SERVICE ---
  const conflictsList: string[] = [];
  const teacherDailyProxiesCount: Record<string, number> = {};

  proxies.filter(p => p.date === dateString && p.status !== 'Rejected').forEach(p => {
    // track daily proxies count
    teacherDailyProxiesCount[p.proxyTeacherId] = (teacherDailyProxiesCount[p.proxyTeacherId] || 0) + 1;

    // Check if proxy teacher has their own class in this period
    const proxyTeacherObj = teachers.find(t => t.id === p.proxyTeacherId);
    if (proxyTeacherObj) {
      const hasOwnClass = proxyTeacherObj.timetable.some(entry => entry.day === dayOfWeek && entry.period === p.period);
      if (hasOwnClass) {
        conflictsList.push(
          `${proxyTeacherObj.name} is scheduled to teach their own class at Period ${p.period} (Substitute conflict).`
        );
      }
    }

    // Check if proxy teacher is scheduled to cover any other proxy in the same period
    const isDoubleBooked = proxies.some(
      other => other.id !== p.id &&
               other.date === dateString &&
               other.status !== 'Rejected' &&
               other.proxyTeacherId === p.proxyTeacherId &&
               other.period === p.period
    );
    if (isDoubleBooked) {
      const conflictMsg = `${proxyTeacherObj?.name || p.proxyTeacherId} is scheduled to cover multiple classes at Period ${p.period} (Double-booked).`;
      if (!conflictsList.includes(conflictMsg)) {
        conflictsList.push(conflictMsg);
      }
    }
  });

  // Check 2: Max proxy limit violation
  const maxLimitViolations: string[] = [];
  const limitRuleVal = activeSessions[0]?.maxProxyLimit || 2;
  Object.entries(teacherDailyProxiesCount).forEach(([tId, count]) => {
    if (count > limitRuleVal) {
      const tObj = teachers.find(t => t.id === tId);
      maxLimitViolations.push(
        `${tObj?.name || tId} has been allocated ${count} proxy assignments today, exceeding the policy limit of ${limitRuleVal}.`
      );
    }
  });

  // Check 3: Stranded class periods with no substitute
  const strandedPeriods: string[] = [];
  teachers
    .filter(t => t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave')
    .forEach(t => {
      const todayClasses = t.timetable.filter(entry => entry.day === dayOfWeek && entry.period !== 5); // ignore lunch
      todayClasses.forEach(c => {
        const hasCover = proxies.some(
          p => p.date === dateString &&
               p.absentTeacherId === t.id &&
               p.period === c.period &&
               p.status !== 'Rejected'
        );
        if (!hasCover) {
          strandedPeriods.push(
            `Period ${c.period} for Class ${c.className} (${c.subject}) by absent teacher ${t.name} is currently stranded without cover.`
          );
        }
      });
    });

  const totalValidationIssues = conflictsList.length + maxLimitViolations.length + strandedPeriods.length;

  // Filter teachers & proxies based on selectedSection
  const filteredTeachers = selectedSection === 'All' 
    ? teachers 
    : teachers.filter(t => t.section === selectedSection || (t.sections && t.sections.includes(selectedSection)));
    
  const filteredProxies = selectedSection === 'All'
    ? proxies.filter(p => p.date === dateString)
    : proxies.filter(p => p.date === dateString && p.section === selectedSection);

  // Statistics calculations
  const totalTeachers = filteredTeachers.length;
  const teachersPresent = filteredTeachers.filter(t => t.status === 'Present').length;
  const teachersAbsent = filteredTeachers.filter(t => t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave').length;
  const halfDayTeachers = filteredTeachers.filter(t => t.status === 'Half Day').length;

  // Active proxies for today
  const activeProxiesCount = filteredProxies.length;
  const acceptedProxiesCount = filteredProxies.filter(p => p.status === 'Accepted' || p.status === 'Completed').length;

  // Find all affected class periods for absent teachers today that are waiting for substitutes
  const absentTeacherIds = filteredTeachers
    .filter(t => t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave')
    .map(t => t.id);

  let totalAffectedPeriods = 0;
  let filledPeriods = 0;

  filteredTeachers
    .filter(t => t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave')
    .forEach(t => {
      const lunchPeriod = focusedSession?.lunchPeriodNumber || 5;
      const todayClasses = t.timetable.filter(entry => entry.day === dayOfWeek && entry.period !== lunchPeriod); // Exclude lunch
      totalAffectedPeriods += todayClasses.length;
    });

  filledPeriods = filteredProxies.filter(p => p.status !== 'Rejected').length;
  const waitingClassesCount = Math.max(0, totalAffectedPeriods - filledPeriods);

  // Calculate free periods available today
  let totalFreePeriodsToday = 0;
  const presentTeachers = filteredTeachers.filter(t => t.status === 'Present');
  
  const freePeriodsLunch = focusedSession?.lunchPeriodNumber || 5;
  presentTeachers.forEach(teacher => {
    for (let p = 1; p <= 8; p++) {
      if (p === freePeriodsLunch) continue; // skip lunch
      
      const hasOwnClass = teacher.timetable.some(entry => entry.day === dayOfWeek && entry.period === p);
      const hasProxy = filteredProxies.some(proxy => proxy.proxyTeacherId === teacher.id && proxy.period === p && proxy.status !== 'Rejected');
      
      if (!hasOwnClass && !hasProxy) {
        totalFreePeriodsToday++;
      }
    }
  });

  // Calculate stats for a given session helper
  const getSessionStats = (s: Session) => {
    const sTeachers = teachers.filter(t => {
      const allowedSess = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
      return allowedSess.includes(s.id);
    });

    let present = 0;
    let absent = 0;
    let onLeave = 0;

    sTeachers.forEach(t => {
      const record = sessionAttendance.find(a => a.teacherId === t.id && a.sessionId === s.id && a.date === dateString);
      const status = record ? record.status : t.status;
      if (status === 'Present') present++;
      else if (status === 'Absent' || status === 'Half Day') absent++;
      else onLeave++;
    });

    const sProxies = proxies.filter(p => p.date === dateString && p.sessionId === s.id);
    const assigned = sProxies.length;
    const pending = sProxies.filter(p => p.status === 'Assigned').length;
    const accepted = sProxies.filter(p => p.status === 'Accepted' || p.status === 'Completed').length;

    return {
      total: sTeachers.length,
      present,
      absent,
      onLeave,
      assigned,
      pending,
      accepted
    };
  };

  // Focused session stats
  const focusedSession = sessions.find(s => s.id === focusedSessionId) || activeSessions[0];
  const focusedStats = focusedSession ? getSessionStats(focusedSession) : null;

  // Today's schedule events listing
  const todaySchedule: {
    period: number;
    time: string;
    className: string;
    subject: string;
    originalTeacher: string;
    section: Section;
    substituteTeacher: string | null;
    status: 'Scheduled' | 'Substitute Assigned' | 'Waiting' | 'Completed';
  }[] = [];

  teachers.forEach(t => {
    t.timetable.forEach(entry => {
      if (entry.day === dayOfWeek) {
        // filter by section if required
        if (selectedSection !== 'All' && t.section !== selectedSection) {
          return;
        }

        const proxy = proxies.find(
          p => p.date === dateString && 
               p.absentTeacherId === t.id && 
               p.period === entry.period && 
               p.status !== 'Rejected'
        );

        const isAbsent = t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave';

        todaySchedule.push({
          period: entry.period,
          time: entry.time,
          className: entry.className,
          subject: entry.subject,
          originalTeacher: t.name,
          section: t.section,
          substituteTeacher: proxy ? proxy.proxyTeacherName : null,
          status: isAbsent 
            ? (proxy ? (proxy.status === 'Completed' ? 'Completed' : 'Substitute Assigned') : 'Waiting')
            : 'Scheduled'
        });
      }
    });
  });

  // Sort schedule by period
  todaySchedule.sort((a, b) => a.period - b.period);

  return (
    <div className="space-y-6">
      {/* Enterprise Trial & Subscription Status Banner */}
      <TrialBanner
        schoolInfo={schoolInfo || null}
        currentUserRole={currentUserRole}
        onStartTrial={onStartTrial}
        onUpgradePremium={onUpgradePremium}
      />

      {/* Header with Digital Clock & Section Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100 uppercase tracking-wider">
              Substitute ERP Hub
            </span>
          </div>
          <h2 id="dashboard-title" className="text-2xl font-extrabold text-slate-900 tracking-tight">Administrative Control Dashboard</h2>
          <p className="text-slate-500 text-sm">
            Operational Overview for <strong className="text-slate-700 font-semibold">{dayOfWeek}</strong>, {new Date(dateString).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>

        {/* Clock & Filter Column */}
        <div className="flex flex-wrap items-center gap-4">
          
          {/* Real-time automatic validation sync switch */}
          {onToggleRealTimeSync && (
            <button
              onClick={() => onToggleRealTimeSync(!isRealTimeSync)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all shadow-3xs cursor-pointer ${
                isRealTimeSync
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="relative flex h-2 w-2">
                {isRealTimeSync && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isRealTimeSync ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
              </div>
              <span>{isRealTimeSync ? 'Auto-Validate Sync Active' : 'Enable Real-time Sync'}</span>
            </button>
          )}

          {/* Live Clock Card */}
          <div className="flex items-center gap-3 bg-slate-950 text-white py-2 px-3.5 rounded-xl border border-slate-800 shadow-3xs shrink-0 min-w-[210px] justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-widest font-mono">LIVE DATE-SYNC</span>
              </div>
              <p className="text-[10px] font-bold text-slate-300 font-mono tracking-wide">
                {liveTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </p>
            </div>
            <div className="text-right">
              <span className="text-lg font-extrabold tracking-tight font-mono text-white block">
                {liveTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
              </span>
            </div>
          </div>

          {/* School Segregation Filter */}
          <div className="flex bg-slate-100 p-1 rounded-xl shadow-3xs border border-slate-200">
            {(['All', 'Pre-Primary', 'Primary', 'Secondary'] as const).map((sec) => (
              <button
                key={sec}
                id={`section-btn-${sec.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setSelectedSection(sec)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  selectedSection === sec
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* School Linking Code Banner */}
      {schoolInfo?.schoolCode && (
        <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white p-4 rounded-2xl shadow-sm border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/20 flex items-center justify-center text-blue-400 shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-300 uppercase tracking-wide">School Linking Code</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-md border border-emerald-500/30">Active & Ready</span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                Share this unique code with teachers to auto-link them to <strong className="text-white">{schoolInfo.name}</strong> during signup.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0">
            <div className="bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-sm font-mono font-black text-blue-400 tracking-wider">
              {schoolInfo.schoolCode}
            </div>
            <button
              type="button"
              id="dashboard-copy-school-code-btn"
              onClick={() => {
                navigator.clipboard.writeText(schoolInfo.schoolCode);
                setCodeCopied(true);
                setTimeout(() => setCodeCopied(false), 2000);
              }}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-3.5 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
            >
              {codeCopied ? (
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
      )}

      {/* Administrator Subscription Management Card */}
      <SubscriptionCard
        schoolInfo={schoolInfo || null}
        currentUserRole={currentUserRole}
        onStartTrial={onStartTrial}
        onUpgradePremium={onUpgradePremium}
        onManageSubscription={() => onNavigate('billing')}
      />

      {/* Enterprise AI Explainability & Audit Banner Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl shadow-sm border border-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-white">Enterprise AI Explainability & Decision Audit</h3>
              <span className="text-[10px] bg-amber-400/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-400/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> No Black Box
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              Inspect transparent AI reasoning, confidence scores, candidate scoring cards, and decision audit logs for every timetable optimization & proxy assignment.
            </p>
          </div>
        </div>

        <button
          type="button"
          id="open-ai-explainability-dashboard-btn"
          onClick={() => setIsExplainabilityOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm transition-all cursor-pointer shrink-0 self-stretch sm:self-auto justify-center border border-indigo-400/30"
        >
          <Brain className="w-4 h-4 text-amber-300" />
          <span>Open AI Explainability Panel</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Real-Time Automatic Validation Center Panel */}
      <div className={`p-4 rounded-2xl border transition-all duration-300 ${
        totalValidationIssues === 0 
          ? 'bg-emerald-50/40 border-emerald-200/60 text-emerald-900' 
          : 'bg-amber-50/40 border-amber-200/60 text-amber-900'
      }`}>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              totalValidationIssues === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {totalValidationIssues === 0 ? (
                <ShieldCheck className="w-5.5 h-5.5" />
              ) : (
                <AlertCircle className="w-5.5 h-5.5 animate-bounce" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm tracking-tight">
                  {totalValidationIssues === 0 
                    ? 'Real-Time System Audit: 100% Validated' 
                    : `Real-Time System Audit: ${totalValidationIssues} Warnings Identified`
                  }
                </span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  totalValidationIssues === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {totalValidationIssues === 0 ? 'Healthy' : 'Action Required'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically checking and validating school timetables, substitute double-bookings, daily allocation caps, and teacher attendance.
              </p>
            </div>
          </div>

          <button
            type="button"
            id="toggle-validation-details-btn"
            onClick={() => setIsValidationExpanded(!isValidationExpanded)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
              totalValidationIssues === 0 
                ? 'bg-white hover:bg-emerald-100 text-emerald-800 border-emerald-200' 
                : 'bg-white hover:bg-amber-100 text-amber-800 border-amber-200'
            }`}
          >
            {isValidationExpanded ? 'Hide Details' : 'View Audit Details'}
            {isValidationExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Collapsible Audit Reports */}
        {isValidationExpanded && (
          <div className="mt-4 pt-4 border-t border-slate-200/60 space-y-3 animate-in slide-in-from-top duration-200">
            {totalValidationIssues === 0 ? (
              <div className="p-4 bg-white/65 rounded-xl border border-emerald-100/50 flex items-center gap-3">
                <span className="text-emerald-500 text-lg">✓</span>
                <div className="text-xs">
                  <p className="font-bold text-emerald-950">All constraints and policies passed successfully!</p>
                  <p className="text-slate-500 mt-0.5">There are no stranded classroom periods or double-booking substitute schedule conflicts for today.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Column 1: Stranded Classes */}
                <div className="p-3.5 bg-white/70 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${strandedPeriods.length > 0 ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                      Stranded Classes ({strandedPeriods.length})
                    </span>
                  </div>
                  {strandedPeriods.length === 0 ? (
                    <p className="text-[10px] text-slate-400 font-medium italic">No stranded classes. All absent periods covered.</p>
                  ) : (
                    <ul className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                      {strandedPeriods.map((msg, idx) => (
                        <li key={idx} className="text-[10px] text-red-700 bg-red-50/60 p-1.5 rounded border border-red-100/55 font-medium leading-relaxed">
                          {msg}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Column 2: Clashes & Double-Bookings */}
                <div className="p-3.5 bg-white/70 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${conflictsList.length > 0 ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                      Double-Booking Clashes ({conflictsList.length})
                    </span>
                  </div>
                  {conflictsList.length === 0 ? (
                    <p className="text-[10px] text-slate-400 font-medium italic">No substitute conflicts detected.</p>
                  ) : (
                    <ul className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                      {conflictsList.map((msg, idx) => (
                        <li key={idx} className="text-[10px] text-amber-700 bg-amber-50/60 p-1.5 rounded border border-amber-100/55 font-medium leading-relaxed">
                          {msg}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Column 3: Policy Limits */}
                <div className="p-3.5 bg-white/70 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${maxLimitViolations.length > 0 ? 'bg-indigo-500' : 'bg-emerald-500'}`}></span>
                      Daily Allocation Policy ({maxLimitViolations.length})
                    </span>
                  </div>
                  {maxLimitViolations.length === 0 ? (
                    <p className="text-[10px] text-slate-400 font-medium italic">All proxy limits comply with school policies.</p>
                  ) : (
                    <ul className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                      {maxLimitViolations.map((msg, idx) => (
                        <li key={idx} className="text-[10px] text-indigo-700 bg-indigo-50/60 p-1.5 rounded border border-indigo-100/55 font-medium leading-relaxed">
                          {msg}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

              </div>
            )}
          </div>
        )}
      </div>

      {/* Dynamic Session Statistics Dashboard */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <School className="w-4.5 h-4.5 text-blue-600" />
              Independent Session Status Reports
            </h3>
            <p className="text-[11.5px] text-slate-400">View real-time, isolated metrics for each of your school's configured time sessions.</p>
          </div>

          {/* Session Selector Tabs */}
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs border border-slate-200 w-fit">
            {activeSessions.map((s) => (
              <button
                key={s.id}
                onClick={() => setFocusedSessionId(s.id)}
                className={`py-1.5 px-3 font-semibold rounded-md transition-all cursor-pointer ${
                  focusedSessionId === s.id
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Side-by-side active sessions visual board */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeSessions.map((s) => {
            const stats = getSessionStats(s);
            const isFocused = s.id === focusedSessionId;
            return (
              <div 
                key={s.id} 
                onClick={() => setFocusedSessionId(s.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between h-[115px] ${
                  isFocused 
                    ? 'border-blue-500 bg-blue-50/10 shadow-sm' 
                    : 'border-slate-150 bg-slate-50/30 hover:bg-slate-50/80'
                }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">{s.name}</h4>
                    <p className="text-[10px] text-slate-400 font-medium">{s.startTime} – {s.endTime}</p>
                  </div>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    isFocused ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}>
                    {s.id}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1 text-center pt-2 border-t border-slate-100 mt-2">
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Present</span>
                    <span className="text-xs font-bold text-emerald-600">{stats.present}/{stats.total}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Absent</span>
                    <span className="text-xs font-bold text-rose-600">{stats.absent}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Proxy</span>
                    <span className="text-xs font-bold text-blue-600">{stats.assigned}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold uppercase">Pending</span>
                    <span className="text-xs font-bold text-amber-500">{stats.pending}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Highlighted detail box of the focused session */}
        {focusedStats && focusedSession && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <p className="font-bold text-slate-800">Focused Session Status: <strong className="text-blue-600 font-bold">{focusedSession.name}</strong></p>
                <p className="text-slate-400 text-[11px] font-semibold">
                  Today, this session has {focusedStats.absent} absences. {focusedStats.accepted} proxies accepted out of {focusedStats.assigned} assigned.
                </p>
              </div>
            </div>

            <button
              onClick={() => onNavigate('sessions')}
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Configure Session timings & settings <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Grid of Key Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Total Teachers / Attendance */}
        <div id="stat-teachers-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Attendance</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">
              {teachersPresent}/{totalTeachers}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {totalTeachers > 0 ? Math.round((teachersPresent / totalTeachers) * 100) : 0}% present today
              {halfDayTeachers > 0 && ` (${halfDayTeachers} half-day)`}
            </p>
          </div>
        </div>

        {/* Stat 2: Teacher Absences */}
        <div id="stat-absent-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className={`p-3 rounded-xl ${teachersAbsent > 0 ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-400'}`}>
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Absent Teachers</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{teachersAbsent}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {teachersAbsent > 0 ? 'Substitute required' : 'Full attendance today'}
            </p>
          </div>
        </div>

        {/* Stat 3: Classes Waiting */}
        <div id="stat-waiting-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className={`p-3 rounded-xl ${waitingClassesCount > 0 ? 'bg-amber-50 text-amber-600 animate-pulse' : 'bg-slate-50 text-slate-400'}`}>
            {waitingClassesCount > 0 ? <AlertTriangle className="w-6 h-6" /> : <CheckCircle className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Stranded Periods</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">{waitingClassesCount}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {waitingClassesCount > 0 ? 'Requires substitute' : 'All classes covered'}
            </p>
          </div>
        </div>

        {/* Stat 4: Active Proxies */}
        <div id="stat-proxies-card" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Proxies</p>
            <h3 className="text-xl font-bold text-slate-800 mt-0.5">
              {acceptedProxiesCount}/{activeProxiesCount}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeProxiesCount - acceptedProxiesCount} pending acceptance
            </p>
          </div>
        </div>
      </div>

      {/* Auxiliary quick insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-3">
            <Clock className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-xs font-semibold text-slate-800">Substitute Resource Pool</p>
              <p className="text-xs text-slate-500 mt-0.5">{totalFreePeriodsToday} teacher-periods free today</p>
            </div>
          </div>
          <button 
            id="view-timetable-quick"
            onClick={() => onNavigate('timetable')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Check <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-3">
            <Layers className="w-5 h-5 text-indigo-600" />
            <div>
              <p className="text-xs font-semibold text-slate-800">Auto Substitute Allocator</p>
              <p className="text-xs text-slate-500 mt-0.5">Proxy algorithm status: Ready</p>
            </div>
          </div>
          <button 
            id="run-proxy-quick"
            onClick={() => onNavigate('proxy')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            Open Engine <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-3">
            <Bell className="w-5 h-5 text-amber-500" />
            <div>
              <p className="text-xs font-semibold text-slate-800">Absence Workflows</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {teachersAbsent} absent. Auto-substitute active.
              </p>
            </div>
          </div>
          <button 
            id="manage-leaves-quick"
            onClick={() => onNavigate('leaves')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            View Leaves <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Today's Full Schedule Subscriptions (Left 2 columns) */}
        <div id="today-schedule-container" className="bg-white rounded-2xl border border-slate-200 p-6 xl:col-span-2 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-slate-500" />
              <h3 className="font-semibold text-slate-800 text-base">Today's Class Schedule & Covers</h3>
            </div>
            <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-semibold">
              {todaySchedule.length} total periods
            </span>
          </div>

          <div className="overflow-y-auto max-h-[480px] pr-2 space-y-3">
            {todaySchedule.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Calendar className="w-12 h-12 mx-auto mb-3 stroke-1" />
                <p className="text-sm font-medium">No scheduled classes found for {dayOfWeek}</p>
                <p className="text-xs mt-1 text-slate-400">Change the active day or add timetables.</p>
              </div>
            ) : (
              todaySchedule.map((item, idx) => {
                let statusBadge = '';
                if (item.status === 'Scheduled') {
                  statusBadge = 'bg-slate-50 text-slate-500 border border-slate-250';
                } else if (item.status === 'Substitute Assigned') {
                  statusBadge = 'bg-blue-50 text-blue-700 border border-blue-100';
                } else if (item.status === 'Completed') {
                  statusBadge = 'bg-emerald-50 text-emerald-700 border border-emerald-100';
                } else {
                  statusBadge = 'bg-red-50 text-red-700 border border-red-100 animate-pulse';
                }

                return (
                  <div 
                    key={idx} 
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                      item.status === 'Waiting' 
                        ? 'border-red-150 bg-red-50/10' 
                        : 'border-slate-150 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start space-x-3.5">
                      {/* Period Badge */}
                      <div className="flex flex-col items-center justify-center w-11 h-11 bg-slate-50 border border-slate-200 rounded-lg shrink-0">
                        <span className="text-xs text-slate-400 font-semibold uppercase">P-{item.period}</span>
                        <span className="text-[10px] text-slate-500 font-semibold">
                          {item.period === 5 ? 'LUNCH' : `P${item.period}`}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-slate-800 text-sm">Class {item.className}</h4>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-500">
                            {item.section}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {item.time}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-blue-600 mt-0.5">{item.subject}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          Primary: <span className="font-medium text-slate-600">{item.originalTeacher}</span>
                        </p>
                      </div>
                    </div>

                    {/* Cover Status / Substitute */}
                    <div className="sm:text-right flex sm:flex-col justify-between sm:justify-center items-center sm:items-end border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusBadge}`}>
                        {item.status === 'Waiting' ? '⚠️ SUB REQUIRED' : item.status.toUpperCase()}
                      </span>
                      
                      {item.substituteTeacher && (
                        <p className="text-xs text-slate-500 mt-1.5">
                          Cover: <span className="font-bold text-blue-600">{item.substituteTeacher}</span>
                        </p>
                      )}

                      {!item.substituteTeacher && item.status === 'Waiting' && (
                        <button
                          id={`allocate-btn-p${item.period}-${item.className}`}
                          onClick={() => onNavigate('proxy')}
                          className="text-xs font-bold text-red-600 hover:underline mt-1 flex items-center gap-0.5 cursor-pointer"
                        >
                          Assign Substitute →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Notifications & Alerts (Right column) */}
        <div id="dashboard-notifications-container" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 shrink-0">
            <div className="flex items-center space-x-2">
              <Bell className="w-5 h-5 text-slate-500" />
              <h3 className="font-semibold text-slate-800 text-base">System Audit & Notification Logs</h3>
            </div>
          </div>

          <div className="overflow-y-auto max-h-[480px] space-y-4 pr-1 flex-1">
            {notifications.length === 0 ? (
              <p className="text-center py-12 text-slate-400 text-sm">No recent notifications.</p>
            ) : (
              notifications.map((notif) => (
                <div key={notif.id} className="p-3.5 rounded-xl bg-slate-50/50 border border-slate-200 space-y-2">
                  <div className="flex items-start justify-between">
                    <span className="text-xs font-semibold text-slate-800">{notif.title}</span>
                    <span className="text-[10px] text-slate-400 font-medium">{notif.sentAt}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                  
                  {/* Channels pill */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {notif.channels.map((ch, idx) => (
                      <span 
                        key={idx} 
                        className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-sm ${
                          ch === 'App' ? 'bg-blue-50 text-blue-700' :
                          ch === 'SMS' ? 'bg-amber-50 text-amber-700' :
                          ch === 'WhatsApp' ? 'bg-emerald-50 text-emerald-700' :
                          'bg-purple-50 text-purple-700'
                        }`}
                      >
                        {ch}
                      </span>
                    ))}
                    <span className="text-[9px] text-emerald-600 font-semibold ml-auto flex items-center gap-0.5">
                      ● Sent Successfully
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* AI Explainability Panel Modal Overlay */}
      {isExplainabilityOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 overflow-y-auto p-4 md:p-8">
          <AIExplainabilityPanel
            schoolId={schoolInfo?.schoolCode || "SCH001"}
            onClose={() => setIsExplainabilityOpen(false)}
          />
        </div>
      )}

    </div>
  );
}
