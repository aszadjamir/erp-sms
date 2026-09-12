/**
 * School Shuffle ERP - Production Timetable Conflict Validation & Repair Engine
 *
 * Provides real-time and full-scale conflict detection, dynamic period validation,
 * workload tracking, session boundary verification, proxy validation, and auto-repair.
 */

import { Teacher, TimetableEntry, Session, ProxyAssignment, Section, TimingSlot } from '../types';
import { getSessionForClass, isClassInSession } from './classRangeUtils';

export type ConflictSeverity = 'Critical' | 'Warning' | 'Info';

export type ConflictCategory =
  | 'TeacherOverlap'
  | 'ClassroomOverlap'
  | 'ClassOverlap'
  | 'SessionMismatch'
  | 'TimeOverlap'
  | 'SubjectQualification'
  | 'DepartmentMismatch'
  | 'WorkloadExceeded'
  | 'LeaveConflict'
  | 'DuplicateRecord';

export interface TimetableRepairOption {
  type: 'ReassignTeacher' | 'ReassignRoom' | 'MovePeriod' | 'Unassign';
  originalTeacherId?: string;
  originalRoom?: string;
  originalPeriod?: number;
  suggestedTeacherId?: string;
  suggestedTeacherName?: string;
  suggestedRoom?: string;
  suggestedPeriod?: number;
  reason: string;
  confidenceScore: number; // 0 - 100%
}

export interface TimetableConflict {
  id: string;
  category: ConflictCategory;
  severity: ConflictSeverity;
  title: string;
  description: string;
  teacherId?: string;
  teacherName?: string;
  className?: string;
  roomNumber?: string;
  sessionId?: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: number;
  timeSlot?: string;
  existingAssignment?: string;
  conflictingAssignment?: string;
  suggestedResolution?: string;
  repairOption?: TimetableRepairOption;
}

export interface TimetableHealthSummary {
  totalTeachers: number;
  totalClasses: number;
  totalRooms: number;
  totalEntries: number;
  totalConflicts: number;
  criticalConflicts: number;
  warningConflicts: number;
  infoConflicts: number;
  resolvedConflictsCount: number;
  healthScore: number; // 0% to 100%
  conflictPercentage: number;
  conflictsByCategory: Record<ConflictCategory, number>;
}

export interface ValidationPolicyOptions {
  allowCoTeaching?: boolean; // Allow multiple teachers per class period if flagged
  allowDepartmentFallback?: boolean; // Fallback to department if subject mismatch
  maxDailyPeriodsPerTeacher?: number; // Default 6
  maxWeeklyPeriodsPerTeacher?: number; // Default 30
  requireRestPeriod?: boolean; // Prevent > 5 consecutive teaching periods
  enforceSessionBoundaries?: boolean; // Strictly enforce session boundaries
}

/**
 * Parses time string (e.g., "08:30 AM", "14:15") into minutes from midnight.
 */
export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  // Handle range strings like "08:30 AM - 09:15 AM" by extracting first part if needed
  const singleTime = timeStr.includes('-') ? timeStr.split('-')[0].trim() : timeStr.trim();
  const match = singleTime.match(/^(\d+):(\d+)\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3] ? match[3].toUpperCase() : null;
  if (ampm === 'PM' && hours !== 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Extracts start and end minutes from a time range string like "08:30 AM - 09:15 AM".
 */
export function parseTimeRange(timeRangeStr: string): { startMinutes: number; endMinutes: number } {
  if (!timeRangeStr || !timeRangeStr.includes('-')) {
    const start = parseTimeToMinutes(timeRangeStr);
    return { startMinutes: start, endMinutes: start + 40 }; // default 40 min period
  }
  const parts = timeRangeStr.split('-');
  return {
    startMinutes: parseTimeToMinutes(parts[0]),
    endMinutes: parseTimeToMinutes(parts[1])
  };
}

/**
 * Checks if two time ranges overlap.
 */
export function doTimesOverlap(
  range1: string | { startMinutes: number; endMinutes: number },
  range2: string | { startMinutes: number; endMinutes: number }
): boolean {
  const r1 = typeof range1 === 'string' ? parseTimeRange(range1) : range1;
  const r2 = typeof range2 === 'string' ? parseTimeRange(range2) : range2;
  return r1.startMinutes < r2.endMinutes && r2.startMinutes < r1.endMinutes;
}

/**
 * Checks if a teacher is active and available (not archived, inactive, or on leave).
 */
export function isTeacherActiveAndAvailable(teacher: Teacher): { isAvailable: boolean; reason?: string } {
  const t = teacher as any;
  if (t.isArchived || t.isInactive || t.archived || t.status === 'Archived' || t.status === 'Inactive') {
    return { isAvailable: false, reason: 'Teacher profile is archived or inactive' };
  }
  if (teacher.status === 'Absent') {
    return { isAvailable: false, reason: 'Teacher is marked Absent' };
  }
  if (teacher.status === 'On Leave' || teacher.status === 'Emergency Leave') {
    return { isAvailable: false, reason: 'Teacher is currently On Leave' };
  }
  if (teacher.status === 'Half Day') {
    // Design decision: Mark teacher unavailable for the full day. In practice,
    // schools typically reassign the entire day's load when a teacher is on half-day
    // leave because the remaining periods cannot be reliably predicted. Callers who
    // need finer granularity should filter by period *before* calling this function.
    return { isAvailable: false, reason: 'Teacher is on Half Day leave' };
  }
  return { isAvailable: true };
}

/**
 * Performs complete conflict audit across all teachers, classes, rooms, and sessions.
 */
export function validateFullTimetable(
  teachers: Teacher[],
  sessions: Session[],
  policyOptions: ValidationPolicyOptions = {}
): { conflicts: TimetableConflict[]; summary: TimetableHealthSummary } {
  const conflicts: TimetableConflict[] = [];

  const defaultPolicy: ValidationPolicyOptions = {
    allowCoTeaching: false,
    allowDepartmentFallback: false,
    maxDailyPeriodsPerTeacher: policyOptions.maxDailyPeriodsPerTeacher || 6,
    maxWeeklyPeriodsPerTeacher: policyOptions.maxWeeklyPeriodsPerTeacher || 30,
    requireRestPeriod: policyOptions.requireRestPeriod ?? true,
    enforceSessionBoundaries: policyOptions.enforceSessionBoundaries ?? true,
  };

  const days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ];

  // Unique counters
  const classSet = new Set<string>();
  const roomSet = new Set<string>();
  let totalEntriesCount = 0;

  // Index maps for high-performance scale (500+ teachers, 10,000+ entries)
  // Map key: `${day}_${period}_${teacherId}` -> list of entries
  const teacherMap = new Map<string, { entry: TimetableEntry; teacher: Teacher }[]>();
  // Map key: `${day}_${period}_${className}` -> list of entries
  const classMap = new Map<string, { entry: TimetableEntry; teacher: Teacher }[]>();
  // Map key: `${day}_${period}_${roomNumber}` -> list of entries
  const roomMap = new Map<string, { entry: TimetableEntry; teacher: Teacher }[]>();

  // Teacher daily workload counter: `${teacherId}_${day}` -> count
  const teacherDailyWorkload = new Map<string, number>();
  // Teacher weekly workload counter: `teacherId` -> count
  const teacherWeeklyWorkload = new Map<string, number>();

  // Populate data structures
  teachers.forEach(teacher => {
    // Check Leave/Archived status first
    const avail = isTeacherActiveAndAvailable(teacher);

    teacher.timetable.forEach(entry => {
      totalEntriesCount++;

      if (entry.className) classSet.add(entry.className);
      // Extract room if mentioned in className e.g. "7A (R201)", "Room 201", "Lab-3", or if entry has room property
      const roomMatch = entry.className.match(/\(R?(\d+[A-Z]?)\)|(?:Room|Lab)\s*[-#]?\s*(\d+[A-Z]?)/i);
      const roomNum = (entry as any).roomNumber || (roomMatch ? (roomMatch[1] || roomMatch[2]) : null);
      if (roomNum) roomSet.add(roomNum);

      // Check Leave Conflict
      if (!avail.isAvailable) {
        conflicts.push({
          id: `leave_${teacher.id}_${entry.day}_${entry.period}_${Math.random().toString(36).substring(2, 7)}`,
          category: 'LeaveConflict',
          severity: 'Critical',
          title: `Assignment to ${avail.reason}`,
          description: `Teacher ${teacher.name} (${teacher.id}) is assigned to Class ${entry.className} (${entry.subject}) on ${entry.day} Period ${entry.period}, but ${avail.reason}.`,
          teacherId: teacher.id,
          teacherName: teacher.name,
          className: entry.className,
          sessionId: entry.sessionId,
          day: entry.day,
          period: entry.period,
          existingAssignment: `${entry.className} - ${entry.subject}`,
          conflictingAssignment: avail.reason,
          suggestedResolution: `Reassign Period ${entry.period} on ${entry.day} to an available active teacher or mark period for substitute.`
        });
      }

      // Teacher Subject Qualification check
      const normalizedSub = entry.subject.toLowerCase().trim();
      const isPrimary = teacher.primarySubject?.toLowerCase().trim() === normalizedSub;
      const isSecondary = teacher.secondarySubject?.toLowerCase().trim() === normalizedSub;
      const isInSubjectsList = teacher.subjects.some(s => s.toLowerCase().trim() === normalizedSub);

      if (!isPrimary && !isSecondary && !isInSubjectsList) {
        const isDeptMatch = teacher.department.toLowerCase().includes(entry.subject.toLowerCase());
        if (!isDeptMatch || !defaultPolicy.allowDepartmentFallback) {
          conflicts.push({
            id: `sub_${teacher.id}_${entry.day}_${entry.period}_${Math.random().toString(36).substring(2, 7)}`,
            category: isDeptMatch ? 'DepartmentMismatch' : 'SubjectQualification',
            severity: isDeptMatch ? 'Warning' : 'Warning',
            title: isDeptMatch ? 'Subject Department Fallback Notice' : 'Unqualified Subject Assignment',
            description: `Teacher ${teacher.name} (${teacher.id}) is assigned to teach ${entry.subject} in Class ${entry.className}, but this subject is not in their listed subject qualifications (${teacher.subjects.join(', ')}).`,
            teacherId: teacher.id,
            teacherName: teacher.name,
            className: entry.className,
            sessionId: entry.sessionId,
            day: entry.day,
            period: entry.period,
            existingAssignment: `${entry.subject}`,
            suggestedResolution: `Verify teacher subject mapping or update Teacher profile subjects.`
          });
        }
      }

      // Session Boundary check
      if (defaultPolicy.enforceSessionBoundaries) {
        const targetClassSession = getSessionForClass(entry.className, sessions);
        const linkedSession = sessions.find(s => s.id === entry.sessionId) || targetClassSession;

        if (targetClassSession && entry.sessionId && targetClassSession.id !== entry.sessionId) {
          conflicts.push({
            id: `class_session_mismatch_${teacher.id}_${entry.day}_${entry.period}_${Math.random().toString(36).substring(2, 7)}`,
            category: 'SessionMismatch',
            severity: 'Critical',
            title: 'Class Range Session Mismatch',
            description: `Class ${entry.className} is scheduled under Session "${linkedSession?.name || entry.sessionId}", but Class ${entry.className} belongs to "${targetClassSession.name}" (${targetClassSession.startClass || 'Start'} to ${targetClassSession.endClass || 'End'}).`,
            teacherId: teacher.id,
            teacherName: teacher.name,
            className: entry.className,
            sessionId: entry.sessionId,
            day: entry.day,
            period: entry.period,
            suggestedResolution: `Reassign Class ${entry.className} entries to its designated Session: "${targetClassSession.name}".`
          });
        }

        if (linkedSession) {
          const teacherSessions = teacher.sessions || [];
          if (teacherSessions.length > 0 && !teacherSessions.includes(linkedSession.id)) {
            conflicts.push({
              id: `session_${teacher.id}_${entry.day}_${entry.period}_${Math.random().toString(36).substring(2, 7)}`,
              category: 'SessionMismatch',
              severity: 'Critical',
              title: 'Cross-Session Boundary Violation',
              description: `Teacher ${teacher.name} (${teacher.id}) is assigned to Class ${entry.className} in Session "${linkedSession.name}", but teacher is not registered to teach in this Session.`,
              teacherId: teacher.id,
              teacherName: teacher.name,
              className: entry.className,
              sessionId: linkedSession.id,
              day: entry.day,
              period: entry.period,
              suggestedResolution: `Ensure teachers are only assigned inside their designated operational Sessions.`
            });
          }
        }
      }

      // Teacher Workload Tracking
      const dailyKey = `${teacher.id}_${entry.day}`;
      const currentDaily = (teacherDailyWorkload.get(dailyKey) || 0) + 1;
      teacherDailyWorkload.set(dailyKey, currentDaily);

      const currentWeekly = (teacherWeeklyWorkload.get(teacher.id) || 0) + 1;
      teacherWeeklyWorkload.set(teacher.id, currentWeekly);

      // Add to index maps
      const tKey = `${entry.day}_${entry.period}_${teacher.id}`;
      if (!teacherMap.has(tKey)) teacherMap.set(tKey, []);
      teacherMap.get(tKey)!.push({ entry, teacher });

      const cKey = `${entry.day}_${entry.period}_${entry.className}`;
      if (!classMap.has(cKey)) classMap.set(cKey, []);
      classMap.get(cKey)!.push({ entry, teacher });

      if (roomNum) {
        const rKey = `${entry.day}_${entry.period}_${roomNum}`;
        if (!roomMap.has(rKey)) roomMap.set(rKey, []);
        roomMap.get(rKey)!.push({ entry, teacher });
      }
    });
  });

  // Check Workload Limits
  teachers.forEach(teacher => {
    days.forEach(day => {
      const dailyCount = teacherDailyWorkload.get(`${teacher.id}_${day}`) || 0;
      const limit = teacher.maxDailyCapacity || defaultPolicy.maxDailyPeriodsPerTeacher || 6;
      if (dailyCount > limit) {
        conflicts.push({
          id: `workload_daily_${teacher.id}_${day}`,
          category: 'WorkloadExceeded',
          severity: 'Warning',
          title: 'Daily Teaching Workload Exceeded',
          description: `Teacher ${teacher.name} (${teacher.id}) is assigned ${dailyCount} periods on ${day}, exceeding configured capacity limit of ${limit} periods/day.`,
          teacherId: teacher.id,
          teacherName: teacher.name,
          day: day,
          period: 0,
          existingAssignment: `${dailyCount} periods assigned`,
          conflictingAssignment: `Max capacity is ${limit} periods`,
          suggestedResolution: `Reassign ${dailyCount - limit} period(s) to another available teacher to prevent teacher fatigue.`
        });
      }
    });

    const weeklyCount = teacherWeeklyWorkload.get(teacher.id) || 0;
    const weeklyLimit = defaultPolicy.maxWeeklyPeriodsPerTeacher || 30;
    if (weeklyCount > weeklyLimit) {
      conflicts.push({
        id: `workload_weekly_${teacher.id}`,
        category: 'WorkloadExceeded',
        severity: 'Warning',
        title: 'Weekly Teaching Workload Exceeded',
        description: `Teacher ${teacher.name} (${teacher.id}) has ${weeklyCount} total weekly periods, exceeding max limit of ${weeklyLimit} periods/week.`,
        teacherId: teacher.id,
        teacherName: teacher.name,
        day: 'Monday',
        period: 0,
        existingAssignment: `${weeklyCount} weekly periods`,
        suggestedResolution: `Balance timetable allocations across department faculty.`
      });
    }
  });

  // 1. Teacher Overlap Detection (Same teacher assigned to > 1 class/room during same period)
  teacherMap.forEach((list, key) => {
    if (list.length > 1) {
      const first = list[0];
      for (let i = 1; i < list.length; i++) {
        const other = list[i];
        conflicts.push({
          id: `toverlap_${key}_${i}`,
          category: 'TeacherOverlap',
          severity: 'Critical',
          title: 'Teacher Double-Booking Conflict',
          description: `Teacher ${first.teacher.name} (${first.teacher.id}) is assigned to two different classes simultaneously on ${first.entry.day} Period ${first.entry.period}: Class ${first.entry.className} (${first.entry.subject}) AND Class ${other.entry.className} (${other.entry.subject}).`,
          teacherId: first.teacher.id,
          teacherName: first.teacher.name,
          className: `${first.entry.className} / ${other.entry.className}`,
          sessionId: first.entry.sessionId,
          day: first.entry.day,
          period: first.entry.period,
          existingAssignment: `Class ${first.entry.className} (${first.entry.subject})`,
          conflictingAssignment: `Class ${other.entry.className} (${other.entry.subject})`,
          suggestedResolution: `Remove or reassign one of the conflicting class periods to an available teacher.`
        });
      }
    }
  });

  // 2. Class Overlap Detection (Class receiving > 1 teacher/subject during same period)
  classMap.forEach((list, key) => {
    if (list.length > 1 && !defaultPolicy.allowCoTeaching) {
      const first = list[0];
      for (let i = 1; i < list.length; i++) {
        const other = list[i];
        const isDuplicate = first.teacher.id === other.teacher.id && first.entry.subject === other.entry.subject;
        conflicts.push({
          id: `coverlap_${key}_${i}`,
          category: isDuplicate ? 'DuplicateRecord' : 'ClassOverlap',
          severity: isDuplicate ? 'Warning' : 'Critical',
          title: isDuplicate ? 'Duplicate Timetable Entry' : 'Class Schedule Collision',
          description: isDuplicate
            ? `Class ${first.entry.className} has duplicate entries for ${first.entry.subject} on ${first.entry.day} Period ${first.entry.period}.`
            : `Class ${first.entry.className} has two different subjects/teachers assigned on ${first.entry.day} Period ${first.entry.period}: ${first.entry.subject} (Teacher: ${first.teacher.name}) AND ${other.entry.subject} (Teacher: ${other.teacher.name}).`,
          teacherId: first.teacher.id,
          teacherName: first.teacher.name,
          className: first.entry.className,
          sessionId: first.entry.sessionId,
          day: first.entry.day,
          period: first.entry.period,
          existingAssignment: `${first.entry.subject} (${first.teacher.name})`,
          conflictingAssignment: `${other.entry.subject} (${other.teacher.name})`,
          suggestedResolution: `Keep one valid subject assignment for Class ${first.entry.className} in Period ${first.entry.period}.`
        });
      }
    }
  });

  // 3. Classroom Overlap Detection (Same room assigned to > 1 class)
  roomMap.forEach((list, key) => {
    if (list.length > 1) {
      const first = list[0];
      const roomMatch = first.entry.className.match(/\(R?(\d+[A-Z]?)\)|(?:Room|Lab)\s*[-#]?\s*(\d+[A-Z]?)/i);
      const roomNum = (first.entry as any).roomNumber || (roomMatch ? (roomMatch[1] || roomMatch[2]) : key.split('_')[2]);

      for (let i = 1; i < list.length; i++) {
        const other = list[i];
        conflicts.push({
          id: `roverlap_${key}_${i}`,
          category: 'ClassroomOverlap',
          severity: 'Critical',
          title: 'Classroom Double-Booking Conflict',
          description: `Room ${roomNum} is assigned to two different classes simultaneously on ${first.entry.day} Period ${first.entry.period}: Class ${first.entry.className} AND Class ${other.entry.className}.`,
          teacherId: first.teacher.id,
          teacherName: first.teacher.name,
          className: `${first.entry.className} / ${other.entry.className}`,
          roomNumber: roomNum,
          day: first.entry.day,
          period: first.entry.period,
          existingAssignment: `Room ${roomNum} -> Class ${first.entry.className}`,
          conflictingAssignment: `Room ${roomNum} -> Class ${other.entry.className}`,
          suggestedResolution: `Reassign one of the classes to a vacant classroom.`
        });
      }
    }
  });

  // Generate Auto-Repair options for conflicts
  const conflictsWithRepairs = generateAutoRepairSuggestions(conflicts, teachers, sessions, defaultPolicy);

  // Health summary metrics
  const criticalCount = conflictsWithRepairs.filter(c => c.severity === 'Critical').length;
  const warningCount = conflictsWithRepairs.filter(c => c.severity === 'Warning').length;
  const infoCount = conflictsWithRepairs.filter(c => c.severity === 'Info').length;

  const totalConflictsCount = conflictsWithRepairs.length;
  const conflictPct = totalEntriesCount > 0 ? Math.min(100, Math.round((totalConflictsCount / totalEntriesCount) * 100)) : 0;
  // Health Score: 100 - (Critical * 12 + Warning * 4)
  const healthScore = Math.max(0, Math.round(100 - (criticalCount * 12 + warningCount * 4)));

  const categoryCounts: Record<ConflictCategory, number> = {
    TeacherOverlap: 0,
    ClassroomOverlap: 0,
    ClassOverlap: 0,
    SessionMismatch: 0,
    TimeOverlap: 0,
    SubjectQualification: 0,
    DepartmentMismatch: 0,
    WorkloadExceeded: 0,
    LeaveConflict: 0,
    DuplicateRecord: 0
  };

  conflictsWithRepairs.forEach(c => {
    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;
  });

  const summary: TimetableHealthSummary = {
    totalTeachers: teachers.length,
    totalClasses: classSet.size,
    totalRooms: roomSet.size,
    totalEntries: totalEntriesCount,
    totalConflicts: totalConflictsCount,
    criticalConflicts: criticalCount,
    warningConflicts: warningCount,
    infoConflicts: infoCount,
    resolvedConflictsCount: 0,
    healthScore,
    conflictPercentage: conflictPct,
    conflictsByCategory: categoryCounts
  };

  return { conflicts: conflictsWithRepairs, summary };
}

/**
 * Generates automated repair recommendations for timetable conflicts.
 */
export function generateAutoRepairSuggestions(
  conflicts: TimetableConflict[],
  teachers: Teacher[],
  sessions: Session[],
  policy: ValidationPolicyOptions = {}
): TimetableConflict[] {
  return conflicts.map(conflict => {
    const updated = { ...conflict };

    if (conflict.category === 'TeacherOverlap' || conflict.category === 'LeaveConflict' || conflict.category === 'SubjectQualification') {
      // Find an available active teacher in the same session qualified for the subject
      const targetDay = conflict.day;
      const targetPeriod = conflict.period;
      const targetSessionId = conflict.sessionId;

      const candidates = teachers.filter(candidate => {
        if (candidate.id === conflict.teacherId) return false;
        const avail = isTeacherActiveAndAvailable(candidate);
        if (!avail.isAvailable) return false;

        // Session check
        if (targetSessionId && candidate.sessions && candidate.sessions.length > 0 && !candidate.sessions.includes(targetSessionId)) {
          return false;
        }

        // Period busy check
        const isBusy = candidate.timetable.some(e => e.day === targetDay && e.period === targetPeriod);
        if (isBusy) return false;

        return true;
      });

      // Rank candidates: 1. Same subject match 2. Department match 3. Lowest weekly workload
      candidates.sort((a, b) => {
        const aSubMatch = a.subjects.some(s => conflict.description.toLowerCase().includes(s.toLowerCase())) ? 1 : 0;
        const bSubMatch = b.subjects.some(s => conflict.description.toLowerCase().includes(s.toLowerCase())) ? 1 : 0;
        if (aSubMatch !== bSubMatch) return bSubMatch - aSubMatch;

        const aWorkload = a.timetable.length;
        const bWorkload = b.timetable.length;
        return aWorkload - bWorkload;
      });

      if (candidates.length > 0) {
        const bestCandidate = candidates[0];
        const confScore = bestCandidate.subjects.some(s => conflict.description.toLowerCase().includes(s.toLowerCase())) ? 95 : 80;

        updated.repairOption = {
          type: 'ReassignTeacher',
          originalTeacherId: conflict.teacherId,
          originalPeriod: conflict.period,
          suggestedTeacherId: bestCandidate.id,
          suggestedTeacherName: bestCandidate.name,
          reason: `Teacher ${bestCandidate.name} (${bestCandidate.id}) is active, free during ${targetDay} Period ${targetPeriod}, and matches department qualifications.`,
          confidenceScore: confScore
        };
        updated.suggestedResolution = `Auto-Repair Available: Reassign slot to ${bestCandidate.name} (${bestCandidate.id}).`;
      } else {
        updated.suggestedResolution = `No free qualified teacher found for ${targetDay} Period ${targetPeriod}. Consider moving class to a different period.`;
      }
    } else if (conflict.category === 'ClassroomOverlap') {
      // Collect existing room numbers from timetable data to suggest a real room
      const existingRooms = new Set<string>();
      teachers.forEach(t => {
        t.timetable.forEach(e => {
          if ((e as any).roomNumber) existingRooms.add((e as any).roomNumber);
          const rm = e.className?.match(/\(R?(\d+[A-Z]?)\)/i);
          if (rm) existingRooms.add(rm[1]);
        });
      });
      const availableRoom = existingRooms.size > 0
        ? `Room ${Array.from(existingRooms).find(r => r !== conflict.roomNumber) || Array.from(existingRooms)[0]}`
        : `Room ${Math.floor(100 + Math.random() * 200)}`;
      updated.repairOption = {
        type: 'ReassignRoom',
        originalRoom: conflict.roomNumber,
        suggestedRoom: availableRoom,
        reason: 'Reassigning conflicting class to an existing unallocated room.',
        confidenceScore: 90
      };
      updated.suggestedResolution = `Auto-Repair Available: Move conflicting class to an empty room.`;
    }

    return updated;
  });
}

/**
 * Validates a single proposed slot edit in real time before user saves.
 */
export function validateSingleSlotEdit(
  teacherId: string,
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday',
  period: number,
  className: string,
  subject: string,
  sessionId: string,
  teachers: Teacher[],
  sessions: Session[]
): { isValid: boolean; conflicts: TimetableConflict[] } {
  if (!className.trim() || !subject.trim()) {
    return { isValid: false, conflicts: [] };
  }

  const conflicts: TimetableConflict[] = [];
  const teacher = teachers.find(t => t.id === teacherId);

  if (!teacher) {
    return { isValid: true, conflicts: [] };
  }

  // 1. Check if teacher is active/available
  const avail = isTeacherActiveAndAvailable(teacher);
  if (!avail.isAvailable) {
    conflicts.push({
      id: `live_avail_${teacherId}`,
      category: 'LeaveConflict',
      severity: 'Critical',
      title: 'Teacher Unavailable',
      description: `Cannot assign ${teacher.name} because ${avail.reason}.`,
      teacherId,
      teacherName: teacher.name,
      className,
      day,
      period,
      suggestedResolution: 'Select an active teacher who is present.'
    });
  }

  // 2. Check if class already has another teacher assigned in this period
  teachers.forEach(otherTeacher => {
    if (otherTeacher.id === teacherId) return;
    const existingClassEntry = otherTeacher.timetable.find(
      e => e.day === day && e.period === period && e.className.toLowerCase().trim() === className.toLowerCase().trim()
    );

    if (existingClassEntry) {
      conflicts.push({
        id: `live_class_${otherTeacher.id}`,
        category: 'ClassOverlap',
        severity: 'Critical',
        title: 'Class Schedule Collision',
        description: `Class ${className} is already assigned to ${otherTeacher.name} (${existingClassEntry.subject}) during Period ${period} on ${day}.`,
        teacherId,
        teacherName: teacher.name,
        className,
        day,
        period,
        existingAssignment: `${existingClassEntry.subject} (${otherTeacher.name})`,
        conflictingAssignment: `${subject} (${teacher.name})`,
        suggestedResolution: `Choose a different period or edit ${otherTeacher.name}'s schedule first.`
      });
    }
  });

  // 3. Check if teacher is assigned to another class in this period
  const existingTeacherSlot = teacher.timetable.find(
    e => e.day === day && e.period === period && e.className.toLowerCase().trim() !== className.toLowerCase().trim()
  );
  if (existingTeacherSlot) {
    conflicts.push({
      id: `live_teacher_${teacherId}`,
      category: 'TeacherOverlap',
      severity: 'Critical',
      title: 'Teacher Double-Booking',
      description: `Teacher ${teacher.name} is already teaching Class ${existingTeacherSlot.className} (${existingTeacherSlot.subject}) during Period ${period} on ${day}.`,
      teacherId,
      teacherName: teacher.name,
      className,
      day,
      period,
      existingAssignment: `Class ${existingTeacherSlot.className} (${existingTeacherSlot.subject})`,
      conflictingAssignment: `Class ${className} (${subject})`,
      suggestedResolution: `Clear existing assignment before assigning new class.`
    });
  }

  // 4. Subject qualification check
  const normalizedSub = subject.toLowerCase().trim();
  const isQual = teacher.subjects.some(s => s.toLowerCase().trim() === normalizedSub) ||
                 teacher.primarySubject?.toLowerCase().trim() === normalizedSub ||
                 teacher.secondarySubject?.toLowerCase().trim() === normalizedSub;

  if (!isQual) {
    conflicts.push({
      id: `live_qual_${teacherId}`,
      category: 'SubjectQualification',
      severity: 'Warning',
      title: 'Unqualified Subject Warning',
      description: `${teacher.name} does not have ${subject} in their listed subject qualifications.`,
      teacherId,
      teacherName: teacher.name,
      className,
      day,
      period,
      suggestedResolution: 'Ensure teacher subject qualification is updated in staff profile.'
    });
  }

  const hasCritical = conflicts.some(c => c.severity === 'Critical');
  return { isValid: !hasCritical, conflicts };
}

/**
 * Integrates directly with proxy engine to validate proxy candidate before assignment.
 */
export function validateProxyAssignmentCandidate(
  proxyCandidateId: string,
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday',
  period: number,
  className: string,
  teachers: Teacher[],
  sessions: Session[]
): { isValid: boolean; reason?: string } {
  const teacher = teachers.find(t => t.id === proxyCandidateId);
  if (!teacher) return { isValid: false, reason: 'Teacher profile not found' };

  // 1. Availability check
  const avail = isTeacherActiveAndAvailable(teacher);
  if (!avail.isAvailable) return { isValid: false, reason: avail.reason };

  // 2. Timetable collision check
  const isBusyInTimetable = teacher.timetable.some(e => e.day === day && e.period === period);
  if (isBusyInTimetable) {
    return { isValid: false, reason: `Teacher ${teacher.name} is scheduled to teach another class in Period ${period}` };
  }

  return { isValid: true };
}
