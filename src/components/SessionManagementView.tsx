import React, { useState } from 'react';
import { 
  Session, 
  Section, 
  Teacher, 
  SessionAttendance, 
  TeacherStatus, 
  UserRole,
  TimingSlot,
  TimingSlotType,
  SessionHistoryRecord
} from '../types';
import { 
  Clock, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  Calendar, 
  Users, 
  Info, 
  CheckCircle2, 
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  UserCheck,
  Copy,
  Archive,
  History,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ShieldAlert,
  Layers,
  Lock,
  ChevronDown,
  ChevronUp,
  Tag,
  Sliders,
  RotateCcw,
  Search
} from 'lucide-react';

import { 
  parseTimeToMinutes, 
  formatMinutesToTime, 
  calculateSlotDuration, 
  generateDefaultTimingSlots, 
  recalculateSessionTimings, 
  validateSessionConfig, 
  createHistoryRecord 
} from '../utils/sessionTimingUtils';

import {
  CANONICAL_CLASSES,
  getClassesBetween,
  getAllClassesForSession,
  validateClassRanges
} from '../utils/classRangeUtils';

interface SessionManagementViewProps {
  sessions: Session[];
  onUpdateSessions: (sessions: Session[]) => void;
  teachers: Teacher[];
  onUpdateTeacher: (teacher: Teacher) => void;
  sessionAttendance: SessionAttendance[];
  onUpdateAttendance: (attendance: SessionAttendance[]) => void;
  dateString: string;
  currentUserRole?: UserRole;
  currentUser?: { uid?: string; email?: string; name?: string; role?: string };
  onRequirePremium?: (featureName: string) => void;
}

const AVAILABLE_DAYS: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const SLOT_TYPE_COLORS: Record<TimingSlotType, { bg: string; text: string; border: string; barColor: string }> = {
  'Teaching Period': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', barColor: '#3b82f6' },
  'Period': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', barColor: '#3b82f6' },
  'Assembly': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', barColor: '#f59e0b' },
  'Break': { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', barColor: '#64748b' },
  'Prayer': { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', barColor: '#ea580c' },
  'Lunch': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', barColor: '#10b981' },
  'Tea Break': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', barColor: '#8b5cf6' },
  'Activity': { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', barColor: '#6366f1' },
  'Laboratory': { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', barColor: '#06b6d4' },
  'Examination': { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', barColor: '#f43f5e' }
};

const COLOR_SWATCHES = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#6366f1'];

export default function SessionManagementView({
  sessions,
  onUpdateSessions,
  teachers,
  onUpdateTeacher,
  sessionAttendance,
  onUpdateAttendance,
  dateString,
  currentUserRole,
  currentUser,
  onRequirePremium
}: SessionManagementViewProps) {
  const isAdmin =
  currentUserRole === 'Administrator' ||
  currentUserRole === 'School Admin' ||
  !currentUserRole;

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive' | 'Archived'>('All');

  // Modal / Form States
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  
  // Expanded Session Cards state
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<string, boolean>>({
    'SES001': true,
    'SES002': true
  });

  // Timetable Protection Modal state
  const [protectionModalState, setProtectionModalState] = useState<{
    isOpen: boolean;
    pendingSession: Session | null;
    linkedTeacherCount: number;
  }>({ isOpen: false, pendingSession: null, linkedTeacherCount: 0 });

  // History Modal State
  const [historyModalState, setHistoryModalState] = useState<{
    isOpen: boolean;
    session: Session | null;
  }>({ isOpen: false, session: null });

  // Form Fields State
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formStartTime, setFormStartTime] = useState('08:00 AM');
  const [formEndTime, setFormEndTime] = useState('02:00 PM');
  const [formSections, setFormSections] = useState<Section[]>(['Primary']);
  const [formStartClass, setFormStartClass] = useState('Nursery');
  const [formEndClass, setFormEndClass] = useState('Class 8');
  const [formMappedClasses, setFormMappedClasses] = useState<string[]>([]);
  const [formPeriodsCount, setFormPeriodsCount] = useState(8);
  const [formPeriodDuration, setFormPeriodDuration] = useState(40);
  const [formBreakDuration, setFormBreakDuration] = useState(15);
  const [formAssemblyDuration, setFormAssemblyDuration] = useState(15);
  const [formLunchDuration, setFormLunchDuration] = useState(30);
  const [formTeaBreakDuration, setFormTeaBreakDuration] = useState(15);
  const [formMaxProxyLimit, setFormMaxProxyLimit] = useState(2);
  const [formWorkingDays, setFormWorkingDays] = useState<('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[]>(
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  );
  const [formStatus, setFormStatus] = useState<'Active' | 'Inactive' | 'Archived'>('Active');
  const [formColor, setFormColor] = useState('#3b82f6');
  const [formTimings, setFormTimings] = useState<TimingSlot[]>([]);

  // Attendance Session Filter
  const [attendanceSessionId, setAttendanceSessionId] = useState<string>(sessions[0]?.id || 'SES001');

  // Notification Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const adminName = currentUser?.name || currentUser?.email || 'Administrator';

  // Toggle card expansion
  const toggleExpand = (id: string) => {
    setExpandedSessionIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Open Form for Creating New Session
  const handleOpenCreateForm = () => {
    if (!isAdmin) return;
    const existing = new Set(sessions.map(s => s.id));
    let newId: string;
    do {
      newId = `SES${Math.floor(100 + Math.random() * 900)}`;
    } while (existing.has(newId));
    setEditingSession(null);
    setFormCode(newId);
    setFormName('');
    setFormStartTime('08:00 AM');
    setFormEndTime('02:00 PM');
    setFormSections(['Primary']);
    setFormStartClass('Nursery');
    setFormEndClass('Class 8');
    setFormMappedClasses(['Pre-Nursery', 'Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8']);
    setFormPeriodsCount(8);
    setFormPeriodDuration(40);
    setFormBreakDuration(15);
    setFormAssemblyDuration(15);
    setFormLunchDuration(30);
    setFormTeaBreakDuration(15);
    setFormMaxProxyLimit(2);
    setFormWorkingDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
    setFormStatus('Active');
    setFormColor(COLOR_SWATCHES[sessions.length % COLOR_SWATCHES.length]);

    // Initial timings preview
    const initSlots = generateDefaultTimingSlots({
      startTime: '08:00 AM',
      numberOfPeriods: 8,
      periodDuration: 40,
      breakDuration: 15,
      assemblyDuration: 15,
      lunchDuration: 30,
      teaBreakDuration: 15
    });
    setFormTimings(initSlots);
    setIsCreatorOpen(true);
  };

  // Open Form for Editing Existing Session
  const handleOpenEditForm = (session: Session) => {
    if (!isAdmin) return;
    setEditingSession(session);
    setFormCode(session.code || session.id);
    setFormName(session.name);
    setFormStartTime(session.startTime);
    setFormEndTime(session.endTime);
    setFormSections(session.sections || []);
    setFormStartClass(session.startClass || 'Nursery');
    setFormEndClass(session.endClass || 'Class 12');
    setFormMappedClasses(session.mappedClasses || getAllClassesForSession(session));
    setFormPeriodsCount(session.numberOfPeriods || 8);
    setFormPeriodDuration(session.periodDuration || 40);
    setFormBreakDuration(session.breakDuration || 15);
    setFormAssemblyDuration(session.assemblyDuration ?? 15);
    setFormLunchDuration(session.lunchDuration ?? 30);
    setFormTeaBreakDuration(session.teaBreakDuration ?? 15);
    setFormMaxProxyLimit(session.maxProxyLimit || 2);
    setFormWorkingDays(session.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
    setFormStatus(session.status || 'Active');
    setFormColor(session.color || '#3b82f6');
    setFormTimings(session.timings ? [...session.timings] : []);
    setIsCreatorOpen(true);
  };

  // Auto-recalculate timing preview when parameters change in creator form
  const handleRecalculateFormSlots = (preserveManual = false) => {
    const dummySession: Session = {
      id: editingSession?.id || formCode || 'TEMP',
      code: formCode,
      name: formName || 'Session Preview',
      startTime: formStartTime,
      endTime: formEndTime,
      sections: formSections,
      startClass: formStartClass,
      endClass: formEndClass,
      mappedClasses: formMappedClasses,
      numberOfPeriods: formPeriodsCount,
      periodDuration: formPeriodDuration,
      breakDuration: formBreakDuration,
      assemblyDuration: formAssemblyDuration,
      lunchDuration: formLunchDuration,
      teaBreakDuration: formTeaBreakDuration,
      maxProxyLimit: formMaxProxyLimit,
      workingDays: formWorkingDays,
      status: formStatus,
      color: formColor,
      timings: formTimings
    };

    const recalculated = recalculateSessionTimings(dummySession, preserveManual);
    setFormTimings(recalculated.timings);
    setFormStartTime(recalculated.startTime);
    setFormEndTime(recalculated.endTime);
    setFormPeriodsCount(recalculated.numberOfPeriods);
  };

  // Form Save Handler
  const handleSaveSessionForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    const generateSessionId = () => {
      const existing = new Set(sessions.map(s => s.id));
      let id: string;
      do {
        id = `SES${Math.floor(100 + Math.random() * 900)}`;
      } while (existing.has(id));
      return id;
    };

    const computedMapped = formMappedClasses.length > 0 
      ? formMappedClasses 
      : getClassesBetween(formStartClass, formEndClass);

    const sessionData: Session = {
      id: editingSession ? editingSession.id : generateSessionId(),
      code: formCode.trim() || undefined,
      name: formName.trim(),
      startTime: formStartTime,
      endTime: formEndTime,
      sections: formSections,
      startClass: formStartClass.trim(),
      endClass: formEndClass.trim(),
      mappedClasses: computedMapped,
      numberOfPeriods: formPeriodsCount,
      periodDuration: formPeriodDuration,
      breakDuration: formBreakDuration,
      assemblyDuration: formAssemblyDuration,
      lunchDuration: formLunchDuration,
      teaBreakDuration: formTeaBreakDuration,
      maxProxyLimit: formMaxProxyLimit,
      workingDays: formWorkingDays,
      status: formStatus,
      color: formColor,
      displayOrder: editingSession?.displayOrder ?? sessions.length + 1,
      timings: formTimings,
      history: editingSession?.history || []
    };

    // 1. Validate session configuration
    const valErrors = validateSessionConfig(sessionData, sessions);
    if (valErrors.length > 0) {
      setErrorMsg(valErrors.join(' | '));
      return;
    }

    // 2. Check if published timetables exist that use this session
    const linkedTeachers = teachers.filter(t => t.timetable?.some(entry => entry.sessionId === sessionData.id));

    // If editing existing session and parameters changed & linked teachers exist
    const parametersChanged = editingSession && (
      editingSession.numberOfPeriods !== sessionData.numberOfPeriods ||
      editingSession.startTime !== sessionData.startTime ||
      editingSession.endTime !== sessionData.endTime ||
      JSON.stringify(editingSession.timings) !== JSON.stringify(sessionData.timings)
    );

    if (editingSession && linkedTeachers.length > 0 && parametersChanged) {
      setProtectionModalState({
        isOpen: true,
        pendingSession: sessionData,
        linkedTeacherCount: linkedTeachers.length
      });
      return;
    }

    // Direct Commit
    commitSessionSave(sessionData, 'Save Direct');
  };

  const commitSessionSave = (
    sessionData: Session, 
    saveMode: 'Save Direct' | 'Config Only' | 'Regenerate Timetables' | 'AI Optimize'
  ) => {
    const isNew = !editingSession;
    const historyRecord = createHistoryRecord(
      isNew ? 'Created' : 'Edited',
      adminName,
      isNew 
        ? `Created session "${sessionData.name}" (${sessionData.numberOfPeriods} periods).` 
        : `Updated session parameters. Mode: ${saveMode}.`,
      editingSession ? { ...editingSession } : undefined,
      { ...sessionData }
    );

    const updatedHistory = [historyRecord, ...(sessionData.history || [])];
    const finalSession = { ...sessionData, history: updatedHistory };

    let nextSessions = [...sessions];
    if (isNew) {
      nextSessions.push(finalSession);
    } else {
      nextSessions = nextSessions.map(s => s.id === finalSession.id ? finalSession : s);
    }

    // If Save & Regenerate Timetables requested, adjust teacher timetable entries to match new period counts
    if (saveMode === 'Regenerate Timetables') {
      teachers.forEach(teacher => {
        if (teacher.timetable?.some(e => e.sessionId === finalSession.id)) {
          const validTimetable = teacher.timetable.filter(e => {
            if (e.sessionId === finalSession.id) {
              return e.period <= finalSession.numberOfPeriods;
            }
            return true;
          });
          if (validTimetable.length !== teacher.timetable.length) {
            onUpdateTeacher({ ...teacher, timetable: validTimetable });
          }
        }
      });
    }

    onUpdateSessions(nextSessions);
    setSuccessMsg(
      isNew 
        ? `Session "${sessionData.name}" created successfully.` 
        : `Session "${sessionData.name}" updated successfully (${saveMode}).`
    );
    setIsCreatorOpen(false);
    setEditingSession(null);
    setProtectionModalState({ isOpen: false, pendingSession: null, linkedTeacherCount: 0 });
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Duplicate Session Handler
  const handleDuplicateSession = (session: Session) => {
    if (!isAdmin) return;
    const existingIds = new Set(sessions.map(s => s.id));
    let newId: string;
    do {
      newId = `SES${Math.floor(100 + Math.random() * 900)}`;
    } while (existingIds.has(newId));
    const duplicate: Session = {
      ...session,
      id: newId,
      code: `${session.code || session.id}-COPY`,
      name: `Copy of ${session.name}`,
      status: 'Active',
      displayOrder: sessions.length + 1,
      history: [
        createHistoryRecord(
          'Duplicated',
          adminName,
          `Duplicated from session "${session.name}" (${session.id}).`
        )
      ]
    };

    onUpdateSessions([...sessions, duplicate]);
    setSuccessMsg(`Session "${duplicate.name}" created via duplication.`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Delete Session Handler
  const handleDeleteSession = (session: Session) => {
    if (!isAdmin) return;
    const isLinked = teachers.some(t => t.timetable?.some(e => e.sessionId === session.id));
    if (isLinked) {
      setErrorMsg(`Cannot delete "${session.name}". Active class timetables are linked to this session.`);
      setTimeout(() => setErrorMsg(''), 5000);
      return;
    }

    if (window.confirm(`Are you sure you want to permanently delete session "${session.name}"?`)) {
      onUpdateSessions(sessions.filter(s => s.id !== session.id));
      setSuccessMsg(`Deleted session "${session.name}".`);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  // Archive / Unarchive Handler
  const handleToggleArchive = (session: Session) => {
    if (!isAdmin) return;
    const nextStatus: 'Active' | 'Archived' = session.status === 'Archived' ? 'Active' : 'Archived';
    const hist = createHistoryRecord(
      'Archived',
      adminName,
      `Changed session status to ${nextStatus}.`
    );

    const updated = sessions.map(s => {
      if (s.id === session.id) {
        return { ...s, status: nextStatus, history: [hist, ...(s.history || [])] };
      }
      return s;
    });

    onUpdateSessions(updated);
    setSuccessMsg(`Session "${session.name}" is now ${nextStatus}.`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Toggle Active/Inactive Status
  const handleToggleActiveStatus = (session: Session) => {
    if (!isAdmin) return;
    const nextStatus: 'Active' | 'Inactive' = session.status === 'Active' ? 'Inactive' : 'Active';
    const hist = createHistoryRecord(
      'Status Changed',
      adminName,
      `Changed session status from ${session.status} to ${nextStatus}.`
    );
    const updated = sessions.map(s => s.id === session.id ? { ...s, status: nextStatus, history: [hist, ...(s.history || [])] } : s);
    onUpdateSessions(updated);
  };

  // Regenerate Timings Button Handler (Card Level)
  const handleRegenerateSessionTimings = (session: Session) => {
    if (!isAdmin) return;
    if (window.confirm(`Regenerate all timing slots for "${session.name}"? This will reset manual overrides and recalculate period times.`)) {
      const regenerated = recalculateSessionTimings(session, false);
      const hist = createHistoryRecord(
        'Regenerated Timings',
        adminName,
        `Regenerated timing schedule for ${regenerated.numberOfPeriods} periods from ${regenerated.startTime}.`
      );

      const updated = sessions.map(s => s.id === session.id ? { ...regenerated, history: [hist, ...(s.history || [])] } : s);
      onUpdateSessions(updated);
      setSuccessMsg(`Timing schedule regenerated for "${session.name}".`);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  // Slot Management inside Form
  const handleFormSlotEdit = (index: number, fields: Partial<TimingSlot>) => {
    const next = [...formTimings];
    const current = next[index];
    const updatedSlot = { ...current, ...fields, isManualOverride: true };

    if (fields.startTime || fields.endTime) {
      updatedSlot.durationMinutes = calculateSlotDuration(updatedSlot.startTime, updatedSlot.endTime);
    }

    next[index] = updatedSlot;
    setFormTimings(next);
  };

  const handleAddFormSlot = () => {
    const lastSlot = formTimings[formTimings.length - 1];
    const nextStart = lastSlot ? lastSlot.endTime : '08:00 AM';
    const startMin = parseTimeToMinutes(nextStart);
    const nextEnd = formatMinutesToTime(startMin + 40);

    const periodCount = formTimings.filter(s => s.type === 'Period' || s.type === 'Teaching Period').length + 1;
    const newSlot: TimingSlot = {
      type: 'Period',
      label: `Period ${periodCount}`,
      periodNumber: periodCount,
      startTime: nextStart,
      endTime: nextEnd,
      durationMinutes: 40,
      isManualOverride: false
    };

    setFormTimings([...formTimings, newSlot]);
    setFormPeriodsCount(formTimings.filter(s => s.type === 'Period' || s.type === 'Teaching Period').length + 1);
  };

  const handleRemoveFormSlot = (index: number) => {
    const filtered = formTimings.filter((_, idx) => idx !== index);
    setFormTimings(filtered);
    const pCount = filtered.filter(s => s.type === 'Period' || s.type === 'Teaching Period').length;
    setFormPeriodsCount(pCount);
  };

  const handleMoveFormSlot = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === formTimings.length - 1) return;
    const next = [...formTimings];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const temp = next[index];
    next[index] = next[targetIdx];
    next[targetIdx] = temp;
    setFormTimings(next);
  };

  const handleInsertFormSlot = (index: number) => {
    const currentSlot = formTimings[index];
    const startMin = parseTimeToMinutes(currentSlot.startTime);
    const endMin = parseTimeToMinutes(currentSlot.endTime);
    const midMin = Math.floor((startMin + endMin) / 2);

    const inserted: TimingSlot = {
      type: 'Break',
      label: 'Short Break',
      startTime: formatMinutesToTime(startMin),
      endTime: formatMinutesToTime(midMin),
      durationMinutes: Math.max(5, midMin - startMin),
      isManualOverride: true
    };

    const next = [...formTimings];
    next.splice(index, 0, inserted);
    setFormTimings(next);
  };

  // Reorder Sessions (Move session up or down)
  const handleMoveSessionOrder = (index: number, direction: 'up' | 'down') => {
    if (!isAdmin) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sessions.length - 1) return;

    const next = [...sessions];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const temp = next[index];
    next[index] = next[targetIdx];
    next[targetIdx] = temp;

    // Update display order field
    const reordered = next.map((s, idx) => ({ ...s, displayOrder: idx + 1 }));
    onUpdateSessions(reordered);
  };

  // Attendance Mark Handler
  const handleMarkAttendance = (teacherId: string, status: TeacherStatus) => {
    const attId = `ATT_${teacherId}_${attendanceSessionId}`;
    const exists = sessionAttendance.find(a => a.teacherId === teacherId && a.sessionId === attendanceSessionId && a.date === dateString);
    
    let updated: SessionAttendance[] = [];
    if (exists) {
      updated = sessionAttendance.map(a => 
        (a.teacherId === teacherId && a.sessionId === attendanceSessionId && a.date === dateString)
          ? { ...a, status, updatedAt: new Date().toLocaleTimeString() }
          : a
      );
    } else {
      updated = [
        ...sessionAttendance,
        {
          id: attId,
          teacherId,
          sessionId: attendanceSessionId,
          date: dateString,
          status,
          updatedAt: new Date().toLocaleTimeString()
        }
      ];
    }
    onUpdateAttendance(updated);

    // Sync global status to 'Absent' if they are absent in all of their active sessions today
    const teacher = teachers.find(t => t.id === teacherId);
    if (teacher) {
      const allowedSess = teacher.sessions || [];
      const sessionStatuses = allowedSess.map(sId => {
        if (sId === attendanceSessionId) return status;
        const record = updated.find(a => a.teacherId === teacherId && a.sessionId === sId && a.date === dateString);
        return record ? record.status : 'Present';
      });

      const isFullyAbsent = sessionStatuses.every(s => s === 'Absent');
      const isAnyLeave = sessionStatuses.some(s => s === 'On Leave' || s === 'Emergency Leave');
      
      let nextGlobalStatus: TeacherStatus = 'Present';
      if (isFullyAbsent) nextGlobalStatus = 'Absent';
      else if (isAnyLeave) nextGlobalStatus = 'On Leave';
      else if (sessionStatuses.some(s => s === 'Absent')) nextGlobalStatus = 'Half Day';

      onUpdateTeacher({
        ...teacher,
        status: nextGlobalStatus
      });
    }
  };

  // Restore Version from History
  const handleRestoreVersion = (historyRec: SessionHistoryRecord) => {
    if (!isAdmin || !historyModalState.session) return;
    const oldValues = historyRec.previousValues || historyRec.newValues;
    if (!oldValues) return;

    if (window.confirm(`Are you sure you want to restore session "${historyModalState.session.name}" to the state from ${new Date(historyRec.timestamp).toLocaleString()}?`)) {
      const restoredSession: Session = {
        ...historyModalState.session,
        ...oldValues,
        history: [
          createHistoryRecord(
            'Restored',
            adminName,
            `Restored configuration to version from ${new Date(historyRec.timestamp).toLocaleString()}.`
          ),
          ...(historyModalState.session.history || [])
        ]
      };

      const updated = sessions.map(s => s.id === restoredSession.id ? restoredSession : s);
      onUpdateSessions(updated);
      setHistoryModalState({ isOpen: false, session: null });
      setSuccessMsg(`Restored version for "${restoredSession.name}".`);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  // Filtered sessions list
  const filteredSessions = sessions.filter(s => {
    const matchesSearch = searchQuery === '' || 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (s.code && s.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      s.sections.some(sec => sec.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeSessions = sessions.filter(s => s.status === 'Active');
  const classRangeAudit = validateClassRanges(activeSessions);
  const isClassAuditClean = classRangeAudit.overlaps.length === 0 && classRangeAudit.invalidRanges.length === 0 && classRangeAudit.uncovered.length === 0;

  return (
    <div className="space-y-6">
      
      {/* Class Range Mapping Audit Banner */}
      {isClassAuditClean ? (
        <div className="bg-emerald-50/80 border border-emerald-200/80 text-emerald-900 px-4 py-3 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            <span>
              Class Range Mapping Active — All school classes are assigned to operational academic sessions without range conflicts or gaps.
            </span>
          </div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg shrink-0">
            {activeSessions.length} Active Sessions
          </span>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-2xl space-y-1 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4.5 h-4.5 text-amber-600 shrink-0" />
            <span className="font-black uppercase tracking-wider text-amber-900">Session Class Range Audit Warnings:</span>
          </div>
          <ul className="pl-6 list-disc text-amber-800 text-[11px] font-medium space-y-0.5">
            {classRangeAudit.overlaps.map((ov, i) => (
              <li key={`ov_${i}`}>{ov}</li>
            ))}
            {classRangeAudit.invalidRanges.map((inv, i) => (
              <li key={`inv_${i}`}>{inv}</li>
            ))}
            {classRangeAudit.uncovered.map((gp, i) => (
              <li key={`gp_${i}`}>{gp}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Non-Admin Read Only Banner */}
      {!isAdmin && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-xs">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Read-Only View Mode — Administrator permission is required to create, edit, or delete session timing configurations.</span>
          </div>
          <span className="text-[10px] uppercase tracking-wider bg-amber-200/60 text-amber-900 font-bold px-2 py-0.5 rounded-md">
            Role: {currentUserRole || 'User'}
          </span>
        </div>
      )}

      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-5.5 h-5.5 text-blue-600" />
            Dynamic Session & School Timings Management
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure unlimited academic timing sessions, edit period durations, assembly/break slots, and synchronize real-time across all ERP modules.
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              id="btn-add-session-header"
              onClick={handleOpenCreateForm}
              className="flex items-center gap-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 font-bold py-2.5 px-4 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Custom Session
            </button>
          </div>
        )}
      </div>

      {/* Alerts */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl text-xs flex items-center gap-2.5 animate-in slide-in-from-top duration-200">
          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-xs flex items-center gap-2.5 animate-in slide-in-from-top duration-200">
          <AlertCircle className="w-4.5 h-4.5 text-rose-600 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search session name, code, or section..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">Filter:</span>
          {(['All', 'Active', 'Inactive', 'Archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Sessions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {filteredSessions.map((session, index) => {
          const isExpanded = !!expandedSessionIds[session.id];
          const colorHex = session.color || '#3b82f6';
          const totalTimingMin = parseTimeToMinutes(session.endTime) - parseTimeToMinutes(session.startTime);

          return (
            <div 
              key={session.id} 
              className={`bg-white rounded-2xl border ${session.status === 'Active' ? 'border-slate-200' : 'border-slate-200 bg-slate-50/50 opacity-80'} p-5 shadow-xs space-y-4 flex flex-col justify-between relative overflow-hidden`}
            >
              {/* Top Accent Color Bar */}
              <div 
                className="absolute top-0 left-0 right-0 h-1.5" 
                style={{ backgroundColor: colorHex }}
              />

              {/* Session Card Header */}
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 pt-1">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span 
                        className="w-3 h-3 rounded-full shrink-0" 
                        style={{ backgroundColor: colorHex }} 
                      />
                      <h3 className="font-bold text-slate-900 text-sm tracking-tight">{session.name}</h3>
                      {session.code && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 uppercase tracking-wide">
                          {session.code}
                        </span>
                      )}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        session.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        session.status === 'Inactive' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {session.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-medium pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <strong>{session.startTime} – {session.endTime}</strong>
                      </span>
                      <span className="text-slate-300">•</span>
                      <span><strong>{session.numberOfPeriods}</strong> Periods ({session.periodDuration}m)</span>
                      <span className="text-slate-300">•</span>
                      <span>Break: <strong>{session.breakDuration}m</strong></span>
                    </div>
                  </div>

                  {/* Actions Toolbar */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Expand/Collapse Toggle */}
                    <button
                      type="button"
                      onClick={() => toggleExpand(session.id)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                      title={isExpanded ? 'Collapse Slots' : 'Expand Slots'}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isAdmin && (
                      <>
                        {/* Move Up/Down Order */}
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMoveSessionOrder(index, 'up')}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100 cursor-pointer"
                          title="Move Session Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === filteredSessions.length - 1}
                          onClick={() => handleMoveSessionOrder(index, 'down')}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded hover:bg-slate-100 cursor-pointer"
                          title="Move Session Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditForm(session)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer transition-all"
                          title="Edit Session Settings"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Duplicate Button */}
                        <button
                          type="button"
                          onClick={() => handleDuplicateSession(session)}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer transition-all"
                          title="Duplicate Session"
                        >
                          <Copy className="w-4 h-4" />
                        </button>

                        {/* Archive Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleArchive(session)}
                          className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer transition-all"
                          title={session.status === 'Archived' ? 'Unarchive Session' : 'Archive Session'}
                        >
                          <Archive className="w-4 h-4" />
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(session)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-all"
                          title="Delete Session"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Working Days & Mapped Sections & Class Range Badges */}
                <div className="py-2.5 space-y-2 border-b border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                      <span className="uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                        <Layers className="w-3 h-3 text-indigo-600" /> CLASS RANGE:
                      </span>
                      <span className="bg-indigo-50 text-indigo-800 border border-indigo-200 px-2.5 py-1 rounded-md text-xs font-black flex items-center gap-1">
                        {session.startClass && session.endClass ? (
                          <>{session.startClass} <span className="text-indigo-400">→</span> {session.endClass}</>
                        ) : (
                          getAllClassesForSession(session).slice(0, 4).join(', ') + '...'
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold text-slate-400">
                      <span className="uppercase tracking-wider mr-1">SECTIONS:</span>
                      {session.sections.length === 0 ? (
                        <span className="italic text-slate-400">None</span>
                      ) : (
                        session.sections.map(sec => (
                          <span key={sec} className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md">
                            {sec}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] font-bold text-slate-400">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="uppercase tracking-wider mr-1">MAPPED CLASSES ({getAllClassesForSession(session).length}):</span>
                      <div className="flex flex-wrap gap-1">
                        {getAllClassesForSession(session).slice(0, 8).map(c => (
                          <span key={c} className="bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded-md font-semibold text-[10px]">
                            {c}
                          </span>
                        ))}
                        {getAllClassesForSession(session).length > 8 && (
                          <span className="bg-slate-200/80 text-slate-600 px-1.5 py-0.5 rounded-md text-[10px]">
                            +{getAllClassesForSession(session).length - 8} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <span className="uppercase tracking-wider mr-1">DAYS:</span>
                      {(session.workingDays || AVAILABLE_DAYS).map(day => (
                        <span key={day} className="bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded-md">
                          {day.substring(0, 3)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Visual Schedule Timeline Preview Bar */}
                <div className="py-3 space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    <span>Live Schedule Preview</span>
                    <span>{session.startTime} — {session.endTime}</span>
                  </div>
                  <div className="h-4 w-full bg-slate-100 rounded-lg overflow-hidden flex p-0.5 gap-0.5 border border-slate-200">
                    {session.timings?.map((slot, sIdx) => {
                      const dur = slot.durationMinutes || calculateSlotDuration(slot.startTime, slot.endTime);
                      const pct = Math.max(2, Math.round((dur / Math.max(1, totalTimingMin)) * 100));
                      const slotStyle = SLOT_TYPE_COLORS[slot.type] || SLOT_TYPE_COLORS['Period'];

                      return (
                        <div
                          key={sIdx}
                          className="h-full rounded-xs transition-all relative group cursor-pointer"
                          style={{ width: `${pct}%`, backgroundColor: slotStyle.barColor }}
                          title={`${slot.label} (${slot.type}): ${slot.startTime} - ${slot.endTime} (${dur}m)`}
                        >
                          {/* Tooltip on hover */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded shadow-lg whitespace-nowrap z-20 pointer-events-none">
                            {slot.label} • {slot.startTime} - {slot.endTime}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Timing Schedule Slots List */}
                {isExpanded && (
                  <div className="space-y-2 pt-2 animate-in fade-in duration-150">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <span>Timing Slots ({session.timings?.length || 0})</span>
                      {isAdmin && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRegenerateSessionTimings(session)}
                            className="text-[10px] text-amber-700 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                            title="Regenerate all timing slot start/end times sequentially"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Regenerate Timings
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="max-h-[240px] overflow-y-auto border border-slate-200 rounded-xl bg-slate-50/50 p-2 divide-y divide-slate-100 space-y-1">
                      {session.timings?.map((slot, idx) => {
                        const style = SLOT_TYPE_COLORS[slot.type] || SLOT_TYPE_COLORS['Period'];
                        return (
                          <div key={idx} className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-2 hover:bg-white rounded-lg transition-colors">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${style.bg} ${style.text} ${style.border} shrink-0`}>
                                {slot.type}
                              </span>
                              <span className="font-bold text-slate-800 truncate">{slot.label}</span>
                              {slot.isManualOverride && (
                                <span className="text-[8px] bg-indigo-50 text-indigo-600 border border-indigo-200 font-extrabold px-1 rounded uppercase">
                                  Manual
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px] font-semibold shrink-0">
                              <span>{slot.startTime}</span>
                              <span className="text-slate-300">–</span>
                              <span>{slot.endTime}</span>
                              <span className="text-[10px] text-slate-400 font-sans font-bold bg-slate-200/60 px-1.5 py-0.5 rounded">
                                {slot.durationMinutes || calculateSlotDuration(slot.startTime, slot.endTime)}m
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>

              {/* Card Footer Info */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                <span>Max Proxies: <strong className="text-slate-700 font-bold">{session.maxProxyLimit}</strong></span>
                <div className="flex items-center gap-3">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setHistoryModalState({ isOpen: true, session })}
                      className="text-indigo-600 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      History ({session.history?.length || 0})
                    </button>
                  )}
                  <span>
                    Linked: <strong className="text-blue-600 font-bold">
                      {teachers.filter(t => t.timetable?.some(e => e.sessionId === session.id)).length} teachers
                    </strong>
                  </span>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* CREATE / EDIT SESSION MODAL */}
      {isCreatorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-100 text-blue-700 rounded-xl">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    {editingSession ? `Edit Session: ${editingSession.name}` : 'Create Custom Academic Session'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Configure timing bounds, period counts, individual slot durations, and section mappings.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatorOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveSessionForm} className="p-6 overflow-y-auto space-y-6 flex-1">
              
              {/* Basic Session Parameters Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Session Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Morning Primary Session"
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* Code */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Session Code</label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="e.g. SES001"
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Session Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>

                {/* Start Time */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Start Time</label>
                  <input
                    type="text"
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    placeholder="08:00 AM"
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* End Time */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">End Time</label>
                  <input
                    type="text"
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    placeholder="02:00 PM"
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* Color Swatch */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Badge Color</label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {COLOR_SWATCHES.map(hex => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setFormColor(hex)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                          formColor === hex ? 'scale-125 border-slate-900 shadow-xs' : 'border-transparent hover:scale-110'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                {/* Number of Periods */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Number of Periods</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={formPeriodsCount}
                    onChange={(e) => setFormPeriodsCount(parseInt(e.target.value) || 1)}
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* Period Duration */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Period Duration (mins)</label>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    value={formPeriodDuration}
                    onChange={(e) => setFormPeriodDuration(parseInt(e.target.value) || 40)}
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                {/* Max Proxy Limit */}
                <div className="space-y-1">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Max Proxy Limit</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formMaxProxyLimit}
                    onChange={(e) => setFormMaxProxyLimit(parseInt(e.target.value) || 2)}
                    className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

              </div>

              {/* Durations for Breaks & Assembly */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-indigo-600" /> Break & Assembly Duration Parameters
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Assembly (mins)</label>
                    <input
                      type="number"
                      value={formAssemblyDuration}
                      onChange={(e) => setFormAssemblyDuration(parseInt(e.target.value) || 0)}
                      className="w-full text-xs font-bold bg-white border border-slate-200 rounded-lg p-2 mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Short Break (mins)</label>
                    <input
                      type="number"
                      value={formBreakDuration}
                      onChange={(e) => setFormBreakDuration(parseInt(e.target.value) || 0)}
                      className="w-full text-xs font-bold bg-white border border-slate-200 rounded-lg p-2 mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Lunch Break (mins)</label>
                    <input
                      type="number"
                      value={formLunchDuration}
                      onChange={(e) => setFormLunchDuration(parseInt(e.target.value) || 0)}
                      className="w-full text-xs font-bold bg-white border border-slate-200 rounded-lg p-2 mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Tea Break (mins)</label>
                    <input
                      type="number"
                      value={formTeaBreakDuration}
                      onChange={(e) => setFormTeaBreakDuration(parseInt(e.target.value) || 0)}
                      className="w-full text-xs font-bold bg-white border border-slate-200 rounded-lg p-2 mt-0.5"
                    />
                  </div>
                </div>
              </div>

              {/* Working Days & Mapped Sections */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Working Days */}
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">Working Days</label>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABLE_DAYS.map(day => {
                      const isSelected = formWorkingDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setFormWorkingDays(formWorkingDays.filter(d => d !== day));
                            } else {
                              setFormWorkingDays([...formWorkingDays, day]);
                            }
                          }}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {day.substring(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mapped Sections */}
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider block">Mapped School Sections</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['Pre-Primary', 'Primary', 'Secondary'] as Section[]).map(sec => {
                      const isSelected = formSections.includes(sec);
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setFormSections(formSections.filter(s => s !== sec));
                            } else {
                              setFormSections([...formSections, sec]);
                            }
                          }}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {sec}
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* Class Range Mapping Section */}
              <div className="p-4 bg-indigo-50/40 rounded-2xl border border-indigo-100 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-xs font-extrabold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-indigo-600" /> Session Class Range Configuration
                  </h4>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-indigo-500 font-bold uppercase">Quick Range Presets:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setFormStartClass('Nursery');
                        setFormEndClass('Class 5');
                        setFormMappedClasses(getClassesBetween('Nursery', '5'));
                      }}
                      className="text-[10px] font-bold px-2 py-0.5 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md transition-all cursor-pointer"
                    >
                      Nursery → Class V
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormStartClass('Class 6');
                        setFormEndClass('Class 12');
                        setFormMappedClasses(getClassesBetween('6', '12'));
                      }}
                      className="text-[10px] font-bold px-2 py-0.5 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md transition-all cursor-pointer"
                    >
                      Class VI → Class XII
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormStartClass('Class 1');
                        setFormEndClass('Class 8');
                        setFormMappedClasses(getClassesBetween('1', '8'));
                      }}
                      className="text-[10px] font-bold px-2 py-0.5 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md transition-all cursor-pointer"
                    >
                      Class I → Class VIII
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Starting Class */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-indigo-800">Starting Class *</label>
                    <input
                      type="text"
                      list="class-suggestions"
                      required
                      value={formStartClass}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormStartClass(val);
                        setFormMappedClasses(getClassesBetween(val, formEndClass));
                      }}
                      placeholder="e.g. Nursery or Class 1 or I"
                      className="w-full text-xs font-bold bg-white border border-indigo-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  {/* Ending Class */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-indigo-800">Ending Class *</label>
                    <input
                      type="text"
                      list="class-suggestions"
                      required
                      value={formEndClass}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormEndClass(val);
                        setFormMappedClasses(getClassesBetween(formStartClass, val));
                      }}
                      placeholder="e.g. Class 5 or Class 12 or XII"
                      className="w-full text-xs font-bold bg-white border border-indigo-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <datalist id="class-suggestions">
                    {CANONICAL_CLASSES.map(c => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                {/* Mapped Class Badges / Tags */}
                <div className="space-y-1.5 pt-1 border-t border-indigo-100">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">
                      Included Classes in this Session Range ({formMappedClasses.length}):
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormMappedClasses(getClassesBetween(formStartClass, formEndClass))}
                      className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Auto-Expand Range
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-white/80 rounded-xl border border-indigo-100">
                    {formMappedClasses.map(c => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-lg border border-indigo-200"
                      >
                        {c}
                        <button
                          type="button"
                          onClick={() => setFormMappedClasses(formMappedClasses.filter(x => x !== c))}
                          className="hover:text-rose-600 rounded cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {formMappedClasses.length === 0 && (
                      <span className="text-xs text-amber-600 font-medium">No classes mapped in this range yet.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* INDIVIDUAL PERIOD EDITOR SECTION */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-blue-600" /> Period Slots Schedule Editor
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Customize period names, durations, start/end times, insert breaks, or reorder slots.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRecalculateFormSlots(false)}
                      className="text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Regenerate All Timings
                    </button>
                    <button
                      type="button"
                      onClick={handleAddFormSlot}
                      className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Slot
                    </button>
                  </div>
                </div>

                {/* Slots List Table */}
                <div className="border border-slate-200 rounded-2xl bg-slate-50/50 p-2.5 max-h-[300px] overflow-y-auto space-y-2">
                  {formTimings.map((slot, index) => {
                    return (
                      <div key={index} className="bg-white border border-slate-200 rounded-xl p-2.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        
                        {/* Type & Label */}
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <select
                            value={slot.type}
                            onChange={(e) => handleFormSlotEdit(index, { type: e.target.value as any })}
                            className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-slate-700 focus:outline-none"
                          >
                            <option value="Period">Period</option>
                            <option value="Teaching Period">Teaching Period</option>
                            <option value="Assembly">Assembly</option>
                            <option value="Break">Break</option>
                            <option value="Prayer">Prayer</option>
                            <option value="Lunch">Lunch</option>
                            <option value="Tea Break">Tea Break</option>
                            <option value="Activity">Activity</option>
                            <option value="Laboratory">Laboratory</option>
                            <option value="Examination">Examination</option>
                          </select>

                          <input
                            type="text"
                            value={slot.label}
                            onChange={(e) => handleFormSlotEdit(index, { label: e.target.value })}
                            placeholder="Slot Label"
                            className="text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg p-1.5 flex-1 min-w-[120px]"
                          />
                        </div>

                        {/* Timings Start / End */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="text"
                            value={slot.startTime}
                            onChange={(e) => handleFormSlotEdit(index, { startTime: e.target.value })}
                            className="w-20 text-xs font-mono font-bold text-center bg-slate-50 border border-slate-200 rounded-lg p-1.5"
                          />
                          <span className="text-slate-400 font-bold">–</span>
                          <input
                            type="text"
                            value={slot.endTime}
                            onChange={(e) => handleFormSlotEdit(index, { endTime: e.target.value })}
                            className="w-20 text-xs font-mono font-bold text-center bg-slate-50 border border-slate-200 rounded-lg p-1.5"
                          />
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                            {slot.durationMinutes || calculateSlotDuration(slot.startTime, slot.endTime)}m
                          </span>
                        </div>

                        {/* Slot Row Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveFormSlot(index, 'up')}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                            title="Move Slot Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === formTimings.length - 1}
                            onClick={() => handleMoveFormSlot(index, 'down')}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                            title="Move Slot Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertFormSlot(index)}
                            className="p-1 text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer text-[10px] font-bold"
                            title="Insert Break Slot Above"
                          >
                            + Break
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveFormSlot(index)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete Slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Modal Footer Controls */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreatorOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {editingSession ? 'Save Session Changes' : 'Create Academic Session'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* TIMETABLE PROTECTION CONFIRMATION MODAL */}
      {protectionModalState.isOpen && protectionModalState.pendingSession && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-start gap-3">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">Existing Timetable Protection Notice</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Changing period counts or timing bounds on session <strong className="text-slate-900">{protectionModalState.pendingSession.name}</strong> will affect <strong className="text-blue-700 font-extrabold">{protectionModalState.linkedTeacherCount} teachers</strong> with published timetables.
                </p>
              </div>
            </div>

            <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5 text-xs text-amber-900 space-y-1.5 font-medium">
              <p className="font-bold">Choose how you wish to apply these session changes:</p>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-800">
                <li><strong>Save Session Config Only:</strong> Updates the session properties without altering teacher timetables.</li>
                <li><strong>Save & Regenerate Timetables:</strong> Adjusts teacher timetables to match the new period count.</li>
                <li><strong>Save & Run AI Optimization:</strong> Triggers AI timetable optimizer to re-balance schedule assignments.</li>
              </ul>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => commitSessionSave(protectionModalState.pendingSession!, 'Regenerate Timetables')}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" /> Save & Regenerate Teacher Timetables
              </button>

              <button
                type="button"
                onClick={() => commitSessionSave(protectionModalState.pendingSession!, 'Config Only')}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Save Session Configuration Only
              </button>

              {onRequirePremium && (
                <button
                  type="button"
                  onClick={() => {
                    commitSessionSave(protectionModalState.pendingSession!, 'AI Optimize');
                    onRequirePremium('AI Timetable Optimizer');
                  }}
                  className="w-full py-2.5 px-4 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-extrabold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4 text-purple-600" /> Save & Run AI Timetable Optimization
                </button>
              )}

              <button
                type="button"
                onClick={() => setProtectionModalState({ isOpen: false, pendingSession: null, linkedTeacherCount: 0 })}
                className="w-full py-2 px-4 text-slate-500 font-bold text-xs hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel & Review Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VERSION HISTORY MODAL */}
      {historyModalState.isOpen && historyModalState.session && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  Audit History: {historyModalState.session.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalState({ isOpen: false, session: null })}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {!historyModalState.session.history || historyModalState.session.history.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No historical edit records recorded for this session yet.</p>
              ) : (
                historyModalState.session.history.map((rec) => (
                  <div key={rec.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                          {rec.action}
                        </span>
                        <span className="font-bold text-slate-700">{rec.updatedBy}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono font-semibold">
                        {new Date(rec.timestamp).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-slate-600 font-medium leading-relaxed">
                      {rec.changesDescription}
                    </p>

                    {isAdmin && rec.previousValues && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRestoreVersion(rec)}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs hover:bg-slate-50 transition-all"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Restore This Version
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50">
              <button
                type="button"
                onClick={() => setHistoryModalState({ isOpen: false, session: null })}
                className="px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60 rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* SESSION WISE ATTENDANCE LIST BOARD */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              Session-wise Independent Teacher Attendance List ({dateString})
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Teachers can be marked Present in Morning Session and Absent or On Leave in Evening Session. Status updates sync in real time.
            </p>
          </div>

          {/* Session Selector */}
          <div className="flex bg-slate-100 p-1 rounded-2xl text-xs border border-slate-200 w-fit shrink-0">
            {sessions.filter(s => s.status === 'Active').map((s) => (
              <button
                key={s.id}
                type="button"
                id={`session-att-btn-${s.id}`}
                onClick={() => setAttendanceSessionId(s.id)}
                className={`py-1.5 px-3.5 font-bold rounded-xl transition-all cursor-pointer ${
                  attendanceSessionId === s.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Teachers Attendance Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {teachers
            .filter(t => {
              const allowedSessions = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
              return allowedSessions.includes(attendanceSessionId);
            })
            .map((t) => {
              const record = sessionAttendance.find(a => a.teacherId === t.id && a.sessionId === attendanceSessionId && a.date === dateString);
              const status = record ? record.status : 'Present';
              
              return (
                <div key={t.id} className="p-4 bg-slate-50/60 rounded-2xl border border-slate-200 flex items-center justify-between gap-2 hover:bg-white hover:shadow-xs transition-all">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-slate-800">{t.name}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold">{t.id} • {t.department}</p>
                  </div>

                  <div className="flex bg-white p-1 rounded-xl border border-slate-200 text-[10px] shrink-0 font-bold shadow-2xs">
                    {(['Present', 'Absent', 'On Leave'] as TeacherStatus[]).map((st) => {
                      const isSelected = status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          id={`mark-att-${t.id}-${st}`}
                          onClick={() => handleMarkAttendance(t.id, st)}
                          className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-all ${
                            isSelected 
                              ? st === 'Present' ? 'bg-emerald-500 text-white shadow-xs' :
                                st === 'Absent' ? 'bg-rose-500 text-white shadow-xs' :
                                'bg-amber-500 text-white shadow-xs'
                              : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {st.replace('On Leave', 'Leave')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      </div>

    </div>
  );
}
