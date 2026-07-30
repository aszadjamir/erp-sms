/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Section = 'Pre-Primary' | 'Primary' | 'Secondary';

export type Role = 'Super Admin' | 'Principal' | 'Coordinator' | 'Teacher';

export type UserRole = 'Administrator' | 'School Admin' | 'Teacher' | 'Substitute Teacher' | 'Parent' | 'Student';

export interface SchoolInfo {
  schoolId: string;
  name: string;
  schoolCode: string;
  address?: string;
  phone?: string;
  createdAt: string;
  affiliationId?: string;
  board?: string;
  city?: string;
  email?: string;
  enableAIOptimizer?: boolean; // Master Toggle for AI Timetable Optimizer

  // Subscription fields
  plan?: 'Free' | 'Premium';
  premiumFeaturesEnabled?: boolean;
  trialActive?: boolean;
  trialUsed?: boolean;
  trialStartDate?: string | null;
  trialEndDate?: string | null;
  subscriptionStatus?: 'inactive' | 'active_trial' | 'active' | 'expired';
  subscriptionStartDate?: string | null;
  subscriptionExpiry?: string | null;
  remainingTrialDays?: number;
}

export interface SchoolUser {
  uid: string;
  email: string;
  role: UserRole;
  schoolId: string;
  name: string;
  teacherId?: string;
  phone?: string;
  createdAt: string;
}

export type TeacherStatus = 'Present' | 'Absent' | 'Half Day' | 'On Leave' | 'Emergency Leave';

export type LeaveStatus = 'Pending HOD' | 'Pending Principal' | 'Approved' | 'Rejected';

export type LeaveType = 'Casual' | 'Sick' | 'Maternity' | 'Emergency';

export type TimingSlotType = 
  | 'Teaching Period'
  | 'Period'
  | 'Assembly'
  | 'Break'
  | 'Prayer'
  | 'Lunch'
  | 'Tea Break'
  | 'Activity'
  | 'Laboratory'
  | 'Examination';

export interface TimingSlot {
  type: TimingSlotType;
  label: string; // e.g. "Period 1", "Assembly", "Lunch Break"
  periodNumber?: number; // defined if type === 'Period' || 'Teaching Period'
  startTime: string; // e.g. "07:20 AM"
  endTime: string; // e.g. "07:35 AM"
  durationMinutes?: number;
  isManualOverride?: boolean;
}

export interface SessionHistoryRecord {
  id: string;
  timestamp: string; // ISO string
  updatedBy: string; // Admin name / email
  action: 'Created' | 'Edited' | 'Regenerated Timings' | 'Archived' | 'Duplicated' | 'Restored' | 'Reordered';
  changesDescription: string;
  previousValues?: Partial<Session>;
  newValues?: Partial<Session>;
}

export interface Session {
  id: string;
  code?: string; // e.g. "SES001" or "MORNING-PRIMARY"
  name: string;
  startTime: string;
  endTime: string;
  sections: Section[];
  startClass?: string; // e.g. "Nursery" or "Class 1" or "1"
  endClass?: string;   // e.g. "Class V" or "8" or "12"
  mappedClasses?: string[]; // e.g. ["Pre-Nursery", "Nursery", "LKG", "UKG", "1", "2", "3", "4", "5", "6", "7", "8"]
  numberOfPeriods: number;
  periodDuration: number;
  breakDuration: number;
  assemblyDuration?: number;
  lunchDuration?: number;
  teaBreakDuration?: number;
  maxProxyLimit: number; // max proxies per teacher for this session
  workingDays?: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[];
  status: 'Active' | 'Inactive' | 'Archived';
  color?: string; // Hex color e.g. "#3b82f6"
  displayOrder?: number;
  timings: TimingSlot[];
  history?: SessionHistoryRecord[];
}

export interface SessionAttendance {
  id: string;

  schoolId?: string;

  teacherId: string;
  teacherName?: string;

  sessionId: string;
  date: string;

  status: TeacherStatus;

  checkInTime?: string;
  checkOutTime?: string;
  lateMinutes?: number;
  remarks?: string;

  markedBy?: string;
  markedByName?: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface TimetableEntry {
  entryType?: 'Class' | 'Administrative Work' | 'Free Period';

  day:
    | 'Monday'
    | 'Tuesday'
    | 'Wednesday'
    | 'Thursday'
    | 'Friday'
    | 'Saturday';

  period: number;
  className: string;
  subject: string;
  time: string;
  sessionId: string;

  school?: string;
  academicYear?: string;
  section?: Section;
  roomNumber?: string;

  facilityType?:
    | 'Standard'
    | 'Science Lab'
    | 'Computer Lab'
    | 'Language Lab'
    | 'Library'
    | 'Smart Classroom'
    | 'Music Room'
    | 'Art Room'
    | 'Auditorium'
    | 'Sports Facility';

  administrativeActivity?: string;
  administrativeLocation?: string;
}
export interface TeacherPreferences {
  preferredFirstPeriod?: boolean;
  preferredLastPeriod?: boolean;
  preferredWorkingDays?: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[];
  unavailablePeriods?: { day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'; period: number }[];
  maxDailyTeachingLoad?: number;
  maxWeeklyTeachingLoad?: number;
  preferredConsecutiveLimit?: number;
  preferredBreakDuration?: number;
}

export interface Teacher {
  id: string; // Employee ID e.g. SCH001-T001
  name: string;
  department: string;
  mobile: string;
  email: string;
  subjects: string[];
  section: Section;
  status: TeacherStatus; // Global fallback status
  leaveBalance: number;
  proxyCount: number; // proxies given
  proxyReceived: number; // proxies received (when they were absent)
  attendanceRate: number;
  lateArrivals: number;
  timetable: TimetableEntry[];
  totalTeachingHours: number;
  averageWeeklyHours: number;
  extraClasses: number;
  sessions?: string[]; // Allowed/supported Session IDs
  sections?: Section[]; // Multiple section support for teachers
  isOnboarded?: boolean;
  academicSession?: string;
  periodsPerDay?: number;
  maxDailyCapacity?: number;
  primarySubject?: string;
  secondarySubject?: string;
  designation?: string;
  preferences?: TeacherPreferences;
}

export interface LeaveRequest {
  id: string;
  teacherId: string;
  teacherName: string;
  startDate: string;
  endDate: string;
  reason: string;
  type: LeaveType;
  status: LeaveStatus;
  appliedAt: string;
  processedBy?: string;
}

export interface ProxyAssignment {
  id: string;
  date: string;
  period: number;
  time: string;
  absentTeacherId: string;
  absentTeacherName: string;
  proxyTeacherId: string;
  proxyTeacherName: string;
  className: string;
  subject: string;
  status: 'Assigned' | 'Accepted' | 'Rejected' | 'Completed';
  section: Section;
  method: 'Auto' | 'Manual';
  notified: {
    app: boolean;
    sms: boolean;
    whatsapp: boolean;
    email: boolean;
  };
  sessionId?: string;
  roomNumber?: string;
  reportingTime?: string;
}

export interface AppNotification {
  id: string;
  userId: string; // Employee ID or 'admin'
  title: string;
  message: string;
  channels: ('App' | 'SMS' | 'WhatsApp' | 'Email')[];
  sentAt: string;
  isRead: boolean;
}

export interface SchedulingRule {
  maxProxiesPerDay: number;
  avoidLunchPeriod: boolean;
  lunchPeriodNumber: number;
  preferSameSubject: boolean;
  preferSameDepartment: boolean;
  avoidOutOfSection: boolean;
  allowCrossSectionFallback: boolean;
  allowCrossSessionSubstitution?: boolean;
}

export interface SectionMapping {
  prePrimary: string[];
  primary: string[];
  secondary: string[];
}

export interface ProposedTeacherSchedule {
  teacherId: string;
  teacherName: string;
  timetable: TimetableEntry[];
}

export interface TimetableOptimizationReport {
  id: string;
  version: number;
  createdAt: string;
  createdBy: string;
  healthScoreBefore: number;
  healthScoreAfter: number;
  optimizationScore: number;
  conflictsRemovedCount: number;
  workloadImprovementPct: number;
  classroomUtilizationPct: number;
  idleTimeReductionPct: number;
  subjectDistributionScore: number;
  summary: string;
  changesCount: number;
  proposedSchedules: ProposedTeacherSchedule[];
  status: 'Draft' | 'Approved' | 'Rejected';
}

export interface TimetableVersionHistory {
  id: string;
  version: number;
  date: string;
  administrator: string;
  summary: string;
  changesCount: number;
  healthScore: number;
  optimizationScore: number;
  schedules: ProposedTeacherSchedule[];
}

export interface AIExplainabilityRecord {
  id: string;
  type: 'TeacherAssignment' | 'ClassroomAssignment' | 'SubjectDistribution' | 'TeacherWorkload' | 'ProxyAssignment' | 'ConflictRepair';
  title: string;
  timestamp: string;
  administrator: string;
  confidenceScore: number; // 0 to 100
  confidenceLevel: 'High' | 'Medium' | 'Low';
  confidenceReason: string;
  teacherDetails?: {
    currentTeacher: string;
    recommendedTeacher: string;
    reasons: string[];
    expectedBenefit: string;
  };
  classroomDetails?: {
    previousRoom: string;
    recommendedRoom: string;
    reasons: string[];
    impact: string;
  };
  subjectDetails?: {
    originalSlot: string;
    newSlot: string;
    reasons: string[];
    learningImpact: string;
  };
  workloadDetails?: {
    teacherName: string;
    previousPeriods: number;
    optimizedPeriods: number;
    reasons: string[];
  };
  proxyDetails?: {
    selectedCandidate: string;
    selectedScore: number;
    candidates: {
      rank: number;
      name: string;
      score: number;
      checks: {
        sameSession: boolean;
        sameSubject: boolean;
        addlSubjectMatch: boolean;
        sameDept: boolean;
        available: boolean;
        lowestProxyCount: boolean;
        lowestWorkload: boolean;
        noConflict: boolean;
        presentToday: boolean;
      };
      rejectionReason?: string;
    }[];
  };
  conflictDetails?: {
    conflictType: string;
    period: string;
    resolution: string;
    reasons: string[];
  };
  decisionTrace: {
    inputData: { label: string; verified: boolean }[];
    output: string;
    confidence: number;
  };
  status: 'Accepted' | 'Rejected' | 'Pending';
  affectedVersion?: number;
}

