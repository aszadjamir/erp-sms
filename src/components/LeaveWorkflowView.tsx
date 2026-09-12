import React, { useState, useEffect } from 'react';
import { Teacher, LeaveRequest, ProxyAssignment, SchedulingRule } from '../types';
import { runSmartProxyEngine } from '../utils/proxyEngine';
import { 
  Calendar, 
  Clock, 
  Check, 
  X, 
  FileText, 
  User, 
  ShieldAlert, 
  TrendingDown,
  Zap,
  CheckCircle2,
  Plus
} from 'lucide-react';

interface LeaveWorkflowViewProps {
  teachers: Teacher[];
  leaves: LeaveRequest[];
  onApproveLeave: (leaveId: string, approvedBy: string, autoProxies: ProxyAssignment[]) => void;
  onRejectLeave: (leaveId: string) => void;
  onApplyLeave: (newLeave: LeaveRequest) => void;
  onUpdateTeacher?: (teacherId: string, updates: Partial<Teacher>) => void;
  rules: SchedulingRule;
  proxies: ProxyAssignment[];
  dayOfWeek: string;
  dateString: string;
}

export default function LeaveWorkflowView({
  teachers,
  leaves,
  onApproveLeave,
  onRejectLeave,
  onApplyLeave,
  onUpdateTeacher,
  rules,
  proxies,
  dayOfWeek,
  dateString
}: LeaveWorkflowViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || '');
  const [leaveType, setLeaveType] = useState<'Casual' | 'Sick' | 'Maternity' | 'Emergency'>('Casual');
  const [startDate, setStartDate] = useState(dateString);
  const [endDate, setEndDate] = useState(dateString);
  const [reason, setReason] = useState('');

  const [simulationLog, setSimulationLog] = useState<string | null>(null);

  useEffect(() => {
    if (isFormOpen) {
      setSelectedTeacherId(teachers[0]?.id || '');
      setLeaveType('Casual');
      setStartDate(dateString);
      setEndDate(dateString);
      setReason('');
    }
  }, [isFormOpen, teachers, dateString]);

  // Submit leave application on behalf of
  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const t = teachers.find(teacher => teacher.id === selectedTeacherId);
    if (!t) return;

    if (t.leaveBalance <= 0) {
      alert('Error: This teacher has exhausted their leave balances.');
      return;
    }

    const newRequest: LeaveRequest = {
      id: `LV${Math.floor(100 + Math.random() * 900)}`,
      teacherId: t.id,
      teacherName: t.name,
      startDate,
      endDate,
      reason,
      type: leaveType,
      status: 'Pending HOD',
      appliedAt: new Date().toLocaleDateString('en-US', { hour12: true }) + ' ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    };

    onApplyLeave(newRequest);
    if (onUpdateTeacher) {
      onUpdateTeacher(t.id, { leaveBalance: t.leaveBalance - 1 });
    }
    setIsFormOpen(false);
    setReason('');
    alert(`Leave applied successfully on behalf of ${t.name}. Direct to workflow pipeline.`);
  };

  // Perform multi-tier approvals. If Principal approves, execute proxy auto-scheduling!
  const handleApprove = (leave: LeaveRequest, approverRole: 'HOD' | 'Principal') => {
    if (approverRole === 'HOD') {
      // Advance to next tier
      const updatedLeave = { ...leave, status: 'Pending Principal' as const };
      alert(`Leave request approved by HOD. Forwarded to Principal for final clearance.`);
      onApplyLeave(updatedLeave); // trigger update with existing id
    } else {
      // Principal approves: final state, execute proxy scheduling!
      
      // Calculate proxies
      const result = runSmartProxyEngine(
        [leave.teacherId],
        dayOfWeek as any,
        dateString,
        teachers,
        rules,
        proxies
      );

      onApproveLeave(leave.id, 'Principal', result.assignments);
      
      // Show automated scheduling logs
      const summary = `SUCCESS: Principal approved leave for ${leave.teacherName}. The Smart Proxy Engine executed automatically and scheduled ${result.assignments.length} substitute periods. ${result.unassigned.length} conflicts were logged.`;
      setSimulationLog(summary);
      
      setTimeout(() => {
        setSimulationLog(null);
      }, 7000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 id="leaves-title" className="text-2xl font-bold text-slate-900 tracking-tight">Teacher Absence & Leave Approval Workflow</h2>
          <p className="text-slate-500 text-sm mt-1">
            Monitor applied leaves through standard hierarchies (HOD → Principal), approve requests, and trigger automatic proxy covers.
          </p>
        </div>

        <button
          id="apply-leave-behalf-btn"
          onClick={() => setIsFormOpen(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-5 rounded-xl text-sm shadow-sm transition-all self-start md:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Apply on Behalf of Teacher
        </button>
      </div>

      {/* Real-time automated scheduling logging message banner */}
      {simulationLog && (
        <div id="simulation-banner" className="bg-blue-50 border border-blue-200 text-blue-800 p-4.5 rounded-2xl flex items-start gap-3.5 shadow-sm animate-bounce">
          <Zap className="w-6 h-6 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider block">Smart Substitute Allocation Triggered!</span>
            <p className="text-xs mt-1 leading-relaxed font-semibold">{simulationLog}</p>
          </div>
        </div>
      )}

      {/* Main Content List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-semibold text-slate-800 text-base border-b border-slate-150 pb-3">Active Leave Requests Pipeline</h3>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/50">
                <th className="py-3 px-4 font-semibold text-slate-500">TEACHER DETAILS</th>
                <th className="py-3 px-4 font-semibold text-slate-500">LEAVE TYPE</th>
                <th className="py-3 px-4 font-semibold text-slate-500">DATES</th>
                <th className="py-3 px-4 font-semibold text-slate-500">REASON</th>
                <th className="py-3 px-4 font-semibold text-slate-500">WORKFLOW STATUS</th>
                <th className="py-3 px-4 font-semibold text-slate-500 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 stroke-1 text-slate-300" />
                    <p className="text-sm font-semibold">No active leave requests in the queue.</p>
                  </td>
                </tr>
              ) : (
                leaves.map((leave) => {
                  let statusBadge = '';
                  let stepIndex = 0;
                  
                  if (leave.status === 'Pending HOD') {
                    statusBadge = 'bg-amber-50 text-amber-700 border-amber-150';
                    stepIndex = 1;
                  } else if (leave.status === 'Pending Principal') {
                    statusBadge = 'bg-sky-50 text-sky-700 border-sky-150';
                    stepIndex = 2;
                  } else if (leave.status === 'Approved') {
                    statusBadge = 'bg-blue-50 text-blue-700 border-blue-150';
                    stepIndex = 3;
                  } else {
                    statusBadge = 'bg-red-50 text-red-700 border-red-150';
                    stepIndex = 0;
                  }

                  return (
                    <tr key={leave.id} className="border-b border-slate-200 hover:bg-slate-50/25 transition-all">
                      <td className="py-4 px-4 font-bold text-slate-800">
                        {leave.teacherName}
                        <span className="block text-[10px] text-slate-400 font-medium">ID: {leave.teacherId} • Applied: {leave.appliedAt}</span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 rounded-sm px-2 py-0.5 uppercase">
                          {leave.type}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-semibold text-slate-600">
                        {leave.startDate} to {leave.endDate}
                      </td>
                      <td className="py-4 px-4 text-slate-500 max-w-xs truncate" title={leave.reason}>
                        {leave.reason}
                      </td>
                      <td className="py-4 px-4">
                        <div className="space-y-1.5">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusBadge}`}>
                            {leave.status.toUpperCase()}
                          </span>
                          
                          {/* visual progress indicator */}
                          {leave.status !== 'Rejected' && (
                            <div className="flex gap-1 items-center">
                              <span className={`w-2.5 h-1.5 rounded-sm ${stepIndex >= 1 ? 'bg-amber-500' : 'bg-slate-100'}`} title="HOD approved" />
                              <span className={`w-2.5 h-1.5 rounded-sm ${stepIndex >= 2 ? 'bg-sky-500' : 'bg-slate-100'}`} title="Principal approved" />
                              <span className={`w-2.5 h-1.5 rounded-sm ${stepIndex >= 3 ? 'bg-blue-600' : 'bg-slate-100'}`} title="Substitutes Generated" />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex justify-end gap-1.5">
                          {leave.status === 'Pending HOD' && (
                            <>
                              <button
                                id={`hod-approve-${leave.id}`}
                                onClick={() => handleApprove(leave, 'HOD')}
                                className="px-2.5 py-1.5 text-[10px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg transition-colors border border-amber-200 cursor-pointer"
                              >
                                HOD Approve
                              </button>
                              <button
                                id={`reject-btn-hod-${leave.id}`}
                                onClick={() => onRejectLeave(leave.id)}
                                className="px-2.5 py-1.5 text-[10px] font-semibold bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors border border-red-200 cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {leave.status === 'Pending Principal' && (
                            <>
                              <button
                                id={`principal-approve-${leave.id}`}
                                onClick={() => handleApprove(leave, 'Principal')}
                                className="px-2.5 py-1.5 text-[10px] font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-xs cursor-pointer"
                              >
                                Principal Approve & Schedule
                              </button>
                              <button
                                id={`reject-btn-pr-${leave.id}`}
                                onClick={() => onRejectLeave(leave.id)}
                                className="px-2.5 py-1.5 text-[10px] font-semibold bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors border border-red-200 cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {leave.status === 'Approved' && (
                            <span className="text-[10px] text-blue-600 font-bold flex items-center gap-1">
                              ✓ Auto Substitutes Assigned
                            </span>
                          )}

                          {leave.status === 'Rejected' && (
                            <span className="text-[10px] text-red-500 font-bold">
                              ✗ Leave Rejected
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal dialog to apply leave on behalf of teacher */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-semibold text-slate-800 text-sm">Apply Leave on Behalf of Teacher</h3>
              <button 
                id="close-leave-form"
                onClick={() => setIsFormOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitLeave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Select Teacher</label>
                <select
                  id="leave-teacher-select"
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.id}) - Leave Bal: {t.leaveBalance} Days
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Start Date</label>
                  <input
                    id="leave-start-date"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">End Date</label>
                  <input
                    id="leave-end-date"
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Leave Category</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Casual', 'Sick', 'Maternity', 'Emergency'] as const).map(type => (
                    <button
                      key={type}
                      id={`leave-type-btn-${type.toLowerCase()}`}
                      type="button"
                      onClick={() => setLeaveType(type)}
                      className={`py-2 rounded-lg text-[10px] font-bold transition-all border cursor-pointer ${
                        leaveType === type
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Reason for Leave</label>
                <textarea
                  id="leave-reason-input"
                  required
                  rows={3}
                  placeholder="State the detailed purpose of the absence..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  id="cancel-leave-btn"
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="submit-leave-btn"
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
