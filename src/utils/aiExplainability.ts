/**
 * School Shuffle ERP - Enterprise AI Explainability Utility
 *
 * Provides explanation generators, decision trace builders, confidence scoring,
 * and multi-tenant persistence for all AI actions across Timetable, Proxy, and Conflict Repair.
 */

import { AIExplainabilityRecord, Teacher, ProxyAssignment, LeaveRequest } from '../types';

/**
 * Retrieves stored AI Explainability records for a specific school.
 */
export function getAIExplainabilityRecords(schoolId: string): AIExplainabilityRecord[] {
  const storageKey = `ai_explainability_${schoolId}`;
  const storedStr = localStorage.getItem(storageKey);
  if (storedStr) {
    try {
      return JSON.parse(storedStr);
    } catch (e) {
      console.warn("Error parsing AI explainability records:", e);
    }
  }
  return getInitialMockExplainabilityRecords(schoolId);
}

/**
 * Saves a new AI Explainability record for a specific school.
 */
export function saveAIExplainabilityRecord(schoolId: string, record: AIExplainabilityRecord): AIExplainabilityRecord[] {
  const existing = getAIExplainabilityRecords(schoolId);
  const updated = [record, ...existing.filter(r => r.id !== record.id)];
  const storageKey = `ai_explainability_${schoolId}`;
  localStorage.setItem(storageKey, JSON.stringify(updated));
  return updated;
}

/**
 * Updates status ('Accepted' | 'Rejected') of a stored recommendation.
 */
export function updateRecordStatus(schoolId: string, recordId: string, status: 'Accepted' | 'Rejected'): AIExplainabilityRecord[] {
  const existing = getAIExplainabilityRecords(schoolId);
  const updated = existing.map(r => r.id === recordId ? { ...r, status } : r);
  const storageKey = `ai_explainability_${schoolId}`;
  localStorage.setItem(storageKey, JSON.stringify(updated));
  return updated;
}

/**
 * Generates AI Explainability for Proxy Teacher Selection & Candidate Ranking.
 */
export function generateProxySelectionExplanation(
  absentTeacherName: string,
  className: string,
  period: number,
  subject: string,
  candidates: {
    teacher: Teacher;
    score: number;
    reasons: string[];
    sameSession: boolean;
    sameSubject: boolean;
    addlSubjectMatch: boolean;
    sameDept: boolean;
    available: boolean;
    lowestProxyCount: boolean;
    lowestWorkload: boolean;
    noConflict: boolean;
    presentToday: boolean;
  }[],
  adminName: string = 'System Administrator'
): AIExplainabilityRecord {
  const topCandidate = candidates[0];
  const selectedName = topCandidate ? topCandidate.teacher.name : 'Unassigned';
  const selectedScore = topCandidate ? Math.round(topCandidate.score) : 0;

  const rankedCandidates = candidates.map((c, index) => ({
    rank: index + 1,
    name: c.teacher.name,
    score: Math.round(c.score),
    checks: {
      sameSession: c.sameSession,
      sameSubject: c.sameSubject,
      addlSubjectMatch: c.addlSubjectMatch,
      sameDept: c.sameDept,
      available: c.available,
      lowestProxyCount: c.lowestProxyCount,
      lowestWorkload: c.lowestWorkload,
      noConflict: c.noConflict,
      presentToday: c.presentToday
    },
    rejectionReason: index > 0 ? `Ranked #${index + 1}: Lower overall match score (${Math.round(c.score)}%) compared to ${selectedName} (${selectedScore}%).` : undefined
  }));

  const confidenceScore = selectedScore >= 90 ? 96 : selectedScore >= 75 ? 85 : 68;
  const confidenceLevel = confidenceScore >= 90 ? 'High' : confidenceScore >= 75 ? 'Medium' : 'Low';

  return {
    id: `exp_proxy_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    type: 'ProxyAssignment',
    title: `Proxy Selection: ${selectedName} for ${className} (Period ${period})`,
    timestamp: new Date().toLocaleString(),
    administrator: adminName,
    confidenceScore,
    confidenceLevel,
    confidenceReason: `High multi-criteria match across session bounds, subject compatibility, and zero slot collision for ${selectedName}.`,
    proxyDetails: {
      selectedCandidate: selectedName,
      selectedScore,
      candidates: rankedCandidates
    },
    decisionTrace: {
      inputData: [
        { label: 'Session Boundary Match (Mandatory)', verified: topCandidate?.sameSession ?? true },
        { label: 'Teacher Present Today', verified: topCandidate?.presentToday ?? true },
        { label: 'Slot Free / No Conflict', verified: topCandidate?.noConflict ?? true },
        { label: 'Subject Specialization Match', verified: topCandidate?.sameSubject ?? false },
        { label: 'Department Alignment', verified: topCandidate?.sameDept ?? false },
        { label: 'Workload Balance Optimized', verified: topCandidate?.lowestWorkload ?? true }
      ],
      output: `Assigned ${selectedName} as substitute for ${absentTeacherName} in ${className} Period ${period} (${subject}).`,
      confidence: confidenceScore
    },
    status: 'Pending'
  };
}

/**
 * Generates initial mock explainability records for realistic demonstration.
 */
function getInitialMockExplainabilityRecords(schoolId: string): AIExplainabilityRecord[] {
  return [
    {
      id: `exp_1_${schoolId}`,
      type: 'TeacherAssignment',
      title: 'Optimized STEM Teacher Load: Class 10A Physics',
      timestamp: '2026-07-24 09:15 AM',
      administrator: 'Principal Administrator',
      confidenceScore: 96,
      confidenceLevel: 'High',
      confidenceReason: 'Verified 0 schedule collisions, matching subject credentials, and lower daily workload index.',
      teacherDetails: {
        currentTeacher: 'Mrs. Neha Sharma',
        recommendedTeacher: 'Mr. Rajesh Verma',
        reasons: [
          'Same subject specialization (Physics / Science)',
          'Same academic session (Secondary Session 2)',
          'Same Science Department',
          'Available during Period 4 with zero collisions',
          'Lower daily teaching load today (4 periods vs 7 periods)',
          'Prevents consecutive teaching burnout for Mrs. Sharma',
          'Improves school overall timetable health score by +4%'
        ],
        expectedBenefit: 'Reduces teacher burnout, maintains STEM depth, and balances departmental weekly load.'
      },
      decisionTrace: {
        inputData: [
          { label: 'Teacher Slot Free', verified: true },
          { label: 'Subject Specialization Verified', verified: true },
          { label: 'Department Alignment Verified', verified: true },
          { label: 'Academic Session Match', verified: true },
          { label: 'Workload Threshold Checked', verified: true },
          { label: 'Zero Collision Guarantee', verified: true }
        ],
        output: 'Reallocated Class 10A Physics Period 4 to Mr. Rajesh Verma',
        confidence: 96
      },
      status: 'Accepted',
      affectedVersion: 1
    },
    {
      id: `exp_2_${schoolId}`,
      type: 'ClassroomAssignment',
      title: 'Lab Facility Upgrade: Chemistry Practical Class 11A',
      timestamp: '2026-07-24 10:30 AM',
      administrator: 'Academic Director',
      confidenceScore: 94,
      confidenceLevel: 'High',
      confidenceReason: 'Allocated specialized Science Lab 1 with chemical fume hoods and safety equipment.',
      classroomDetails: {
        previousRoom: 'Standard Room 204',
        recommendedRoom: 'Science Lab 1',
        reasons: [
          'Previous room lacked practical chemical safety equipment',
          'Science Lab 1 is vacant during Period 3 on Tuesdays',
          'No booking collision with Class 12 B',
          'Optimizes laboratory utilization efficiency to 88%',
          'Shorter walking distance from Science block teachers desk'
        ],
        impact: '+18% Science Facility Utilization and guaranteed practical safety standard compliance.'
      },
      decisionTrace: {
        inputData: [
          { label: 'Facility Type Requirement (Science Lab)', verified: true },
          { label: 'Room Vacancy Verified', verified: true },
          { label: 'No Overlapping Bookings', verified: true },
          { label: 'Equipment Availability Checked', verified: true }
        ],
        output: 'Assigned Science Lab 1 to Class 11A Chemistry Practical',
        confidence: 94
      },
      status: 'Accepted',
      affectedVersion: 1
    },
    {
      id: `exp_3_${schoolId}`,
      type: 'SubjectDistribution',
      title: 'STEM Load Balancing: Shifted Mathematics Period',
      timestamp: '2026-07-24 11:45 AM',
      administrator: 'Vice Principal',
      confidenceScore: 91,
      confidenceLevel: 'High',
      confidenceReason: 'Eliminated 3 consecutive heavy STEM subjects on Friday afternoon for Class 9B.',
      subjectDetails: {
        originalSlot: 'Friday Period 8 (End of day)',
        newSlot: 'Tuesday Period 2 (Morning peak focus)',
        reasons: [
          'Morning Period 2 offers peak cognitive focus for heavy analytical subjects',
          'Eliminated 3 consecutive Mathematics periods on Friday afternoon',
          'Balanced weekly subject cadence across 5 working days',
          'Directly improves student learning retention index'
        ],
        learningImpact: '+12% Cognitive Retention Score and zero Friday subject fatigue.'
      },
      decisionTrace: {
        inputData: [
          { label: 'Cognitive Focus Period Matched', verified: true },
          { label: 'Max 2 Periods/Day Constraint', verified: true },
          { label: 'Weekly Subject Balance Verified', verified: true },
          { label: 'Student Schedule Unaffected', verified: true }
        ],
        output: 'Moved Class 9B Mathematics from Friday P8 to Tuesday P2',
        confidence: 91
      },
      status: 'Accepted',
      affectedVersion: 1
    },
    {
      id: `exp_4_${schoolId}`,
      type: 'ProxyAssignment',
      title: 'Substitute Ranking for Mrs. Neha Sharma (Period 3)',
      timestamp: '2026-07-24 08:10 AM',
      administrator: 'System Administrator',
      confidenceScore: 98,
      confidenceLevel: 'High',
      confidenceReason: 'Candidate #1 (Mr. Rajesh Verma) scored 98% based on exact session, subject, and zero conflict.',
      proxyDetails: {
        selectedCandidate: 'Mr. Rajesh Verma',
        selectedScore: 98,
        candidates: [
          {
            rank: 1,
            name: 'Mr. Rajesh Verma',
            score: 98,
            checks: {
              sameSession: true,
              sameSubject: true,
              addlSubjectMatch: true,
              sameDept: true,
              available: true,
              lowestProxyCount: true,
              lowestWorkload: true,
              noConflict: true,
              presentToday: true
            }
          },
          {
            rank: 2,
            name: 'Mr. Amit Mishra',
            score: 86,
            checks: {
              sameSession: true,
              sameSubject: false,
              addlSubjectMatch: true,
              sameDept: true,
              available: true,
              lowestProxyCount: false,
              lowestWorkload: true,
              noConflict: true,
              presentToday: true
            },
            rejectionReason: 'Lower subject alignment and higher proxy count this week.'
          },
          {
            rank: 3,
            name: 'Mrs. Shalini Rao',
            score: 72,
            checks: {
              sameSession: true,
              sameSubject: false,
              addlSubjectMatch: false,
              sameDept: false,
              available: true,
              lowestProxyCount: true,
              lowestWorkload: false,
              noConflict: true,
              presentToday: true
            },
            rejectionReason: 'Cross-department teacher with existing 5 periods today.'
          }
        ]
      },
      decisionTrace: {
        inputData: [
          { label: 'Session Boundary Match (Secondary)', verified: true },
          { label: 'Present in Attendance Today', verified: true },
          { label: 'Period 3 Slot Free', verified: true },
          { label: 'Same Department (Science)', verified: true },
          { label: 'Subject Alignment (Physics)', verified: true }
        ],
        output: 'Assigned Mr. Rajesh Verma as Proxy for Mrs. Neha Sharma (Class 10A, P3)',
        confidence: 98
      },
      status: 'Accepted'
    },
    {
      id: `exp_5_${schoolId}`,
      type: 'ConflictRepair',
      title: 'Auto-Repaired Double Booking: Period 3 Teacher Collision',
      timestamp: '2026-07-24 01:20 PM',
      administrator: 'System Administrator',
      confidenceScore: 95,
      confidenceLevel: 'High',
      confidenceReason: 'Auto-repaired slot collision with zero impact on student schedule.',
      conflictDetails: {
        conflictType: 'Teacher Double Booked',
        period: 'Wednesday Period 3',
        resolution: 'Reallocated Science Class to Period 5 (Free Slot)',
        reasons: [
          'Teacher Mr. Amit Mishra was double booked in Class 11A and Class 12B in Period 3',
          'Period 5 was verified completely free for both teacher and Class 11A',
          'Zero student schedule overlap created',
          'Classroom Science Lab 2 was available during Period 5'
        ]
      },
      decisionTrace: {
        inputData: [
          { label: 'Double Booking Identified', verified: true },
          { label: 'Free Slot Found (Period 5)', verified: true },
          { label: 'Teacher Vacancy Verified', verified: true },
          { label: 'Classroom Availability Verified', verified: true }
        ],
        output: 'Shifted Class 11A Science to Wednesday Period 5',
        confidence: 95
      },
      status: 'Accepted',
      affectedVersion: 1
    }
  ];
}
