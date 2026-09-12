import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  ShieldCheck, 
  AlertTriangle, 
  Trash2, 
  Settings, 
  Play, 
  CheckCircle, 
  RefreshCw,
  Activity,
  UserX,
  Clock,
  ClipboardList,
  Flame,
  Wrench,
  AlertCircle
} from 'lucide-react';
import { Teacher, Session, SessionAttendance, LeaveRequest, ProxyAssignment } from '../types';

interface DiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
  teachers: Teacher[];
  sessions: Session[];
  sessionAttendance: SessionAttendance[];
  leaves: LeaveRequest[];
  proxies: ProxyAssignment[];
  setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
  setSessions: React.Dispatch<React.SetStateAction<Session[]>>;
  setSessionAttendance: React.Dispatch<React.SetStateAction<SessionAttendance[]>>;
  setLeaves: React.Dispatch<React.SetStateAction<LeaveRequest[]>>;
  setProxies: React.Dispatch<React.SetStateAction<ProxyAssignment[]>>;
  schoolId?: string;
}

export interface DiagnosticIssue {
  id: string;
  category: 'Proxy' | 'Attendance' | 'Leave' | 'Teacher-Session';
  severity: 'Critical' | 'Warning';
  description: string;
  entityId: string;
  details: string;
  // Specific payload for fixing
  actionPayload: {
    type: 'delete_proxy' | 'delete_attendance' | 'delete_leave' | 'sanitize_teacher_session';
    targetId: string;
    extra?: any;
  };
}

export default function DiagnosticModal({
  isOpen,
  onClose,
  teachers,
  sessions,
  sessionAttendance,
  leaves,
  proxies,
  setTeachers,
  setSessions,
  setSessionAttendance,
  setLeaves,
  setProxies,
  schoolId
}: DiagnosticModalProps) {
  const [activeTab, setActiveTab] = useState<'scan' | 'simulate'>('scan');
  const [logs, setLogs] = useState<string[]>([]);

  // 1. RUN DIAGNOSTICS & RETRIEVE ISSUES
  const diagnostics = useMemo(() => {
    const issues: DiagnosticIssue[] = [];
    const teacherIds = new Set(teachers.map(t => t.id.toLowerCase()));
    const sessionIds = new Set(sessions.map(s => s.id.toLowerCase()));

    // --- CHECK 1: Proxies Orphans ---
    proxies.forEach(p => {
      const absentIsOrphaned = !teacherIds.has(p.absentTeacherId.toLowerCase());
      const proxyIsOrphaned = !teacherIds.has(p.proxyTeacherId.toLowerCase());
      const sessionIsOrphaned = p.sessionId ? !sessionIds.has(p.sessionId.toLowerCase()) : false;

      if (absentIsOrphaned) {
        issues.push({
          id: `issue_proxy_absent_${p.id}`,
          category: 'Proxy',
          severity: 'Critical',
          description: `Proxy references non-existent absent teacher ID "${p.absentTeacherId}".`,
          entityId: p.id,
          details: `Proxy for period ${p.period} (${p.date}) references "${p.absentTeacherName || 'Unknown'}".`,
          actionPayload: { type: 'delete_proxy', targetId: p.id }
        });
      }

      if (proxyIsOrphaned) {
        issues.push({
          id: `issue_proxy_proxy_${p.id}`,
          category: 'Proxy',
          severity: 'Critical',
          description: `Proxy references non-existent proxy/covering teacher ID "${p.proxyTeacherId}".`,
          entityId: p.id,
          details: `Proxy covering "${p.className}" (${p.date}) references "${p.proxyTeacherName || 'Unknown'}".`,
          actionPayload: { type: 'delete_proxy', targetId: p.id }
        });
      }

      if (sessionIsOrphaned && p.sessionId) {
        issues.push({
          id: `issue_proxy_session_${p.id}`,
          category: 'Proxy',
          severity: 'Critical',
          description: `Proxy references non-existent session ID "${p.sessionId}".`,
          entityId: p.id,
          details: `Proxy period ${p.period} (${p.date}) is associated with a deleted session.`,
          actionPayload: { type: 'delete_proxy', targetId: p.id }
        });
      }
    });

    // --- CHECK 2: Attendance Orphans ---
    sessionAttendance.forEach(att => {
      const teacherIsOrphaned = !teacherIds.has(att.teacherId.toLowerCase());
      const sessionIsOrphaned = !sessionIds.has(att.sessionId.toLowerCase());

      if (teacherIsOrphaned) {
        issues.push({
          id: `issue_att_teacher_${att.id}`,
          category: 'Attendance',
          severity: 'Critical',
          description: `Attendance record references non-existent teacher ID "${att.teacherId}".`,
          entityId: att.id,
          details: `Attendance entry on ${att.date} (Status: ${att.status}) is orphaned.`,
          actionPayload: { type: 'delete_attendance', targetId: att.id }
        });
      }

      if (sessionIsOrphaned) {
        issues.push({
          id: `issue_att_session_${att.id}`,
          category: 'Attendance',
          severity: 'Critical',
          description: `Attendance record references non-existent session ID "${att.sessionId}".`,
          entityId: att.id,
          details: `Attendance entry on ${att.date} is linked to a removed timing session.`,
          actionPayload: { type: 'delete_attendance', targetId: att.id }
        });
      }
    });

    // --- CHECK 3: Leaves Orphans ---
    leaves.forEach(l => {
      const teacherIsOrphaned = !teacherIds.has(l.teacherId.toLowerCase());

      if (teacherIsOrphaned) {
        issues.push({
          id: `issue_leave_teacher_${l.id}`,
          category: 'Leave',
          severity: 'Critical',
          description: `Leave request references non-existent teacher ID "${l.teacherId}".`,
          entityId: l.id,
          details: `Leave request by "${l.teacherName || 'Unknown'}" (${l.reason}) is orphaned.`,
          actionPayload: { type: 'delete_leave', targetId: l.id }
        });
      }
    });

    // --- CHECK 4: Invalid Teacher Sessions ---
    teachers.forEach(t => {
      if (t.sessions) {
        const invalidSessIds = t.sessions.filter(sId => !sessionIds.has(sId.toLowerCase()));
        if (invalidSessIds.length > 0) {
          issues.push({
            id: `issue_teacher_sess_${t.id}`,
            category: 'Teacher-Session',
            severity: 'Warning',
            description: `Teacher "${t.name}" references non-existent sessions: [${invalidSessIds.join(', ')}].`,
            entityId: t.id,
            details: `ERP mappings contain deleted session schedules.`,
            actionPayload: { 
              type: 'sanitize_teacher_session', 
              targetId: t.id, 
              extra: invalidSessIds 
            }
          });
        }
      }
    });

    return issues;
  }, [teachers, sessions, sessionAttendance, leaves, proxies]);

  // Health Rating Calculation
  const healthScore = useMemo(() => {
    const totalEntities = teachers.length + sessions.length + sessionAttendance.length + leaves.length + proxies.length;
    if (totalEntities === 0) return 100;
    
    const penaltyPoints = diagnostics.reduce((acc, curr) => {
      return acc + (curr.severity === 'Critical' ? 10 : 3);
    }, 0);

    return Math.max(0, Math.min(100, 100 - penaltyPoints));
  }, [diagnostics, teachers, sessions, sessionAttendance, leaves, proxies]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // 2. SIMULATE ERROR INJECTORS
  const handleInjectOrphanProxy = () => {
    const fakeProxyId = `PRX_ORPHAN_${Math.floor(Math.random() * 9000 + 1000)}`;
    const newFake: ProxyAssignment = {
      id: fakeProxyId,
      date: new Date().toISOString().split('T')[0],
      period: 3,
      time: '10:00 AM - 10:40 AM',
      absentTeacherId: 'NON_EXIST_EMP_999',
      absentTeacherName: 'Orphaned Teacher (Simulated)',
      proxyTeacherId: 'EMP102', // valid
      proxyTeacherName: 'Dr. Sameer',
      className: 'Class 10-A',
      subject: 'Mathematics',
      status: 'Assigned',
      section: 'Secondary',
      method: 'Auto',
      notified: { app: false, sms: false, whatsapp: false, email: false },
      sessionId: 'SES002'
    };

    setProxies(prev => [...prev, newFake]);
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] Injected orphaned Proxy assignment referring to non-existent Teacher "NON_EXIST_EMP_999".`, ...prev]);
  };

  const handleInjectOrphanAttendance = () => {
    const fakeAttId = `ATT_ORPHAN_${Math.floor(Math.random() * 9000 + 1000)}`;
    const newFake: SessionAttendance = {
      id: fakeAttId,
      teacherId: 'EMP103', // valid but session will be fake
      sessionId: 'SES_FAKE_999',
      date: new Date().toISOString().split('T')[0],
      status: 'Absent'
    };

    const fakeAttId2 = `ATT_ORPHAN_${Math.floor(Math.random() * 9000 + 1000)}`;
    const newFake2: SessionAttendance = {
      id: fakeAttId2,
      teacherId: 'NON_EXIST_EMP_888',
      sessionId: 'SES001',
      date: new Date().toISOString().split('T')[0],
      status: 'Present'
    };

    setSessionAttendance(prev => [...prev, newFake, newFake2]);
    setLogs(prev => [
      `[${new Date().toLocaleTimeString()}] Injected orphaned Attendance referencing fake session "SES_FAKE_999".`,
      `[${new Date().toLocaleTimeString()}] Injected orphaned Attendance referencing fake teacher "NON_EXIST_EMP_888".`,
      ...prev
    ]);
  };

  const handleInjectOrphanLeave = () => {
    const fakeLeaveId = `LV_ORPHAN_${Math.floor(Math.random() * 9000 + 1000)}`;
    const newFake: LeaveRequest = {
      id: fakeLeaveId,
      teacherId: 'NON_EXIST_EMP_777',
      teacherName: 'Deleted Staff Member',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      reason: 'Medical Checkup',
      type: 'Sick',
      status: 'Pending Principal',
      appliedAt: new Date(Date.now() - 86400000).toISOString().split('T')[0]
    };

    setLeaves(prev => [newFake, ...prev]);
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] Injected orphaned Leave request referencing non-existent Teacher "NON_EXIST_EMP_777".`, ...prev]);
  };

  const handleInjectTeacherSessionMapping = () => {
    if (teachers.length === 0) return;
    const targetIdx = Math.floor(Math.random() * teachers.length);
    const target = teachers[targetIdx];
    
    setTeachers(prev => prev.map((t, idx) => {
      if (idx === targetIdx) {
        const currentSess = t.sessions || [];
        return {
          ...t,
          sessions: [...currentSess, 'SES_DELETED_99']
        };
      }
      return t;
    }));

    setLogs(prev => [`[${new Date().toLocaleTimeString()}] Added invalid session reference "SES_DELETED_99" to Teacher "${target.name}".`, ...prev]);
  };

  // 3. REPARATION EXECUTION
  const persistStateToLocalStorage = (overrides?: { teachers?: Teacher[]; proxies?: ProxyAssignment[]; sessionAttendance?: SessionAttendance[]; leaves?: LeaveRequest[] }) => {
    if (!schoolId) return;
    const currentState = JSON.parse(localStorage.getItem('school_state_' + schoolId) || '{}');
    if (overrides?.teachers) currentState.teachers = overrides.teachers;
    if (overrides?.proxies) currentState.proxies = overrides.proxies;
    if (overrides?.sessionAttendance) currentState.attendance = overrides.sessionAttendance;
    if (overrides?.leaves) currentState.leaves = overrides.leaves;
    localStorage.setItem('school_state_' + schoolId, JSON.stringify(currentState));
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'school_state_' + schoolId,
      newValue: JSON.stringify(currentState)
    }));
  };

  const handleFixAllIssues = () => {
    if (diagnostics.length === 0) return;

    let fixedProxiesCount = 0;
    let fixedAttCount = 0;
    let fixedLeavesCount = 0;
    let fixedTeachersCount = 0;

    const proxyIdsToDelete = new Set<string>();
    const attIdsToDelete = new Set<string>();
    const leaveIdsToDelete = new Set<string>();
    const teacherSanitizerMap = new Map<string, string[]>(); // teacherId -> invalidSessionIds

    diagnostics.forEach(issue => {
      const { type, targetId, extra } = issue.actionPayload;
      if (type === 'delete_proxy') {
        proxyIdsToDelete.add(targetId);
        fixedProxiesCount++;
      } else if (type === 'delete_attendance') {
        attIdsToDelete.add(targetId);
        fixedAttCount++;
      } else if (type === 'delete_leave') {
        leaveIdsToDelete.add(targetId);
        fixedLeavesCount++;
      } else if (type === 'sanitize_teacher_session') {
        teacherSanitizerMap.set(targetId, extra || []);
        fixedTeachersCount++;
      }
    });

    // Apply state removals cleanly
    if (proxyIdsToDelete.size > 0) {
      setProxies(prev => prev.filter(p => !proxyIdsToDelete.has(p.id)));
    }
    if (attIdsToDelete.size > 0) {
      setSessionAttendance(prev => prev.filter(att => !attIdsToDelete.has(att.id)));
    }
    if (leaveIdsToDelete.size > 0) {
      setLeaves(prev => prev.filter(l => !leaveIdsToDelete.has(l.id)));
    }
    if (teacherSanitizerMap.size > 0) {
      setTeachers(prev => prev.map(t => {
        if (teacherSanitizerMap.has(t.id)) {
          const badSessions = new Set(teacherSanitizerMap.get(t.id));
          return {
            ...t,
            sessions: (t.sessions || []).filter(sId => !badSessions.has(sId))
          };
        }
        return t;
      }));
    }

    const reportMessage = `[${new Date().toLocaleTimeString()}] REPAIR SUMMARY: Resolved ${diagnostics.length} issues in total (${fixedProxiesCount} proxies, ${fixedAttCount} attendance, ${fixedLeavesCount} leaves, ${fixedTeachersCount} teacher maps).`;
    setLogs(prev => [reportMessage, ...prev]);

    // Persist all changes to localStorage
    const finalProxies = proxies.filter(p => !proxyIdsToDelete.has(p.id));
    const finalAttendance = sessionAttendance.filter(att => !attIdsToDelete.has(att.id));
    const finalLeaves = leaves.filter(l => !leaveIdsToDelete.has(l.id));
    const finalTeachers = teachers.map(t => {
      if (teacherSanitizerMap.has(t.id)) {
        const badSessions = new Set(teacherSanitizerMap.get(t.id));
        return { ...t, sessions: (t.sessions || []).filter(sId => !badSessions.has(sId)) };
      }
      return t;
    });
    persistStateToLocalStorage({ teachers: finalTeachers, proxies: finalProxies, sessionAttendance: finalAttendance, leaves: finalLeaves });

    alert(`System Health Repaired Successfully!\n• Deleted ${fixedProxiesCount} orphaned proxies\n• Deleted ${fixedAttCount} orphaned attendance items\n• Deleted ${fixedLeavesCount} orphaned leaves\n• Sanitized ${fixedTeachersCount} teacher sessions`);
  };

  const handleFixSingleIssue = (issue: DiagnosticIssue) => {
    const { type, targetId, extra } = issue.actionPayload;
    const timeStr = new Date().toLocaleTimeString();
    if (type === 'delete_proxy') {
      const updated = proxies.filter(p => p.id !== targetId);
      setProxies(updated);
      persistStateToLocalStorage({ proxies: updated });
      setLogs(prev => [
        `[${timeStr}] Successfully repaired: Deleted orphaned Proxy assignment "${targetId}".`,
        `[${timeStr}] PERSISTED: Saved updated proxy records to localStorage.`,
        ...prev
      ]);
    } else if (type === 'delete_attendance') {
      const updated = sessionAttendance.filter(att => att.id !== targetId);
      setSessionAttendance(updated);
      persistStateToLocalStorage({ sessionAttendance: updated });
      setLogs(prev => [
        `[${timeStr}] Successfully repaired: Deleted orphaned Attendance record "${targetId}".`,
        `[${timeStr}] PERSISTED: Saved updated session attendance records to localStorage.`,
        ...prev
      ]);
    } else if (type === 'delete_leave') {
      const updated = leaves.filter(l => l.id !== targetId);
      setLeaves(updated);
      persistStateToLocalStorage({ leaves: updated });
      setLogs(prev => [
        `[${timeStr}] Successfully repaired: Deleted orphaned Leave request "${targetId}".`,
        `[${timeStr}] PERSISTED: Saved updated leave requests to localStorage.`,
        ...prev
      ]);
    } else if (type === 'sanitize_teacher_session') {
      const updated = teachers.map(t => {
        if (t.id === targetId) {
          const bad = new Set(extra || []);
          return {
            ...t,
            sessions: (t.sessions || []).filter(sId => !bad.has(sId))
          };
        }
        return t;
      });
      setTeachers(updated);
      persistStateToLocalStorage({ teachers: updated });
      setLogs(prev => [
        `[${timeStr}] Successfully repaired: Sanitized invalid session schedules on Teacher ID "${targetId}".`,
        `[${timeStr}] PERSISTED: Saved updated teacher timetable maps to localStorage.`,
        ...prev
      ]);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-lg flex items-center justify-center">
              <Activity className="w-4.5 h-4.5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">ERP Database Diagnostics & Health Checker</h3>
              <p className="text-[10px] text-slate-400 font-medium font-mono">Verify relational linkages, orphans, and session bounds</p>
            </div>
          </div>
          
          <button 
            id="close-diagnostic-btn"
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* TABS SELECTOR */}
        <div className="px-6 py-2 bg-slate-100/50 border-b border-slate-200 flex justify-between items-center shrink-0">
          <div className="flex gap-2">
            <button
              id="diag-tab-scan"
              onClick={() => setActiveTab('scan')}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all border ${
                activeTab === 'scan'
                  ? 'bg-white text-blue-700 shadow-2xs border-slate-200'
                  : 'text-slate-500 hover:text-slate-800 border-transparent'
              }`}
            >
              System Health Scan
            </button>
            <button
              id="diag-tab-simulate"
              onClick={() => setActiveTab('simulate')}
              className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all border ${
                activeTab === 'simulate'
                  ? 'bg-white text-blue-700 shadow-2xs border-slate-200'
                  : 'text-slate-500 hover:text-slate-800 border-transparent'
              }`}
            >
              ERP Chaos Simulator
            </button>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-450 font-bold bg-slate-100 px-2.5 py-1 rounded-lg">
            <span>ERP DB STATE:</span>
            <span className="text-blue-700">T: {teachers.length}</span>
            <span>•</span>
            <span className="text-emerald-700">S: {sessions.length}</span>
            <span>•</span>
            <span className="text-amber-700">A: {sessionAttendance.length}</span>
            <span>•</span>
            <span className="text-indigo-700">P: {proxies.length}</span>
          </div>
        </div>

        {/* WORKSPACE AREA */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          {activeTab === 'scan' ? (
            <div className="space-y-6">
              
              {/* TOP SUMMARY BANNER CARD */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                
                {/* Health Radial Gauge simulation */}
                <div className="md:col-span-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-150 pb-4 md:pb-0 md:pr-5">
                  <div className="relative flex items-center justify-center">
                    {/* Ring background */}
                    <div className="w-24 h-24 rounded-full border-8 border-slate-100 flex items-center justify-center">
                      <span className="text-2xl font-black text-slate-800 font-mono">{healthScore}%</span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-slate-700 mt-2.5">System Health Integrity</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase mt-1 ${
                    healthScore >= 95 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : healthScore >= 80 
                      ? 'bg-amber-100 text-amber-800' 
                      : 'bg-red-100 text-red-800 animate-pulse'
                  }`}>
                    {healthScore >= 95 ? 'Excellent Integration' : healthScore >= 80 ? 'Minor Warning' : 'Critical Fix Needed'}
                  </span>
                </div>

                {/* Database Metrics and Reparation action */}
                <div className="md:col-span-8 flex flex-col justify-between h-full space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Relational Database Diagnostics Results</h4>
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                      An automated ERP system check has run across all active records. Referenced ID parameters are matched against absolute core entities.
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <span className="text-[9px] text-slate-400 font-bold block">Orphaned Proxies</span>
                      <span className={`text-sm font-extrabold block ${diagnostics.filter(d => d.category === 'Proxy').length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {diagnostics.filter(d => d.category === 'Proxy').length}
                      </span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <span className="text-[9px] text-slate-400 font-bold block">Orphaned Attendances</span>
                      <span className={`text-sm font-extrabold block ${diagnostics.filter(d => d.category === 'Attendance').length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {diagnostics.filter(d => d.category === 'Attendance').length}
                      </span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <span className="text-[9px] text-slate-400 font-bold block">Orphaned Leaves</span>
                      <span className={`text-sm font-extrabold block ${diagnostics.filter(d => d.category === 'Leave').length > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {diagnostics.filter(d => d.category === 'Leave').length}
                      </span>
                    </div>
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-center">
                      <span className="text-[9px] text-slate-400 font-bold block">Session Warnings</span>
                      <span className={`text-sm font-extrabold block ${diagnostics.filter(d => d.category === 'Teacher-Session').length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {diagnostics.filter(d => d.category === 'Teacher-Session').length}
                      </span>
                    </div>
                  </div>

                  {diagnostics.length > 0 && (
                    <div className="pt-1.5 flex justify-end">
                      <button
                        id="repair-database-all-btn"
                        onClick={handleFixAllIssues}
                        className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-5 rounded-xl shadow-xs cursor-pointer transition-colors"
                      >
                        <Wrench className="w-3.5 h-3.5" /> Repair All database anomalies ({diagnostics.length})
                      </button>
                    </div>
                  )}
                </div>

              </div>

              {/* LIST OF DETECTED ERRORS AND ACTIONS */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">Audit Trace & Integrity Findings ({diagnostics.length})</span>
                  {diagnostics.length === 0 && (
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-md font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Database is completely synchronized and clean!
                    </span>
                  )}
                </div>

                <div className="divide-y divide-slate-100 max-h-[250px] overflow-y-auto">
                  {diagnostics.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <ShieldCheck className="w-10 h-10 text-emerald-500 mx-auto stroke-1" />
                      <p className="text-xs font-bold text-slate-700">No integration errors or orphan references found.</p>
                      <p className="text-[10px] text-slate-400">Everything matches perfectly. Try our Chaos Simulator tab if you want to inject mockup anomalies and test cleanup rules!</p>
                    </div>
                  ) : (
                    diagnostics.map((issue) => {
                      const isCritical = issue.severity === 'Critical';
                      
                      return (
                        <div key={issue.id} className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                          <div className="flex gap-3">
                            <div className="mt-0.5">
                              {isCritical ? (
                                <AlertCircle className="w-4.5 h-4.5 text-red-500" />
                              ) : (
                                <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
                              )}
                            </div>
                            
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  issue.category === 'Proxy' 
                                    ? 'bg-indigo-50 text-indigo-700' 
                                    : issue.category === 'Attendance'
                                    ? 'bg-amber-50 text-amber-700'
                                    : issue.category === 'Leave'
                                    ? 'bg-purple-50 text-purple-700'
                                    : 'bg-blue-50 text-blue-700'
                                }`}>
                                  {issue.category}
                                </span>
                                <span className="text-xs font-bold text-slate-800">{issue.description}</span>
                              </div>
                              <p className="text-[10px] text-slate-400 font-semibold font-mono">{issue.details}</p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleFixSingleIssue(issue)}
                            className="text-[10px] bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white px-2.5 py-1.5 rounded-lg border border-emerald-200 hover:border-emerald-600 cursor-pointer font-bold transition-all flex items-center gap-1.5 shadow-3xs"
                          >
                            <Wrench className="w-3.5 h-3.5" /> Fix Now
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>
          ) : (
            /* ERP CHAOS SIMULATOR VIEW */
            <div className="space-y-6">
              
              <div className="text-center max-w-lg mx-auto">
                <Flame className="w-9 h-9 mx-auto text-orange-500 animate-pulse stroke-1" />
                <h4 className="text-sm font-bold text-slate-700 mt-2">ERP Chaos Simulator & Database Stress Test</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Inject database inconsistencies instantly to test the diagnostic health checker's detection capability, alert boundaries, and pruning engines.
                </p>
              </div>

              {/* Action grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3 shadow-2xs">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-red-100 text-red-700 rounded-lg flex items-center justify-center">
                      <UserX className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Orphan Teacher Reference</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Inject a proxy assignment or leave record referencing a non-existent teacher ID (e.g. `NON_EXIST_EMP_999`).
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleInjectOrphanProxy}
                      className="text-[10px] bg-red-50 text-red-700 border border-red-100 hover:bg-red-100 rounded-lg p-2 flex-1 font-bold cursor-pointer transition-colors"
                    >
                      + Orphan Proxy
                    </button>
                    <button
                      type="button"
                      onClick={handleInjectOrphanLeave}
                      className="text-[10px] bg-red-50 text-red-700 border border-red-100 hover:bg-red-100 rounded-lg p-2 flex-1 font-bold cursor-pointer transition-colors"
                    >
                      + Orphan Leave
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3 shadow-2xs">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-amber-100 text-amber-700 rounded-lg flex items-center justify-center">
                      <Clock className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Orphan Session Reference</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Inject an attendance item or teacher timetable node that references a non-existent session ID (e.g. `SES_FAKE_999`).
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleInjectOrphanAttendance}
                      className="text-[10px] bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100 rounded-lg p-2 flex-1 font-bold cursor-pointer transition-colors"
                    >
                      + Orphan Attendance
                    </button>
                    <button
                      type="button"
                      onClick={handleInjectTeacherSessionMapping}
                      className="text-[10px] bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100 rounded-lg p-2 flex-1 font-bold cursor-pointer transition-colors"
                    >
                      + Orphan Teacher Session
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* SIMULATION TRACE REAL TIME LOGS */}
          <div className="mt-6 bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-2 shadow-inner">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <span className="text-[10px] font-mono text-slate-450 font-bold flex items-center gap-1.5">
                <Play className="w-3 h-3 text-emerald-500 fill-emerald-500" /> Real-time Recovery & Trace Console
              </span>
              <button 
                type="button" 
                onClick={() => setLogs([])}
                className="text-[9px] font-mono font-bold text-slate-500 hover:text-slate-300 uppercase cursor-pointer"
              >
                Clear Console
              </button>
            </div>
            <div className="h-32 overflow-y-auto font-mono text-[10px] text-slate-300 space-y-1.5 scrollbar-thin">
              {logs.length === 0 ? (
                <div className="text-slate-500 italic p-2">Ready to scan and logs database repair operations...</div>
              ) : (
                logs.map((log, idx) => (
                  <div key={idx} className="leading-relaxed whitespace-pre-wrap">{log}</div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
