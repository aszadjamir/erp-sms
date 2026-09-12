import { Session, TimingSlot, TimingSlotType, SessionHistoryRecord } from '../types';

/**
 * Convert time string (e.g. "08:15 AM", "14:30", "2:00 PM") to total minutes from midnight (0 - 1439).
 */
export const parseTimeToMinutes = (timeStr: string): number => {
  if (!timeStr) return 480; // Default 8:00 AM
  
  // Try 12-hour format with AM/PM
  const match12 = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const ampm = match12[3] ? match12[3].toUpperCase() : null;

    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    return (hours * 60 + minutes) % 1440;
  }

  return 480;
};

/**
 * Convert minutes from midnight to formatted 12-hour time string (e.g., "08:15 AM", "02:30 PM").
 */
export const formatMinutesToTime = (totalMin: number): string => {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  let hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const padMin = minutes.toString().padStart(2, '0');
  const padHr = hours.toString().padStart(2, '0');
  return `${padHr}:${padMin} ${ampm}`;
};

/**
 * Calculate difference in minutes between two time strings.
 */
export const calculateSlotDuration = (startTime: string, endTime: string): number => {
  const startMin = parseTimeToMinutes(startTime);
  let endMin = parseTimeToMinutes(endTime);
  if (endMin < startMin) endMin += 1440; // overnight wrap
  return endMin - startMin;
};

/**
 * Generate default timing slots for a session based on parameters.
 */
export const generateDefaultTimingSlots = (params: {
  startTime: string;
  numberOfPeriods: number;
  periodDuration: number;
  breakDuration?: number;
  assemblyDuration?: number;
  lunchDuration?: number;
  teaBreakDuration?: number;
}): TimingSlot[] => {
  const {
    startTime,
    numberOfPeriods,
    periodDuration,
    breakDuration = 15,
    assemblyDuration = 15,
    lunchDuration = 30,
    teaBreakDuration = 15
  } = params;

  const slots: TimingSlot[] = [];
  let currentMin = parseTimeToMinutes(startTime);

  // 1. Morning Assembly & Prayer
  if (assemblyDuration > 0) {
    const endMin = currentMin + assemblyDuration;
    slots.push({
      type: 'Assembly',
      label: 'Morning Assembly & Prayer',
      startTime: formatMinutesToTime(currentMin),
      endTime: formatMinutesToTime(endMin),
      durationMinutes: assemblyDuration,
      isManualOverride: false
    });
    currentMin = endMin;
  }

  let periodCounter = 1;
  const totalSlotsCount = numberOfPeriods;

  for (let i = 1; i <= totalSlotsCount; i++) {
    // Period slot
    const pEndMin = currentMin + periodDuration;
    slots.push({
      type: 'Period',
      label: `Period ${periodCounter}`,
      periodNumber: periodCounter,
      startTime: formatMinutesToTime(currentMin),
      endTime: formatMinutesToTime(pEndMin),
      durationMinutes: periodDuration,
      isManualOverride: false
    });
    currentMin = pEndMin;
    periodCounter++;

    // Insert Tea Break after ~1/3 periods if periods > 4
    if (i === 2 && totalSlotsCount >= 6 && teaBreakDuration > 0) {
      const tbEndMin = currentMin + teaBreakDuration;
      slots.push({
        type: 'Tea Break',
        label: 'Short Tea Break',
        startTime: formatMinutesToTime(currentMin),
        endTime: formatMinutesToTime(tbEndMin),
        durationMinutes: teaBreakDuration,
        isManualOverride: false
      });
      currentMin = tbEndMin;
    }

    // Insert Lunch Break around halfway point, or at last period for short schedules
    const halfMark = Math.floor(totalSlotsCount / 2);
    const lunchSlot = totalSlotsCount <= 4 ? totalSlotsCount : halfMark;
    if (i === lunchSlot && lunchDuration > 0) {
      const lunchEndMin = currentMin + lunchDuration;
      slots.push({
        type: 'Lunch',
        label: 'Lunch Break',
        startTime: formatMinutesToTime(currentMin),
        endTime: formatMinutesToTime(lunchEndMin),
        durationMinutes: lunchDuration,
        isManualOverride: false
      });
      currentMin = lunchEndMin;
    }
  }

  return slots;
};

/**
 * Recalculate session timings.
 * If preserveManual is true, retains manual override durations and recalculates sequential flow.
 * If preserveManual is false, generates default slots according to session parameters.
 */
export const recalculateSessionTimings = (session: Session, preserveManual: boolean = true): Session => {
  let updatedSlots: TimingSlot[] = [];
  const startMin = parseTimeToMinutes(session.startTime);

  if (!preserveManual || !session.timings || session.timings.length === 0) {
    // Fully regenerate from session parameters
    updatedSlots = generateDefaultTimingSlots({
      startTime: session.startTime,
      numberOfPeriods: session.numberOfPeriods,
      periodDuration: session.periodDuration,
      breakDuration: session.breakDuration,
      assemblyDuration: session.assemblyDuration ?? 15,
      lunchDuration: session.lunchDuration ?? 30,
      teaBreakDuration: session.teaBreakDuration ?? 15
    });
  } else {
    // Preserve existing slot types, labels, and manual overrides; recalculate sequential start/end times
    let currentMin = startMin;
    let periodNum = 1;

    updatedSlots = session.timings.map(slot => {
      let duration = slot.durationMinutes;
      if (!duration || duration <= 0) {
        duration = calculateSlotDuration(slot.startTime, slot.endTime);
      }

      // If slot is a teaching period, re-number sequentially if missing or if period
      let assignedPeriodNumber = slot.periodNumber;
      if (slot.type === 'Period' || slot.type === 'Teaching Period' || slot.type === 'Laboratory') {
        assignedPeriodNumber = periodNum++;
      }

      const slotStart = formatMinutesToTime(currentMin);
      const slotEndMin = currentMin + duration;
      const slotEnd = formatMinutesToTime(slotEndMin);
      currentMin = slotEndMin;

      return {
        ...slot,
        periodNumber: assignedPeriodNumber,
        startTime: slotStart,
        endTime: slotEnd,
        durationMinutes: duration
      };
    });
  }

  const finalStart = updatedSlots[0]?.startTime || session.startTime;
  const finalEnd = updatedSlots[updatedSlots.length - 1]?.endTime || session.endTime;
  const countPeriods = updatedSlots.filter(s => s.type === 'Period' || s.type === 'Teaching Period' || s.type === 'Laboratory').length;

  return {
    ...session,
    startTime: finalStart,
    endTime: finalEnd,
    numberOfPeriods: countPeriods > 0 ? countPeriods : session.numberOfPeriods,
    timings: updatedSlots
  };
};

import { getClassRankIndex, validateClassRanges } from './classRangeUtils';

/**
 * Validate session configuration before save.
 */
export const validateSessionConfig = (session: Partial<Session>, existingSessions: Session[]): string[] => {
  const errors: string[] = [];

  if (!session.name || !session.name.trim()) {
    errors.push('Session name cannot be empty.');
  }

  if (session.code && session.code.trim()) {
    const dupCode = existingSessions.find(s => s.id !== session.id && s.code?.toLowerCase() === session.code?.trim().toLowerCase());
    if (dupCode) {
      errors.push(`Session Code "${session.code}" is already in use by another session.`);
    }
  }

  const dupName = existingSessions.find(s => s.id !== session.id && s.name.trim().toLowerCase() === session.name?.trim().toLowerCase());
  if (dupName) {
    errors.push(`Session Name "${session.name}" already exists.`);
  }

  // Class Range Validation
  if (session.startClass && session.endClass) {
    const sIdx = getClassRankIndex(session.startClass);
    const eIdx = getClassRankIndex(session.endClass);
    if (sIdx !== -1 && eIdx !== -1 && sIdx > eIdx) {
      errors.push(`Starting Class ("${session.startClass}") cannot be higher than Ending Class ("${session.endClass}").`);
    }
  }

  // Check overlaps across all active sessions including this updated one
  if (session.status === 'Active') {
    const candidateSessions = existingSessions
      .filter(s => s.id !== session.id)
      .concat([session as Session]);
    const rangeAudit = validateClassRanges(candidateSessions);
    if (rangeAudit.overlaps.length > 0) {
      errors.push(...rangeAudit.overlaps);
    }
  }

  if (!session.startTime) {
    errors.push('Start time is required.');
  }
  if (!session.endTime) {
    errors.push('End time is required.');
  }

  const startMin = parseTimeToMinutes(session.startTime || '');
  const endMin = parseTimeToMinutes(session.endTime || '');

  if (endMin <= startMin) {
    errors.push('Session End Time must be strictly after Session Start Time.');
  }

  if ((session.numberOfPeriods ?? 0) <= 0) {
    errors.push('Number of periods must be at least 1.');
  }

  if ((session.periodDuration ?? 0) <= 0) {
    errors.push('Period duration must be greater than 0 minutes.');
  }

  // Validate timing slots if present
  if (session.timings && session.timings.length > 0) {
    session.timings.forEach((slot, index) => {
      if (!slot.label || !slot.label.trim()) {
        errors.push(`Slot #${index + 1} label cannot be empty.`);
      }
      const sMin = parseTimeToMinutes(slot.startTime);
      const eMin = parseTimeToMinutes(slot.endTime);
      if (eMin <= sMin) {
        errors.push(`Slot "${slot.label || index + 1}" end time (${slot.endTime}) must be after start time (${slot.startTime}).`);
      }
    });

    // Check for slot overlaps
    for (let i = 0; i < session.timings.length - 1; i++) {
      const slotA = session.timings[i];
      const slotB = session.timings[i + 1];
      const endA = parseTimeToMinutes(slotA.endTime);
      const startB = parseTimeToMinutes(slotB.startTime);
      if (endA > startB) {
        errors.push(`Slot "${slotA.label}" (${slotA.startTime}-${slotA.endTime}) overlaps with "${slotB.label}" (${slotB.startTime}-${slotB.endTime}).`);
      }
    }
  }

  return errors;
};

/**
 * Helper to record version history entry
 */
export const createHistoryRecord = (
  action: SessionHistoryRecord['action'],
  updatedBy: string,
  changesDescription: string,
  previousValues?: Partial<Session>,
  newValues?: Partial<Session>
): SessionHistoryRecord => {
  return {
    id: `HIST_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    updatedBy: updatedBy || 'Administrator',
    action,
    changesDescription,
    previousValues,
    newValues
  };
};
