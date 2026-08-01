import React, { useState } from 'react';
import { Teacher, ProxyAssignment, SchedulingRule, Section, Session } from '../types';
import { runSmartProxyEngine, UnassignedPeriod } from '../utils/proxyEngine';
import { PERIOD_TIMINGS } from '../data/mockData';

import {
  Zap,
  Settings,
  AlertTriangle,
  Check,
  UserCheck,
  Lock,
  Bell,
  RefreshCw,
  Plus,
  HelpCircle,
  X,
  ChevronRight,
  Search,
  Filter,
  Brain
} from 'lucide-react';
import { AIExplainabilityPanel } from './AIExplainabilityPanel';

export interface LiveDispatchLog {
  id: string;
  timestamp: string;
  teacherId: string;
  teacherName: string;
  phoneNumber: string;
  message: string;
  preferredChannel: 'push' | 'sms' | 'whatsapp' | 'both';
  status: 'pending' | 'delivered' | 'failed' | 'simulated';
  details?: { channel: string; status: string; sid?: string; error?: string }[];
}

import { computeSchoolSubscription } from '../lib/subscription';
import { SchoolInfo, UserRole } from '../types';

interface ProxyEngineViewProps {
  teachers: Teacher[];
  proxies: ProxyAssignment[];
  onAddProxies: (newProxies: ProxyAssignment[]) => void;
  onUpdateProxyStatus: (proxyId: string, status: any) => void;
  onSendAdminNotification: (title: string, msg: string, channels: any[]) => void;
  rules: SchedulingRule;
  onUpdateRules: (rules: SchedulingRule) => void;
  dayOfWeek: string;
  dateString: string;
  sessions: Session[];
  schoolInfo?: SchoolInfo | null;
  currentUserRole?: UserRole;
  onRequirePremium?: (featureName: string) => void;
}

export default function ProxyEngineView({
  teachers,
  proxies,
  onAddProxies,
  onUpdateProxyStatus,
  onSendAdminNotification,
  rules,
  onUpdateRules,
  dayOfWeek,
  dateString,
  sessions,
  schoolInfo,
  currentUserRole,
  onRequirePremium,
}: ProxyEngineViewProps) {
  const [selectedAbsentIds, setSelectedAbsentIds] = useState<string[]>([]);
  const [allocationPreview, setAllocationPreview] = useState<ProxyAssignment[]>([]);
  const [unassignedPreview, setUnassignedPreview] = useState<UnassignedPeriod[]>([]);
  const [hasRun, setHasRun] = useState(false);
  const [activeTab, setActiveTab] = useState<'run' | 'rules' | 'monitor'>('run');
  const [absentSearchQuery, setAbsentSearchQuery] = useState('');
  const [proxySessionFilter, setProxySessionFilter] = useState<string>('All');
  const [isExplainabilityOpen, setIsExplainabilityOpen] = useState(false);

  const sub = computeSchoolSubscription(schoolInfo);
  const isPremium = sub.isPremium;

  // Live Twilio message dispatches logs state
  const [dispatchLogs, setDispatchLogs] = useState<LiveDispatchLog[]>(() => {
    const cached = localStorage.getItem('school_twilio_dispatch_logs');
    return cached ? JSON.parse(cached) : [];
  });

  // Toggles the channel choice
  const [preferredChannel, setPreferredChannel] =
    useState<'push' | 'sms' | 'whatsapp' | 'both'>('both');

  const [isDispatching, setIsDispatching] = useState(false);

  // Sync logs to localStorage
  const saveDispatchLogs = (logs: LiveDispatchLog[]) => {
    setDispatchLogs(logs);
    localStorage.setItem('school_twilio_dispatch_logs', JSON.stringify(logs));
  };


  const filteredAbsentTeachers = teachers.filter(t => {
    // Search query match
    const query = absentSearchQuery.toLowerCase().trim();
    const matchesQuery = !query || (
      t.name.toLowerCase().includes(query) ||
      t.id.toLowerCase().includes(query) ||
      t.department.toLowerCase().includes(query) ||
      t.section.toLowerCase().includes(query)
    );

    // Session filter match
    const allowedSessions = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
    const matchesSession = proxySessionFilter === 'All' || allowedSessions.includes(proxySessionFilter);

    return matchesQuery && matchesSession;
  });

  // Manual Override modal state
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideTarget, setOverrideTarget] = useState<{
    period: number;
    className: string;
    subject: string;
    section: Section;
    absentTeacherId: string;
    absentTeacherName: string;
    indexInPreview?: number; // if modifying temporary preview
    isConflict?: boolean; // if modifying conflict
    conflictIndex?: number;
    sessionId?: string;
  } | null>(null);

  // Toggle selection for bulk absences
  const handleToggleAbsent = (teacherId: string) => {
    if (selectedAbsentIds.includes(teacherId)) {
      setSelectedAbsentIds(selectedAbsentIds.filter(id => id !== teacherId));
    } else {
      setSelectedAbsentIds([...selectedAbsentIds, teacherId]);
    }
  };

  // Select group presets for demo
  const handleSelectPreset = (count: number) => {
    // Select the first N available teachers
    const sorted = [...teachers].sort((a, b) => b.id.localeCompare(a.id));
    const ids = sorted.slice(0, count).map(t => t.id);
    setSelectedAbsentIds(ids);
  };

  const handleClearSelected = () => {
    setSelectedAbsentIds([]);
    setAllocationPreview([]);
    setUnassignedPreview([]);
    setHasRun(false);
  };

  // Run the proxy engine simulation
  const handleRunEngine = () => {
    if (!isPremium) {
      if (onRequirePremium) onRequirePremium('Proxy Engine Optimizer');
      return;
    }

    if (selectedAbsentIds.length === 0) {
      alert('Please select at least one absent teacher to schedule proxies.');
      return;
    }

    const result = runSmartProxyEngine(
      selectedAbsentIds,
      dayOfWeek as any,
      dateString,
      teachers,
      rules,
      proxies, // respect already scheduled proxies
      sessions
    );

    setAllocationPreview(result.assignments);
    setUnassignedPreview(result.unassigned);
    setHasRun(true);
  };

  // Commit recommendations and save
const handleCommitAssignments = async () => {
  

  if (
    allocationPreview.length === 0 &&
    unassignedPreview.length === 0
  ) {
    return;
  }

  setIsDispatching(true);
  onAddProxies(allocationPreview);

  const nowStr =
    new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    }) +
    ' ' +
    new Date().toLocaleDateString('en-US');

  const newLogs: LiveDispatchLog[] = [];

  allocationPreview.forEach((p) => {
    const targetTeacher = teachers.find(
      (t) => t.id === p.proxyTeacherId
    );

    const phone = targetTeacher?.mobile || '+1234567890';

    const message = `Substitute Alert: You are assigned to Class ${p.className} (Period ${p.period}) for ${p.subject} on ${dateString}. Report by ${p.time.split(' - ')[0]}.`;

    const logId = `DISPATCH_${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    newLogs.push({
      id: logId,
      timestamp: nowStr,
      teacherId: p.proxyTeacherId,
      teacherName: p.proxyTeacherName,
      phoneNumber: phone,
      message,
      preferredChannel,
      status: 'pending'
    });
  });
    // Update dispatch logs state with the pending items
    const updatedLogsList = [...newLogs, ...dispatchLogs];
    saveDispatchLogs(updatedLogsList);

    // Switch to monitor view immediately so the admin can watch progress!
    setActiveTab('monitor');

    // Trigger dispatches asynchronously (with error boundaries around each promise to avoid crashing anything)
    const dispatchPromises = allocationPreview.map(async (p, idx) => {
      console.log(
  '[Notification Debug] Selected channel:',
  preferredChannel
);
      const targetLog = newLogs[idx];

if (!targetLog) {
  console.error(
    '[Notification Debug] No dispatch log found for index:',
    idx
  );
  return;
}
      const targetTeacher = teachers.find(t => t.id === p.proxyTeacherId);
      const phone = targetTeacher?.mobile || '+1234567890';
      const message = targetLog.message;

      // Channels list for App Notifications
      const channels = ['App', 'SMS', 'Email'];
      if (preferredChannel === 'whatsapp' || preferredChannel === 'both') {
        channels.push('WhatsApp');
      }

      // 1. Send the standard App Notification
      onSendAdminNotification(
        'New Proxy Assignment',
        message,
        channels as any
      );

      // 2. Dispatch Notification
try {

  if (preferredChannel === 'push') {
    console.log("PUSH SECTION STARTED");

    console.log('PUSH DATA:', {
  schoolId: schoolInfo?.schoolId || schoolInfo?.schoolCode || '',
  teacherId: p.proxyTeacherId
});

    const response = await fetch('/api/notifications/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        schoolId: schoolInfo?.schoolId || schoolInfo?.schoolCode || '',
        teacherId: p.proxyTeacherId,
        title: 'New Proxy Assignment',
        body: message
      })
    });

    const data = await response.json();

    if (response.ok && data.success) {

      targetLog.status = 'delivered';

      targetLog.details = [{
        channel: 'push',
        status: 'delivered'
      }];

    } else {

      targetLog.status = 'failed';

      targetLog.details = [{
        channel: 'push',
        status: 'failed',
        error: data.error
      }];

    }

  } else {

    const response = await fetch('/api/notifications/send-dispatch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        teacherId: p.proxyTeacherId,
        teacherName: p.proxyTeacherName,
        phoneNumber: phone,
        message: message,
        preferredChannel: preferredChannel
      })
    });

    const data = await response.json();

    if (response.ok && data.success) {

      targetLog.status = data.simulated
        ? 'simulated'
        : 'delivered';

      targetLog.details = data.details;

    } else {

      targetLog.status = 'failed';

      targetLog.details = [{
        channel: preferredChannel,
        status: 'failed',
        error: data.error || data.message
      }];

    }

  }

} catch (err: any) {

  console.error(err);

  targetLog.status = 'failed';

  targetLog.details = [{
    channel: preferredChannel,
    status: 'failed',
    error: err.message
  }];

}
      // Dynamic localized update of logs list state
      setDispatchLogs(prev => prev.map(log => log.id === targetLog.id ? { ...targetLog } : log));
    });

    // Fire dispatches and store logs to localstorage once complete
    Promise.all(dispatchPromises).then(() => {
      setIsDispatching(false);
      // Sync complete logs list
      const cached = localStorage.getItem('school_twilio_dispatch_logs');
      const currentCached = cached ? JSON.parse(cached) : [];
      // Overwrite matching elements with resolved states
      const finalSyncList = currentCached.map((log: LiveDispatchLog) => {
        const matched = newLogs.find(n => n.id === log.id);
        return matched ? matched : log;
      });
      localStorage.setItem('school_twilio_dispatch_logs', JSON.stringify(finalSyncList));
    });

    // Notify admin summary
    const summaryMsg = `Bulk Scheduling Completed. Successfully scheduled ${allocationPreview.length} proxies for ${selectedAbsentIds.length} absent teachers. ${unassignedPreview.length} periods remained unassigned.`;
    onSendAdminNotification(
      'Morning Absence Summary',
      summaryMsg,
      ['App', 'Email']
    );

    handleClearSelected();
  };

  // Launch manual override dialog
  const openOverrideDialog = (item: any, idx: number, isConflict: boolean) => {
    setOverrideTarget({
      period: item.period,
      className: item.className,
      subject: item.subject,
      section: item.section,
      absentTeacherId: item.absentTeacherId,
      absentTeacherName: item.absentTeacherName,
      indexInPreview: !isConflict ? idx : undefined,
      isConflict,
      conflictIndex: isConflict ? idx : undefined,
      sessionId: item.sessionId
    });
    setOverrideModalOpen(true);
  };

  // Apply manual override choice
  const applyOverride = (substitute: Teacher) => {
    if (!overrideTarget) return;

    const timeString = PERIOD_TIMINGS[overrideTarget.period] || '';

    const manualProxy: ProxyAssignment = {
      id: `PRX${Math.floor(100000 + Math.random() * 900000)}`,
      date: dateString,
      period: overrideTarget.period,
      time: timeString,
      absentTeacherId: overrideTarget.absentTeacherId,
      absentTeacherName: overrideTarget.absentTeacherName,
      proxyTeacherId: substitute.id,
      proxyTeacherName: substitute.name,
      className: overrideTarget.className,
      subject: overrideTarget.subject,
      status: 'Assigned',
      section: overrideTarget.section,
      method: 'Manual',
      sessionId: overrideTarget.sessionId || (overrideTarget.section === 'Secondary' ? 'SES002' : 'SES001'),
      notified: { app: true, sms: false, whatsapp: false, email: true }
    };

    if (overrideTarget.isConflict) {
      // Remove from conflicts
      if (overrideTarget.conflictIndex !== undefined) {
        const updatedConflicts = [...unassignedPreview];
        updatedConflicts.splice(overrideTarget.conflictIndex, 1);
        setUnassignedPreview(updatedConflicts);
      }
      // Add to assignments
      setAllocationPreview([...allocationPreview, manualProxy]);
    } else {
      // Replace existing recommendation
      if (overrideTarget.indexInPreview !== undefined) {
        const updatedAssignments = [...allocationPreview];
        updatedAssignments[overrideTarget.indexInPreview] = manualProxy;
        setAllocationPreview(updatedAssignments);
      }
    }

    setOverrideModalOpen(false);
    setOverrideTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 id="proxy-engine-title" className="text-2xl font-bold text-gray-900 tracking-tight">Smart Substitute Proxy Engine</h2>
          <p className="text-gray-500 text-sm mt-1">
            Bulk-mark absent teachers, configure matching guidelines, run the automatic resolver, and dispatch warnings.
          </p>
        </div>

        {/* Tab selector */}
        <div className="flex bg-gray-100 p-1 rounded-xl self-start md:self-auto shadow-inner">
          <button
            id="tab-engine-run"
            onClick={() => setActiveTab('run')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${activeTab === 'run'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Run Proxy Allocations
          </button>
          <button
            id="tab-ai-explainability"
            onClick={() => setIsExplainabilityOpen(true)}
            className="px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-indigo-600 to-slate-800 text-white shadow-xs hover:from-indigo-700 hover:to-slate-900"
          >
            <Brain className="w-3.5 h-3.5 text-amber-300" />
            AI Candidate Rankings & Explainability
          </button>
          <button
            id="tab-engine-rules"
            onClick={() => setActiveTab('rules')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${activeTab === 'rules'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Scheduling Rules
          </button>
          <button
            id="tab-engine-monitor"
            onClick={() => setActiveTab('monitor')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${activeTab === 'monitor'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            <Bell className="w-3.5 h-3.5 text-blue-500" />
            Twilio Dispatch Monitor
            {dispatchLogs.filter(l => l.status === 'pending').length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'rules' && (
        /* Intelligent Rules Editor */
        <div id="rules-config-panel" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-3xl space-y-6">
          <div className="border-b border-slate-150 pb-4">
            <h3 className="font-semibold text-slate-800 text-lg">Intelligent Scheduling Policy Configuration</h3>
            <p className="text-xs text-slate-400 mt-1">
              Fine-tune variables that govern the auto-matching logic to balance workloads and retain standard teaching standards.
            </p>
          </div>

          <div className="space-y-5">
            {/* Rule 1: Max proxies per day */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-800 block">Maximum Daily Proxies Per Teacher</span>
                <span className="text-[11px] text-slate-400">Restricts the daily substitute load assigned to any single present teacher.</span>
              </div>
              <input
                id="rule-max-proxies"
                type="number"
                min={1}
                max={5}
                value={rules.maxProxiesPerDay}
                onChange={(e) => onUpdateRules({ ...rules, maxProxiesPerDay: parseInt(e.target.value) || 1 })}
                className="w-20 text-xs font-bold text-center bg-white px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-55/40 focus:border-blue-500"
              />
            </div>

            {/* Rule 2: Avoid lunch period */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-800 block">Never Schedule During Lunch Period</span>
                <span className="text-[11px] text-slate-400">Protects lunch block periods from auto-substitute allocations (Period {rules.lunchPeriodNumber}).</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="rule-avoid-lunch"
                  type="checkbox"
                  checked={rules.avoidLunchPeriod}
                  onChange={(e) => onUpdateRules({ ...rules, avoidLunchPeriod: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Rule 3: Prefer same subject */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-800 block">Prefer Exact Subject Matching</span>
                <span className="text-[11px] text-slate-400">Tries to select teachers who actively teach the specific course (e.g., Mathematics).</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="rule-prefer-subject"
                  type="checkbox"
                  checked={rules.preferSameSubject}
                  onChange={(e) => onUpdateRules({ ...rules, preferSameSubject: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Rule 4: Prefer same department */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-800 block">Prefer Department Match Fallback</span>
                <span className="text-[11px] text-slate-400">If exact subject matches are busy, prioritizes teachers in the same faculty (e.g., Science).</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="rule-prefer-dept"
                  type="checkbox"
                  checked={rules.preferSameDepartment}
                  onChange={(e) => onUpdateRules({ ...rules, preferSameDepartment: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Rule 5: Section Lock / Grade block */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-800 block">Restrict Grade Division Cross-Over</span>
                <span className="text-[11px] text-slate-400">Avoids assigning Secondary teachers to Pre-Primary classes, and vice versa.</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="rule-avoid-section"
                  type="checkbox"
                  checked={rules.avoidOutOfSection}
                  onChange={(e) => onUpdateRules({ ...rules, avoidOutOfSection: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Rule 6: Cross section fallback */}
            {rules.avoidOutOfSection && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-blue-50/15 border border-blue-100">
                <div>
                  <span className="text-xs font-semibold text-blue-800 block">Allow Cross-Section Fallback (If no match found)</span>
                  <span className="text-[11px] text-blue-500 font-medium">If true, cross-over is allowed to prevent class coverage failures.</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    id="rule-allow-fallback"
                    type="checkbox"
                    checked={rules.allowCrossSectionFallback}
                    onChange={(e) => onUpdateRules({ ...rules, allowCrossSectionFallback: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            )}

            {/* Rule 7: Allow Cross-Session Substitution */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-purple-50/30 border border-purple-100">
              <div>
                <span className="text-xs font-semibold text-purple-900 block">Allow Cross-Session Substitution</span>
                <span className="text-[11px] text-purple-600 font-medium">
                  When disabled (default), teachers can only substitute for classes in their configured session range (e.g. Morning teachers for Morning classes).
                </span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="rule-cross-session"
                  type="checkbox"
                  checked={!!rules.allowCrossSessionSubstitution}
                  onChange={(e) => onUpdateRules({ ...rules, allowCrossSessionSubstitution: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-250 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'run' && (
        /* Main Proxy scheduler Tab */
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Column 1: Bulk Absence Marker (Checkboxes) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col h-[580px]">
            <div className="shrink-0">
              <h3 className="font-semibold text-slate-800 text-base flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                Select Today's Absent Teachers
              </h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Check the boxes of teachers who are missing today. Supports bulk runs to avoid duplicate scheduling!
              </p>

              {/* Presets */}
              <div className="flex items-center justify-between border-b border-slate-150 pb-3 mb-3">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Quick Presets:</span>
                <div className="flex gap-1.5">
                  {[1, 3, 5, 8].map(count => (
                    <button
                      key={count}
                      id={`preset-btn-${count}`}
                      onClick={() => handleSelectPreset(count)}
                      className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded transition-colors cursor-pointer"
                    >
                      {count} Absent
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Search & Session filter row */}
            <div className="shrink-0 mb-3 space-y-2">
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  id="absent-teacher-search"
                  value={absentSearchQuery}
                  onChange={(e) => setAbsentSearchQuery(e.target.value)}
                  placeholder="Search absent teacher..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 pl-9 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                {absentSearchQuery && (
                  <button
                    type="button"
                    id="clear-absent-search-btn"
                    onClick={() => setAbsentSearchQuery('')}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-[10px] text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Session Filter Dropdown */}
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  id="proxy-session-filter-select"
                  value={proxySessionFilter}
                  onChange={(e) => setProxySessionFilter(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full font-medium text-slate-600 cursor-pointer"
                >
                  <option value="All">All Timing Sessions</option>
                  {sessions.filter(s => s.status === 'Active').map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.startTime} – {s.endTime})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scrollable List */}
            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {filteredAbsentTeachers.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400 italic">No matching teachers found.</div>
              ) : (
                filteredAbsentTeachers.map((t) => {
                  const isSelected = selectedAbsentIds.includes(t.id);
                  return (
                    <div
                      key={t.id}
                      id={`checkbox-row-${t.id}`}
                      onClick={() => handleToggleAbsent(t.id)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${isSelected
                          ? 'border-red-200 bg-red-50/10'
                          : 'border-slate-150 hover:bg-slate-50/50'
                        }`}
                    >
                      <div className="flex items-center space-x-3">
                        <input
                          id={`checkbox-input-${t.id}`}
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => { }} // handled by row click
                          className="rounded border-slate-300 text-red-600 focus:ring-red-500 shrink-0 h-4 w-4 cursor-pointer"
                        />
                        <div>
                          <span className="text-xs font-semibold text-slate-800 block">{t.name}</span>
                          <span className="text-[10px] text-slate-400 font-medium">{t.id} • {t.section} • {t.department}</span>
                        </div>
                      </div>
                    </div>
                  );
                }))}
            </div>

            {/* Execute Button */}
            <div className="shrink-0 pt-4 border-t border-slate-200 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-medium">Selected Teachers:</span>
                <span className="font-semibold text-red-600">{selectedAbsentIds.length} teachers</span>
              </div>
              <div className="flex gap-2">
                <button
                  id="clear-absents-btn"
                  onClick={handleClearSelected}
                  className="flex-1 py-2 text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200/70 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  id="run-allocation-btn"
                  onClick={handleRunEngine}
                  disabled={selectedAbsentIds.length === 0}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-100 disabled:text-slate-400 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Run Engine
                </button>
              </div>
            </div>
          </div>

          {/* Column 2 & 3: Results Preview Panel */}
          <div className="xl:col-span-2 space-y-6">
            {!hasRun ? (
              /* State: Engine not run yet */
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center h-[580px] flex flex-col justify-center items-center text-slate-400 shadow-sm">
                <Zap className="w-16 h-16 text-slate-200 stroke-1 animate-bounce mb-4" />
                <h4 className="font-semibold text-slate-800 text-base">Substitute Allocation Solver Ready</h4>
                <p className="text-xs max-w-sm mx-auto mt-2 text-slate-400 leading-relaxed">
                  Select one or more absent teachers on the left and click <strong>"Run Engine"</strong>. The solver will analyze daily timetables, rule blocks, and workloads to deliver recommendations.
                </p>
              </div>
            ) : (
              /* State: Allocation review */
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-[580px] flex flex-col">
                <div className="flex justify-between items-center border-b border-slate-200 pb-4 shrink-0">
                  <div>
                    <h3 className="font-semibold text-slate-800 text-base">Review Substitute Covers Proposal</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Please review the recommended covers, perform overrides if needed, then click save to send notifications.</p>
                  </div>
                  <button
                    id="re-run-engine-btn"
                    onClick={handleRunEngine}
                    className="p-1.5 bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg cursor-pointer"
                    title="Recalculate allocations"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                {/* Cover items scrolling */}
                <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                  {/* Warnings Panel for unassigned periods */}
                  {unassignedPreview.length > 0 && (
                    <div id="conflict-warnings" className="bg-red-50/30 border border-red-100 rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center space-x-2 text-red-800">
                        <AlertTriangle className="w-4.5 h-4.5 text-red-600 shrink-0" />
                        <span className="text-xs font-bold uppercase tracking-wider">Unresolved Scheduling Conflicts ({unassignedPreview.length})</span>
                      </div>
                      <div className="space-y-2">
                        {unassignedPreview.map((item, idx) => (
                          <div key={idx} className="bg-white border border-red-100 p-3 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                            <div>
                              <span className="font-semibold text-slate-800">Class {item.className}, Period {item.period} ({item.time})</span>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Subject: {item.subject} • Absent: <span className="font-semibold text-slate-600">{item.absentTeacherName}</span>
                              </p>
                              <span className="text-[9px] text-red-600 font-bold mt-1 block">⚠️ Reason: {item.reason}</span>
                            </div>
                            <button
                              id={`override-conflict-btn-${idx}`}
                              onClick={() => openOverrideDialog(item, idx, true)}
                              className="px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100/80 text-[10px] font-semibold rounded-lg self-start sm:self-auto transition-colors cursor-pointer"
                            >
                              Assign Manually Override
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Successful Cover recommendations */}
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Automated Cover Proposals ({allocationPreview.length})</h4>

                    {allocationPreview.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-4 text-center">No proxy assignments generated.</p>
                    ) : (
                      <div className="space-y-2">
                        {allocationPreview.map((p, idx) => (
                          <div key={idx} className="p-4 border border-slate-200 rounded-xl bg-slate-50/40 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-start space-x-3">
                              <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center text-blue-700 shrink-0 font-semibold text-xs border border-blue-100">
                                P-{p.period}
                              </div>
                              <div>
                                <span className="text-xs font-semibold text-slate-800">Class {p.className} • Period {p.period}</span>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  Absent: <span className="font-semibold text-slate-600">{p.absentTeacherName}</span> • Subject: <span className="font-semibold text-slate-600">{p.subject}</span>
                                </p>
                                <span className="text-[9px] text-blue-700 font-semibold bg-blue-50/50 px-2 py-0.5 rounded-sm inline-block mt-1 border border-blue-100/40">
                                  ✓ Best match based on workload & department
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                              <div className="text-right">
                                <p className="text-[10px] text-slate-400 uppercase">Recommended Cover</p>
                                <span className="text-xs font-semibold text-blue-600">{p.proxyTeacherName}</span>
                              </div>

                              <button
                                id={`override-assign-btn-${idx}`}
                                onClick={() => openOverrideDialog(p, idx, false)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                                title="Override substitute recommendation"
                              >
                                <Settings className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action trigger footer */}
                <div className="shrink-0 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200 self-start sm:self-auto">
                    <span className="text-[10px] font-bold text-slate-500 uppercase px-1.5">Channel:</span>
                    <select
                      id="channel-toggle-select"
                      value={preferredChannel}
                      onChange={(e: any) => setPreferredChannel(e.target.value)}
                      className="text-xs bg-white border border-slate-200 rounded-lg py-1 px-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold text-slate-700 cursor-pointer"
                    >
                      <option value="push">Push Notification Only</option>
                      <option value="both">Both SMS & WhatsApp</option>
                      <option value="sms">SMS Only</option>
                      <option value="whatsapp">WhatsApp Only</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-4 justify-between sm:justify-end w-full sm:w-auto">
                    <button
                      id="cancel-proposal-btn"
                      onClick={handleClearSelected}
                      className="text-xs text-slate-500 font-semibold hover:underline cursor-pointer"
                    >
                      Discard Proposal
                    </button>

                    <button
                      id="save-notify-btn"
                      onClick={handleCommitAssignments}
                      disabled={isDispatching}
                      className={`px-6 py-2.5 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-all ${isDispatching ? 'bg-slate-400 cursor-not-allowed animate-pulse' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                    >
                      {isDispatching ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Dispatching...
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-4 h-4" />
                          Save & Dispatch Alerts
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {activeTab === 'monitor' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                <Bell className="w-5.5 h-5.5 text-blue-600" />
                Live Twilio Notification & Dispatch Monitor
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Track delivery status ('pending', 'delivered', 'failed', 'simulated') of SMS and WhatsApp teacher notifications.
              </p>
            </div>
            {dispatchLogs.length > 0 && (
              <button
                id="clear-dispatch-history-btn"
                onClick={() => {
                  if (confirm('Clear all dispatch log history from local storage?')) {
                    saveDispatchLogs([]);
                  }
                }}
                className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer py-1 px-3 bg-red-50 hover:bg-red-100/60 rounded-lg transition-colors border border-red-100"
              >
                Clear History Log
              </button>
            )}
          </div>

          {/* Delivery Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/60 text-center">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Total Dispatched</span>
              <span className="text-2xl font-extrabold text-slate-800 mt-1 block">{dispatchLogs.length}</span>
            </div>
            <div className="p-4 bg-amber-50/40 rounded-xl border border-amber-200/60 text-center">
              <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider block">Pending Queue</span>
              <span className="text-2xl font-extrabold text-amber-700 mt-1 block">
                {dispatchLogs.filter(l => l.status === 'pending').length}
              </span>
            </div>
            <div className="p-4 bg-emerald-50/40 rounded-xl border border-emerald-200/60 text-center">
              <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block">Successfully Sent</span>
              <span className="text-2xl font-extrabold text-emerald-700 mt-1 block">
                {dispatchLogs.filter(l => l.status === 'delivered' || l.status === 'simulated').length}
              </span>
            </div>
            <div className="p-4 bg-red-50/40 rounded-xl border border-red-200/60 text-center">
              <span className="text-[10px] text-red-600 font-bold uppercase tracking-wider block">Failed Outbox</span>
              <span className="text-2xl font-extrabold text-red-700 mt-1 block">
                {dispatchLogs.filter(l => l.status === 'failed').length}
              </span>
            </div>
          </div>

          {/* Table List of Logs */}
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/30">
            {dispatchLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic">
                No outbound message dispatches recorded today. Assign substitutes and dispatch notifications to see them live here!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-3">ID / Time</th>
                      <th className="p-3">Substitute Teacher</th>
                      <th className="p-3">Phone Number</th>
                      <th className="p-3">Message Body</th>
                      <th className="p-3">Preferred Channel</th>
                      <th className="p-3">Delivery Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 bg-white">
                    {dispatchLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                          <span className="font-bold text-slate-700 block">{log.id}</span>
                          {log.timestamp}
                        </td>
                        <td className="p-3 font-semibold text-slate-800">
                          {log.teacherName}
                          <span className="text-[10px] text-slate-400 font-medium block">ID: {log.teacherId}</span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-slate-600">{log.phoneNumber}</td>
                        <td className="p-3 text-slate-500 max-w-[220px] truncate" title={log.message}>
                          {log.message}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                            {log.preferredChannel}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center space-x-1.5">
                            {log.status === 'pending' && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                                PENDING
                              </span>
                            )}
                            {log.status === 'delivered' && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                <Check className="w-3 h-3" />
                                DELIVERED
                              </span>
                            )}
                            {log.status === 'simulated' && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100" title="Simulated due to unconfigured keys">
                                <Check className="w-3 h-3" />
                                SIMULATED
                              </span>
                            )}
                            {log.status === 'failed' && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-100" title={log.details?.[0]?.error || 'Gateway connection failed'}>
                                <AlertTriangle className="w-3 h-3" />
                                FAILED
                              </span>
                            )}
                          </div>
                          {log.status === 'failed' && log.details?.[0]?.error && (
                            <span className="text-[9px] text-red-500 block mt-1 font-medium truncate max-w-[150px]" title={log.details[0].error}>
                              Error: {log.details[0].error}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            id={`resend-alert-btn-${log.id}`}
                            onClick={async () => {
                              // Mark status as pending
                              setDispatchLogs(prev => prev.map(l => l.id === log.id ? { ...l, status: 'pending' } : l));

                              try {
                                const response = await fetch('/api/notifications/send-dispatch', {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json'
                                  },
                                  body: JSON.stringify({
                                    teacherId: log.teacherId,
                                    teacherName: log.teacherName,
                                    phoneNumber: log.phoneNumber,
                                    message: log.message,
                                    preferredChannel: log.preferredChannel
                                  })
                                });

                                const data = await response.json();
                                setDispatchLogs(prev => prev.map(l => {
                                  if (l.id === log.id) {
                                    return {
                                      ...l,
                                      status: data.success ? (data.simulated ? 'simulated' : 'delivered') : 'failed',
                                      details: data.details || [{ channel: log.preferredChannel, status: 'failed', error: data.error || 'Failed' }]
                                    };
                                  }
                                  return l;
                                }));
                              } catch (err: any) {
                                setDispatchLogs(prev => prev.map(l => {
                                  if (l.id === log.id) {
                                    return {
                                      ...l,
                                      status: 'failed',
                                      details: [{ channel: log.preferredChannel, status: 'failed', error: err.message || 'Network error' }]
                                    };
                                  }
                                  return l;
                                }));
                              }
                            }}
                            className="text-xs bg-white text-blue-600 hover:text-blue-700 border border-slate-200 hover:border-blue-200 py-1 px-2 rounded-lg font-bold cursor-pointer inline-flex items-center gap-1 shadow-3xs"
                            title="Trigger immediate manual retry"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Retry
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manual Override Dialog with complete teachers list and eligibility checks */}
      {overrideModalOpen && overrideTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Manual Proxy Substitute Override</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Class {overrideTarget.className}, Period {overrideTarget.period} ({overrideTarget.subject}) • Absent: {overrideTarget.absentTeacherName}
                </p>
              </div>
              <button
                id="close-override-btn"
                onClick={() => setOverrideModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* List of present teachers with detailed availability analysis */}
            <div className="p-6 space-y-4 max-h-[400px] overflow-y-auto">
              <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Select Substitute Teacher</span>

              <div className="space-y-2">
                {teachers
                  .filter(t => t.id !== overrideTarget.absentTeacherId && t.status === 'Present')
                  .map((t) => {
                    // Check if teacher is eligible for the session
                    const classSessionId = overrideTarget.sessionId || (overrideTarget.section === 'Secondary' ? 'SES002' : 'SES001');
                    const allowedSessions = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
                    const isSessionEligible = allowedSessions.includes(classSessionId);

                    // Check if teacher has their own class during this period
                    const hasOwnClass = t.timetable.some(
                      entry => entry.day === dayOfWeek && entry.period === overrideTarget.period
                    );

                    // Check if teacher already has a proxy this period
                    const alreadyBusyProxy = proxies.some(
                      p => p.date === dateString && p.proxyTeacherId === t.id && p.period === overrideTarget.period && p.status !== 'Rejected'
                    );

                    const isBusy = hasOwnClass || alreadyBusyProxy || !isSessionEligible;

                    // Match criteria indicators
                    const subjectMatch = t.subjects.includes(overrideTarget.subject);
                    const sectionMatch = t.section === overrideTarget.section || (t.sections && t.sections.includes(overrideTarget.section));

                    return (
                      <div
                        key={t.id}
                        id={`override-teacher-row-${t.id}`}
                        onClick={() => !isBusy && applyOverride(t)}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${isBusy
                            ? 'bg-slate-100/50 border-slate-50 opacity-50 cursor-not-allowed'
                            : 'bg-white border-slate-200 hover:border-blue-200 hover:bg-blue-50/10 cursor-pointer'
                          }`}
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`w-2 h-8 rounded-full ${isBusy ? 'bg-slate-300' : 'bg-blue-500'
                            }`} />
                          <div>
                            <span className="font-semibold text-slate-800 block">{t.name} ({t.id})</span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {t.section} • {t.department} • {t.subjects.join(', ')}
                            </span>
                          </div>
                        </div>

                        {/* Status badge / matching indicators */}
                        <div className="text-right">
                          {isBusy ? (
                            <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-sm">
                              {!isSessionEligible ? 'WRONG SESSION' : (hasOwnClass ? 'BUSY WITH CLASS' : 'ASSIGNED PROXY')}
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-sm border border-blue-100">
                                FREE
                              </span>
                              <div className="flex gap-1 justify-end">
                                {subjectMatch && (
                                  <span className="text-[8px] bg-blue-50 text-blue-700 font-semibold px-1 rounded-sm border border-blue-100">SUBJ MATCH</span>
                                )}
                                {sectionMatch && (
                                  <span className="text-[8px] bg-indigo-50 text-indigo-700 font-semibold px-1 rounded-sm border border-indigo-100">SECT MATCH</span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Explainability Panel Modal Overlay */}
      {isExplainabilityOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 overflow-y-auto p-4 md:p-8">
          <AIExplainabilityPanel
            schoolId="SCH_OAKRIDGE"
            initialTypeFilter="ProxyAssignment"
            onClose={() => setIsExplainabilityOpen(false)}
          />
        </div>
      )}

    </div>
  );
}
