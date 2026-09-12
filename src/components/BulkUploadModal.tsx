import React, { useState, useRef, useEffect } from 'react';
import { Teacher, Section, Session, SectionMapping } from '../types';
import { detectSectionsForClasses, normalizeClassName } from '../utils/sectionDetector';
import { 
  X, 
  Upload, 
  FileText, 
  Settings, 
  CheckCircle, 
  AlertCircle, 
  HelpCircle,
  Plus, 
  Trash2, 
  RefreshCw, 
  Info,
  Check,
  ChevronRight,
  Clipboard,
  ShieldCheck,
  Award
} from 'lucide-react';

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  teachers: Teacher[];
  sessions: Session[];
  onImportCompleted: (importedTeachers: Teacher[]) => void;
  sectionMappings: SectionMapping;
  onUpdateSectionMappings: (mappings: SectionMapping) => void;
}

interface UploadedRow {
  index: number;
  id: string;
  name: string;
  mobile: string;
  email: string;
  department: string;
  subject: string;
  classesAssigned: string;
  sessionVal: string;
  designation: string;
  
  // Statuses
  detectedSections: Section[];
  finalSections: Section[]; // manual override target
  errors: string[];
  status: 'Valid' | 'Needs Review' | 'Error';
}

export default function BulkUploadModal({
  isOpen,
  onClose,
  teachers,
  sessions,
  onImportCompleted,
  sectionMappings,
  onUpdateSectionMappings
}: BulkUploadModalProps) {
  // Wizard view state: 'upload' | 'review' | 'summary' | 'settings'
  const [wizardStep, setWizardStep] = useState<'upload' | 'review' | 'summary' | 'settings'>('upload');
  
  // Paste area or File states
  const [pasteText, setPasteText] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragActive, setDragActive] = useState(false);
  
  // Rows after parser
  const [rows, setRows] = useState<UploadedRow[]>([]);
  const [importSummary, setImportSummary] = useState<{
    total: number;
    success: number;
    skipped: number;
    prePrimary: number;
    primary: number;
    secondary: number;
    duplicates: number;
    errors: number;
  } | null>(null);

  // Settings mapping temporary inputs
  const [newPrePrimary, setNewPrePrimary] = useState('');
  const [newPrimary, setNewPrimary] = useState('');
  const [newSecondary, setNewSecondary] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state when closed or opened
  useEffect(() => {
    if (isOpen) {
      setWizardStep('upload');
      setPasteText('');
      setFileName('');
      setRows([]);
      setImportSummary(null);
    }
  }, [isOpen]);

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

  // DELIMITER-AWARE CSV/TSV PARSER
  const parseCSVOrTSV = (text: string) => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return { headers: [], data: [] };

    const firstLine = lines[0];
    const isTSV = firstLine.includes('\t');
    const delimiter = isTSV ? '\t' : ',';

    const parseLine = (line: string) => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === delimiter && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const headers = parseLine(firstLine).map(h => h.replace(/^["']|["']$/g, '').trim());
    const data: string[][] = [];

    for (let i = 1; i < lines.length; i++) {
      const parsed = parseLine(lines[i]).map(val => val.replace(/^["']|["']$/g, '').trim());
      data.push(parsed);
    }

    return { headers, data };
  };

  // HEADER ALIAS MATCHING
  const mapHeaders = (headers: string[]) => {
    const getIdx = (aliases: string[]) => {
      return headers.findIndex(h => {
        const cleanH = h.toLowerCase().replace(/[^a-z0-9]/g, '');
        return aliases.some(alias => {
          const cleanA = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
          return cleanH === cleanA || cleanH.includes(cleanA) || cleanA.includes(cleanH);
        });
      });
    };

    return {
      id: getIdx(['employee id', 'empid', 'id', 'emp code']),
      name: getIdx(['teacher name', 'name', 'full name', 'fullname']),
      mobile: getIdx(['mobile number', 'mobile', 'phone', 'phone number', 'contact']),
      email: getIdx(['email', 'email address', 'email id']),
      department: getIdx(['department', 'dept']),
      subject: getIdx(['subject', 'subjects', 'subject list', 'specialization']),
      classes: getIdx(['classes assigned', 'classes', 'class assigned', 'assigned classes']),
      session: getIdx(['session', 'shift', 'session timings']),
      designation: getIdx(['designation', 'role'])
    };
  };

  // PROCESSING & ROW-WISE VALIDATION
  const processUploadedData = (text: string) => {
    const { headers, data } = parseCSVOrTSV(text);
    if (headers.length === 0) {
      alert('The file or text appears empty. Please provide headers and rows.');
      return;
    }

    const colMap = mapHeaders(headers);
    const parsedRows: UploadedRow[] = [];
    const usedIds = new Set<string>();
    const usedEmails = new Set<string>();

    data.forEach((row, i) => {
      const id = colMap.id !== -1 ? (row[colMap.id] || '').trim() : '';
      const name = colMap.name !== -1 ? (row[colMap.name] || '').trim() : '';
      const mobile = colMap.mobile !== -1 ? (row[colMap.mobile] || '').trim() : '';
      const email = colMap.email !== -1 ? (row[colMap.email] || '').trim() : '';
      const department = colMap.department !== -1 ? (row[colMap.department] || 'General').trim() : 'General';
      const subject = colMap.subject !== -1 ? (row[colMap.subject] || '').trim() : '';
      const classesAssigned = colMap.classes !== -1 ? (row[colMap.classes] || '').trim() : '';
      const sessionVal = colMap.session !== -1 ? (row[colMap.session] || 'Morning').trim() : 'Morning';
      const designation = colMap.designation !== -1 ? (row[colMap.designation] || 'Teacher').trim() : 'Teacher';

      const errors: string[] = [];
      const rowIndex = i + 2; // Row number in file/paste including header

      // 1. Employee ID check
      if (!id) {
        errors.push(`Row ${rowIndex}: Employee ID is missing.`);
      } else {
        if (usedIds.has(id.toLowerCase())) {
          errors.push(`Row ${rowIndex}: Duplicate Employee ID "${id}" in upload sheet.`);
        } else if (teachers.some(t => t.id.toLowerCase() === id.toLowerCase())) {
          errors.push(`Row ${rowIndex}: Employee ID "${id}" already exists in server database.`);
        }
        usedIds.add(id.toLowerCase());
      }

      // 2. Name check
      if (!name) {
        errors.push(`Row ${rowIndex}: Teacher Name is missing.`);
      }

      // 3. Email check
      if (!email) {
        errors.push(`Row ${rowIndex}: Email Address is missing.`);
      } else {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          errors.push(`Row ${rowIndex}: Invalid Email Address format "${email}".`);
        } else if (usedEmails.has(email.toLowerCase())) {
          errors.push(`Row ${rowIndex}: Duplicate Email "${email}" in upload sheet.`);
        } else if (teachers.some(t => t.email.toLowerCase() === email.toLowerCase())) {
          errors.push(`Row ${rowIndex}: Email "${email}" already registered to another teacher.`);
        }
        usedEmails.add(email.toLowerCase());
      }

      // 4. Mobile number check
      if (!mobile) {
        errors.push(`Row ${rowIndex}: Mobile Number is missing.`);
      } else {
        const cleanMobile = mobile.replace(/[^0-9]/g, '');
        if (cleanMobile.length < 8) {
          errors.push(`Row ${rowIndex}: Invalid Mobile Number "${mobile}" (too short).`);
        }
      }

      // 5. Session Timings check
      const matchedSessions: string[] = [];
      if (sessionVal) {
        const sessionsToMatch = sessionVal.split(/[,;/]+/).map(s => s.trim().toLowerCase());
        const activeSessions = sessions.filter(s => s.status === 'Active');
        
        sessionsToMatch.forEach(sName => {
          const matched = activeSessions.find(as => 
            as.name.toLowerCase().includes(sName) || 
            sName.includes(as.name.toLowerCase())
          );
          if (!matched) {
            errors.push(`Row ${rowIndex}: Unregistered Timing Session "${sName}".`);
          }
        });
      }

      // 6. Invalid Classes check
      if (classesAssigned) {
        const classNames = classesAssigned.split(/[,;/]+/).map(c => normalizeClassName(c));
        classNames.forEach(c => {
          const isNum = !isNaN(Number(c));
          if (isNum) {
            const num = parseInt(c);
            if (num < 1 || num > 12) {
              errors.push(`Row ${rowIndex}: Invalid school Class "${c}" (classes must be between 1 and 12).`);
            }
          } else {
            // Check if it is a common pre-primary alias, if not flag warning or invalid class
            const validPrePrimaryKeywords = ['pre-nursery', 'nursery', 'lkg', 'ukg', 'kg', 'kindergarten', 'prenursery'];
            const isWordValid = validPrePrimaryKeywords.some(keyword => c.toLowerCase().includes(keyword));
            if (!isWordValid && c.length > 0) {
              errors.push(`Row ${rowIndex}: Invalid Class name "${c}".`);
            }
          }
        });
      }

      // AUTO SECTION DETECTION
      const detectedSections = detectSectionsForClasses(classesAssigned, sectionMappings);

      let rowStatus: 'Valid' | 'Needs Review' | 'Error' = 'Valid';
      if (errors.length > 0) {
        rowStatus = 'Error';
      } else if (detectedSections.length === 0) {
        rowStatus = 'Needs Review';
      }

      parsedRows.push({
        index: rowIndex,
        id,
        name,
        mobile,
        email,
        department,
        subject,
        classesAssigned,
        sessionVal,
        designation,
        detectedSections,
        finalSections: detectedSections.length > 0 ? detectedSections : [], // Admin must select if blank
        errors,
        status: rowStatus
      });
    });

    setRows(parsedRows);
    setWizardStep('review');
  };

  // HANDLE CSV FILE UPLOAD OR DRAG
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      processUploadedData(text);
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        processUploadedData(text);
      };
      reader.readAsText(file);
    }
  };

  // MANUAL SECTION SELECTION / TOGGLE ON THE REVIEW SCREEN
  const handleToggleSection = (rowIndex: number, section: Section) => {
    setRows(prevRows => prevRows.map(row => {
      if (row.index === rowIndex) {
        let updated: Section[] = [...row.finalSections];
        if (updated.includes(section)) {
          updated = updated.filter(s => s !== section);
        } else {
          updated.push(section);
        }
        
        // Recalculate status
        let updatedStatus = row.status;
        if (row.errors.length === 0) {
          updatedStatus = updated.length > 0 ? 'Valid' : 'Needs Review';
        }

        return {
          ...row,
          finalSections: updated,
          status: updatedStatus
        };
      }
      return row;
    }));
  };

  // TRIGGER COMPLETE IMPORT IN DATABASE
  const handleCompleteImport = () => {
    const validRows = rows.filter(r => r.status === 'Valid');
    if (validRows.length === 0) {
      alert('There are no valid records ready to import. Please resolve manual reviews or fix errors.');
      return;
    }

    // Map rows to Teacher interface
    const importedTeachers: Teacher[] = validRows.map(r => {
      // Handle sessions mapping: find matching session IDs in system
      const allowedSessionIds: string[] = [];
      const splitSess = r.sessionVal.split(/[,;/]+/).map(s => s.trim().toLowerCase());
      
      splitSess.forEach(sName => {
        const match = sessions.find(as => 
          as.name.toLowerCase().includes(sName) || 
          sName.includes(as.name.toLowerCase())
        );
        if (match) {
          allowedSessionIds.push(match.id);
        }
      });

      // Default sessions if nothing matched
      if (allowedSessionIds.length === 0) {
        if (r.finalSections.includes('Secondary')) {
          allowedSessionIds.push('SES002');
        } else {
          allowedSessionIds.push('SES001');
        }
      }

      // Handle subjects mapping
      const subjectsArray = r.subject.split(/[,;/]+/).map(s => s.trim()).filter(Boolean);

      // Handle section fallback: we need a main fallback single t.section
      const mainSection: Section = r.finalSections[0] || 'Primary';

      return {
        id: r.id,
        name: r.name,
        department: r.department,
        mobile: r.mobile,
        email: r.email,
        subjects: subjectsArray.length > 0 ? subjectsArray : ['General'],
        section: mainSection,
        sections: r.finalSections, // Multiple sections database storage support!
        status: 'Not Started',
        leaveBalance: 15,
        proxyCount: 0,
        proxyReceived: 0,
        attendanceRate: 0,
        lateArrivals: 0,
        timetable: [], // ready for dynamic timetable planning
        totalTeachingHours: 0,
        averageWeeklyHours: 0,
        extraClasses: 0,
        sessions: allowedSessionIds
      };
    });

    onImportCompleted(importedTeachers);

    // Compute Summary counts
    const totalRecords = rows.length;
    const successCount = importedTeachers.length;
    const skippedCount = totalRecords - successCount;
    
    let prePrim = 0;
    let prim = 0;
    let sec = 0;
    
    importedTeachers.forEach(t => {
      const sList = t.sections || [t.section];
      if (sList.includes('Pre-Primary')) prePrim++;
      if (sList.includes('Primary')) prim++;
      if (sList.includes('Secondary')) sec++;
    });

    const duplicateCount = rows.filter(r => r.errors.some(e => e.includes('Duplicate') || e.includes('already exists'))).length;
    const errorCount = rows.filter(r => r.status === 'Error').length;

    setImportSummary({
      total: totalRecords,
      success: successCount,
      skipped: skippedCount,
      prePrimary: prePrim,
      primary: prim,
      secondary: sec,
      duplicates: duplicateCount,
      errors: errorCount
    });

    setWizardStep('summary');
  };

  // MAPPINGS SETTINGS SAVE
  const handleAddMappingClass = (section: Section, value: string) => {
    if (!value.trim()) return;
    const updated = { ...sectionMappings };
    if (section === 'Pre-Primary') {
      updated.prePrimary = [...updated.prePrimary, value.trim()];
      setNewPrePrimary('');
    } else if (section === 'Primary') {
      updated.primary = [...updated.primary, value.trim()];
      setNewPrimary('');
    } else if (section === 'Secondary') {
      updated.secondary = [...updated.secondary, value.trim()];
      setNewSecondary('');
    }
    onUpdateSectionMappings(updated);
  };

  const handleRemoveMappingClass = (section: Section, index: number) => {
    const updated = { ...sectionMappings };
    if (section === 'Pre-Primary') {
      updated.prePrimary = updated.prePrimary.filter((_, idx) => idx !== index);
    } else if (section === 'Primary') {
      updated.primary = updated.primary.filter((_, idx) => idx !== index);
    } else if (section === 'Secondary') {
      updated.secondary = updated.secondary.filter((_, idx) => idx !== index);
    }
    onUpdateSectionMappings(updated);
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 text-sm">Intelligent Bulk Teacher Upload</h3>
              <p className="text-[10px] text-slate-400 font-medium">Auto-classify sections & validate school rosters instantly</p>
            </div>
          </div>
          
          <button 
            id="close-bulk-upload-btn"
            onClick={onClose} 
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* WIZARD TRACKER */}
        <div className="px-6 py-3.5 bg-slate-100/50 border-b border-slate-250 flex items-center gap-6 shrink-0 text-xs text-slate-450 font-bold">
          <button 
            onClick={() => setWizardStep('upload')} 
            className={`flex items-center gap-1.5 ${wizardStep === 'upload' ? 'text-blue-700 font-extrabold' : 'hover:text-slate-700'}`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${wizardStep === 'upload' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>1</span>
            Upload & Paste
          </button>
          <ChevronRight className="w-3 h-3 text-slate-300" />
          
          <button 
            disabled={rows.length === 0}
            onClick={() => setWizardStep('review')} 
            className={`flex items-center gap-1.5 ${wizardStep === 'review' ? 'text-blue-700 font-extrabold' : 'disabled:opacity-40 disabled:cursor-not-allowed hover:text-slate-700'}`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${wizardStep === 'review' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>2</span>
            Validate & Review
          </button>
          <ChevronRight className="w-3 h-3 text-slate-300" />

          <button 
            onClick={() => setWizardStep('settings')} 
            className={`flex items-center gap-1.5 ${wizardStep === 'settings' ? 'text-blue-700 font-extrabold' : 'hover:text-slate-700'}`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${wizardStep === 'settings' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>3</span>
            Configure Mappings
          </button>
          <ChevronRight className="w-3 h-3 text-slate-300" />

          <button 
            disabled={!importSummary}
            onClick={() => setWizardStep('summary')} 
            className={`flex items-center gap-1.5 ${wizardStep === 'summary' ? 'text-blue-700 font-extrabold' : 'disabled:opacity-40 disabled:cursor-not-allowed hover:text-slate-700'}`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${wizardStep === 'summary' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>4</span>
            Import Summary
          </button>
        </div>

        {/* WORKSPACE AREA */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/40">
          
          {/* STEP 1: UPLOAD & PASTE SCREEN */}
          {wizardStep === 'upload' && (
            <div className="space-y-6 max-w-2xl mx-auto">
              
              <div className="text-center">
                <h4 className="text-sm font-bold text-slate-700">Choose Your Import Method</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Upload a <b>CSV File</b> or paste table rows directly from <b>Microsoft Excel</b> or <b>Google Sheets</b>.
                </p>
              </div>

              {/* Drag Drop Area */}
              <div 
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-blue-500 bg-blue-50/20' 
                    : 'border-slate-200 hover:border-blue-500 hover:bg-slate-50 bg-white'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload}
                  accept=".csv,.txt"
                  className="hidden" 
                />
                <Upload className="w-9 h-9 mx-auto text-slate-350 mb-3 stroke-1" />
                <span className="text-xs font-bold text-slate-700 block">
                  {fileName ? `Selected: ${fileName}` : 'Click to upload or drag & drop CSV file'}
                </span>
                <span className="text-[10px] text-slate-400 block mt-1.5 font-medium">
                  Accepted file format: comma-separated text (.csv) with headers
                </span>
              </div>

              {/* Copy Paste Textarea */}
              <div className="space-y-2 bg-white rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                    <Clipboard className="w-4 h-4 text-emerald-500" /> Direct Copy-Paste from Excel / Google Sheets
                  </label>
                  <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold">Recommended</span>
                </div>
                <textarea
                  id="excel-copy-paste-area"
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste table columns from Excel here...&#10;Employee ID&#10;T001&#10;T002..."
                  className="w-full h-32 text-[11px] font-mono border border-slate-200 bg-slate-50/50 rounded-xl p-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <div className="flex justify-between items-center pt-1.5">
                  <span className="text-[10px] text-slate-400 font-medium">
                    Automatically detects tab-separated or comma-separated rows.
                  </span>
                  <button
                    type="button"
                    id="process-paste-btn"
                    disabled={!pasteText.trim()}
                    onClick={() => processUploadedData(pasteText)}
                    className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-1.5 px-4 rounded-xl shadow-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                  >
                    Process Pasted Table
                  </button>
                </div>
              </div>

              {/* Format Reference Column Map Preview */}
              <div className="bg-amber-50/30 border border-amber-200/50 rounded-2xl p-4 space-y-2.5">
                <h5 className="text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
                  <Info className="w-4 h-4" /> Recommended Column Headers & Mapping:
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-[10px] text-amber-700 font-semibold">
                  <div className="flex items-center gap-1">🟢 Employee ID</div>
                  <div className="flex items-center gap-1">🟢 Teacher Name</div>
                  <div className="flex items-center gap-1">🟢 Email Address</div>
                  <div className="flex items-center gap-1">🟢 Mobile Number</div>
                  <div className="flex items-center gap-1">🟢 Department</div>
                  <div className="flex items-center gap-1">🟢 Handled Subjects</div>
                  <div className="flex items-center gap-1">🔵 Classes Assigned</div>
                  <div className="flex items-center gap-1">🔵 Session Timing</div>
                </div>
                <p className="text-[9px] text-slate-400 pt-1">
                  * Note: The uploader uses <b>intelligent header mapping</b>. Capitalizations, spacers, and synonyms like "Id", "Full Name", or "Contact" are matched automatically!
                </p>
              </div>

            </div>
          )}

          {/* STEP 2: REVIEW & MANUALLY RESOLVE SCREEN */}
          {wizardStep === 'review' && (
            <div className="space-y-4">
              
              {/* Row counts alerts */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    Roster Audit & Section Mappings Resolved
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Review automated section results, resolve invalid rows, and manually override class sections below.
                  </p>
                </div>
                
                {/* Stats indicators */}
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                  <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 px-2.5 py-1 rounded-lg">
                    {rows.filter(r => r.status === 'Valid').length} Ready to Import
                  </span>
                  <span className="bg-amber-50 border border-amber-100 text-amber-700 px-2.5 py-1 rounded-lg">
                    {rows.filter(r => r.status === 'Needs Review').length} Review Required
                  </span>
                  <span className="bg-red-50 border border-red-150 text-red-700 px-2.5 py-1 rounded-lg">
                    {rows.filter(r => r.status === 'Error').length} Erroneous Rows
                  </span>
                </div>
              </div>

              {/* Rows List table scrollable */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto max-h-[350px]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-4 w-12">Row</th>
                        <th className="py-2.5 px-4">Employee ID</th>
                        <th className="py-2.5 px-4">Name</th>
                        <th className="py-2.5 px-4">Classes</th>
                        <th className="py-2.5 px-4">Detected Section(s)</th>
                        <th className="py-2.5 px-4 text-center">Final Sections (Override)</th>
                        <th className="py-2.5 px-4">Status & Validation Messages</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => {
                        const isError = row.status === 'Error';
                        const isReview = row.status === 'Needs Review';
                        const isValid = row.status === 'Valid';
                        
                        return (
                          <tr key={row.index} className={`border-b border-slate-150 hover:bg-slate-50/50 ${isError ? 'bg-red-50/5' : isReview ? 'bg-amber-50/5' : ''}`}>
                            <td className="py-3 px-4 font-bold text-slate-400 text-[10px]">{row.index}</td>
                            <td className="py-3 px-4 font-bold text-slate-700">{row.id || <span className="text-red-500 italic">Missing</span>}</td>
                            <td className="py-3 px-4 font-bold text-slate-800">
                              <div>{row.name || <span className="text-red-500 italic">Missing</span>}</div>
                              <div className="text-[10px] text-slate-400 font-medium">{row.department} • {row.sessionVal}</div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-semibold text-slate-600 bg-slate-100/80 px-2 py-0.5 rounded text-[10px]">
                                {row.classesAssigned || <span className="text-slate-400 italic">None</span>}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              {row.detectedSections.length === 0 ? (
                                <span className="text-[10px] bg-slate-100 text-slate-400 font-bold px-2 py-0.5 rounded uppercase">
                                  Not Detected
                                </span>
                              ) : (
                                <div className="flex gap-1">
                                  {row.detectedSections.map(s => (
                                    <span key={s} className="text-[9px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded uppercase border border-blue-100/50">
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {/* Override Checkbox Button Row */}
                              <div className="flex items-center justify-center gap-1.5">
                                {['Pre-Primary', 'Primary', 'Secondary'].map((sec) => {
                                  const isSelected = row.finalSections.includes(sec as Section);
                                  return (
                                    <button
                                      key={sec}
                                      type="button"
                                      onClick={() => handleToggleSection(row.index, sec as Section)}
                                      className={`text-[9px] font-bold px-2 py-1 rounded transition-all cursor-pointer border ${
                                        isSelected
                                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-350 hover:text-slate-600'
                                      }`}
                                    >
                                      {sec}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              {isError ? (
                                <div className="space-y-0.5 text-red-600 text-[10px] font-semibold">
                                  {row.errors.map((err, errIdx) => (
                                    <div key={errIdx} className="flex items-start gap-1">
                                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500 mt-0.5" />
                                      <span>{err}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : isReview ? (
                                <div className="text-amber-700 text-[10px] font-semibold flex items-center gap-1.5 bg-amber-50/50 p-1 rounded border border-amber-100">
                                  <HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                  <span>No classes matched automatically. Assign sections manually above.</span>
                                </div>
                              ) : (
                                <div className="text-emerald-700 text-[10px] font-bold flex items-center gap-1 bg-emerald-50/30 px-2 py-1 rounded border border-emerald-100">
                                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                  <span>Ready to Import ({row.finalSections.join(' + ')})</span>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Controls bar */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">
                  * Note: Erroneous rows (marked red) will be safely skipped.
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWizardStep('upload')}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Back to Upload
                  </button>
                  <button
                    type="button"
                    id="complete-bulk-import-btn"
                    disabled={rows.filter(r => r.status === 'Valid').length === 0}
                    onClick={handleCompleteImport}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 px-6 rounded-xl shadow-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <Check className="w-4 h-4 font-bold" /> Complete Import ({rows.filter(r => r.status === 'Valid').length} Rows)
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* STEP 3: CONFIGURE SECTION CLASS MAPPINGS (FUTURE PROOF) */}
          {wizardStep === 'settings' && (
            <div className="space-y-6 max-w-2xl mx-auto">
              
              <div className="text-center">
                <h4 className="text-sm font-bold text-slate-700 flex items-center justify-center gap-1.5">
                  <Settings className="w-4.5 h-4.5 text-slate-500" /> Section Classification Settings
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  Configure class label match mappings. The section detector matches classes exactly, or via substring fallback.
                </p>
              </div>

              {/* GRID FOR THREE SECTIONS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                
                {/* PRE-PRIMARY MAPPINGS */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-2xs">
                  <div className="pb-2 border-b border-slate-150">
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block mr-1.5" />
                    <span className="text-xs font-bold text-slate-700">Pre-Primary Mappings</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">Nursery, Playgroups, and Kindergarten</p>
                  </div>

                  {/* Badges list */}
                  <div className="flex flex-wrap gap-1.5 min-h-[80px] content-start">
                    {sectionMappings.prePrimary.map((p, idx) => (
                      <span key={idx} className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-100 rounded-md px-2 py-0.5 flex items-center gap-1">
                        {p}
                        <button 
                          type="button" 
                          onClick={() => handleRemoveMappingClass('Pre-Primary', idx)}
                          className="text-amber-500 hover:text-amber-800 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Input field */}
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      placeholder="Add class e.g. Nursery"
                      value={newPrePrimary}
                      onChange={(e) => setNewPrePrimary(e.target.value)}
                      className="text-[10px] font-semibold bg-slate-50 focus:bg-white border border-slate-200 rounded-md p-1.5 flex-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddMappingClass('Pre-Primary', newPrePrimary)}
                      className="bg-blue-600 text-white rounded p-1.5 hover:bg-blue-700 font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* PRIMARY MAPPINGS */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-2xs">
                  <div className="pb-2 border-b border-slate-150">
                    <span className="w-2 h-2 rounded-full bg-blue-400 inline-block mr-1.5" />
                    <span className="text-xs font-bold text-slate-700">Primary Mappings</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">Standard classes 1 through 8</p>
                  </div>

                  {/* Badges list */}
                  <div className="flex flex-wrap gap-1.5 min-h-[80px] content-start">
                    {sectionMappings.primary.map((p, idx) => (
                      <span key={idx} className="text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-100 rounded-md px-2 py-0.5 flex items-center gap-1">
                        {p}
                        <button 
                          type="button" 
                          onClick={() => handleRemoveMappingClass('Primary', idx)}
                          className="text-blue-500 hover:text-blue-800 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Input field */}
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      placeholder="Add class e.g. 5"
                      value={newPrimary}
                      onChange={(e) => setNewPrimary(e.target.value)}
                      className="text-[10px] font-semibold bg-slate-50 focus:bg-white border border-slate-200 rounded-md p-1.5 flex-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddMappingClass('Primary', newPrimary)}
                      className="bg-blue-600 text-white rounded p-1.5 hover:bg-blue-700 font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* SECONDARY MAPPINGS */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 shadow-2xs">
                  <div className="pb-2 border-b border-slate-150">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block mr-1.5" />
                    <span className="text-xs font-bold text-slate-700">Secondary Mappings</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">High school classes 9 through 12</p>
                  </div>

                  {/* Badges list */}
                  <div className="flex flex-wrap gap-1.5 min-h-[80px] content-start">
                    {sectionMappings.secondary.map((p, idx) => (
                      <span key={idx} className="text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-100 rounded-md px-2 py-0.5 flex items-center gap-1">
                        {p}
                        <button 
                          type="button" 
                          onClick={() => handleRemoveMappingClass('Secondary', idx)}
                          className="text-indigo-500 hover:text-indigo-800 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Input field */}
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      placeholder="Add class e.g. 10"
                      value={newSecondary}
                      onChange={(e) => setNewSecondary(e.target.value)}
                      className="text-[10px] font-semibold bg-slate-50 focus:bg-white border border-slate-200 rounded-md p-1.5 flex-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddMappingClass('Secondary', newSecondary)}
                      className="bg-blue-600 text-white rounded p-1.5 hover:bg-blue-700 font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>

              {/* Restore defaults */}
              <div className="flex justify-between items-center pt-2">
                <p className="text-[10px] text-slate-450 font-medium">
                  Saving changes here updates mappings on the fly for all future uploads.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Restore standard defaults (Pre-Nursery/Nursery/LKG/UKG, 1-8, 9-12)?')) {
                      onUpdateSectionMappings({
                        prePrimary: ['Pre-Nursery', 'Nursery', 'LKG', 'UKG'],
                        primary: ['1', '2', '3', '4', '5', '6', '7', '8'],
                        secondary: ['9', '10', '11', '12']
                      });
                    }
                  }}
                  className="text-xs text-blue-600 font-bold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3 animate-none" /> Restore Default Mappings
                </button>
              </div>

            </div>
          )}

          {/* STEP 4: SUMMARY & STATISTICS SCREEN */}
          {wizardStep === 'summary' && importSummary && (
            <div className="space-y-6 max-w-lg mx-auto py-4">
              
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-xs">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-bold text-slate-800">Roster Import Completed Successfully</h4>
                <p className="text-xs text-slate-400">
                  New teachers have been imported into the school ERP databases and are immediately active.
                </p>
              </div>

              {/* SUMMARY STATS GRID */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Total Processed</span>
                  <p className="text-xl font-extrabold text-slate-800 mt-0.5">{importSummary.total}</p>
                </div>
                <div className="p-3 bg-emerald-50/50 border border-emerald-100 text-center rounded-xl">
                  <span className="text-[10px] text-emerald-500 font-medium uppercase tracking-wider block">Successfully Imported</span>
                  <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{importSummary.success}</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Skipped Records</span>
                  <p className="text-xl font-extrabold text-slate-500 mt-0.5">{importSummary.skipped}</p>
                </div>
                <div className="p-3 bg-red-50/50 border border-red-100 text-center rounded-xl">
                  <span className="text-[10px] text-red-500 font-medium uppercase tracking-wider block">Validation Errors</span>
                  <p className="text-xl font-extrabold text-red-700 mt-0.5">{importSummary.errors}</p>
                </div>
              </div>

              {/* BY SECTIONS STATS */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <Award className="w-4 h-4 text-blue-600" /> Imported Division Breakdown:
                </h5>
                <div className="space-y-2 text-xs text-slate-700">
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Pre-Primary Teachers:</span>
                    <span className="font-extrabold text-slate-800">{importSummary.prePrimary} teachers</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> Primary Teachers:</span>
                    <span className="font-extrabold text-slate-800">{importSummary.primary} teachers</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-400" /> Secondary Teachers:</span>
                    <span className="font-extrabold text-slate-800">{importSummary.secondary} teachers</span>
                  </div>
                </div>
              </div>

              {/* Done action button */}
              <div className="text-center pt-2">
                <button
                  type="button"
                  id="finish-bulk-import-btn"
                  onClick={onClose}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-8 rounded-xl text-xs shadow-xs cursor-pointer transition-colors"
                >
                  Close & Finish
                </button>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
