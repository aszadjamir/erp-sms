import { Teacher, ProxyAssignment, SchedulingRule, Section, TimetableEntry, Session, TimingSlot } from '../types';
import { PERIOD_TIMINGS } from '../data/mockData';
import { validateProxyAssignmentCandidate, isTeacherActiveAndAvailable } from './timetableValidator';
import { getSessionForClass, isClassInSession } from './classRangeUtils';

export interface UnassignedPeriod {
  period: number;
  time: string;
  className: string;
  subject: string;
  section: Section;
  absentTeacherId: string;
  absentTeacherName: string;
  reason: string;
}

export interface SchedulingResult {
  assignments: ProxyAssignment[];
  unassigned: UnassignedPeriod[];
}

/**
 * Helper to convert "HH:MM AM/PM" to minutes from midnight
 */
function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const match = timeStr.trim().match(/^(\d+):(\d+)\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1]);
  const minutes = parseInt(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && hours !== 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Helper to check if two time ranges overlap
 */
function checkTimeOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  const s1 = parseTimeToMinutes(start1);
  const e1 = parseTimeToMinutes(end1);
  const s2 = parseTimeToMinutes(start2);
  const e2 = parseTimeToMinutes(end2);
  return s1 < e2 && s2 < e1;
}

/**
 * Automatically allocates substitute teachers for a list of absent teachers on a given day.
 */
export function runSmartProxyEngine(
  absentTeacherIds: string[],
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday',
  dateString: string, // YYYY-MM-DD
  teachers: Teacher[],
  rules: SchedulingRule,
  existingProxies: ProxyAssignment[] = [],
  sessions: Session[] = []
): SchedulingResult {
  const finalAssignments: ProxyAssignment[] = [];
  const unassignedPeriods: UnassignedPeriod[] = [];

  // 1. Gather all absent teachers' profiles
  const absentTeachers = teachers.filter(t => absentTeacherIds.includes(t.id));
  if (absentTeachers.length === 0) {
    return { assignments: [], unassigned: [] };
  }

  // Keep track of proxies allocated in this run to avoid double booking
  // We combine with existingProxies for the same date
  const activeDateProxies = [...existingProxies.filter(p => p.date === dateString)];

  // Helper to count how many proxies a teacher has on this day
  const getTeacherDailyProxyCount = (teacherId: string) => {
    return activeDateProxies.filter(p => p.proxyTeacherId === teacherId && p.status !== 'Rejected').length;
  };

  // Helper to check if a teacher has a proxy assigned in a specific period on this day
  const isTeacherBusyWithProxy = (teacherId: string, period: number) => {
    return activeDateProxies.some(p => p.proxyTeacherId === teacherId && p.period === period && p.status !== 'Rejected');
  };

  // Determine maximum period dynamically across sessions and timetables (e.g. 8, 10, etc.)
  let maxPeriodNumber = 8;
  sessions.forEach(s => {
    if (s.numberOfPeriods && s.numberOfPeriods > maxPeriodNumber) {
      maxPeriodNumber = s.numberOfPeriods;
    }
    s.timings?.forEach(t => {
      if (t.type === 'Period' && t.periodNumber && t.periodNumber > maxPeriodNumber) {
        maxPeriodNumber = t.periodNumber;
      }
    });
  });
  absentTeachers.forEach(at => {
    at.timetable?.forEach(e => {
      if (e.period > maxPeriodNumber) {
        maxPeriodNumber = e.period;
      }
    });
  });

  // 2. Loop through each period (1 to maxPeriodNumber) to schedule period-by-period
  for (let period = 1; period <= maxPeriodNumber; period++) {
    // If it's lunch period and rule says avoid, skip scheduling
    if (rules.avoidLunchPeriod && period === rules.lunchPeriodNumber) {
      continue;
    }

    // Find all classes that are stranded in this period because their teacher is absent
    const strandedClasses: {
      absentTeacher: Teacher;
      entry: TimetableEntry;
    }[] = [];

    absentTeachers.forEach(absentTeacher => {
      const classEntry = absentTeacher.timetable.find(e => e.day === day && e.period === period);
      if (classEntry) {
        // Check if there is already an active non-rejected proxy for this specific absent teacher, class and period
        const alreadyScheduled = activeDateProxies.some(
          p => p.absentTeacherId === absentTeacher.id && p.period === period && p.status !== 'Rejected'
        );
        if (!alreadyScheduled) {
          strandedClasses.push({ absentTeacher, entry: classEntry });
        }
      }
    });

    if (strandedClasses.length === 0) {
      continue;
    }

    // For each stranded class in this period, find the optimal substitute
    strandedClasses.forEach(({ absentTeacher, entry: classEntry }) => {
      const subject = classEntry.subject;
      const className = classEntry.className;
      const section = absentTeacher.section; // The division/section of the class

      // Find the associated session using class range mapping
      let classSession = getSessionForClass(className, sessions);
      if (!classSession) {
        classSession = sessions.find(s => s.id === classEntry.sessionId);
      }
      if (!classSession) {
        classSession = sessions.find(s => s.status === 'Active' && s.sections.includes(section));
      }
      const classSessionId = classSession?.id || 'SES001';

      // Find timing slot for this period
      const isTeachingSlot = (t: TimingSlot) => t.type === 'Period' || t.type === 'Teaching Period' || t.type === 'Laboratory';
      const periodSlot = classSession?.timings.find(t => isTeachingSlot(t) && t.periodNumber === period);
      const timeString = periodSlot ? `${periodSlot.startTime} - ${periodSlot.endTime}` : (PERIOD_TIMINGS[period] || '');

      // Find all available candidates for this period
      const candidates = teachers.filter(candidate => {
        // Rule: Must be active and present (never absent, on leave, archived, or deactivated)
        if (absentTeacherIds.includes(candidate.id)) return false;
        if (candidate.status !== 'Present') return false;
        if ((candidate as any).isArchived || (candidate as any).isInactive || (candidate as any).archived || (candidate as any).status === 'Archived' || (candidate as any).status === 'Inactive') return false;

        // Rule: Must be assigned to the class's session (or teach in the class range) unless cross-session substitution is explicitly allowed
        const isSec = candidate.section === 'Secondary' || (candidate.sections && candidate.sections.includes('Secondary'));
        const allowedSessions = candidate.sessions || (isSec ? ['SES002'] : ['SES001']);
        
        const isSameSession = allowedSessions.includes(classSessionId) ||
          candidate.timetable?.some(ce => {
            const s = getSessionForClass(ce.className, sessions);
            return s?.id === classSessionId;
          });

        if (!isSameSession && !rules.allowCrossSessionSubstitution) {
          return false;
        }

        // Rule: Must not have their own class during this period OR at overlapping timings
        const hasOwnClassOverlap = candidate.timetable.some(ce => {
          if (ce.day !== day) return false;

          // If we have timing slots, check for precise overlap
          if (periodSlot && ce.sessionId) {
            const ceSession = sessions.find(s => s.id === ce.sessionId);
            if (ceSession) {
              const ceSlot = ceSession.timings.find(t => t.type === 'Period' && t.periodNumber === ce.period);
              if (ceSlot) {
                return checkTimeOverlap(periodSlot.startTime, periodSlot.endTime, ceSlot.startTime, ceSlot.endTime);
              }
            }
          }
          return ce.period === period;
        });
        if (hasOwnClassOverlap) return false;

        // Rule: Must not be already assigned a proxy in this exact period OR at an overlapping timing slot
        const hasProxyOverlap = activeDateProxies.some(pa => {
          if (pa.proxyTeacherId !== candidate.id || pa.status === 'Rejected') return false;

          if (periodSlot && pa.sessionId) {
            const paSession = sessions.find(s => s.id === pa.sessionId);
            if (paSession) {
              const paSlot = paSession.timings.find(t => t.type === 'Period' && t.periodNumber === pa.period);
              if (paSlot) {
                return checkTimeOverlap(periodSlot.startTime, periodSlot.endTime, paSlot.startTime, paSlot.endTime);
              }
            }
          }
          return pa.period === period;
        });
        if (hasProxyOverlap) return false;

        // Rule: Must not exceed daily limit of proxies for this session or rules
        const dailyCount = getTeacherDailyProxyCount(candidate.id);
        const maxLimit = classSession ? classSession.maxProxyLimit : rules.maxProxiesPerDay;
        if (dailyCount >= maxLimit) return false;

        // Rule: Section constraint
        if (rules.avoidOutOfSection && !rules.allowCrossSectionFallback) {
          const hasSectionMatch = candidate.section === section || (candidate.sections && candidate.sections.includes(section));
          if (!hasSectionMatch) return false;
        }

        return true;
      });

      if (candidates.length === 0) {
        unassignedPeriods.push({
          period,
          time: timeString,
          className,
          subject,
          section,
          absentTeacherId: absentTeacher.id,
          absentTeacherName: absentTeacher.name,
          reason: `No available teachers are free in the ${classSession?.name || 'session'} timing (${timeString}).`,
        });
        return;
      }

      // Rank candidates according to White Paper Section 5 decision priority:
      // 1. Match the relevant academic session
      // 2. Check whether the candidate is free during the affected period
      // 3. Prefer primary subject compatibility where appropriate
      // 4. Consider secondary/additional subject compatibility
      // 5. Consider department relevance
      // 6. Check timetable conflicts and availability restrictions
      // 7. Consider existing teaching and proxy workload
      // 8. Return or assign an appropriate candidate according to school rules
      const rankedCandidates = candidates.map(candidate => {
        let score = 0; // LOWER score is better priority

        // Priority 1: Match the relevant academic session (White Paper Step 1)
        const classSession = getSessionForClass(className, sessions);
        const candidateSessionList = candidate.sessions && candidate.sessions.length > 0
          ? candidate.sessions
          : (candidate.section === 'Secondary' || (candidate.sections && candidate.sections.includes('Secondary')) ? ['SES002'] : ['SES001']);
        // Get the first (primary) session ID from the candidate's session list
        const candidateSessionId = candidateSessionList[0];
        // Get the session ID from the teacher's timetable entry for this class
        const timetableSessionId = candidate.timetable?.find(ce => {
          const s = getSessionForClass(ce.className, sessions);
          return s?.id === classSessionId;
        })?.sessionId;
        // Match: candidate's primary session matches the class session, OR timetable session matches
        const sessionMatch = (classSession?.id && candidateSessionList.includes(classSession.id)) ||
          (timetableSessionId && classSession?.id === timetableSessionId);
        if (sessionMatch) {
          score -= 1000;
        }

        // Priority 2: Check candidate is free during affected period (White Paper Step 2)
        // Already filtered in candidate generation (overlaps, proxy conflicts) so all candidates are free here.
        // No additional score bonus needed — it's a prerequisite, not a differentiator.

        // Priority 3: Prefer primary subject compatibility where appropriate (White Paper Step 3)
        const primarySubjectMatch = candidate.subjects.includes(subject);
        if (primarySubjectMatch) {
          score -= 200;
        }

        // Priority 4: Consider secondary/additional subject compatibility (White Paper Step 4)
        const secondarySubjectMatch = candidate.subjects.some(s => {
          if (s === subject) return false;
          const sLower = s.toLowerCase();
          const subLower = subject.toLowerCase();
          // Require at least 4 characters for prefix matching to avoid false positives
          // e.g., "Sci" matching "Computer Science" incorrectly
          if (sLower.length >= 4 && subLower.startsWith(sLower)) return true;
          if (sLower.length >= 4 && subLower.includes(sLower)) return true;
          return false;
        });
        if (secondarySubjectMatch) {
          score -= 100;
        }

        // Priority 5: Consider department relevance (White Paper Step 5)
        const deptMatch = candidate.department === absentTeacher.department;
        if (deptMatch) {
          score -= 50;
        }

        // Priority 6: Timetable conflicts and availability already ensured in candidate filtering
        // (White Paper Step 6) - no score change, just validation passed

        // Priority 7: Consider existing teaching and proxy workload (White Paper Step 7)
        const dailyCount = getTeacherDailyProxyCount(candidate.id);
        const totalProxyCount = (candidate.proxyCount || 0) + dailyCount;
        score += totalProxyCount * 10; // Prefer teachers with lower proxy count

        // Priority 7 continued: Prefer teachers with lower teaching hours
        score += ((candidate.totalTeachingHours || 0) / 100);

        // Priority 8: Candidate selected according to school rules (White Paper Step 8)
        // No score change - assignment is handled after ranking

        return { candidate, score, sessionMatch, subjectMatch: primarySubjectMatch, deptMatch, secondarySubjectMatch };
      }).sort((a, b) => a.score - b.score);

      const bestChoice = rankedCandidates[0];

      if (bestChoice) {
        const substitute = bestChoice.candidate;
        
        // Generate proxy assignment
        const newProxy: ProxyAssignment = {
          id: `PRX${Math.floor(100000 + Math.random() * 900000)}`,
          date: dateString,
          period,
          time: timeString,
          absentTeacherId: absentTeacher.id,
          absentTeacherName: absentTeacher.name,
          proxyTeacherId: substitute.id,
          proxyTeacherName: substitute.name,
          className,
          subject,
          status: 'Assigned',
          section,
          method: 'Auto',
          sessionId: classSessionId,
          notified: {
            app: true,
            sms: false,
            whatsapp: false,
            email: true,
          }
        };

        finalAssignments.push(newProxy);
        activeDateProxies.push(newProxy); // Add to local tracker to affect subsequent period evaluations
      } else {
        unassignedPeriods.push({
          period,
          time: timeString,
          className,
          subject,
          section,
          absentTeacherId: absentTeacher.id,
          absentTeacherName: absentTeacher.name,
          reason: 'All potential candidates exceed workloads or scheduling rules.',
        });
      }
    });
  }

  return {
    assignments: finalAssignments,
    unassigned: unassignedPeriods,
  };
}

/**
 * Checks for a specific teacher what proxy classes they have been assigned.
 */
export function getProxiesForTeacher(teacherId: string, proxies: ProxyAssignment[]): ProxyAssignment[] {
  return proxies.filter(p => p.proxyTeacherId === teacherId);
}

/**
 * Checks for a specific teacher what classes they are missing that have been proxied.
 */
export function getMissingClassesForTeacher(teacherId: string, proxies: ProxyAssignment[]): ProxyAssignment[] {
  return proxies.filter(p => p.absentTeacherId === teacherId);
}
