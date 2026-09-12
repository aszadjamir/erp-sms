import React, { useState } from 'react';
import {
  Teacher,
  ProxyAssignment,
  LeaveRequest,
  TimetableEntry
} from '../types';
import TeacherTimetableView from './TeacherTimetableView';
import { 
  Calendar, 
  Clock, 
  FileText, 
  User, 
  HelpCircle, 
  Award, 
  Check, 
  X, 
  Plus, 
  Megaphone,
  Download,
  ShieldCheck,
  TrendingUp,
  Sliders,
  UserCheck,
  Hourglass,
  BookOpen,
  School
} from 'lucide-react';

interface TeacherAppViewProps {
  teachers: Teacher[];
  proxies: ProxyAssignment[];
  leaves: LeaveRequest[];
  sessionOptions: any[];
schoolId: string;
onUpdateMyTimetable: (teacher: Teacher, updatedTimetable: TimetableEntry[]) => Promise<void>;
  onApplyLeave: (newLeave: LeaveRequest) => void;
  onUpdateProxyStatus: (proxyId: string, status: any) => void;
  onSendAdminNotification: (title: string, msg: string, channels: any[]) => void;
  dateString: string;
  loggedInTeacherId?: string;
  schoolName?: string;
}

export default function TeacherAppView({
  teachers,
  proxies,
  leaves,
  sessionOptions,
  schoolId,
  onApplyLeave,
  onUpdateProxyStatus,
  onSendAdminNotification,
  onUpdateMyTimetable,
  dateString,
  loggedInTeacherId,
  schoolName = "School Portal"
}: TeacherAppViewProps) {
  const [activeTeacherId, setActiveTeacherId] = useState<string>(loggedInTeacherId || teachers[0]?.id || '');
  const [activeTeacherView, setActiveTeacherView] = useState<
  'dashboard' | 'timetable'
>('dashboard');
  // Update activeTeacherId if loggedInTeacherId changes
  React.useEffect(() => {
    if (loggedInTeacherId) {
      setActiveTeacherId(loggedInTeacherId);
    }
  }, [loggedInTeacherId]);
  
  // Apply Leave local fields
  const [leaveType, setLeaveType] = useState<'Casual' | 'Sick' | 'Maternity' | 'Emergency'>('Casual');
  const [startDate, setStartDate] = useState(dateString);
  const [endDate, setEndDate] = useState(dateString);

  React.useEffect(() => {
    setStartDate(dateString);
    setEndDate(dateString);
  }, [dateString]);
  const [reason, setReason] = useState('');

  const currentTeacher = teachers.find(t => t.id === activeTeacherId);

  // My proxies received/assigned
  const myProxyDuties = proxies.filter(
    p => p.date === dateString && p.proxyTeacherId === activeTeacherId
  );

  // My pending/approved leaves
  const myLeaves = leaves.filter(l => l.teacherId === activeTeacherId);

  const handleApplyLeaveLocal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTeacher) return;

    if (currentTeacher.leaveBalance <= 0) {
      alert('Error: You have 0 days of leave balance available.');
      return;
    }

    const newRequest: LeaveRequest = {
      id: `LV${Date.now()}`,
      teacherId: currentTeacher.id,
      teacherName: currentTeacher.name,
      startDate,
      endDate,
      reason,
      type: leaveType,
      status: 'Pending HOD',
      appliedAt: new Date().toLocaleDateString('en-US', { hour12: true }) + ' ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    };

    onApplyLeave(newRequest);
    setReason('');
    alert('Leave request submitted to HOD successfully. Track progress below.');
  };

  const handleAcceptProxy = (proxy: ProxyAssignment) => {
    onUpdateProxyStatus(proxy.id, 'Accepted');
    
    // Notify admin
    onSendAdminNotification(
      'Proxy Accepted',
      `${currentTeacher?.name} has ACCEPTED the proxy duty for Class ${proxy.className}, Period ${proxy.period}.`,
      ['App']
    );
    alert('You have accepted the proxy duty. This class cover is confirmed.');
  };

  const handleRejectProxy = (proxy: ProxyAssignment) => {
    onUpdateProxyStatus(proxy.id, 'Rejected');
    
    // Notify admin
    onSendAdminNotification(
      '🚨 Proxy Rejected!',
      `${currentTeacher?.name} has REJECTED the proxy duty for Class ${proxy.className}, Period ${proxy.period} (${proxy.subject})! Immediate reassignment required.`,
      ['App', 'Email']
    );
    alert('You have rejected the proxy assignment. The administrative head has been notified of the scheduling conflict.');
  };

  // Mock download syllabus/reports
  const handleDownloadReport = () => {
    alert(`Success: Downloaded personal attendance and proxy summary statement for Employee ID: ${activeTeacherId}.`);
  };

  return (
    <div className="space-y-6">
      {/* School Name Top Brand Header */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-md border border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-indigo-300 shrink-0">
            <School className="w-5.5 h-5.5" />
          </div>
          <div>
            <h2 className="text-base font-black tracking-tight">{schoolName}</h2>
            <p className="text-[10px] text-indigo-300/80 font-black uppercase tracking-wider">Teacher Enterprise Console</p>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-slate-300 bg-black/30 border border-white/5 rounded-xl px-3 py-1.5 self-start sm:self-auto">
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          <span>{dateString}</span>
        </div>
      </div>

      {/* Profile Header Bar */}
      {!loggedInTeacherId ? (
        <div className="bg-indigo-900 text-indigo-100 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm border border-indigo-950">
          <div className="flex items-center space-x-3">
            <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <h3 className="font-bold text-sm text-white">Teacher App Portal Simulator</h3>
              <p className="text-[11px] text-indigo-200">Switch perspectives to test individual teacher alerts, accept/reject workflows, and leave trackers.</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-xs font-bold text-indigo-300">Active Teacher Profile:</label>
            <select
              id="app-teacher-switch"
              value={activeTeacherId}
              onChange={(e) => setActiveTeacherId(e.target.value)}
              className="text-xs font-bold bg-indigo-950/80 border border-indigo-800 text-white rounded-lg py-1.5 px-3 focus:outline-none"
            >
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.id})</option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 text-slate-100 p-4 rounded-2xl flex items-center justify-between shadow-sm border border-slate-850">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center font-bold text-sm border border-blue-500/10">
              {currentTeacher?.name.substring(0, 2).toUpperCase() || 'TR'}
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Logged In: {currentTeacher?.name || 'Teacher'}</h3>
              <p className="text-[11px] text-slate-400">Employee ID: <span className="font-mono font-bold text-blue-400">{activeTeacherId}</span> • Department: {currentTeacher?.department}</p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
            Active Teacher Session
          </span>
        </div>
      )}

      {currentTeacher ? (
        <div className="space-y-6">
          {/* Teacher Portal Navigation */}
<div className="bg-white border border-slate-200 rounded-2xl p-2 shadow-sm flex flex-wrap gap-2">
  <button
    type="button"
    onClick={() => setActiveTeacherView('dashboard')}
    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
      activeTeacherView === 'dashboard'
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
    }`}
  >
    Dashboard
  </button>

  <button
    type="button"
    onClick={() => setActiveTeacherView('timetable')}
    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
      activeTeacherView === 'timetable'
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
    }`}
  >
    <Calendar className="w-4 h-4" />
    My Timetable
  </button>
</div>
{activeTeacherView === 'dashboard' && (
  <>
          {/* Summary Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Today's Attendance */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between transition-all hover:shadow-md">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Today's Attendance</span>
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${
                    currentTeacher.status === 'Present' ? 'bg-emerald-500 animate-pulse' :
                    currentTeacher.status === 'Absent' ? 'bg-rose-500' :
                    'bg-amber-500'
                  }`} />
                  <span className="text-xl font-bold text-slate-800">{currentTeacher.status}</span>
                </div>
                <span className="text-[11px] text-slate-500 block">Overall Rate: <strong className="text-emerald-600 font-semibold">{currentTeacher.attendanceRate}%</strong></span>
              </div>
              <div className={`p-3 rounded-xl shrink-0 ${
                currentTeacher.status === 'Present' ? 'bg-emerald-50 text-emerald-600' :
                currentTeacher.status === 'Absent' ? 'bg-rose-50 text-rose-600' :
                'bg-amber-50 text-amber-600'
              }`}>
                <UserCheck className="w-5 h-5" />
              </div>
            </div>

            {/* Pending Proxy Requests */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between transition-all hover:shadow-md">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Proxy Duties</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-bold text-slate-800">
                    {proxies.filter(p => p.proxyTeacherId === activeTeacherId && p.status === 'Assigned').length}
                  </span>
                  <span className="text-xs text-slate-400">requests</span>
                </div>
                <span className="text-[11px] text-slate-500 block">
                  {proxies.filter(p => p.proxyTeacherId === activeTeacherId && p.status === 'Assigned' && p.date === dateString).length > 0 
                    ? <span className="text-amber-600 font-medium font-semibold">Action required today!</span>
                    : <span className="text-slate-400 font-normal">No immediate duties pending</span>}
                </span>
              </div>
              <div className={`p-3 rounded-xl shrink-0 ${
                proxies.filter(p => p.proxyTeacherId === activeTeacherId && p.status === 'Assigned').length > 0
                  ? 'bg-amber-50 text-amber-600 animate-pulse'
                  : 'bg-slate-50 text-slate-400'
              }`}>
                <Hourglass className="w-5 h-5" />
              </div>
            </div>

            {/* Weekly Teaching Hours */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between transition-all hover:shadow-md">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Weekly Teaching Load</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-bold text-slate-800">
                    {currentTeacher.totalTeachingHours}
                  </span>
                  <span className="text-xs text-slate-400">periods ({currentTeacher.timetable.length} active slots)</span>
                </div>
                <span className="text-[11px] text-slate-500 block">Average: <strong className="text-slate-700 font-semibold">{currentTeacher.averageWeeklyHours} periods/week</strong></span>
              </div>
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Column 1: Teacher Profile, Leaves balance, apply leave */}
          <div className="space-y-6">
            {/* Profile summary card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full uppercase">
                    {currentTeacher.section} Section
                  </span>
                  <h3 className="font-bold text-gray-800 text-base mt-1">{currentTeacher.name}</h3>
                  <p className="text-xs text-gray-400">Employee ID: {currentTeacher.id}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-400 block font-semibold">Attendance</span>
                  <span className="text-sm font-bold text-emerald-600">{currentTeacher.attendanceRate}%</span>
                </div>
              </div>

              {/* Bento statistics */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-gray-50 border border-gray-100 rounded-lg p-2">
                  <span className="text-[9px] text-gray-400 block font-medium">Leave Bal</span>
                  <span className="text-sm font-bold text-gray-800">{currentTeacher.leaveBalance} d</span>
                </div>
                <div className="bg-gray-50 border border-gray-100 rounded-lg p-2">
                  <span className="text-[9px] text-gray-400 block font-medium">Covers Taken</span>
                  <span className="text-sm font-bold text-blue-600">+{currentTeacher.proxyCount}</span>
                </div>
                <div className="bg-gray-50 border border-gray-100 rounded-lg p-2">
                  <span className="text-[9px] text-gray-400 block font-medium">Late Entries</span>
                  <span className="text-sm font-bold text-red-500">{currentTeacher.lateArrivals}</span>
                </div>
              </div>

              <button
                id="download-teacher-report-btn"
                onClick={handleDownloadReport}
                className="w-full py-2 bg-gray-50 hover:bg-gray-100 border border-gray-100 text-[11px] font-bold text-gray-600 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download Attendance Report
              </button>
            </div>

            {/* Direct leave application form */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-gray-800 text-sm">Apply for Leave</h4>
              
              <form onSubmit={handleApplyLeaveLocal} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-0.5">Start Date</label>
                    <input
                      id="teacher-apply-start"
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-gray-100 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase mb-0.5">End Date</label>
                    <input
                      id="teacher-apply-end"
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-gray-100 rounded-lg focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-0.5">Category</label>
                  <select
                    id="teacher-apply-type"
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-gray-100 rounded-lg focus:outline-none"
                  >
                    <option value="Casual">Casual Leave</option>
                    <option value="Sick">Sick Leave</option>
                    <option value="Maternity">Maternity Leave</option>
                    <option value="Emergency">Emergency Leave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-0.5">Reason / Description</label>
                  <textarea
                    id="teacher-apply-reason"
                    required
                    rows={2}
                    placeholder="Briefly describe the reason for leaving..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full text-xs font-semibold px-2.5 py-1.5 bg-white border border-gray-100 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  id="teacher-submit-leave"
                  type="submit"
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition-colors"
                >
                  Submit Application
                </button>
              </form>
            </div>
          </div>

          {/* Column 2 & 3: Active duties, leave statuses, bulletin */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Live substitute proxy covers requests (Accept/Reject) */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
              <h4 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <Clock className="w-4.5 h-4.5 text-indigo-600" />
                My Assigned Substitute Covers Today ({myProxyDuties.length})
              </h4>

              <div className="space-y-3">
                {myProxyDuties.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-6 text-center border border-dashed border-gray-100 rounded-xl">
                    No substitute proxy duties assigned to you today.
                  </p>
                ) : (
                  myProxyDuties.map((proxy) => (
                    <div 
                      key={proxy.id} 
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                        proxy.status === 'Assigned' ? 'border-indigo-100 bg-indigo-50/10' : 'border-gray-100'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 bg-indigo-50 rounded-lg flex flex-col items-center justify-center font-bold text-indigo-800 shrink-0 border border-indigo-100 text-xs">
                          P-{proxy.period}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-800">Class {proxy.className} ({proxy.subject})</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm ${
                              proxy.status === 'Assigned' ? 'bg-indigo-100 text-indigo-800' :
                              proxy.status === 'Accepted' ? 'bg-emerald-100 text-emerald-800' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {proxy.status.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-[10px] text-gray-400 mt-0.5">Time: {proxy.time}</p>
                          <p className="text-[10px] text-gray-500 mt-1">Covering for absent colleague: <span className="font-semibold text-gray-700">{proxy.absentTeacherName}</span></p>
                        </div>
                      </div>

                      {/* Accept/Reject Trigger Toggles */}
                      {proxy.status === 'Assigned' && (
                        <div className="flex gap-2 self-start sm:self-auto">
                          <button
                            id={`accept-proxy-btn-${proxy.id}`}
                            onClick={() => handleAcceptProxy(proxy)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg flex items-center gap-1 transition-all"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Accept
                          </button>
                          <button
                            id={`reject-proxy-btn-${proxy.id}`}
                            onClick={() => handleRejectProxy(proxy)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[10px] rounded-lg flex items-center gap-1 transition-all border border-rose-100"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      )}

                      {proxy.status === 'Accepted' && (
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5 self-end shrink-0">
                          ✓ Confirmed. Reporting at {proxy.time.split(' - ')[0]}
                        </span>
                      )}

                      {proxy.status === 'Rejected' && (
                        <span className="text-[10px] text-rose-500 font-bold shrink-0">
                          ✗ Rejected Cover duty.
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Leave request tracking list */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
              <h4 className="font-bold text-gray-800 text-sm">My Leave Application Statuses</h4>
              
              <div className="space-y-2">
                {myLeaves.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-4">No leave applications submitted this term.</p>
                ) : (
                  myLeaves.map((l) => (
                    <div key={l.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-gray-700">{l.startDate} to {l.endDate} ({l.type})</span>
                        <p className="text-[10px] text-gray-400 mt-0.5">Applied on: {l.appliedAt} • Reason: {l.reason}</p>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 border rounded-full ${
                        l.status === 'Pending HOD' ? 'bg-orange-50 text-orange-700 border-orange-100' :
                        l.status === 'Pending Principal' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                        l.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        'bg-rose-50 text-rose-700 border-rose-100'
                      }`}>
                        {l.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Bulletin announcements */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
              <h4 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <Megaphone className="w-4.5 h-4.5 text-amber-500 shrink-0" />
                Staff Bulletin Board
              </h4>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-amber-50/40 border border-amber-100/40 rounded-xl space-y-1">
                  <span className="font-bold text-amber-800">1. Automated Proxies Protocol Active</span>
                  <p className="text-gray-600 leading-relaxed">
                    Substitute assignments are now handled by the ERP proxy algorithm. Please keep your push alerts active and accept assigned duties by 07:45 AM.
                  </p>
                </div>

                <div className="p-3.5 bg-indigo-50/40 border border-indigo-100/40 rounded-xl space-y-1">
                  <span className="font-bold text-indigo-800">2. Mid-Term Examination Scheduling</span>
                  <p className="text-gray-600 leading-relaxed">
                    Syllabuses must be mapped into the ERP by Friday. Invigilation timetables will be posted separately next week.
                  </p>
                </div>
              </div>
            </div>

                    </div>

        </div>

        </>
      )}
      {activeTeacherView === 'timetable' && currentTeacher && (
  <TeacherTimetableView
    currentUser={{
      uid: currentTeacher.id,
      email: currentTeacher.email || currentTeacher.id,
      schoolId: schoolId,
      teacherId: currentTeacher.id,
    }}
    teachers={teachers}
    sessionOptions={sessionOptions}
    onSaveTimetable={onUpdateMyTimetable}
  />
)}

      </div>
    ) : (
      <p className="text-gray-500">Please load teachers first.</p>
    )}

    </div>
  );
}
