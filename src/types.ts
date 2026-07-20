/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Section = 'Pre-Primary' | 'Primary' | 'Secondary';

export type Role = 'Super Admin' | 'Principal' | 'Coordinator' | 'Teacher';

export type UserRole = 'Super Admin' | 'School Admin' | 'Teacher' | 'Student' | 'Parent';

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

export interface TimingSlot {
  type: 'Period' | 'Assembly' | 'Break' | 'Prayer' | 'Lunch' | 'Tea Break';
  label: string; // e.g. "Period 1", "Assembly", "Lunch Break"
  periodNumber?: number; // defined if type === 'Period'
  startTime: string; // e.g. "07:20 AM"
  endTime: string; // e.g. "07:35 AM"
}

export interface Session {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  sections: Section[];
  numberOfPeriods: number;
  periodDuration: number;
  breakDuration: number;
  maxProxyLimit: number; // max proxies per teacher for this session
  status: 'Active' | 'Inactive';
  timings: TimingSlot[];
}

export interface SessionAttendance {
  id: string;
  teacherId: string;
  sessionId: string;
  date: string;
  status: TeacherStatus;
  updatedAt?: string;
}

export interface TimetableEntry {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: number; // 1 to 8 or dynamic
  className: string; // e.g. "7A", "LKG", "10B"
  subject: string;
  time: string; // e.g. "08:30 AM - 09:15 AM"
  sessionId: string; // linked session reference
  school?: string;
  academicYear?: string;
  section?: Section;
}

export interface Teacher {
  id: string; // Employee ID e.g. EMP101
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
}

export interface SectionMapping {
  prePrimary: string[];
  primary: string[];
  secondary: string[];
}

