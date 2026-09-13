import { useState, useEffect } from 'react';
import {
  Teacher,
  ProxyAssignment,
  AppNotification,
  Session,
  SessionAttendance,
  Section,
} from '../types';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getLunchPeriod(session: Session | undefined | null): number {
  if (!session?.timings) return 5;
  const lunchSlot = session.timings.find(t => t.type === 'Lunch');
  return lunchSlot?.periodNumber ?? 5;
}

function isAbsentStatus(status: string): boolean {
  return status === 'Absent' || status === 'On Leave' || status === 'Emergency Leave';
}

// ─── Types ───────────────────────────────────────────────────────────────────

export type IssueType = 'stranded' | 'conflict' | 'limit';

export interface ValidationIssue {
  type: IssueType;
  message: string;
}

export interface ScheduleEntry {
  period: number;
  time: string;
  className: string;
  subject: string;
  originalTeacher: string;
  section: Section;
  substituteTeacher: string | null;
  status: 'Scheduled' | 'Substitute Assigned' | 'Waiting' | 'Completed';
}

export interface SessionStats {
  total: number;
  present: number;
  absent: number;
  onLeave: number;
  assigned: number;
  pending: number;
  accepted: number;
}

export interface DashboardStats {
  activeSessions: Session[];
  focusedSession: Session | undefined;
  focusedSessionId: string;
  setFocusedSessionId: (id: string) => void;
  validationIssues: ValidationIssue[];
  totalValidationIssues: number;
  filteredTeachers: Teacher[];
  filteredProxies: ProxyAssignment[];
  totalTeachers: number;
  teachersPresent: number;
  teachersAbsent: number;
  halfDayTeachers: number;
  activeProxiesCount: number;
  acceptedProxiesCount: number;
  waitingClassesCount: number;
  totalFreePeriodsToday: number;
  todaySchedule: ScheduleEntry[];
  focusedStats: SessionStats | null;
}

// ─── Validation ──────────────────────────────────────────────────────────────

function detectValidationIssues(
  teachers: Teacher[],
  proxies: ProxyAssignment[],
  dayOfWeek: string,
  dateString: string,
  session: Session | undefined | null,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const todayProxies = proxies.filter(p => p.date === dateString && p.status !== 'Rejected');
  const maxProxyLimit = session?.maxProxyLimit ?? 2;
  const lunchPeriod = getLunchPeriod(session);
  const proxyCountByTeacher: Record<string, number> = {};

  todayProxies.forEach(p => {
    proxyCountByTeacher[p.proxyTeacherId] = (proxyCountByTeacher[p.proxyTeacherId] || 0) + 1;

    const proxyTeacher = teachers.find(t => t.id === p.proxyTeacherId);
    if (proxyTeacher?.timetable.some(e => e.day === dayOfWeek && e.period === p.period)) {
      issues.push({
        type: 'conflict',
        message: `${proxyTeacher.name} has their own class at Period ${p.period} (substitute conflict).`,
      });
    }

    const isDoubleBooked = todayProxies.some(
      o =>
        o.id !== p.id &&
        o.proxyTeacherId === p.proxyTeacherId &&
        o.period === p.period,
    );
    if (isDoubleBooked) {
      const msg = `${proxyTeacher?.name || p.proxyTeacherId} covers multiple classes at Period ${p.period} (double-booked).`;
      if (!issues.some(i => i.message === msg)) {
        issues.push({ type: 'conflict', message: msg });
      }
    }
  });

  Object.entries(proxyCountByTeacher).forEach(([teacherId, count]) => {
    if (count > maxProxyLimit) {
      const t = teachers.find(x => x.id === teacherId);
      issues.push({
        type: 'limit',
        message: `${t?.name || teacherId} has ${count} proxies, exceeding limit of ${maxProxyLimit}.`,
      });
    }
  });

  teachers
    .filter(t => isAbsentStatus(t.status))
    .forEach(t => {
      const todayClasses = t.timetable.filter(
        e => e.day === dayOfWeek && e.period !== lunchPeriod,
      );
      todayClasses.forEach(c => {
        const hasCover = todayProxies.some(
          p => p.absentTeacherId === t.id && p.period === c.period,
        );
        if (!hasCover) {
          issues.push({
            type: 'stranded',
            message: `Period ${c.period} — ${c.className} (${c.subject}) by ${t.name} has no substitute.`,
          });
        }
      });
    });

  return issues;
}

// ─── Schedule Builder ────────────────────────────────────────────────────────

function buildTodaySchedule(
  teachers: Teacher[],
  proxies: ProxyAssignment[],
  dayOfWeek: string,
  dateString: string,
  selectedSection: 'All' | Section,
): ScheduleEntry[] {
  const entries: ScheduleEntry[] = [];

  teachers.forEach(t => {
    if (selectedSection !== 'All' && t.section !== selectedSection) return;

    t.timetable.forEach(entry => {
      if (entry.day !== dayOfWeek) return;

      const proxy = proxies.find(
        p =>
          p.date === dateString &&
          p.absentTeacherId === t.id &&
          p.period === entry.period &&
          p.status !== 'Rejected',
      );

      const absent = isAbsentStatus(t.status);

      entries.push({
        period: entry.period,
        time: entry.time,
        className: entry.className,
        subject: entry.subject,
        originalTeacher: t.name,
        section: t.section,
        substituteTeacher: proxy?.proxyTeacherName ?? null,
        status: absent
          ? proxy
            ? proxy.status === 'Completed'
              ? 'Completed'
              : 'Substitute Assigned'
            : 'Waiting'
          : 'Scheduled',
      });
    });
  });

  return entries.sort((a, b) => a.period - b.period);
}

// ─── Session Stats ───────────────────────────────────────────────────────────

function getSessionStats(
  session: Session,
  teachers: Teacher[],
  proxies: ProxyAssignment[],
  sessionAttendance: SessionAttendance[],
  dateString: string,
): SessionStats {
  const sessionTeachers = teachers.filter(t => {
    const allowed = t.sessions || (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
    return allowed.includes(session.id);
  });

  let present = 0;
  let absent = 0;
  let onLeave = 0;

  sessionTeachers.forEach(t => {
    const record = sessionAttendance.find(
      a => a.teacherId === t.id && a.sessionId === session.id && a.date === dateString,
    );
    const status = record?.status ?? t.status;
    if (status === 'Present') present++;
    else if (status === 'Absent' || status === 'Half Day') absent++;
    else onLeave++;
  });

  const sProxies = proxies.filter(p => p.date === dateString && p.sessionId === session.id);

  return {
    total: sessionTeachers.length,
    present,
    absent,
    onLeave,
    assigned: sProxies.length,
    pending: sProxies.filter(p => p.status === 'Assigned').length,
    accepted: sProxies.filter(p => p.status === 'Accepted' || p.status === 'Completed').length,
  };
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useDashboardStats(
  teachers: Teacher[],
  proxies: ProxyAssignment[],
  selectedSection: 'All' | Section,
  dayOfWeek: string,
  dateString: string,
  sessions: Session[],
  sessionAttendance: SessionAttendance[],
  initialFocusedSessionId: string,
): DashboardStats {
  const [focusedSessionId, setFocusedSessionId] = useState(initialFocusedSessionId);
  const activeSessions = sessions.filter(s => s.status === 'Active');
  const focusedSession = sessions.find(s => s.id === focusedSessionId) || activeSessions[0];

  const filteredTeachers =
    selectedSection === 'All'
      ? teachers
      : teachers.filter(
          t => t.section === selectedSection || t.sections?.includes(selectedSection),
        );

  const filteredProxies =
    selectedSection === 'All'
      ? proxies.filter(p => p.date === dateString)
      : proxies.filter(p => p.date === dateString && p.section === selectedSection);

  const validationIssues = detectValidationIssues(
    teachers,
    proxies,
    dayOfWeek,
    dateString,
    focusedSession,
  );

  const totalTeachers = filteredTeachers.length;
  const teachersPresent = filteredTeachers.filter(t => t.status === 'Present').length;
  const teachersAbsent = filteredTeachers.filter(t => isAbsentStatus(t.status)).length;
  const halfDayTeachers = filteredTeachers.filter(t => t.status === 'Half Day').length;

  const activeProxiesCount = filteredProxies.length;
  const acceptedProxiesCount = filteredProxies.filter(
    p => p.status === 'Accepted' || p.status === 'Completed',
  ).length;

  const lunchPeriod = getLunchPeriod(focusedSession);
  let totalAffectedPeriods = 0;
  filteredTeachers
    .filter(t => isAbsentStatus(t.status))
    .forEach(t => {
      totalAffectedPeriods += t.timetable.filter(
        e => e.day === dayOfWeek && e.period !== lunchPeriod,
      ).length;
    });
  const filledPeriods = filteredProxies.filter(p => p.status !== 'Rejected').length;
  const waitingClassesCount = Math.max(0, totalAffectedPeriods - filledPeriods);

  let totalFreePeriodsToday = 0;
  filteredTeachers
    .filter(t => t.status === 'Present')
    .forEach(teacher => {
      for (let p = 1; p <= 8; p++) {
        if (p === lunchPeriod) continue;
        const hasOwnClass = teacher.timetable.some(
          e => e.day === dayOfWeek && e.period === p,
        );
        const hasProxy = filteredProxies.some(
          proxy =>
            proxy.proxyTeacherId === teacher.id &&
            proxy.period === p &&
            proxy.status !== 'Rejected',
        );
        if (!hasOwnClass && !hasProxy) totalFreePeriodsToday++;
      }
    });

  const todaySchedule = buildTodaySchedule(
    teachers,
    proxies,
    dayOfWeek,
    dateString,
    selectedSection,
  );

  const focusedStats = focusedSession
    ? getSessionStats(focusedSession, teachers, proxies, sessionAttendance, dateString)
    : null;

  return {
    activeSessions,
    focusedSession,
    focusedSessionId,
    setFocusedSessionId,
    validationIssues,
    totalValidationIssues: validationIssues.length,
    filteredTeachers,
    filteredProxies,
    totalTeachers,
    teachersPresent,
    teachersAbsent,
    halfDayTeachers,
    activeProxiesCount,
    acceptedProxiesCount,
    waitingClassesCount,
    totalFreePeriodsToday,
    todaySchedule,
    focusedStats,
  };
}
