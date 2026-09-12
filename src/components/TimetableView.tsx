import React, { useState, useRef, useMemo } from 'react';
import { Teacher, TimetableEntry, Section, Session } from '../types';
import { PERIOD_TIMINGS } from '../data/mockData';
import { 
  validateFullTimetable, 
  validateSingleSlotEdit, 
  TimetableConflict, 
  TimetableHealthSummary 
} from '../utils/timetableValidator';
import { computeSchoolSubscription } from '../lib/subscription';
import { getSessionForClass } from '../utils/classRangeUtils';
import { SchoolInfo, UserRole } from '../types';
import { 
  Calendar, 
  Clock, 
  Plus, 
  Trash2, 
  Check, 
  X,
  HelpCircle,
  Copy,
  Upload,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldCheck,
  ShieldAlert,
  Wrench,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Sliders,
  Layers,
  Brain,
  Lock
} from 'lucide-react';
import { AIExplainabilityPanel } from './AIExplainabilityPanel';

interface TimetableViewProps {
  teachers: Teacher[];
  onUpdateTeacher: (teacher: Teacher) => void;
  onBulkUpdateTeachers?: (teachers: Teacher[]) => void;
  sessions: Session[];
  schoolInfo?: SchoolInfo | null;
  currentUserRole?: UserRole;
  onRequirePremium?: (featureName: string) => void;
}

const DAYS: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

const DAY_MAP: Record<string, 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'> = {
  monday: 'Monday', mon: 'Monday',
  tuesday: 'Tuesday', tue: 'Tuesday',
  wednesday: 'Wednesday', wed: 'Wednesday',
  thursday: 'Thursday', thu: 'Thursday', thur: 'Thursday',
  friday: 'Friday', fri: 'Friday',
  saturday: 'Saturday', sat: 'Saturday'
};

interface ParsedRow {
  teacherId?: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: number;
  className: string;
  subject: string;
}

export default function TimetableView({
  teachers,
  onUpdateTeacher,
  onBulkUpdateTeachers,
  sessions,
  schoolInfo,
  currentUserRole,
  onRequirePremium,
}: TimetableViewProps) {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const sub = computeSchoolSubscription(schoolInfo);
  const isPremium = sub.isPremium;

  // Validate selectedTeacherId; reset to first teacher if it doesn't exist
  const effectiveSelectedTeacherId = teachers.some(t => t.id === selectedTeacherId)
    ? selectedTeacherId
    : (teachers[0]?.id || '');
  
  // Editor modal state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Monday');
  const [editingPeriod, setEditingPeriod] = useState<number>(1);
  const [className, setClassName] = useState('');
  const [subject, setSubject] = useState('');
  const [editingSessionId, setEditingSessionId] = useState('');

  // Conflict Auditor states
  const [isAuditPanelExpanded, setIsAuditPanelExpanded] = useState(false);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('All');
  const [isExplainabilityOpen, setIsExplainabilityOpen] = useState(false);

  // Upload modal states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTab, setUploadTab] = useState<'single' | 'bulk'>('single');
  const [inputText, setInputText] = useState('');
  const [parsedEntries, setParsedEntries] = useState<ParsedRow[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [overwriteMode, setOverwriteMode] = useState(false); // true = Overwrite, false = Merge
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedTeacher = teachers.find(t => t.id === effectiveSelectedTeacherId);

  // Determine dynamic max period count across active sessions
  const maxPeriods = useMemo(() => {
    let maxP = 8;
    sessions.forEach(s => {
      if (s.numberOfPeriods && s.numberOfPeriods > maxP) maxP = s.numberOfPeriods;
      s.timings?.forEach(t => {
        if (t.type === 'Period' && t.periodNumber && t.periodNumber > maxP) maxP = t.periodNumber;
      });
    });
    teachers.forEach(t => {
      t.timetable.forEach(e => {
        if (e.period > maxP) maxP = e.period;
      });
    });
    return maxP;
  }, [sessions, teachers]);

  // Comprehensive Timetable Audit
  const auditResult = useMemo(() => {
    return validateFullTimetable(teachers, sessions, {
      enforceSessionBoundaries: true,
      maxDailyPeriodsPerTeacher: 6,
      maxWeeklyPeriodsPerTeacher: 30
    });
  }, [teachers, sessions]);

  // Live Slot Validation during modal editing
  const liveSlotValidation = useMemo(() => {
    if (!isEditorOpen || !selectedTeacherId) return { isValid: true, conflicts: [] };
    return validateSingleSlotEdit(
      selectedTeacherId,
      editingDay,
      editingPeriod,
      className,
      subject,
      editingSessionId,
      teachers,
      sessions
    );
  }, [isEditorOpen, selectedTeacherId, editingDay, editingPeriod, className, subject, editingSessionId, teachers, sessions]);

  // Handler to perform batch auto-repair of timetable conflicts
  const handleAutoRepairAll = () => {
    if (!isPremium) {
      if (onRequirePremium) onRequirePremium('AI Auto Repair');
      return;
    }

    if (!onBulkUpdateTeachers) {
      alert('Bulk update handler is not configured.');
      return;
    }

    const conflictsWithRepair = auditResult.conflicts.filter(c => c.repairOption);
    if (conflictsWithRepair.length === 0) {
      alert('No auto-repairable conflicts found in current timetable.');
      return;
    }

    const updatedTeachersMap = new Map<string, Teacher>(teachers.map(t => [t.id, { ...t, timetable: [...t.timetable] }]));

    let repairedCount = 0;
    conflictsWithRepair.forEach(conflict => {
      const option = conflict.repairOption;
      if (!option) return;

      if (option.type === 'ReassignTeacher' && option.originalTeacherId && option.suggestedTeacherId) {
        const origTeacher = updatedTeachersMap.get(option.originalTeacherId);
        const newTeacher = updatedTeachersMap.get(option.suggestedTeacherId);

        if (origTeacher && newTeacher) {
          // Find entry to move
          const entryIdx = origTeacher.timetable.findIndex(e => e.day === conflict.day && e.period === conflict.period);
          if (entryIdx !== -1) {
            const [entryToMove] = origTeacher.timetable.splice(entryIdx, 1);
            newTeacher.timetable.push({ ...entryToMove });
            repairedCount++;
          }
        }
      }
    });

    if (repairedCount > 0) {
      onBulkUpdateTeachers(Array.from(updatedTeachersMap.values()));
      alert(`Auto-Repaired ${repairedCount} timetable conflict(s) successfully!`);
    } else {
      alert('Could not apply automatic repair. Please adjust slots manually.');
    }
  };

  const resetUploadState = () => {
    setInputText('');
    setParsedEntries([]);
    setValidationWarnings([]);
    setUploadError(null);
    setUploadSuccess(null);
    setOverwriteMode(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCellClick = (day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday', period: number) => {
    if (!selectedTeacher) return;
    
    // Check if slot has class
    const existing = selectedTeacher.timetable.find(e => e.day === day && e.period === period);
    
    setEditingDay(day);
    setEditingPeriod(period);
    
    if (existing) {
      setClassName(existing.className);
      setSubject(existing.subject);
      setEditingSessionId(existing.sessionId || selectedTeacher.sessions?.[0] || '');
    } else {
      setClassName('');
      // Autofill with teacher's primary subject
      setSubject(selectedTeacher.subjects[0] || '');
      setEditingSessionId(selectedTeacher.sessions?.[0] || '');
    }
    
    setIsEditorOpen(true);
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher) return;

    // Block save if there are critical conflicts
    if (liveSlotValidation && !liveSlotValidation.isValid && liveSlotValidation.conflicts.some(c => c.severity === 'Critical')) {
      alert('Cannot save: This slot has critical conflicts. Please resolve them first.');
      return;
    }

    // Filter out existing slot if any
    const updatedTimetable = selectedTeacher.timetable.filter(
      entry => !(entry.day === editingDay && entry.period === editingPeriod)
    );

    // If inputs are not empty, insert the new slot
    if (className.trim() && subject.trim()) {
        const autoClassSession = !editingSessionId ? getSessionForClass(className.trim(), sessions)?.id : undefined;
      const newEntry: TimetableEntry = {
        day: editingDay,
        period: editingPeriod,
        className: className.trim(),
        subject: subject.trim(),
        time: PERIOD_TIMINGS[editingPeriod] || '',
        sessionId: autoClassSession || editingSessionId || selectedTeacher.sessions?.[0] || (selectedTeacher.section === 'Secondary' ? 'SES002' : 'SES001'),
      };
      updatedTimetable.push(newEntry);
    }

    // Update teacher
    onUpdateTeacher({
      ...selectedTeacher,
      timetable: updatedTimetable
    });

    setIsEditorOpen(false);
  };

  const handleDeleteSlot = () => {
    if (!selectedTeacher) return;

    const updatedTimetable = selectedTeacher.timetable.filter(
      entry => !(entry.day === editingDay && entry.period === editingPeriod)
    );

    onUpdateTeacher({
      ...selectedTeacher,
      timetable: updatedTimetable
    });

    setIsEditorOpen(false);
  };

  // Quick action: clone monday schedule to other weekdays
  const handleCloneSchedule = () => {
    if (!selectedTeacher) return;
    
    const mondayEntries = selectedTeacher.timetable.filter(e => e.day === 'Monday');
    if (mondayEntries.length === 0) {
      alert('Please configure a Monday timetable first before cloning.');
      return;
    }

    let clonedTimetable: TimetableEntry[] = [...mondayEntries];
    
    // clone to Tuesday, Wednesday, Thursday, Friday
    const remainingDays: ('Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
      'Tuesday', 'Wednesday', 'Thursday', 'Friday'
    ];

    // Collect periods from Monday's entries to detect conflicts
    const mondayPeriods = new Set(mondayEntries.map(e => e.period));

    remainingDays.forEach(day => {
      // Remove existing entries for this day that conflict (same period) with Monday
      clonedTimetable = clonedTimetable.filter(e => !(e.day === day && mondayPeriods.has(e.period)));
      mondayEntries.forEach(entry => {
        clonedTimetable.push({
          ...entry,
          day,
        });
      });
    });

    // keep original saturday if exists
    const saturdayEntries = selectedTeacher.timetable.filter(e => e.day === 'Saturday');
    clonedTimetable.push(...saturdayEntries);

    onUpdateTeacher({
      ...selectedTeacher,
      timetable: clonedTimetable
    });
  };

  const handleParseInput = (text: string, isBulk: boolean) => {
    setUploadError(null);
    setUploadSuccess(null);
    setValidationWarnings([]);
    setParsedEntries([]);

    const trimmed = text.trim();
    if (!trimmed) {
      setUploadError('Input is empty.');
      return;
    }

    let rows: any[] = [];
    const warnings: string[] = [];

    // Try parsing as JSON first
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          rows = parsed;
        } else if (typeof parsed === 'object') {
          if (!isBulk) {
            setUploadError('JSON object must be an array of entries for single teacher upload.');
            return;
          }
          Object.entries(parsed).forEach(([teacherId, entries]) => {
            if (Array.isArray(entries)) {
              entries.forEach(entry => {
                rows.push({ ...entry, teacherId });
              });
            }
          });
        } else {
          setUploadError('Invalid JSON format.');
          return;
        }
      } catch (e) {
        setUploadError('Failed to parse JSON. Please check syntax.');
        return;
      }
    } else {
      // Parse as CSV
      const lines = trimmed.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setUploadError('CSV must include a header line and at least one data line.');
        return;
      }

      // Header parsing
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/["']/g, ''));
      
      const hasDay = headers.some(h => h.includes('day') || h === 'weekday' || h === 'date');
      const hasPeriod = headers.some(h => h.includes('period') || h.includes('slot') || h.includes('time'));
      const hasClass = headers.some(h => h.includes('class'));
      const hasSubject = headers.some(h => h.includes('subject') || h.includes('lesson'));

      if (!hasDay || !hasPeriod || !hasClass || !hasSubject) {
        setUploadError('CSV headers must contain variants of: Day, Period, Class, Subject.');
        return;
      }

      if (isBulk) {
        const hasTeacher = headers.some(h => h.includes('teacher') || h === 'id' || h === 'emp');
        if (!hasTeacher) {
          setUploadError('Bulk CSV must include a "Teacher ID" or "Teacher Name" column.');
          return;
        }
      }

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const cols: string[] = [];
        let currentVal = '';
        let inQuotes = false;
        for (let charIndex = 0; charIndex < line.length; charIndex++) {
          const char = line[charIndex];
          if (char === '"' || char === "'") {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            cols.push(currentVal.trim());
            currentVal = '';
          } else {
            currentVal += char;
          }
        }
        cols.push(currentVal.trim());

        if (cols.length < headers.length) {
          warnings.push(`Line ${i + 1}: Skipped (incomplete columns).`);
          continue;
        }

        const rowObj: Record<string, string> = {};
        headers.forEach((header, idx) => {
          rowObj[header] = cols[idx] || '';
        });
        rows.push(rowObj);
      }
    }

    const finalEntries: ParsedRow[] = [];

    rows.forEach((row, index) => {
      const dayKey = Object.keys(row).find(k => k.toLowerCase().includes('day') || k.toLowerCase() === 'weekday' || k.toLowerCase() === 'date');
      const periodKey = Object.keys(row).find(k => k.toLowerCase().includes('period') || k.toLowerCase().includes('slot') || k.toLowerCase().includes('time'));
      const classKey = Object.keys(row).find(k => k.toLowerCase().includes('class'));
      const subjectKey = Object.keys(row).find(k => k.toLowerCase().includes('subject') || k.toLowerCase().includes('lesson'));
      const teacherKey = Object.keys(row).find(k => k.toLowerCase().includes('teacher') || k.toLowerCase() === 'id' || k.toLowerCase() === 'emp');

      const rawDay = String(row[dayKey || ''] || '').trim().toLowerCase();
      const rawPeriod = parseInt(String(row[periodKey || ''] || '').trim(), 10);
      const rawClass = String(row[classKey || ''] || '').trim();
      const rawSubject = String(row[subjectKey || ''] || '').trim();
      const rawTeacherId = teacherKey ? String(row[teacherKey] || '').trim() : '';

      const lineNo = index + 2;

      const cleanDay = DAY_MAP[rawDay];
      if (!cleanDay) {
        warnings.push(`Line ${lineNo}: Invalid day "${row[dayKey || '']}". Must be Monday-Saturday.`);
        return;
      }

      if (isNaN(rawPeriod) || rawPeriod < 1 || rawPeriod > (sessions[0]?.numberOfPeriods || 8)) {
        warnings.push(`Line ${lineNo}: Invalid period "${row[periodKey || '']}". Must be a number 1-${sessions[0]?.numberOfPeriods || 8}.`);
        return;
      }

      if (!rawClass) {
        warnings.push(`Line ${lineNo}: Class name is required.`);
        return;
      }
      if (!rawSubject) {
        warnings.push(`Line ${lineNo}: Subject is required.`);
        return;
      }

      if (isBulk) {
        if (!rawTeacherId) {
          warnings.push(`Line ${lineNo}: Teacher identification is required.`);
          return;
        }
        const teacherMatch = teachers.find(t => t.id.toLowerCase() === rawTeacherId.toLowerCase() || t.name.toLowerCase() === rawTeacherId.toLowerCase());
        if (!teacherMatch) {
          warnings.push(`Line ${lineNo}: Teacher "${rawTeacherId}" not found in system.`);
          return;
        }
        finalEntries.push({
          teacherId: teacherMatch.id,
          day: cleanDay,
          period: rawPeriod,
          className: rawClass,
          subject: rawSubject
        });
      } else {
        finalEntries.push({
          day: cleanDay,
          period: rawPeriod,
          className: rawClass,
          subject: rawSubject
        });
      }
    });

    if (finalEntries.length === 0) {
      setUploadError('No valid timetable entries found after parsing.');
      return;
    }

    setParsedEntries(finalEntries);
    setValidationWarnings(warnings);
    setUploadSuccess(`Parsed ${finalEntries.length} valid timetable entries successfully!`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setInputText(text);
      handleParseInput(text, uploadTab === 'bulk');
    };
    reader.readAsText(file);
  };

  const handleCommitUpload = () => {
    if (parsedEntries.length === 0) return;

    if (uploadTab === 'single') {
      if (!selectedTeacher) return;

      let updatedTimetable: TimetableEntry[] = overwriteMode ? [] : [...selectedTeacher.timetable];

      parsedEntries.forEach(entry => {
        const time = PERIOD_TIMINGS[entry.period] || '';
        
        if (!overwriteMode) {
          updatedTimetable = updatedTimetable.filter(e => !(e.day === entry.day && e.period === entry.period));
        }

        const teacherSessionId = selectedTeacher.sessions?.[0] || (selectedTeacher.section === 'Secondary' ? 'SES002' : 'SES001');

        updatedTimetable.push({
          day: entry.day,
          period: entry.period,
          className: entry.className,
          subject: entry.subject,
          time,
          sessionId: teacherSessionId
        });
      });

      onUpdateTeacher({
        ...selectedTeacher,
        timetable: updatedTimetable
      });

      setUploadSuccess(`Timetable updated successfully for ${selectedTeacher.name}!`);
      setTimeout(() => {
        setIsUploadOpen(false);
        resetUploadState();
      }, 1500);

    } else {
      if (!onBulkUpdateTeachers) {
        alert('Bulk update is not configured.');
        return;
      }

      const entriesByTeacher: Record<string, ParsedRow[]> = {};
      parsedEntries.forEach(entry => {
        if (entry.teacherId) {
          if (!entriesByTeacher[entry.teacherId]) {
            entriesByTeacher[entry.teacherId] = [];
          }
          entriesByTeacher[entry.teacherId].push(entry);
        }
      });

      const updatedTeachersList: Teacher[] = [];

      Object.entries(entriesByTeacher).forEach(([tId, entries]) => {
        const targetTeacher = teachers.find(t => t.id === tId);
        if (!targetTeacher) return;

        let updatedTimetable: TimetableEntry[] = overwriteMode ? [] : [...targetTeacher.timetable];

        entries.forEach(entry => {
          const time = PERIOD_TIMINGS[entry.period] || '';
          
          if (!overwriteMode) {
            updatedTimetable = updatedTimetable.filter(e => !(e.day === entry.day && e.period === entry.period));
          }

          const teacherSessionId = targetTeacher.sessions?.[0] || (targetTeacher.section === 'Secondary' ? 'SES002' : 'SES001');

          updatedTimetable.push({
            day: entry.day,
            period: entry.period,
            className: entry.className,
            subject: entry.subject,
            time,
            sessionId: teacherSessionId
          });
        });

        updatedTeachersList.push({
          ...targetTeacher,
          timetable: updatedTimetable
        });
      });

      onBulkUpdateTeachers(updatedTeachersList);
      setUploadSuccess(`Bulk timetables imported successfully for ${updatedTeachersList.length} teachers!`);
      setTimeout(() => {
        setIsUploadOpen(false);
        resetUploadState();
      }, 1500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="timetable-title" className="text-2xl font-bold text-gray-900 tracking-tight">Weekly Timetable Planner</h2>
            <span className={`text-xs font-black px-2.5 py-0.5 rounded-full border shadow-3xs flex items-center gap-1 ${
              auditResult.summary.healthScore >= 90
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : auditResult.summary.healthScore >= 70
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              {auditResult.summary.healthScore}% Timetable Health Score
            </span>
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Map teacher timetables, inspect conflicts in real time, and auto-repair schedule collisions across all sessions.
          </p>
        </div>

        {/* Teacher selector dropdown */}
        <div className="flex items-center space-x-3 self-start md:self-auto">
          <label className="text-xs font-bold text-slate-500 uppercase">Select Teacher:</label>
          <select
            id="timetable-teacher-select"
            value={effectiveSelectedTeacherId}
            onChange={(e) => setSelectedTeacherId(e.target.value)}
            className="text-xs font-bold bg-white border border-slate-200 rounded-xl py-2 px-3 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            {teachers.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.id}) - {t.section}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Production Timetable Health Auditor Dashboard Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-150">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              auditResult.summary.criticalConflicts > 0
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-emerald-50 border-emerald-200 text-emerald-600'
            }`}>
              {auditResult.summary.criticalConflicts > 0 ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-slate-800">Conflict Engine Audit</h3>
                <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                  {auditResult.summary.totalEntries} Total Scheduled Slots
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Real-time validation for double bookings, leave conflicts, session boundary violations & workload thresholds.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto shrink-0">
            <button
              type="button"
              id="ai-explainability-btn"
              onClick={() => {
                if (!isPremium) {
                  if (onRequirePremium) onRequirePremium('AI Explainability Panel');
                  return;
                }
                setIsExplainabilityOpen(true);
              }}
              className="flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-slate-800 hover:from-indigo-700 hover:to-slate-900 text-white font-bold py-1.5 px-3 rounded-xl text-xs shadow-xs transition-all cursor-pointer border border-indigo-400/30"
            >
              {!isPremium ? <Lock className="w-4 h-4 text-amber-300" /> : <Brain className="w-4 h-4 text-amber-300" />}
              <span>AI Explainability Panel</span>
            </button>

            {auditResult.conflicts.some(c => c.repairOption) && (
              <button
                type="button"
                id="auto-repair-timetable-btn"
                onClick={handleAutoRepairAll}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3 rounded-xl text-xs shadow-3xs transition-all cursor-pointer"
              >
                {!isPremium ? <Lock className="w-3.5 h-3.5 text-amber-300" /> : <Wrench className="w-3.5 h-3.5" />}
                <span>Auto-Repair ({auditResult.conflicts.filter(c => c.repairOption).length})</span>
              </button>
            )}

            <button
              type="button"
              id="toggle-timetable-audit-btn"
              onClick={() => setIsAuditPanelExpanded(!isAuditPanelExpanded)}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 px-3 rounded-xl text-xs transition-all cursor-pointer"
            >
              <span>{isAuditPanelExpanded ? 'Hide Auditor Details' : 'View Conflict Report'}</span>
              {isAuditPanelExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Audit Metrics Widgets Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Teachers</span>
            <span className="text-lg font-black text-slate-800">{auditResult.summary.totalTeachers}</span>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Classes</span>
            <span className="text-lg font-black text-slate-800">{auditResult.summary.totalClasses}</span>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Rooms</span>
            <span className="text-lg font-black text-slate-800">{auditResult.summary.totalRooms}</span>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Conflicts</span>
            <span className={`text-lg font-black ${auditResult.summary.totalConflicts > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              {auditResult.summary.totalConflicts}
            </span>
          </div>
          <div className="bg-rose-50/50 p-3 rounded-xl border border-rose-100">
            <span className="text-[10px] font-bold text-rose-600 uppercase block">Critical Collisions</span>
            <span className="text-lg font-black text-rose-700">{auditResult.summary.criticalConflicts}</span>
          </div>
          <div className="bg-amber-50/50 p-3 rounded-xl border border-amber-100">
            <span className="text-[10px] font-bold text-amber-600 uppercase block">Warnings</span>
            <span className="text-lg font-black text-amber-700">{auditResult.summary.warningConflicts}</span>
          </div>
        </div>

        {/* Detailed Conflicts Breakdown Table */}
        {isAuditPanelExpanded && (
          <div className="space-y-3 pt-3 border-t border-slate-150 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">Detailed Conflict Audit Log:</span>
              <div className="flex flex-wrap gap-1">
                {['All', 'TeacherOverlap', 'ClassroomOverlap', 'ClassOverlap', 'LeaveConflict', 'WorkloadExceeded', 'SubjectQualification', 'SessionMismatch'].map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategoryFilter(cat)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                      activeCategoryFilter === cat
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {auditResult.conflicts.filter(c => activeCategoryFilter === 'All' || c.category === activeCategoryFilter).length === 0 ? (
              <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 text-center text-xs text-emerald-800 font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                No conflicts found for this category! All scheduled assignments are valid.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {auditResult.conflicts
                  .filter(c => activeCategoryFilter === 'All' || c.category === activeCategoryFilter)
                  .map(conflict => (
                    <div
                      key={conflict.id}
                      className={`p-3 rounded-xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 ${
                        conflict.severity === 'Critical'
                          ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                          : 'bg-amber-50/70 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${
                            conflict.severity === 'Critical'
                              ? 'bg-rose-600 text-white border-rose-700'
                              : 'bg-amber-500 text-white border-amber-600'
                          }`}>
                            {conflict.severity} • {conflict.category}
                          </span>
                          <span className="font-bold text-slate-800">{conflict.title}</span>
                          <span className="text-[10px] text-slate-500 font-mono">({conflict.day} Period {conflict.period})</span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-700">{conflict.description}</p>
                        {conflict.suggestedResolution && (
                          <p className="text-[10px] text-indigo-700 font-bold mt-0.5 flex items-center gap-1">
                            <Info className="w-3 h-3 text-indigo-500 shrink-0" />
                            {conflict.suggestedResolution}
                          </p>
                        )}
                      </div>

                      {conflict.repairOption && (
                        <div className="shrink-0 bg-white p-2 rounded-lg border border-slate-200 text-right">
                          <span className="block text-[9px] font-extrabold text-emerald-600 uppercase">Auto-Repair Suggestion</span>
                          <span className="text-[10px] font-bold text-slate-800">
                            Reassign to: {conflict.repairOption.suggestedTeacherName || conflict.repairOption.suggestedRoom}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedTeacher ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          {/* Quick Actions & Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-150">
            <div className="flex items-center space-x-3">
              <span className="text-xs font-semibold bg-blue-50 text-blue-800 px-3 py-1 rounded-full border border-blue-100">
                Division: {selectedTeacher.section}
              </span>
              <span className="text-xs font-semibold bg-indigo-50 text-indigo-800 px-3 py-1 rounded-full border border-indigo-100">
                Primary Subjects: {selectedTeacher.subjects.join(', ')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                id="clone-timetable-btn"
                onClick={handleCloneSchedule}
                className="flex items-center gap-1.5 text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 font-bold py-1.5 px-3 rounded-lg transition-all border border-blue-100 cursor-pointer"
                title="Copies all Monday periods to Tuesday, Wednesday, Thursday, and Friday"
              >
                <Copy className="w-3.5 h-3.5" />
                Clone Monday to Weekdays
              </button>

              <button
                id="upload-timetable-btn"
                onClick={() => setIsUploadOpen(true)}
                className="flex items-center gap-1.5 text-xs text-indigo-700 bg-indigo-50 hover:bg-indigo-100 font-bold py-1.5 px-3 rounded-lg transition-all border border-indigo-100 cursor-pointer"
                title="Upload CSV or JSON timetables"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Timetable
              </button>
            </div>
          </div>

          {/* Interactive Grid Timetable */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="py-3 px-4 font-semibold text-slate-500 w-28 text-left">WEEKDAY</th>
                  {Array.from({ length: maxPeriods }).map((_, idx) => {
                    const periodNum = idx + 1;
                    const isLunch = periodNum === 5;
                    return (
                      <th key={periodNum} className="py-3 px-2 text-center border-l border-slate-200/50">
                        <span className="block font-semibold text-slate-700">Period {periodNum}</span>
                        <span className="text-[9px] text-slate-400 font-medium block mt-0.5">
                          {isLunch ? 'LUNCH BREAK' : (PERIOD_TIMINGS[periodNum] || `Slot ${periodNum}`)}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day) => (
                  <tr key={day} className="border-b border-slate-200 hover:bg-slate-50/25 transition-all">
                    <td className="py-4 px-4 font-bold text-slate-800 uppercase tracking-wide bg-slate-50/30">
                      {day.substring(0, 3)}
                    </td>
                    
                    {Array.from({ length: maxPeriods }).map((_, idx) => {
                      const periodNum = idx + 1;
                      const isLunch = periodNum === 5;
                      
                      // Find if this teacher has an active class entry at this slot
                      const slotEntry = selectedTeacher.timetable.find(
                        entry => entry.day === day && entry.period === periodNum
                      );

                      // Find if this specific slot has any critical or warning conflicts in audit
                      const slotConflicts = auditResult.conflicts.filter(
                        c => c.day === day && c.period === periodNum && (c.teacherId === selectedTeacher.id || (slotEntry && c.className === slotEntry.className))
                      );
                      const hasCritical = slotConflicts.some(c => c.severity === 'Critical');
                      const hasWarning = slotConflicts.some(c => c.severity === 'Warning');

                      if (isLunch) {
                        return (
                          <td key={periodNum} className="py-2 px-1 text-center border-l border-slate-250 bg-slate-100 text-slate-400 font-semibold tracking-widest text-[9px]">
                            LUNCH
                          </td>
                        );
                      }

                      let cellBgClass = 'hover:bg-slate-50/80 text-slate-300';
                      if (slotEntry) {
                        if (hasCritical) {
                          cellBgClass = 'bg-rose-50 text-rose-900 border-2 border-rose-400 hover:bg-rose-100';
                        } else if (hasWarning) {
                          cellBgClass = 'bg-amber-50 text-amber-900 border-2 border-amber-300 hover:bg-amber-100';
                        } else {
                          cellBgClass = 'bg-blue-50/30 text-blue-800 hover:bg-blue-50/60 border-l border-r border-blue-100/60';
                        }
                      }

                      return (
                        <td 
                          key={periodNum}
                          id={`timetable-cell-${day.toLowerCase()}-p${periodNum}`}
                          onClick={() => handleCellClick(day, periodNum)}
                          title={slotConflicts.map(c => c.description).join(' | ') || (slotEntry ? `${slotEntry.className} - ${slotEntry.subject}` : 'Click to schedule')}
                          className={`p-2 border-l border-slate-200 text-center cursor-pointer transition-all ${cellBgClass}`}
                        >
                          {slotEntry ? (
                            <div className="space-y-0.5 relative">
                              {hasCritical && (
                                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                              )}
                              <span className="block font-bold text-slate-800 text-[11px]">
                                Class {slotEntry.className}
                              </span>
                              <span className="block text-[10px] text-blue-600 font-semibold">
                                {slotEntry.subject}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[10px] opacity-0 hover:opacity-100 flex items-center justify-center gap-0.5 text-slate-450">
                              <Plus className="w-3 h-3" /> Add
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex gap-2 items-start text-[11px] text-slate-500 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p>
              <strong>Interactive guide:</strong> Click on any active lesson cell to edit the class and subject or clear the period entirely. Click on empty slots to schedule new classes. These timetables serve as the absolute reference for the automated Substitute Proxy Engine.
            </p>
          </div>

        </div>
      ) : (
        <p className="text-slate-500 font-semibold">Please add teachers to build a timetable.</p>
      )}

      {/* Slideover Modal for editing cells */}
      {isEditorOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm">Schedule Lesson Slot</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">{editingDay}, Period {editingPeriod} ({PERIOD_TIMINGS[editingPeriod]})</p>
              </div>
              <button 
                id="close-editor-btn"
                onClick={() => setIsEditorOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Class Name</label>
                <input
                  id="timetable-form-class"
                  type="text"
                  required
                  placeholder="e.g. 7A or Nursery-B"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Subject</label>
                <input
                  id="timetable-form-subject"
                  type="text"
                  required
                  placeholder="e.g. Mathematics"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 animate-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Timing Session</label>
                <select
                  id="timetable-form-session"
                  value={editingSessionId}
                  onChange={(e) => setEditingSessionId(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer text-slate-700"
                >
                  <option value="">-- Default Teacher Session --</option>
                  {sessions.filter(s => s.status === 'Active').map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.startTime} – {s.endTime})</option>
                  ))}
                </select>
              </div>

              {/* Live Conflict Detection Alert */}
              {liveSlotValidation.conflicts.length > 0 && (
                <div className="space-y-1.5 p-3 rounded-xl border bg-rose-50 border-rose-200">
                  <div className="flex items-center gap-1.5 text-rose-700 text-xs font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Schedule Conflict Warning</span>
                  </div>
                  {liveSlotValidation.conflicts.map((conf, i) => (
                    <p key={i} className="text-[11px] text-rose-800 font-medium leading-tight">
                      • {conf.description}
                    </p>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                {/* Delete button only if editing existing slot */}
                {selectedTeacher?.timetable.some(e => e.day === editingDay && e.period === editingPeriod) ? (
                  <button
                    id="delete-slot-btn"
                    type="button"
                    onClick={handleDeleteSlot}
                    className="flex items-center gap-1.5 text-xs text-red-600 hover:bg-red-50 font-bold py-2 px-3 rounded-xl transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear Slot
                  </button>
                ) : <div />}

                <div className="flex gap-2">
                  <button
                    id="cancel-slot-btn"
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="save-slot-btn"
                    type="submit"
                    className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer"
                  >
                    Save Lesson
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Timetable Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-8">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Import Teacher Timetable</h3>
                  <p className="text-[11px] text-slate-400">Upload CSV/JSON files or paste raw schedule records.</p>
                </div>
              </div>
              <button 
                id="close-upload-btn"
                onClick={() => {
                  setIsUploadOpen(false);
                  resetUploadState();
                }} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Tab Selector */}
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs border border-slate-200">
                <button
                  id="upload-tab-single"
                  type="button"
                  onClick={() => {
                    setUploadTab('single');
                    resetUploadState();
                  }}
                  className={`flex-1 py-2 font-semibold rounded-lg transition-all ${
                    uploadTab === 'single'
                      ? 'bg-white text-slate-800 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  For {selectedTeacher?.name || 'Selected Teacher'} ({selectedTeacher?.id})
                </button>
                <button
                  id="upload-tab-bulk"
                  type="button"
                  onClick={() => {
                    setUploadTab('bulk');
                    resetUploadState();
                  }}
                  className={`flex-1 py-2 font-semibold rounded-lg transition-all ${
                    uploadTab === 'bulk'
                      ? 'bg-white text-slate-800 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Bulk Import (All Teachers)
                </button>
              </div>

              {/* Guide/Instruction accordion */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-700">
                  <Info className="w-4 h-4 text-blue-600 shrink-0" />
                  Format Requirements
                </div>
                <p className="text-slate-500 text-[11px]">
                  {uploadTab === 'single' 
                    ? 'Upload a CSV or JSON array mapping periods for the selected teacher. Values should not include the teacher ID.'
                    : 'Upload a CSV or JSON containing a Teacher ID or Teacher Name column to map entries to their respective teacher profiles.'}
                </p>
                
                <div className="grid grid-cols-2 gap-4 pt-1 text-[10px]">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono space-y-1">
                    <span className="font-bold text-slate-700 block text-[9px] uppercase tracking-wider mb-1 text-indigo-600">CSV Template:</span>
                    {uploadTab === 'single' ? (
                      <>
                        Day,Period,Class,Subject<br />
                        Monday,1,7A,Science<br />
                        Monday,2,8B,Maths
                      </>
                    ) : (
                      <>
                        Teacher ID,Day,Period,Class,Subject<br />
                        {teachers[0]?.id || 'EMP001'},Monday,1,7A,Science<br />
                        {teachers[1]?.id || 'EMP002'},Tuesday,3,9C,English
                      </>
                    )}
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono space-y-1">
                    <span className="font-bold text-slate-700 block text-[9px] uppercase tracking-wider mb-1 text-indigo-600">JSON Template:</span>
                    {uploadTab === 'single' ? (
                      `[\n  {"day": "Monday", "period": 1, "className": "7A", "subject": "Science"}\n]`
                    ) : (
                      `[\n  {"teacherId": "${teachers[0]?.id || 'EMP001'}", "day": "Monday", "period": 1, "className": "7A", "subject": "Science"}\n]`
                    )}
                  </div>
                </div>
              </div>

              {/* Upload Input Methods */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">File Upload or Paste Content</label>
                  {inputText && (
                    <button 
                      id="clear-upload-text-btn"
                      onClick={resetUploadState}
                      className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                    >
                      Clear Data
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* File Selector */}
                  <div className="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-xl p-5 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-indigo-50/5 transition-all text-center relative">
                    <input 
                      type="file"
                      id="timetable-file-input"
                      ref={fileInputRef}
                      accept=".csv,.json,.txt"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <FileSpreadsheet className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-700 block">Select CSV/JSON File</span>
                    <span className="text-[10px] text-slate-400 mt-1 block">Drag and drop file here or click to browse</span>
                  </div>

                  {/* Textarea Paste */}
                  <div className="space-y-1">
                    <textarea
                      id="timetable-textarea-input"
                      rows={4}
                      value={inputText}
                      onChange={(e) => {
                        setInputText(e.target.value);
                        handleParseInput(e.target.value, uploadTab === 'bulk');
                      }}
                      placeholder="Paste your CSV rows or JSON array text directly here..."
                      className="w-full text-xs font-mono p-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 h-[116px] resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Parsing Output & Alerts */}
              {uploadError && (
                <div className="flex gap-2 p-3 bg-red-50 text-red-800 text-xs border border-red-200 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0 font-bold" />
                  <div>
                    <strong className="block font-bold">Parsing Error</strong>
                    <span>{uploadError}</span>
                  </div>
                </div>
              )}

              {uploadSuccess && (
                <div className="flex gap-2 p-3 bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 font-bold" />
                  <div>
                    <strong className="block font-bold">File Parsed Successfully</strong>
                    <span>{uploadSuccess}</span>
                  </div>
                </div>
              )}

              {validationWarnings.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs space-y-1.5 max-h-[120px] overflow-y-auto animate-in slide-in-from-bottom-2 duration-150">
                  <span className="font-bold flex items-center gap-1 text-amber-800 uppercase tracking-wider text-[10px]">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Validation Notices ({validationWarnings.length})
                  </span>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] font-mono">
                    {validationWarnings.map((warn, index) => (
                      <li key={index}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Parsed Entries Table Preview */}
              {parsedEntries.length > 0 && (
                <div className="space-y-2 animate-in fade-in duration-200">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wide block">Data Preview ({parsedEntries.length} records)</span>
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[150px] overflow-y-auto shadow-xs">
                    <table className="w-full text-left text-[11px] border-collapse bg-white">
                      <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                        <tr>
                          {uploadTab === 'bulk' && <th className="py-2 px-3 text-slate-500 font-bold">TEACHER</th>}
                          <th className="py-2 px-3 text-slate-500 font-bold">DAY</th>
                          <th className="py-2 px-3 text-slate-500 font-bold text-center">PERIOD</th>
                          <th className="py-2 px-3 text-slate-500 font-bold">CLASS</th>
                          <th className="py-2 px-3 text-slate-500 font-bold">SUBJECT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedEntries.slice(0, 50).map((entry, index) => {
                          const targetTeacher = uploadTab === 'bulk' && entry.teacherId 
                            ? teachers.find(t => t.id === entry.teacherId)
                            : null;
                          return (
                            <tr key={index} className="hover:bg-slate-50/50">
                              {uploadTab === 'bulk' && (
                                <td className="py-1.5 px-3 font-semibold text-slate-700">
                                  {targetTeacher ? targetTeacher.name : entry.teacherId}
                                  <span className="text-[9px] text-slate-400 block font-normal">{entry.teacherId}</span>
                                </td>
                              )}
                              <td className="py-1.5 px-3 text-slate-600 font-medium">{entry.day}</td>
                              <td className="py-1.5 px-3 text-center font-bold text-indigo-600">P{entry.period}</td>
                              <td className="py-1.5 px-3 font-semibold text-slate-800">{entry.className}</td>
                              <td className="py-1.5 px-3 text-slate-600">{entry.subject}</td>
                            </tr>
                          );
                        })}
                        {parsedEntries.length > 50 && (
                          <tr>
                            <td colSpan={uploadTab === 'bulk' ? 5 : 4} className="py-2 px-3 text-center text-slate-400 italic">
                              ... and {parsedEntries.length - 50} more entries.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Import Options */}
              {parsedEntries.length > 0 && (
                <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-slate-700 block">Conflict Resolution Strategy:</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-medium leading-relaxed">
                      {overwriteMode 
                        ? "Completely clears the selected teacher's previous timetable before applying the uploaded list." 
                        : "Updates matching slots and leaves any non-conflicting periods untouched (recommended)."}
                    </span>
                  </div>
                  <div className="flex bg-slate-200/60 p-1 rounded-lg border border-slate-300 text-[10px] shrink-0">
                    <button
                      id="overwrite-mode-merge"
                      type="button"
                      onClick={() => setOverwriteMode(false)}
                      className={`px-3 py-1 font-bold rounded cursor-pointer transition-all ${
                        !overwriteMode ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Merge
                    </button>
                    <button
                      id="overwrite-mode-replace"
                      type="button"
                      onClick={() => setOverwriteMode(true)}
                      className={`px-3 py-1 font-bold rounded cursor-pointer transition-all ${
                        overwriteMode ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Overwrite
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                id="cancel-upload-commit-btn"
                type="button"
                onClick={() => {
                  setIsUploadOpen(false);
                  resetUploadState();
                }}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="save-upload-commit-btn"
                type="button"
                disabled={parsedEntries.length === 0}
                onClick={handleCommitUpload}
                className={`px-5 py-2 text-xs font-bold text-white rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm transition-all ${
                  parsedEntries.length === 0
                    ? 'bg-slate-300 cursor-not-allowed text-slate-400'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                <Check className="w-4 h-4" />
                Commit {parsedEntries.length} Records
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Explainability Panel Modal Overlay */}
      {isExplainabilityOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 overflow-y-auto p-4 md:p-8">
          <AIExplainabilityPanel
            schoolId={schoolInfo?.schoolCode || 'SCH001'}
            onClose={() => setIsExplainabilityOpen(false)}
          />
        </div>
      )}

    </div>
  );
}
