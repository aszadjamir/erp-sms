import { Session, Teacher, Section } from '../types';

export const CANONICAL_CLASSES = [
  'Pre-Nursery',
  'Nursery',
  'LKG',
  'UKG',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12'
];

const ROMAN_TO_CANONICAL: Record<string, string> = {
  'I': '1',
  'II': '2',
  'III': '3',
  'IV': '4',
  'V': '5',
  'VI': '6',
  'VII': '7',
  'VIII': '8',
  'IX': '9',
  'X': '10',
  'XI': '11',
  'XII': '12'
};

/**
 * Normalizes a class string (e.g., "Class 7A" -> "7", "Grade V-B" -> "5", "Nursery A" -> "Nursery")
 */
export function normalizeClassIdentifier(rawClass: string): string {
  if (!rawClass || !rawClass.trim()) return '';
  let clean = rawClass.trim().toLowerCase();

  // Strip common prefixes
  clean = clean.replace(/^(class|grade|std|standard)\.?\s+/gi, '');

  // Don't strip trailing letters from known pre-primary abbreviations
  const prePrimaryNames = ['lkg', 'ukg', 'nursery', 'prep', 'nurs', 'jr', 'sr'];
  if (prePrimaryNames.includes(clean)) return clean;

  // Strip section suffix if present (e.g., "7a", "7-a", "10 b", "v-c")
  clean = clean.replace(/[\s-]*[a-z]$/i, '');

  // Convert Roman numerals if matched
  const upperClean = clean.toUpperCase();
  if (ROMAN_TO_CANONICAL[upperClean]) {
    return ROMAN_TO_CANONICAL[upperClean].toLowerCase();
  }

  return clean;
}

/**
 * Find the canonical rank index (0..15) of a class name for ordering & ranges.
 */
export function getClassRankIndex(rawClass: string): number {
  const norm = normalizeClassIdentifier(rawClass);
  if (!norm) return -1;

  return CANONICAL_CLASSES.findIndex(c => {
    const cNorm = normalizeClassIdentifier(c);
    return cNorm === norm;
  });
}

/**
 * Get all canonical class names between startClass and endClass inclusive.
 */
export function getClassesBetween(startClassStr?: string, endClassStr?: string): string[] {
  if (!startClassStr || !endClassStr) return [];

  const startIdx = getClassRankIndex(startClassStr);
  const endIdx = getClassRankIndex(endClassStr);

  if (startIdx === -1 || endIdx === -1) {
    return [];
  }

  if (startIdx > endIdx) {
    return []; // Invalid range
  }

  return CANONICAL_CLASSES.slice(startIdx, endIdx + 1);
}

/**
 * Gets all normalized class strings associated with a session.
 * Combines explicit mappedClasses, startClass..endClass range, and fallback section mappings.
 */
export function getAllClassesForSession(session: Session): string[] {
  const result = new Set<string>();

  // 1. Explicit range startClass -> endClass
  if (session.startClass && session.endClass) {
    const rangeClasses = getClassesBetween(session.startClass, session.endClass);
    rangeClasses.forEach(c => result.add(normalizeClassIdentifier(c)));
  }

  // 2. Explicit mappedClasses list
  if (session.mappedClasses && Array.isArray(session.mappedClasses)) {
    session.mappedClasses.forEach(c => {
      const norm = normalizeClassIdentifier(c);
      if (norm) result.add(norm);
    });
  }

  // 3. Fallback to section defaults if no class mapping provided
  if (result.size === 0 && session.sections && session.sections.length > 0) {
    session.sections.forEach(sec => {
      if (sec === 'Pre-Primary') {
        ['pre-nursery', 'nursery', 'lkg', 'ukg'].forEach(c => result.add(c));
      } else if (sec === 'Primary') {
        ['1', '2', '3', '4', '5', '6', '7', '8'].forEach(c => result.add(c));
      } else if (sec === 'Secondary') {
        ['9', '10', '11', '12'].forEach(c => result.add(c));
      }
    });
  }

  return Array.from(result);
}

/**
 * Checks if a class (e.g. "7A", "Class 10B", "LKG") belongs to a given session.
 */
export function isClassInSession(className: string, session: Session): boolean {
  if (!className || !session) return false;
  const normClass = normalizeClassIdentifier(className);
  if (!normClass) return false;

  const sessionClasses = getAllClassesForSession(session);
  return sessionClasses.includes(normClass);
}

/**
 * Finds the active session that covers a specific class name.
 */
export function getSessionForClass(className: string, sessions: Session[]): Session | undefined {
  if (!className || !sessions || sessions.length === 0) return undefined;

  const activeSessions = sessions.filter(s => s.status === 'Active');
  
  // 1. Try exact match in mapped classes / ranges
  const matched = activeSessions.find(s => isClassInSession(className, s));
  if (matched) return matched;

  // 2. No match found — return undefined so callers know there's no matching session
  return undefined;
}

/**
 * Validates session configurations for overlaps, missing classes, and invalid ranges.
 */
export function validateClassRanges(sessions: Session[]): {
  overlaps: string[];
  uncovered: string[];
  invalidRanges: string[];
} {
  const overlaps: string[] = [];
  const uncovered: string[] = [];
  const invalidRanges: string[] = [];

  const activeSessions = sessions.filter(s => s.status === 'Active');

  // Check invalid ranges
  activeSessions.forEach(s => {
    if (s.startClass && s.endClass) {
      const sIdx = getClassRankIndex(s.startClass);
      const eIdx = getClassRankIndex(s.endClass);
      if (sIdx !== -1 && eIdx !== -1 && sIdx > eIdx) {
        invalidRanges.push(`Session "${s.name}": Start class "${s.startClass}" is higher than End class "${s.endClass}".`);
      }
    }
  });

  // Check overlaps
  const classToSessionsMap: Record<string, string[]> = {};
  activeSessions.forEach(s => {
    const classes = getAllClassesForSession(s);
    classes.forEach(c => {
      if (!classToSessionsMap[c]) classToSessionsMap[c] = [];
      classToSessionsMap[c].push(s.name);
    });
  });

  Object.entries(classToSessionsMap).forEach(([normClass, sessionNames]) => {
    if (sessionNames.length > 1) {
      const displayClass = CANONICAL_CLASSES.find(c => normalizeClassIdentifier(c) === normClass) || normClass.toUpperCase();
      overlaps.push(`Class "${displayClass}" is mapped to multiple active sessions: ${sessionNames.join(', ')}.`);
    }
  });

  // Check uncovered classes among standard range
  CANONICAL_CLASSES.forEach(canonical => {
    const norm = normalizeClassIdentifier(canonical);
    if (!classToSessionsMap[norm] || classToSessionsMap[norm].length === 0) {
      uncovered.push(canonical);
    }
  });

  return { overlaps, uncovered, invalidRanges };
}

/**
 * Validates if a teacher's assigned classes or timetable entries match their allowed session(s).
 */
export function validateTeacherSessionMismatch(teacher: Teacher, sessions: Session[]): string[] {
  const warnings: string[] = [];
  const teacherSessions = teacher.sessions || [];

  if (teacherSessions.length === 0 || sessions.length === 0) return warnings;

  // Check timetable entries
  if (teacher.timetable) {
    teacher.timetable.forEach(entry => {
      if (!entry.className) return;
      const targetSession = getSessionForClass(entry.className, sessions);
      if (targetSession && !teacherSessions.includes(targetSession.id)) {
        const allowedNames = teacherSessions
          .map(sId => sessions.find(s => s.id === sId)?.name)
          .filter(Boolean)
          .join(', ');

        warnings.push(
          `Teacher ${teacher.name} is scheduled for Class ${entry.className} in "${targetSession.name}", but is registered only in: ${allowedNames || 'None'}.`
        );
      }
    });
  }

  return Array.from(new Set(warnings));
}
