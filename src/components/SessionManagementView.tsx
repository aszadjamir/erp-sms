import React, { useState } from 'react';
import { Session, Section, Teacher, SessionAttendance, TeacherStatus } from '../types';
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
  BookOpen,
  UserCheck
} from 'lucide-react';

interface SessionManagementViewProps {
  sessions: Session[];
  onUpdateSessions: (sessions: Session[]) => void;
  teachers: Teacher[];
  onUpdateTeacher: (teacher: Teacher) => void;
  sessionAttendance: SessionAttendance[];
  onUpdateAttendance: (attendance: SessionAttendance[]) => void;
  dateString: string;
}

export default function SessionManagementView({
  sessions,
  onUpdateSessions,
  teachers,
  onUpdateTeacher,
  sessionAttendance,
  onUpdateAttendance,
  dateString
}: SessionManagementViewProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  
  // Form States
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('08:00 AM');
  const [endTime, setEndTime] = useState('02:00 PM');
  const [sections, setSections] = useState<Section[]>(['Primary']);
  const [numberOfPeriods, setNumberOfPeriods] = useState(6);
  const [periodDuration, setPeriodDuration] = useState(45);
  const [breakDuration, setBreakDuration] = useState(20);
  const [maxProxyLimit, setMaxProxyLimit] = useState(2);
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  // Attendance filter
  const [attendanceSessionId, setAttendanceSessionId] = useState<string>(sessions[0]?.id || 'SES001');

  // Feedback Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-generate Timing Slots based on parameters
  const generateDefaultTimings = (
    start: string, 
    numPeriods: number, 
    pDuration: number, 
    bDuration: number
  ) => {
    const slots: any[] = [];
    let currentMin = parseTimeToMinutes(start);

    // Assembly Time
    slots.push({
      type: 'Assembly',
      label: 'Morning Assembly',
      startTime: formatMinutesToTime(currentMin),
      endTime: formatMinutesToTime(currentMin + 15)
    });
    currentMin += 15;

    for (let i = 1; i <= numPeriods; i++) {
      slots.push({
        type: 'Period',
        label: `Period ${i}`,
        periodNumber: i,
        startTime: formatMinutesToTime(currentMin),
        endTime: formatMinutesToTime(currentMin + pDuration)
      });
      currentMin += pDuration;

      // Add lunch break after half periods
      if (i === Math.floor(numPeriods / 2)) {
        slots.push({
          type: 'Lunch',
          label: 'Lunch Break',
          startTime: formatMinutesToTime(currentMin),
          endTime: formatMinutesToTime(currentMin + bDuration)
        });
        currentMin += bDuration;
      } else if (i === Math.floor(numPeriods / 2) + 2 && numPeriods > 6) {
        slots.push({
          type: 'Tea Break',
          label: 'Tea Break',
          startTime: formatMinutesToTime(currentMin),
          endTime: formatMinutesToTime(currentMin + 10)
        });
        currentMin += 10;
      }
    }

    return slots;
  };

  const parseTimeToMinutes = (timeStr: string) => {
    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return 480; // Default 8:00 AM
    let hours = parseInt(match[1]);
    const minutes = parseInt(match[2]);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  const formatMinutesToTime = (totalMin: number) => {
    let hours = Math.floor(totalMin / 60) % 24;
    const minutes = totalMin % 60;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
    const padMin = minutes.toString().padStart(2, '0');
    return `${hours}:${padMin} ${ampm}`;
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Session name is required');
      return;
    }

    const newId = `SES${Math.floor(100 + Math.random() * 900)}`;
    const timings = generateDefaultTimings(startTime, numberOfPeriods, periodDuration, breakDuration);

    const newSession: Session = {
      id: newId,
      name,
      startTime,
      endTime,
      sections,
      numberOfPeriods,
      periodDuration,
      breakDuration,
      maxProxyLimit,
      status,
      timings
    };

    onUpdateSessions([...sessions, newSession]);
    setSuccessMsg(`Session "${name}" created successfully with ${numberOfPeriods} slots.`);
    resetForm();
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const resetForm = () => {
    setName('');
    setStartTime('08:00 AM');
    setEndTime('02:00 PM');
    setSections(['Primary']);
    setNumberOfPeriods(6);
    setPeriodDuration(45);
    setBreakDuration(20);
    setMaxProxyLimit(2);
    setStatus('Active');
    setIsAdding(false);
    setEditingSessionId(null);
  };

  const handleDeleteSession = (id: string, name: string) => {
    // Check if any teacher's timetable uses this session
    const isLinked = teachers.some(t => t.timetable?.some(e => e.sessionId === id));
    if (isLinked) {
      setErrorMsg(`Cannot delete "${name}". There are active classes/timetables linked to this session.`);
      setTimeout(() => setErrorMsg(''), 5000);
      return;
    }

    if (window.confirm(`Are you sure you want to delete session "${name}"?`)) {
      onUpdateSessions(sessions.filter(s => s.id !== id));
      setSuccessMsg(`Deleted session "${name}" successfully.`);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  const handleToggleStatus = (id: string) => {
    const updated = sessions.map(s => {
      if (s.id === id) {
        const nextStatus = s.status === 'Active' ? 'Inactive' : 'Active';
        return { ...s, status: nextStatus as any };
      }
      return s;
    });
    onUpdateSessions(updated);
  };

  const handleSaveTimingEdit = (sessionId: string, slotIndex: number, fields: any) => {
    const updated = sessions.map(s => {
      if (s.id === sessionId) {
        const updatedTimings = [...s.timings];
        updatedTimings[slotIndex] = { ...updatedTimings[slotIndex], ...fields };
        
        // Recalculate session overall bounds
        const first = updatedTimings[0]?.startTime || s.startTime;
        const last = updatedTimings[updatedTimings.length - 1]?.endTime || s.endTime;
        return { 
          ...s, 
          timings: updatedTimings,
          startTime: first,
          endTime: last
        };
      }
      return s;
    });
    onUpdateSessions(updated);
  };

  const handleAddTimingSlot = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return;

    const lastSlot = session.timings[session.timings.length - 1];
    let nextStart = lastSlot ? lastSlot.endTime : '08:00 AM';
    let startMin = parseTimeToMinutes(nextStart);
    let nextEnd = formatMinutesToTime(startMin + 40);

    const newSlot = {
      type: 'Period' as const,
      label: `Extra Period`,
      startTime: nextStart,
      endTime: nextEnd
    };

    const updated = sessions.map(s => {
      if (s.id === sessionId) {
        return {
          ...s,
          timings: [...s.timings, newSlot],
          numberOfPeriods: s.numberOfPeriods + 1
        };
      }
      return s;
    });
    onUpdateSessions(updated);
  };

  const handleRemoveTimingSlot = (sessionId: string, index: number) => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return;

    const updated = sessions.map(s => {
      if (s.id === sessionId) {
        const filtered = s.timings.filter((_, idx) => idx !== index);
        const periodsCount = filtered.filter(f => f.type === 'Period').length;
        return {
          ...s,
          timings: filtered,
          numberOfPeriods: periodsCount
        };
      }
      return s;
    });
    onUpdateSessions(updated);
  };

  // Section Selector helper
  const handleToggleSection = (sec: Section) => {
    if (sections.includes(sec)) {
      setSections(sections.filter(s => s !== sec));
    } else {
      setSections([...sections, sec]);
    }
  };

  // Attendance handlers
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

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            Dynamic Session & School Timings
          </h2>
          <p className="text-xs text-slate-500">Configure unlimited custom academic sessions, breaks, prayer timings, and view separate attendance lists.</p>
        </div>
        <button
          id="btn-add-session-toggle"
          onClick={() => {
            resetForm();
            setIsAdding(!isAdding);
          }}
          className="flex items-center gap-1.5 text-xs text-white bg-blue-600 hover:bg-blue-700 font-bold py-2.5 px-4 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
        >
          {isAdding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {isAdding ? 'Close Creator' : 'Create Custom Session'}
        </button>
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

      {/* Creator Form */}
      {isAdding && (
        <form onSubmit={handleCreateSession} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <Clock className="w-4.5 h-4.5 text-indigo-500" />
            <h3 className="font-bold text-slate-800 text-sm">Configure New Session Timetable Structure</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Session Name */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Session Name</label>
              <input
                type="text"
                placeholder="e.g. Afternoon Session, Saturday Half-Day"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                required
              />
            </div>

            {/* Start Time */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Approx Start Time</label>
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="08:00 AM"
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* End Time */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Approx End Time</label>
              <input
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="02:00 PM"
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* Number of Periods */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Number of Periods</label>
              <input
                type="number"
                min={1}
                max={12}
                value={numberOfPeriods}
                onChange={(e) => setNumberOfPeriods(parseInt(e.target.value) || 6)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* Period Duration */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Period Duration (minutes)</label>
              <input
                type="number"
                min={10}
                max={120}
                value={periodDuration}
                onChange={(e) => setPeriodDuration(parseInt(e.target.value) || 40)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* Break Duration */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Break Duration (minutes)</label>
              <input
                type="number"
                min={5}
                max={60}
                value={breakDuration}
                onChange={(e) => setBreakDuration(parseInt(e.target.value) || 15)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* Max Proxy Limit */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Max Proxies Per Teacher</label>
              <input
                type="number"
                min={1}
                max={5}
                value={maxProxyLimit}
                onChange={(e) => setMaxProxyLimit(parseInt(e.target.value) || 2)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            {/* School Section Mapping */}
            <div className="col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide block">Map School Section(s)</label>
              <div className="flex gap-2.5 pt-1">
                {(['Pre-Primary', 'Primary', 'Secondary'] as Section[]).map((sec) => {
                  const isSelected = sections.includes(sec);
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleToggleSection(sec)}
                      className={`py-2 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold' 
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      {sec}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              Generate Session Timetable
            </button>
          </div>
        </form>
      )}

      {/* Grid of Sessions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {sessions.map((session) => (
          <div key={session.id} className={`bg-white rounded-2xl border ${session.status === 'Active' ? 'border-slate-200' : 'border-slate-200 bg-slate-50/50 opacity-75'} p-5 shadow-xs space-y-4 flex flex-col justify-between`}>
            
            {/* Session Card Header */}
            <div>
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-800 text-sm">{session.name}</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
                      {session.id}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-400 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{session.startTime} – {session.endTime}</span>
                    <span className="text-slate-300">•</span>
                    <span>{session.numberOfPeriods} Periods ({session.periodDuration}m)</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Toggle Active/Inactive */}
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(session.id)}
                    title={`Make session ${session.status === 'Active' ? 'Inactive' : 'Active'}`}
                    className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    {session.status === 'Active' ? (
                      <ToggleRight className="w-6 h-6 text-emerald-500" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-slate-400" />
                    )}
                  </button>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleDeleteSession(session.id, session.name)}
                    className="text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                    title="Delete Session"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Assigned Sections */}
              <div className="py-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mr-1.5">MAPPED SECTIONS:</span>
                {session.sections.length === 0 ? (
                  <span className="text-[10px] font-medium text-slate-400 italic">No sections mapped. Teachers cannot auto-resolve.</span>
                ) : (
                  session.sections.map((sec) => (
                    <span key={sec} className="text-[10px] font-bold text-blue-800 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-lg">
                      {sec}
                    </span>
                  ))
                )}
              </div>

              {/* Timing Slots list */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                  <span>Timing Schedule Slots</span>
                  <button
                    type="button"
                    onClick={() => handleAddTimingSlot(session.id)}
                    className="text-[10px] text-indigo-600 hover:underline cursor-pointer lowercase"
                  >
                    + Add Slot
                  </button>
                </div>
                
                <div className="max-h-[220px] overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl bg-slate-50/50 p-2.5 space-y-1">
                  {session.timings?.map((slot, index) => {
                    const isPeriod = slot.type === 'Period';
                    return (
                      <div key={index} className="flex items-center justify-between gap-3 text-[11px] py-1">
                        <div className="flex items-center gap-2">
                          <select
                            value={slot.type}
                            onChange={(e) => handleSaveTimingEdit(session.id, index, { type: e.target.value })}
                            className="bg-white border-0 text-[10px] font-bold text-slate-700 py-0.5 rounded-md focus:ring-0 cursor-pointer"
                          >
                            <option value="Period">Period</option>
                            <option value="Assembly">Assembly</option>
                            <option value="Break">Break</option>
                            <option value="Lunch">Lunch</option>
                            <option value="Tea Break">Tea Break</option>
                            <option value="Prayer">Prayer</option>
                          </select>

                          <input
                            type="text"
                            value={slot.label}
                            onChange={(e) => handleSaveTimingEdit(session.id, index, { label: e.target.value })}
                            className="bg-transparent border-0 text-[11px] font-semibold text-slate-800 focus:bg-white focus:ring-0 focus:outline-none p-0.5 rounded w-24"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                          <input
                            type="text"
                            value={slot.startTime}
                            onChange={(e) => handleSaveTimingEdit(session.id, index, { startTime: e.target.value })}
                            className="bg-transparent border-0 text-[11px] text-right focus:bg-white focus:ring-0 focus:outline-none p-0.5 rounded w-16"
                          />
                          <span>–</span>
                          <input
                            type="text"
                            value={slot.endTime}
                            onChange={(e) => handleSaveTimingEdit(session.id, index, { endTime: e.target.value })}
                            className="bg-transparent border-0 text-[11px] text-left focus:bg-white focus:ring-0 focus:outline-none p-0.5 rounded w-16"
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveTimingSlot(session.id, index)}
                            className="text-slate-300 hover:text-red-500 p-0.5 rounded shrink-0 cursor-pointer ml-1"
                            title="Remove Slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Footer Summary / Link info */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-semibold mt-4">
              <span>Max proxies per teacher: <strong className="text-slate-600 font-bold">{session.maxProxyLimit}</strong></span>
              <span>
                Linked: <strong className="text-blue-600">
                  {teachers.filter(t => t.timetable?.some(e => e.sessionId === session.id)).length} teachers
                </strong>
              </span>
            </div>

          </div>
        ))}
      </div>

      {/* Session Wise Attendance Board */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <UserCheck className="w-4.5 h-4.5 text-emerald-600" />
              Session-wise Attendance List ({dateString})
            </h3>
            <p className="text-[11px] text-slate-400">A teacher can be present in one session but marked absent in another. Maintain them independently below.</p>
          </div>

          {/* Session Selector */}
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs border border-slate-200 w-fit shrink-0">
            {sessions.filter(s => s.status === 'Active').map((s) => (
              <button
                key={s.id}
                type="button"
                id={`session-att-btn-${s.id}`}
                onClick={() => setAttendanceSessionId(s.id)}
                className={`py-1.5 px-3 font-semibold rounded-lg transition-all cursor-pointer ${
                  attendanceSessionId === s.id
                    ? 'bg-white text-slate-800 shadow-xs'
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
              // Only teachers mapped/allowed in the selected session
              const allowedSessions = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
              return allowedSessions.includes(attendanceSessionId);
            })
            .map((t) => {
              const record = sessionAttendance.find(a => a.teacherId === t.id && a.sessionId === attendanceSessionId && a.date === dateString);
              const status = record ? record.status : 'Present';
              
              return (
                <div key={t.id} className="p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 flex items-center justify-between gap-2 hover:bg-slate-50 hover:border-slate-200 transition-colors">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-slate-800">{t.name}</h4>
                    <p className="text-[10px] text-slate-400 font-semibold">{t.id} • {t.department}</p>
                  </div>

                  <div className="flex bg-white p-1 rounded-lg border border-slate-200 text-[10px] shrink-0 font-bold">
                    {(['Present', 'Absent', 'On Leave'] as TeacherStatus[]).map((st) => {
                      const isSelected = status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          id={`mark-att-${t.id}-${st}`}
                          onClick={() => handleMarkAttendance(t.id, st)}
                          className={`px-2.5 py-1.5 rounded-md cursor-pointer transition-all ${
                            isSelected 
                              ? st === 'Present' ? 'bg-emerald-500 text-white shadow-xs' :
                                st === 'Absent' ? 'bg-rose-500 text-white shadow-xs' :
                                'bg-amber-500 text-white shadow-xs'
                              : 'text-slate-400 hover:text-slate-600'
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
