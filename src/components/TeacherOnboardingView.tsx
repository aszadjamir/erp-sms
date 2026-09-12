import React, { useState } from 'react';
import { Teacher, Section, TimetableEntry, SchoolUser, Session } from '../types';
import { INITIAL_SESSIONS } from '../data/mockData';
import DepartmentSelect from './DepartmentSelect';
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  Sparkles, 
  Check, 
  ChevronRight, 
  ChevronLeft, 
  User, 
  Plus, 
  X, 
  AlertCircle, 
  Briefcase, 
  ShieldCheck,
  Award,
  Layers,
  Activity
} from 'lucide-react';

interface TeacherOnboardingViewProps {
  currentUser: SchoolUser;
  skeletonTeacher: Teacher;
  sessions?: Session[];
  onSave: (updatedTeacher: Teacher) => Promise<void>;
  onLogout: () => void;
}

type Step = 'details' | 'expertise' | 'availability' | 'review';

type CellStatus = 'Free Period' | 'Assigned Class' | 'Administrative Duty';

interface GridCell {
  status: CellStatus;
  className: string;
  subject: string;
}

export default function TeacherOnboardingView({
  currentUser,
  skeletonTeacher,
  sessions,
  onSave,
  onLogout
}: TeacherOnboardingViewProps) {
  // --- STATE ---
  const [step, setStep] = useState<Step>('details');
  const [academicSession, setAcademicSession] = useState('2026–2027');
  const [selectedLevels, setSelectedLevels] = useState<Section[]>(['Primary']);
  const [selectedSessions, setSelectedSessions] = useState<string[]>(() => {
    return skeletonTeacher.sessions && skeletonTeacher.sessions.length > 0 
      ? skeletonTeacher.sessions 
      : (() => {
          const activeSessionsList = sessions && sessions.length > 0 ? sessions : INITIAL_SESSIONS;
          return activeSessionsList.length > 0 ? [activeSessionsList[0].id] : [];
        })();
  });
  const [department, setDepartment] = useState('Science');
  
  // Subject & Workload
  const [primarySubject, setPrimarySubject] = useState('Mathematics');
  const [secondarySubject, setSecondarySubject] = useState('');
  const [periodsPerDay, setPeriodsPerDay] = useState(5);
  const [maxDailyCapacity, setMaxDailyCapacity] = useState(6);
  
  // Timetable Grid (Monday-Saturday, Periods 1 to 8)
  const days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ];
  const periods = [1, 2, 3, 4, 5, 6, 7, 8];

  // Initialize interactive grid state
  const [grid, setGrid] = useState<Record<string, GridCell>>(() => {
    const initial: Record<string, GridCell> = {};
    days.forEach(day => {
      periods.forEach(p => {
        initial[`${day}-${p}`] = {
          status: 'Free Period',
          className: '',
          subject: ''
        };
      });
    });
    return initial;
  });

  // Modal State for editing a specific period cell
  const [editingCellKey, setEditingCellKey] = useState<string | null>(null);
  const [cellStatus, setCellStatus] = useState<CellStatus>('Free Period');
  const [cellClassName, setCellClassName] = useState('');
  const [cellSubject, setCellSubject] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- ACTIONS ---
  const handleToggleLevel = (level: Section) => {
    if (selectedLevels.includes(level)) {
      if (selectedLevels.length > 1) {
        setSelectedLevels(selectedLevels.filter(l => l !== level));
      }
    } else {
      setSelectedLevels([...selectedLevels, level]);
    }
  };

  const handleOpenCellEditor = (day: string, period: number) => {
    const key = `${day}-${period}`;
    const current = grid[key];
    setEditingCellKey(key);
    setCellStatus(current.status);
    setCellClassName(current.className || '');
    setCellSubject(current.subject || primarySubject || '');
  };

  const handleSaveCellEditor = () => {
    if (!editingCellKey) return;
    
    if (cellStatus === 'Assigned Class' && !cellClassName.trim()) {
      alert('Please specify a class name (e.g. 7A, 10B).');
      return;
    }

    setGrid({
      ...grid,
      [editingCellKey]: {
        status: cellStatus,
        className: cellStatus === 'Assigned Class' ? cellClassName.toUpperCase().trim() : (cellStatus === 'Administrative Duty' ? 'Admin' : ''),
        subject: cellStatus === 'Assigned Class' ? cellSubject.trim() : (cellStatus === 'Administrative Duty' ? 'Administrative Duty' : '')
      }
    });
    setEditingCellKey(null);
  };

  // Pre-fill timetable with some default assigned classes to make onboarding fast & smooth
  const handleQuickPreFill = () => {
    const updated = { ...grid };
    const hasPrePrimary = selectedLevels.includes('Pre-Primary');
    const hasPrimary = selectedLevels.includes('Primary');
    const hasSecondary = selectedLevels.includes('Secondary');

    const prePrimaryClasses = ['LKG', 'UKG', 'Nursery'];
    const primaryClasses = ['3A', '4B', '5A'];
    const secondaryClasses = ['9A', '10B', '11A'];

    days.forEach(day => {
      if (hasPrePrimary) {
        updated[`${day}-1`] = { status: 'Assigned Class', className: prePrimaryClasses[0], subject: primarySubject };
        updated[`${day}-3`] = { status: 'Assigned Class', className: prePrimaryClasses[1], subject: primarySubject };
      } else if (hasPrimary) {
        updated[`${day}-1`] = { status: 'Assigned Class', className: primaryClasses[0], subject: primarySubject };
        updated[`${day}-3`] = { status: 'Assigned Class', className: primaryClasses[1], subject: primarySubject };
      } else if (hasSecondary) {
        updated[`${day}-1`] = { status: 'Assigned Class', className: secondaryClasses[0], subject: primarySubject };
        updated[`${day}-3`] = { status: 'Assigned Class', className: secondaryClasses[1], subject: primarySubject };
      }
      updated[`${day}-5`] = { status: 'Administrative Duty', className: 'Admin', subject: 'Administrative Duty' };
      if (hasSecondary) {
        updated[`${day}-6`] = { status: 'Assigned Class', className: secondaryClasses[2], subject: secondarySubject || primarySubject };
      } else if (hasPrimary) {
        updated[`${day}-6`] = { status: 'Assigned Class', className: primaryClasses[2], subject: secondarySubject || primarySubject };
      } else if (hasPrePrimary) {
        updated[`${day}-6`] = { status: 'Assigned Class', className: prePrimaryClasses[2], subject: secondarySubject || primarySubject };
      }
    });
    setGrid(updated);
  };

  const calculateGridStats = () => {
    let assigned = 0;
    let free = 0;
    let admin = 0;
    Object.values(grid).forEach((cell: GridCell) => {
      if (cell.status === 'Assigned Class') assigned++;
      else if (cell.status === 'Free Period') free++;
      else if (cell.status === 'Administrative Duty') admin++;
    });
    return { assigned, free, admin };
  };

  const stats = calculateGridStats();

  const handleNext = () => {
    setError(null);
    if (step === 'details') {
      if (selectedLevels.length === 0) {
        setError('Please select at least one educational wing level (Primary or Secondary).');
        return;
      }
      setStep('expertise');
    } else if (step === 'expertise') {
      if (!primarySubject.trim()) {
        setError('Primary subject of expertise is required.');
        return;
      }
      setStep('availability');
    } else if (step === 'availability') {
      setStep('review');
    }
  };

  const handleBack = () => {
    setError(null);
    if (step === 'expertise') setStep('details');
    else if (step === 'availability') setStep('expertise');
    else if (step === 'review') setStep('availability');
  };

  const handleCompleteOnboarding = async () => {
    setSaving(true);
    setError(null);
    try {
      // Map class names to sections
      const getSectionForClass = (className: string): string => {
        const lower = className.toLowerCase();
        if (['pre-nursery', 'nursery', 'lkg', 'ukg'].some(p => lower.includes(p))) return 'Pre-Primary';
        if (['1', '2', '3', '4', '5', '6'].some(p => lower.startsWith(p))) return 'Primary';
        return 'Secondary';
      };

      // 1. Compile Timetable entries from grid state
      const compiledTimetable: TimetableEntry[] = [];
      const primarySessionId = selectedSessions.length > 0 ? selectedSessions[0] : (selectedLevels.includes('Secondary') ? 'SES002' : 'SES001');
      days.forEach(day => {
        periods.forEach(p => {
          const cell = grid[`${day}-${p}`];
          if (cell.status !== 'Free Period') {
            compiledTimetable.push({
              day,
              period: p,
              className: cell.className,
              subject: cell.subject,
              time: '', // Proxy engine calculates based on session timing slots
              sessionId: primarySessionId,
              school: currentUser.schoolId,
              academicYear: academicSession,
              section: getSectionForClass(cell.className)
            });
          }
        });
      });

      // 2. Build complete Teacher profile update
      const updatedTeacher: Teacher = {
        ...skeletonTeacher,
        name: currentUser.name,
        department,
        mobile: currentUser.phone || skeletonTeacher.mobile || '',
        email: currentUser.email,
        subjects: secondarySubject ? [primarySubject, secondarySubject] : [primarySubject],
        section: selectedLevels[0] || 'Primary', // fallback main section
        sections: selectedLevels, // all levels/wings taught
        sessions: selectedSessions, // multiple active session assignments
        timetable: compiledTimetable,
        
        // Custom Onboarding Metrics
        isOnboarded: true,
        academicSession,
        periodsPerDay,
        maxDailyCapacity,
        primarySubject,
        secondarySubject: secondarySubject || undefined
      };

      await onSave(updatedTeacher);
    } catch (err: any) {
      setError(err.message || 'Failed to sync onboarding details. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center py-6 sm:py-8 px-4 sm:px-6 lg:px-8 font-sans antialiased text-slate-800">
      <div className="w-full max-w-7xl bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col md:flex-row min-h-[85vh]">
        
        {/* Progress Sidebar */}
        <div className="bg-slate-900 text-white p-8 md:w-80 shrink-0 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm font-black tracking-wider uppercase">SHUFFLE ERP</h1>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Teacher Registry</p>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-800 space-y-4">
              <div className="bg-slate-800 border border-slate-700/50 p-4 rounded-2xl space-y-1">
                <p className="text-[9px] font-black uppercase text-blue-400 tracking-wider">Assigned EMP ID</p>
                <p className="text-sm font-mono font-black text-white tracking-widest">{skeletonTeacher.id}</p>
                <p className="text-[10px] text-slate-400 font-medium">Auto-generated upon registry verification</p>
              </div>
            </div>

            {/* Stepper Display */}
            <div className="pt-6 space-y-4">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Onboarding Progress</p>
              <div className="space-y-3">
                {[
                  { id: 'details', label: '1. Wing & Session', active: step === 'details' },
                  { id: 'expertise', label: '2. Subjects & Workload', active: step === 'expertise' },
                  { id: 'availability', label: '3. Timetable Grid', active: step === 'availability' },
                  { id: 'review', label: '4. Summary Review', active: step === 'review' }
                ].map(s => (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center transition-all ${
                      s.active 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {s.label[0]}
                    </div>
                    <span className={`text-xs font-bold ${s.active ? 'text-white' : 'text-slate-400'}`}>
                      {s.label.substring(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col gap-2">
            <div className="text-[11px] text-slate-400">
              Logged in as <strong className="text-white">{currentUser.name}</strong>
            </div>
            <button 
              onClick={onLogout}
              className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors flex items-center gap-1.5 self-start cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Content Panel */}
        <div className="flex-1 p-8 flex flex-col justify-between min-h-[500px]">
          <div>
            {/* Header */}
            <div className="mb-6 pb-4 border-b border-slate-100">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                Profile Setup Step {step === 'details' ? '1' : step === 'expertise' ? '2' : step === 'availability' ? '3' : '4'} of 4
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight mt-2">
                {step === 'details' && 'Configure School Wing & Active Session'}
                {step === 'expertise' && 'Teaching Expertise & Workload Caps'}
                {step === 'availability' && 'Interactive Period Availability Grid'}
                {step === 'review' && 'Review & Finalize Registry Details'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {step === 'details' && 'Select the grade wing levels you teach and link with the active school academic session.'}
                {step === 'expertise' && 'Configure primary subject expertise, periods taught, and daily substitute limitations.'}
                {step === 'availability' && 'Configure your daily timetable. Proxy allocation queries this grid to match free periods.'}
                {step === 'review' && 'Verify all entered details are accurate before locking your profile into the ERP system.'}
              </p>
            </div>

            {error && (
              <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: DETAILS */}
            {step === 'details' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-2">Active Academic Session</label>
                    <select
                      value={academicSession}
                      onChange={e => setAcademicSession(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="2026–2027">Academic Year 2026–2027 (Active)</option>
                      <option value="2025–2026">Academic Year 2025–2026</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-2">Teaching Department</label>
                    <DepartmentSelect
                      value={department}
                      onChange={setDepartment}
                      id="onboarding-department-select"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-2">
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500">School Levels / Wings Taught</label>
                    
                    {/* Quick presets */}
                    <div className="flex flex-wrap gap-1">
                      <span className="text-[9px] font-bold text-slate-400 self-center mr-1">PRESETS:</span>
                      <button
                        type="button"
                        onClick={() => setSelectedLevels(['Pre-Primary', 'Primary'])}
                        className="text-[9px] bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 font-extrabold px-2 py-0.5 rounded border border-slate-200 transition-colors cursor-pointer"
                      >
                        Pre-Primary + Primary
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLevels(['Primary', 'Secondary'])}
                        className="text-[9px] bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 font-extrabold px-2 py-0.5 rounded border border-slate-200 transition-colors cursor-pointer"
                      >
                        Primary + Secondary
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLevels(['Pre-Primary', 'Primary', 'Secondary'])}
                        className="text-[9px] bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold px-2 py-0.5 rounded border border-blue-200 transition-colors cursor-pointer"
                      >
                        All Wings
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-xs text-slate-400 mb-3">Multi-select applicable wings to link with your teaching availability loadout.</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { name: 'Pre-Primary', label: 'Pre-Primary Wing', desc: 'Pre-Nursery, Nursery, LKG, UKG', color: 'border-amber-200 hover:border-amber-400' },
                      { name: 'Primary', label: 'Primary Wing', desc: 'Class 1 to Class 8', color: 'border-blue-200 hover:border-blue-400' },
                      { name: 'Secondary', label: 'Secondary Wing', desc: 'Class 9 to Class 12', color: 'border-emerald-200 hover:border-emerald-400' }
                    ].map(opt => {
                      const active = selectedLevels.includes(opt.name as Section);
                      return (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => handleToggleLevel(opt.name as Section)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer h-full flex flex-col justify-between ${
                            active
                              ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500 shadow-xs'
                              : 'bg-slate-50 hover:bg-white border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-center mb-1 gap-1">
                              <span className="font-extrabold text-xs sm:text-sm text-slate-800 tracking-tight leading-tight">{opt.label}</span>
                              <div className={`w-4.5 h-4.5 shrink-0 rounded-full border flex items-center justify-center text-[10px] ${
                                active ? 'bg-blue-600 border-blue-600 text-white font-black' : 'border-slate-300 bg-white'
                              }`}>
                                {active && '✓'}
                              </div>
                            </div>
                            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wide mt-1.5">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-2">School Sessions / Shift Availability</label>
                  <p className="text-xs text-slate-400 mb-3">Choose Session 1 and/or Session 2 representing your working hours, with timings matching configurations updated by the school admin.</p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(() => {
                      const activeSessionsList = sessions && sessions.length > 0 ? sessions : INITIAL_SESSIONS;
                      return activeSessionsList.slice(0, 2).map((s, index) => {
                        const active = selectedSessions.includes(s.id);
                        const displayIndexName = index === 0 ? 'Session 1' : 'Session 2';
                        
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              if (active) {
                                if (selectedSessions.length > 1) {
                                  setSelectedSessions(selectedSessions.filter(id => id !== s.id));
                                }
                              } else {
                                setSelectedSessions([...selectedSessions, s.id]);
                              }
                            }}
                            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between h-full ${
                              active
                                ? 'bg-indigo-50/50 border-indigo-500 ring-1 ring-indigo-500'
                                : 'bg-slate-50 hover:bg-white border-slate-200'
                            }`}
                          >
                            <div className="w-full">
                              <div className="flex justify-between items-center mb-2">
                                <span className="font-extrabold text-sm text-indigo-950 flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-indigo-500" />
                                  {displayIndexName} <span className="text-[10px] text-slate-400 font-medium font-mono">({s.name})</span>
                                </span>
                                <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center text-[10px] ${
                                  active ? 'bg-indigo-600 border-indigo-600 text-white font-black' : 'border-slate-300 bg-white'
                                }`}>
                                  {active && '✓'}
                                </div>
                              </div>
                              
                              <div className="bg-white/80 rounded-xl p-2.5 border border-slate-100 space-y-1 mt-1 text-left">
                                <div className="flex justify-between text-[11px] font-bold text-slate-500">
                                  <span>Shift Timings:</span>
                                  <span className="text-slate-900 font-mono">{s.startTime} - {s.endTime}</span>
                                </div>
                                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                                  <span>Periods count:</span>
                                  <span>{s.numberOfPeriods} Periods per day</span>
                                </div>
                                <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                                  <span>Period duration:</span>
                                  <span>{s.periodDuration} mins each</span>
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: EXPERTISE */}
            {step === 'expertise' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Primary Subject Expertise</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mathematics"
                      value={primarySubject}
                      onChange={e => setPrimarySubject(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm border border-slate-200 bg-slate-50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Secondary/Optional Subject</label>
                    <input
                      type="text"
                      placeholder="e.g. Physics (Optional)"
                      value={secondarySubject}
                      onChange={e => setSecondarySubject(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm border border-slate-200 bg-slate-50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-6">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[10px] uppercase font-black tracking-wider text-slate-600">Assigned Class Periods Per Day</label>
                      <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">{periodsPerDay} Periods</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mb-2">Total class periods currently assigned to you on a regular day.</p>
                    <input
                      type="range"
                      min="1"
                      max="8"
                      value={periodsPerDay}
                      onChange={e => setPeriodsPerDay(parseInt(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                    <div className="flex justify-between text-[9px] text-slate-400 font-bold px-1 mt-1">
                      <span>1 MIN</span>
                      <span>3</span>
                      <span>5</span>
                      <span>7</span>
                      <span>8 MAX</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200/60">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[10px] uppercase font-black tracking-wider text-slate-600">Max Substitute periods daily (Substitute capacity)</label>
                      <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">{maxDailyCapacity} Periods</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mb-2">Maximum cap of total proxy periods you can safely cover daily (system cap = 6 total periods).</p>
                    <input
                      type="range"
                      min="1"
                      max="8"
                      value={maxDailyCapacity}
                      onChange={e => setMaxDailyCapacity(parseInt(e.target.value))}
                      className="w-full accent-emerald-600"
                    />
                    <div className="flex justify-between text-[9px] text-slate-400 font-bold px-1 mt-1">
                      <span>1 MIN</span>
                      <span>3</span>
                      <span>6</span>
                      <span>7</span>
                      <span>8 MAX</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: AVAILABILITY */}
            {step === 'availability' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center flex-wrap gap-2 mb-2">
                  <div className="flex gap-4 text-xs font-bold text-slate-500">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-100 border border-emerald-300 inline-block"></span> Free ({stats.free})</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-blue-100 border border-blue-300 inline-block"></span> Class ({stats.assigned})</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-100 border border-amber-300 inline-block"></span> Admin ({stats.admin})</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleQuickPreFill}
                    className="px-3 py-1 bg-slate-900 text-white rounded-lg hover:bg-slate-800 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-3xs"
                  >
                    ⚡ Fast Pre-Fill Grid (Recommended)
                  </button>
                </div>

                {/* Timetable Interactive Grid */}
                <div className="w-full overflow-x-auto border border-slate-200 rounded-2xl bg-white select-none shadow-inner">
                  <table className="w-full text-center border-collapse min-w-[850px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
                        <th className="py-2 px-3 text-left sticky left-0 bg-slate-50 border-r border-slate-200 z-10 w-24">Day</th>
                        {periods.map(p => (
                          <th key={p} className="py-2 px-1 border-r border-slate-100">P{p}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                      {days.map(day => (
                        <tr key={day} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 text-left font-bold text-slate-700 bg-slate-50/50 sticky left-0 border-r border-slate-200 z-10">
                            {day.substring(0, 3)}
                          </td>
                          {periods.map(p => {
                            const key = `${day}-${p}`;
                            const cell = grid[key];
                            
                            let bgClass = 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/75';
                            if (cell.status === 'Assigned Class') {
                              bgClass = 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100/75';
                            } else if (cell.status === 'Administrative Duty') {
                              bgClass = 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100/75';
                            }

                            return (
                              <td key={p} className="p-1 border-r border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCellEditor(day, p)}
                                  className={`w-full py-1.5 px-1 text-[10px] font-bold rounded-lg border transition-all text-center flex flex-col justify-center items-center h-12 leading-tight cursor-pointer ${bgClass}`}
                                >
                                  {cell.status === 'Free Period' ? (
                                    <span className="text-[9px] font-black tracking-wider uppercase opacity-80">Free</span>
                                  ) : cell.status === 'Administrative Duty' ? (
                                    <span className="text-[8px] font-black tracking-wider uppercase leading-none text-amber-800">Admin</span>
                                  ) : (
                                    <div className="w-full overflow-hidden">
                                      <p className="font-extrabold text-blue-900 leading-none">{cell.className}</p>
                                      <p className="text-[8px] opacity-75 font-medium truncate w-full mt-0.5">{cell.subject}</p>
                                    </div>
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mt-1.5">
                  <p className="text-[10px] text-slate-400 font-bold uppercase leading-tight flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-blue-500 shrink-0" /> Click any period slot box to assign class timetables. Empty slots remain available for proxy assignments!
                  </p>
                  <span className="text-[9px] bg-slate-100 text-slate-600 font-extrabold uppercase px-2.5 py-1 rounded-full border border-slate-200/60 tracking-wider flex items-center gap-1 shrink-0 animate-pulse">
                    ← Swipe / Scroll Horizontally →
                  </span>
                </div>
              </div>
            )}

            {/* STEP 4: REVIEW */}
            {step === 'review' && (
              <div className="space-y-6">
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex gap-3 text-emerald-800">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider">Onboarding Profile Completed Successfully!</h3>
                    <p className="text-[11px] font-medium leading-normal mt-0.5">Your timetable data structure matches structural multi-tenant validation criteria and will expose active read permission settings for the smart Substitute Proxy Allocation engine.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="border border-slate-200 p-4 rounded-2xl space-y-2.5 bg-slate-50/30">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">Administrative Profile</p>
                    <div className="space-y-2 text-xs font-bold text-slate-600">
                      <div className="flex justify-between items-center">
                        <span>Staff Code ID:</span>
                        <span className="font-mono text-slate-900 font-black">{skeletonTeacher.id}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Education Wing:</span>
                        <span className="text-slate-900 text-right">{selectedLevels.join(' & ')}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Teaching Department:</span>
                        <span className="text-slate-900">{department}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>Active Academic Session:</span>
                        <span className="text-slate-900">{academicSession}</span>
                      </div>
                      
                      <div className="border-t border-slate-100/60 pt-2 mt-2">
                        <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">Assigned Sessions:</span>
                        <div className="space-y-1 font-mono text-[11px] text-slate-800">
                          {(() => {
                            const activeSessionsList = sessions && sessions.length > 0 ? sessions : INITIAL_SESSIONS;
                            return selectedSessions.map(id => {
                              const s = activeSessionsList.find(x => x.id === id);
                              return s ? (
                                <div key={id} className="flex justify-between bg-white px-2 py-1 rounded border border-slate-150 text-[10px]">
                                  <span className="font-bold text-slate-600">{s.name}:</span>
                                  <span className="font-extrabold text-blue-700">{s.startTime} - {s.endTime}</span>
                                </div>
                              ) : <div key={id}>{id}</div>;
                            });
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 p-4 rounded-2xl space-y-2.5 bg-slate-50/30">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">Subjects & Workloads</p>
                    <div className="grid grid-cols-2 text-xs gap-y-1.5 font-bold text-slate-600">
                      <span>Primary Subject:</span>
                      <span className="text-slate-900">{primarySubject}</span>
                      <span>Secondary Subject:</span>
                      <span className="text-slate-900">{secondarySubject || 'None'}</span>
                      <span>Periods / Day:</span>
                      <span className="text-slate-900">{periodsPerDay} Periods</span>
                      <span>Daily proxy Cap:</span>
                      <span className="text-slate-900">{maxDailyCapacity} Max Daily</span>
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 p-4 rounded-2xl space-y-2.5 bg-slate-50/30 text-xs">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">Timetable Loadout Analysis</p>
                  <div className="flex justify-around items-center py-2 text-center font-bold">
                    <div>
                      <p className="text-sm text-blue-600 font-extrabold">{stats.assigned}</p>
                      <p className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">Teaching Periods</p>
                    </div>
                    <div className="h-8 w-px bg-slate-200"></div>
                    <div>
                      <p className="text-sm text-amber-600 font-extrabold">{stats.admin}</p>
                      <p className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">Admin Duties</p>
                    </div>
                    <div className="h-8 w-px bg-slate-200"></div>
                    <div>
                      <p className="text-sm text-emerald-600 font-extrabold">{stats.free}</p>
                      <p className="text-[9px] text-slate-400 uppercase tracking-widest mt-0.5">Substitute Slots</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="flex justify-between items-center pt-6 border-t border-slate-100 mt-6">
            {step !== 'details' ? (
              <button
                type="button"
                onClick={handleBack}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div></div>
            )}

            {step !== 'review' ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-3xs"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCompleteOnboarding}
                disabled={saving}
                className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
              >
                {saving ? 'Saving Profile...' : 'Save Profile & Launch Portal'}
                <Check className="w-4 h-4 text-emerald-400 stroke-[3]" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Grid Cell Editor Overlay Modal */}
      {editingCellKey && (() => {
        const [dayName, periodNum] = editingCellKey.split('-');
        return (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 space-y-5">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase">Set Activity for {dayName}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Slot Period {periodNum}</p>
                </div>
                <button
                  onClick={() => setEditingCellKey(null)}
                  className="w-7 h-7 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block">Activity Status Option</label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { status: 'Free Period' as const, label: 'Free Period', desc: 'Available for substitute proxy assignments', color: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
                    { status: 'Assigned Class' as const, label: 'Assigned Class', desc: 'Teaching scheduled grade curriculum', color: 'bg-blue-50 border-blue-200 text-blue-800' },
                    { status: 'Administrative Duty' as const, label: 'Administrative Duty', desc: 'Office planning or exam hall supervision', color: 'bg-amber-50 border-amber-200 text-amber-800' }
                  ].map(opt => {
                    const active = cellStatus === opt.status;
                    return (
                      <button
                        key={opt.status}
                        type="button"
                        onClick={() => setCellStatus(opt.status)}
                        className={`p-3 text-left border rounded-xl transition-all cursor-pointer flex justify-between items-center ${
                          active 
                            ? `${opt.color} ring-1 ring-slate-800/20 shadow-3xs` 
                            : 'bg-slate-50 hover:bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-black">{opt.label}</p>
                          <p className="text-[9px] opacity-75 font-medium leading-normal mt-0.5">{opt.desc}</p>
                        </div>
                        <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] shrink-0 ml-2 ${
                          active ? 'bg-slate-900 border-slate-900 text-white font-black' : 'border-slate-300'
                        }`}>
                          {active && '✓'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {cellStatus === 'Assigned Class' && (
                <div className="space-y-3 p-3 bg-blue-50/40 border border-blue-100/50 rounded-2xl animate-in slide-in-from-top-2 duration-200">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1">Teaching Class (e.g. 7A, LKG)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 7A"
                      value={cellClassName}
                      onChange={e => setCellClassName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 bg-white rounded-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1">Subject Taught</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mathematics"
                      value={cellSubject}
                      onChange={e => setCellSubject(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 bg-white rounded-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveCellEditor}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md cursor-pointer"
              >
                Save Cell Configuration
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
