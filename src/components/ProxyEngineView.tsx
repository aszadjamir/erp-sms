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
  Filter
} from 'lucide-react';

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
  sessions
}: ProxyEngineViewProps) {
  const [selectedAbsentIds, setSelectedAbsentIds] = useState<string[]>([]);
  const [allocationPreview, setAllocationPreview] = useState<ProxyAssignment[]>([]);
  const [unassignedPreview, setUnassignedPreview] = useState<UnassignedPeriod[]>([]);
  const [hasRun, setHasRun] = useState(false);
  const [activeTab, setActiveTab] = useState<'run' | 'rules'>('run');
  const [absentSearchQuery, setAbsentSearchQuery] = useState('');
  const [proxySessionFilter, setProxySessionFilter] = useState<string>('All');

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
  const handleCommitAssignments = () => {
    if (allocationPreview.length === 0 && unassignedPreview.length === 0) return;

    onAddProxies(allocationPreview);

    // Send notifications to substitute teachers
    allocationPreview.forEach(p => {
      const channels = ['App', 'SMS', 'Email'];
      if (Math.random() > 0.4) channels.push('WhatsApp');
      
      const message = `You have been assigned Class ${p.className}, Period ${p.period} for ${p.subject} today. Please report by ${p.time.split(' - ')[0]}.`;
      
      // We will trigger a simulated notification
      onSendAdminNotification(
        'New Proxy Assignment',
        message,
        channels as any
      );
    });

    // Notify admin summary
    const summaryMsg = `Bulk Scheduling Completed. Successfully scheduled ${allocationPreview.length} proxies for ${selectedAbsentIds.length} absent teachers. ${unassignedPreview.length} periods remained unassigned.`;
    onSendAdminNotification(
      'Morning Absence Summary',
      summaryMsg,
      ['App', 'Email']
    );

    // Clear and reset status
    alert(`Successfully activated ${allocationPreview.length} substitute assignments and dispatched notifications.`);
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
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'run'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Run Proxy Allocations
          </button>
          <button
            id="tab-engine-rules"
            onClick={() => setActiveTab('rules')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'rules'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Scheduling Rules
          </button>
        </div>
      </div>

      {activeTab === 'rules' ? (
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
          </div>
        </div>
      ) : (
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
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected 
                        ? 'border-red-200 bg-red-50/10' 
                        : 'border-slate-150 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <input
                        id={`checkbox-input-${t.id}`}
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // handled by row click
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
                <div className="shrink-0 pt-4 border-t border-slate-200 flex justify-between items-center">
                  <button
                    id="cancel-proposal-btn"
                    onClick={handleClearSelected}
                    className="text-xs text-slate-500 font-semibold hover:underline cursor-pointer"
                  >
                    Discard Recommendation
                  </button>

                  <button
                    id="save-notify-btn"
                    onClick={handleCommitAssignments}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    Save & Dispatch Notifications
                  </button>
                </div>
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
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${
                          isBusy 
                            ? 'bg-slate-100/50 border-slate-50 opacity-50 cursor-not-allowed' 
                            : 'bg-white border-slate-200 hover:border-blue-200 hover:bg-blue-50/10 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`w-2 h-8 rounded-full ${
                            isBusy ? 'bg-slate-300' : 'bg-blue-500'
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

    </div>
  );
}
