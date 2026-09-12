import React, { useState } from 'react';
import { Teacher, Section, TeacherStatus, Session, SectionMapping } from '../types';
import { 
  Search, 
  Filter, 
  UserPlus, 
  Edit2, 
  Check, 
  X, 
  Phone, 
  Mail, 
  BookOpen, 
  Calendar, 
  TrendingUp, 
  Clock, 
  Award,
  ChevronRight,
  Info,
  Upload,
  Download,
  FileSpreadsheet,
  Printer,
  FileText,
  Briefcase
} from 'lucide-react';
import BulkUploadModal from './BulkUploadModal';
import DepartmentSelect from './DepartmentSelect';

interface TeacherListViewProps {
  teachers: Teacher[];
  onAddTeacher: (teacher: Teacher) => void;
  onUpdateTeacher: (teacher: Teacher) => void;
  selectedSection: 'All' | Section;
  setSelectedSection: (section: 'All' | Section) => void;
  dayOfWeek: string;
  sessions: Session[];
  onBulkAddTeachers: (newTeachers: Teacher[]) => void;
  sectionMappings: SectionMapping;
  onUpdateSectionMappings: (mappings: SectionMapping) => void;
}

export default function TeacherListView({
  teachers,
  onAddTeacher,
  onUpdateTeacher,
  selectedSection,
  setSelectedSection,
  dayOfWeek,
  sessions,
  onBulkAddTeachers,
  sectionMappings,
  onUpdateSectionMappings
}: TeacherListViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('All');
  const [selectedDesignation, setSelectedDesignation] = useState<string>('All');
  const [viewingTeacher, setViewingTeacher] = useState<Teacher | null>(null);
  
  // Create / Edit state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);

  // Form Fields
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Senior Teacher');
  const [department, setDepartment] = useState('Science');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subjectsString, setSubjectsString] = useState('');
  const [section, setSection] = useState<Section>('Secondary');
  const [leaveBalance, setLeaveBalance] = useState(15);

  // Unique departments for filter list
  const departments = ['All', ...Array.from(new Set(teachers.map(t => t.department)))];

  // Open Add Form
  const handleOpenAdd = () => {
    setFormMode('add');
    const existingNums = teachers.map(t => {
      const match = t.id.match(/T(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    });
    const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
    const nextSeq = maxNum + 1;
    setId(`SCH001-T${String(nextSeq).padStart(3, '0')}`);
    setName('');
    setDesignation('Senior Teacher');
    setDepartment('Science');
    setMobile('');
    setEmail('');
    setSubjectsString('');
    setSection('Secondary');
    setLeaveBalance(15);
    setIsFormOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (t: Teacher, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent opening details
    setFormMode('edit');
    setEditingTeacherId(t.id);
    setId(t.id);
    setName(t.name);
    setDesignation(t.designation || 'Senior Teacher');
    setDepartment(t.department);
    setMobile(t.mobile);
    setEmail(t.email);
    setSubjectsString(t.subjects.join(', '));
    setSection(t.section);
    setLeaveBalance(t.leaveBalance);
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subjects = subjectsString.trim().split(',').map(s => s.trim()).filter(Boolean);

    if (formMode === 'add') {
      const duplicateId = teachers.find(t => t.id === id);
      if (duplicateId) {
        alert('A teacher with this Employee ID already exists.');
        return;
      }
      const duplicateEmail = teachers.find(t => t.email.toLowerCase() === email.toLowerCase());
      if (duplicateEmail) {
        alert('A teacher with this email already exists.');
        return;
      }
      const duplicateName = teachers.find(t => t.name.toLowerCase() === name.toLowerCase());
      if (duplicateName) {
        alert('A teacher with this name already exists.');
        return;
      }

      const newTeacher: Teacher = {
        id,
        name,
        designation,
        department,
        mobile,
        email,
        subjects,
        section,
        status: 'Present',
        leaveBalance,
        proxyCount: 0,
        proxyReceived: 0,
        attendanceRate: 100,
        lateArrivals: 0,
        totalTeachingHours: 24,
        averageWeeklyHours: 24,
        extraClasses: 0,
        timetable: []
      };
      onAddTeacher(newTeacher);
    } else if (formMode === 'edit' && editingTeacherId) {
      const existing = teachers.find(t => t.id === editingTeacherId);
      if (existing) {
        onUpdateTeacher({
          ...existing,
          name,
          designation,
          department,
          mobile,
          email,
          subjects,
          section,
          leaveBalance
        });
      }
    }
    setIsFormOpen(false);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Employee ID', 'Name', 'Designation', 'Department', 'Wing/Section', 'Mobile', 'Email', 'Subjects', 'Status', 'Attendance Rate', 'Proxies Handled'];
    const rows = filteredTeachers.map(t => [
      t.id,
      `"${t.name.replace(/"/g, '""')}"`,
      `"${(t.designation || 'Teacher').replace(/"/g, '""')}"`,
      `"${t.department.replace(/"/g, '""')}"`,
      t.section,
      t.mobile,
      t.email,
      `"${t.subjects.join(', ').replace(/"/g, '""')}"`,
      t.status,
      `${t.attendanceRate}%`,
      t.proxyCount
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Teachers_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const escapeHtml = (str: string) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Export Excel
  const handleExportExcel = () => {
    let tableHTML = `<table border="1"><thead><tr>
      <th>Employee ID</th><th>Name</th><th>Designation</th><th>Department</th><th>Section</th><th>Mobile</th><th>Email</th><th>Subjects</th><th>Status</th><th>Attendance %</th>
    </tr></thead><tbody>`;
    filteredTeachers.forEach(t => {
      tableHTML += `<tr>
        <td>${escapeHtml(t.id)}</td>
        <td>${escapeHtml(t.name)}</td>
        <td>${escapeHtml(t.designation || 'Teacher')}</td>
        <td>${escapeHtml(t.department)}</td>
        <td>${escapeHtml(t.section)}</td>
        <td>${escapeHtml(t.mobile)}</td>
        <td>${escapeHtml(t.email)}</td>
        <td>${escapeHtml(t.subjects.join(', '))}</td>
        <td>${escapeHtml(t.status)}</td>
        <td>${t.attendanceRate}%</td>
      </tr>`;
    });
    tableHTML += '</tbody></table>';

    const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Teachers_Export_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF
  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Teacher Roster Report</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #1e293b; }
          h2 { margin-bottom: 4px; color: #0f172a; font-size: 20px; }
          p { color: #64748b; font-size: 12px; margin-top: 0; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
          th { background-color: #f1f5f9; font-weight: bold; color: #334155; }
          tr:nth-child(even) { background-color: #f8fafc; }
          .badge { padding: 3px 8px; border-radius: 6px; font-weight: bold; font-size: 10px; display: inline-block; }
          .present { background-color: #dcfce7; color: #15803d; }
          .absent { background-color: #ffe4e6; color: #be123c; }
        </style>
      </head>
      <body>
        <h2>School Shuffle ERP - Teacher Roster & Profiles</h2>
        <p>Export Date: ${new Date().toLocaleDateString()} • Total Teachers: ${filteredTeachers.length}</p>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Teacher Name</th>
              <th>Designation</th>
              <th>Department</th>
              <th>Wing</th>
              <th>Subjects</th>
              <th>Contact</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${filteredTeachers.map(t => `
              <tr>
                <td><strong>${escapeHtml(t.id)}</strong></td>
                <td>${escapeHtml(t.name)}</td>
                <td>${escapeHtml(t.designation || 'Teacher')}</td>
                <td>${escapeHtml(t.department)}</td>
                <td>${escapeHtml(t.section)}</td>
                <td>${escapeHtml(t.subjects.join(', '))}</td>
                <td>${escapeHtml(t.mobile)} <br/> <small style="color:#64748b">${escapeHtml(t.email)}</small></td>
                <td><span class="badge ${t.status === 'Present' ? 'present' : 'absent'}">${escapeHtml(t.status)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Toggle status directly
  const handleStatusChange = (teacherId: string, newStatus: TeacherStatus, e: React.MouseEvent) => {
    e.stopPropagation();
    const t = teachers.find(teacher => teacher.id === teacherId);
    if (t) {
      onUpdateTeacher({
        ...t,
        status: newStatus
      });
    }
  };

  // Filter teachers across Session, Department, Subject, Designation, Section & Status
  const filteredTeachers = teachers.filter(t => {
    const queryLower = searchTerm.toLowerCase().trim();
    const matchesSearch = !queryLower || 
                          t.name.toLowerCase().includes(queryLower) || 
                          t.id.toLowerCase().includes(queryLower) ||
                          t.subjects.some(sub => sub.toLowerCase().includes(queryLower)) ||
                          t.email.toLowerCase().includes(queryLower) ||
                          t.department.toLowerCase().includes(queryLower) ||
                          (t.designation && t.designation.toLowerCase().includes(queryLower));
    
    const matchesSection = selectedSection === 'All' || 
                           t.section === selectedSection || 
                           (t.sections && t.sections.includes(selectedSection));
                           
    const matchesDept = selectedDept === 'All' || t.department === selectedDept;

    const matchesDesignation = selectedDesignation === 'All' || (t.designation || 'Senior Teacher') === selectedDesignation;

    const matchesSession = selectedSessionId === 'All' || (t.sessions && t.sessions.includes(selectedSessionId));
    
    let matchesStatus = true;
    if (selectedStatus !== 'All') {
      if (selectedStatus === 'Absent') {
        matchesStatus = t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave';
      } else if (selectedStatus === 'Present') {
        matchesStatus = t.status === 'Present';
      } else {
        matchesStatus = t.status === selectedStatus;
      }
    }

    return matchesSearch && matchesSection && matchesDept && matchesDesignation && matchesSession && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 id="teacher-mgmt-title" className="text-2xl font-semibold text-slate-900 tracking-tight">Teacher Management & Profiles</h2>
          <p className="text-slate-500 text-sm mt-1">
            Register teacher profiles, categorize across sessions/departments/designations, export records, and manage status.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {/* Export Dropdown Group */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              id="export-csv-btn"
              onClick={handleExportCSV}
              title="Export CSV"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition-all cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              CSV
            </button>
            <button
              type="button"
              id="export-excel-btn"
              onClick={handleExportExcel}
              title="Export Excel"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Excel
            </button>
            <button
              type="button"
              id="export-pdf-btn"
              onClick={handleExportPDF}
              title="Export PDF / Print"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white rounded-lg transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-purple-600" />
              Print PDF
            </button>
          </div>

          <button
            id="bulk-upload-teachers-btn"
            onClick={() => setIsBulkUploadOpen(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Bulk Upload
          </button>

          <button
            id="add-teacher-btn"
            onClick={handleOpenAdd}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-xs transition-all cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Teacher
          </button>
        </div>
      </div>

      {/* Control Filters Row */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-3 items-center">
        
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            id="teacher-search-input"
            type="text"
            placeholder="Search by name, ID, or subject..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs font-semibold bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>

        {/* Session Filter */}
        <div className="flex items-center space-x-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            id="session-filter"
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="All">All Sessions</option>
            {sessions.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Section Segment */}
        <div className="flex items-center space-x-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            id="section-filter"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value as any)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="All">All Wings / Sections</option>
            <option value="Pre-Primary">Pre-Primary</option>
            <option value="Primary">Primary</option>
            <option value="Secondary">Secondary</option>
          </select>
        </div>

        {/* Department Filter */}
        <div className="flex items-center space-x-1.5">
          <select
            id="dept-filter"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="All">All Departments</option>
            {departments.filter(d => d !== 'All').map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>

        {/* Designation Filter */}
        <div className="flex items-center space-x-1.5">
          <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            id="designation-filter"
            value={selectedDesignation}
            onChange={(e) => setSelectedDesignation(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="All">All Designations</option>
            <option value="Senior Teacher">Senior Teacher</option>
            <option value="PRT">PRT (Primary Teacher)</option>
            <option value="TGT">TGT (Trained Graduate Teacher)</option>
            <option value="PGT">PGT (Post Graduate Teacher)</option>
            <option value="HOD">HOD (Head of Department)</option>
            <option value="Assistant Teacher">Assistant Teacher</option>
          </select>
        </div>

        {/* Status Filter */}
        <div className="flex items-center space-x-1.5">
          <select
            id="status-filter"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="All">All Statuses</option>
            <option value="Present">Present Only</option>
            <option value="Absent">Absent / On Leave</option>
            <option value="Half Day">Half Day</option>
          </select>
        </div>

      </div>

      {/* Main Grid: Left is Teachers list, Right is individual stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Teachers List Column */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex justify-between items-center text-xs text-slate-400 font-semibold px-2 uppercase tracking-wider">
            <span>Name & Employee ID</span>
            <span>Availability Status Toggles</span>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[600px] pr-2">
            {filteredTeachers.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-400">
                <Search className="w-10 h-10 mx-auto mb-2 stroke-1" />
                <p className="text-sm font-semibold">No teachers found</p>
                <p className="text-xs mt-1 text-slate-400">Try adjusting your filters or add a new teacher.</p>
              </div>
            ) : (
              filteredTeachers.map((t) => {
                const isSelected = viewingTeacher?.id === t.id;
                const isAbsent = t.status === 'Absent' || t.status === 'On Leave' || t.status === 'Emergency Leave';

                return (
                  <div
                    key={t.id}
                    id={`teacher-row-${t.id}`}
                    onClick={() => setViewingTeacher(t)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                      isSelected 
                        ? 'bg-blue-50/30 border-blue-200 shadow-xs' 
                        : isAbsent 
                          ? 'bg-red-50/10 border-red-150 hover:bg-red-50/20' 
                          : 'bg-white border-slate-200 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      {/* Section Pill indicator */}
                      <div className={`w-2.5 h-10 rounded-full shrink-0 ${
                        t.section === 'Pre-Primary' ? 'bg-amber-400' :
                        t.section === 'Primary' ? 'bg-blue-400' : 'bg-indigo-400'
                      }`} />

                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-slate-800 text-sm">{t.name}</h4>
                          <span className="text-[10px] bg-slate-100 text-slate-500 font-semibold px-1.5 py-0.5 rounded">
                            {t.id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {t.department} Department • <span className="font-semibold text-blue-600">{t.section}</span>
                        </p>
                        
                        {/* Subjects badges */}
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {t.subjects.map((s, idx) => (
                            <span key={idx} className="text-[9px] bg-slate-50 text-slate-600 px-1.5 py-0.5 rounded-sm border border-slate-100 font-medium">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right side: Status toggle or Edit */}
                    <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                      {/* Direct Toggles */}
                      <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg shrink-0 border border-slate-200/55">
                        <button
                          id={`toggle-present-${t.id}`}
                          title="Present"
                          onClick={(e) => handleStatusChange(t.id, 'Present', e)}
                          className={`p-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            t.status === 'Present' 
                              ? 'bg-white text-blue-600 shadow-xs' 
                              : 'text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          Present
                        </button>
                        <button
                          id={`toggle-absent-${t.id}`}
                          title="Absent"
                          onClick={(e) => handleStatusChange(t.id, 'Absent', e)}
                          className={`p-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            isAbsent 
                              ? 'bg-white text-red-600 shadow-xs' 
                              : 'text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          Absent
                        </button>
                        <button
                          id={`toggle-halfday-${t.id}`}
                          title="Half Day"
                          onClick={(e) => handleStatusChange(t.id, 'Half Day', e)}
                          className={`p-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            t.status === 'Half Day' 
                              ? 'bg-white text-amber-600 shadow-xs' 
                              : 'text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          Half
                        </button>
                      </div>

                      {/* Edit Button */}
                      <button
                        id={`edit-teacher-row-${t.id}`}
                        onClick={(e) => handleOpenEdit(t, e)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg shrink-0 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <ChevronRight className={`w-4 h-4 text-slate-300 transition-transform ${isSelected ? 'rotate-90 text-blue-500' : ''}`} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Teacher Profiles & Live Workload Analytics Drawer (Right column) */}
        <div id="analytics-column" className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
          {viewingTeacher ? (
            <div className="space-y-6">
              {/* Profile Card Summary */}
              <div className="pb-4 border-b border-slate-150">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[9px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      {viewingTeacher.section}
                    </span>
                    <h3 className="text-lg font-semibold text-slate-800 mt-1">{viewingTeacher.name}</h3>
                    <p className="text-xs text-slate-400">{viewingTeacher.id} • {viewingTeacher.department} Department</p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    viewingTeacher.status === 'Present' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                    viewingTeacher.status === 'Half Day' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                    'bg-red-50 text-red-700 border border-red-100'
                  }`}>
                    {viewingTeacher.status}
                  </span>
                </div>

                <div className="mt-3.5 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{viewingTeacher.mobile}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{viewingTeacher.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Subjects: {viewingTeacher.subjects.join(', ')}</span>
                  </div>
                </div>
              </div>

              {/* Bento Grid analytics item values */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> Performance & Load Analytics
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  {/* Attendance Rate */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-medium">Attendance Rate</span>
                    <p className="text-lg font-bold text-slate-800 mt-0.5">{viewingTeacher.attendanceRate}%</p>
                    <span className="text-[9px] text-slate-400">Late: {viewingTeacher.lateArrivals}</span>
                  </div>

                  {/* Leave balance */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-medium">Leaves Available</span>
                    <p className="text-lg font-bold text-blue-700 mt-0.5">{viewingTeacher.leaveBalance} Days</p>
                    <span className="text-[9px] text-slate-400">Granted this term</span>
                  </div>

                  {/* Proxies Taken (Covers) */}
                  <div className="p-3 bg-blue-50/40 border border-blue-100 rounded-xl">
                    <span className="text-[10px] text-blue-500 font-medium flex items-center gap-0.5">
                      <Award className="w-3 h-3" /> Proxy Periods
                    </span>
                    <p className="text-lg font-bold text-blue-700 mt-0.5">{viewingTeacher.proxyCount}</p>
                    <span className="text-[9px] text-blue-400 font-medium">Extra covers handled</span>
                  </div>

                  {/* Proxies Received */}
                  <div className="p-3 bg-amber-50/30 border border-amber-100 rounded-xl">
                    <span className="text-[10px] text-amber-500 font-medium">Absence Covered</span>
                    <p className="text-lg font-bold text-amber-700 mt-0.5">{viewingTeacher.proxyReceived}</p>
                    <span className="text-[9px] text-amber-400">Periods covered</span>
                  </div>
                </div>
              </div>

              {/* Workload Insights */}
              <div className="space-y-2 bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                <h5 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> Workload Summary
                </h5>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-600 pt-1">
                  <span>Teaching Hours:</span>
                  <span className="font-bold text-right text-slate-800">{viewingTeacher.totalTeachingHours} hrs</span>
                  
                  <span>Weekly Avg Load:</span>
                  <span className="font-bold text-right text-slate-800">{viewingTeacher.averageWeeklyHours} periods</span>

                  <span>Extra Classes:</span>
                  <span className="font-bold text-right text-blue-700">+{viewingTeacher.extraClasses} sessions</span>
                </div>
              </div>

              {/* Today's schedule preview */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Today's Timetable ({dayOfWeek})
                </h4>

                <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                  {viewingTeacher.timetable.filter(e => e.day === dayOfWeek).length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2 font-medium">Free all day today.</p>
                  ) : (
                    viewingTeacher.timetable
                      .filter(e => e.day === dayOfWeek)
                      .map((entry, idx) => (
                        <div key={idx} className="p-2.5 border border-slate-200 bg-slate-50/50 rounded-lg flex justify-between items-center text-xs">
                          <div>
                            <span className="font-semibold text-slate-700">P-{entry.period} • Class {entry.className}</span>
                            <p className="text-[10px] text-slate-400 font-medium">{entry.time}</p>
                          </div>
                          <span className="text-[11px] font-semibold text-blue-600">{entry.subject}</span>
                        </div>
                      ))
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="text-center py-24 text-slate-400">
              <Info className="w-10 h-10 mx-auto mb-2 stroke-1 text-slate-300" />
              <p className="text-sm font-semibold">Teacher Analytics Preview</p>
              <p className="text-xs mt-1 text-slate-400">Select any teacher from the left panel to inspect real-time performance analytics, contact data, and workloads.</p>
            </div>
          )}
        </div>

      </div>

      {/* Slide-over Modal: Create & Edit Teacher */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-semibold text-slate-800 text-sm">
                {formMode === 'add' ? 'Register New Teacher' : `Edit Profile: ${name}`}
              </h3>
              <button 
                id="close-form-btn"
                onClick={() => setIsFormOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Employee ID</label>
                  <input
                    id="teacher-form-id"
                    type="text"
                    required
                    disabled={formMode === 'edit'}
                    value={id}
                    onChange={(e) => setId(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 text-slate-600 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Leave Balance</label>
                  <input
                    id="teacher-form-leaves"
                    type="number"
                    required
                    min={0}
                    value={leaveBalance}
                    onChange={(e) => setLeaveBalance(parseInt(e.target.value) || 0)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name</label>
                <input
                  id="teacher-form-name"
                  type="text"
                  required
                  placeholder="e.g. Mrs. Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Designation</label>
                  <select
                    id="teacher-form-designation"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full text-xs font-semibold px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Senior Teacher">Senior Teacher</option>
                    <option value="PRT">PRT (Primary Teacher)</option>
                    <option value="TGT">TGT (Trained Graduate Teacher)</option>
                    <option value="PGT">PGT (Post Graduate Teacher)</option>
                    <option value="HOD">HOD (Head of Department)</option>
                    <option value="Assistant Teacher">Assistant Teacher</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Grade Division / Wing</label>
                  <select
                    id="teacher-form-section"
                    value={section}
                    onChange={(e) => setSection(e.target.value as Section)}
                    className="w-full text-xs font-semibold px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Pre-Primary">Pre-Primary</option>
                    <option value="Primary">Primary</option>
                    <option value="Secondary">Secondary</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Teaching Department</label>
                <DepartmentSelect
                  value={department}
                  onChange={setDepartment}
                  id="teacher-form-dept-select"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mobile Number</label>
                  <input
                    id="teacher-form-mobile"
                    type="text"
                    required
                    placeholder="+91 XXXXX XXXXX"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email Address</label>
                  <input
                    id="teacher-form-email"
                    type="email"
                    required
                    placeholder="email@school.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Handled Subjects (Comma separated)</label>
                <input
                  id="teacher-form-subjects"
                  type="text"
                  required
                  placeholder="Mathematics, Physics, Geometry"
                  value={subjectsString}
                  onChange={(e) => setSubjectsString(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  id="cancel-teacher-btn"
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="save-teacher-btn"
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer"
                >
                  {formMode === 'add' ? 'Register Teacher' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        teachers={teachers}
        sessions={sessions}
        onImportCompleted={(newTeachers) => {
          onBulkAddTeachers(newTeachers);
        }}
        sectionMappings={sectionMappings}
        onUpdateSectionMappings={onUpdateSectionMappings}
      />

    </div>
  );
}
