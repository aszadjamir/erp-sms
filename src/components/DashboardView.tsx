import React, { useState } from 'react';
import { Teacher, ProxyAssignment, AppNotification, Section, Session, SessionAttendance, SchoolInfo, UserRole } from '../types';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { TrialBanner } from './TrialBanner';
import { SubscriptionCard } from './SubscriptionCard';
import { AIExplainabilityPanel } from './AIExplainabilityPanel';
import { DashboardHeader } from './DashboardHeader';
import { SchoolCodeBanner } from './SchoolCodeBanner';
import { AiExplainabilityBanner } from './AiExplainabilityBanner';
import { ValidationPanel } from './ValidationPanel';
import { SessionBoard } from './SessionBoard';
import { StatsCards } from './StatsCards';
import { QuickInsights } from './QuickInsights';
import { ScheduleList } from './ScheduleList';
import { NotificationsPanel } from './NotificationsPanel';

interface DashboardViewProps {
  teachers: Teacher[];
  proxies: ProxyAssignment[];
  notifications: AppNotification[];
  selectedSection: 'All' | Section;
  setSelectedSection: (section: 'All' | Section) => void;
  onNavigate: (tab: string) => void;
  dayOfWeek: string;
  dateString: string;
  sessions: Session[];
  sessionAttendance: SessionAttendance[];
  isRealTimeSync?: boolean;
  onToggleRealTimeSync?: (enabled: boolean) => void;
  schoolInfo?: SchoolInfo | null;
  currentUserRole?: UserRole;
  onStartTrial?: () => void;
  onUpgradePremium?: () => void;
}

export default function DashboardView({
  teachers,
  proxies,
  notifications,
  selectedSection,
  setSelectedSection,
  onNavigate,
  dayOfWeek,
  dateString,
  sessions,
  sessionAttendance,
  isRealTimeSync = false,
  onToggleRealTimeSync,
  schoolInfo,
  currentUserRole = 'School Admin',
  onStartTrial = () => {},
  onUpgradePremium = () => {},
}: DashboardViewProps) {
  const [showAiPanel, setShowAiPanel] = useState(false);

  const initialSessionId = sessions.find(s => s.status === 'Active')?.id || 'SES001';
  const stats = useDashboardStats(
    teachers,
    proxies,
    selectedSection,
    dayOfWeek,
    dateString,
    sessions,
    sessionAttendance,
    initialSessionId,
  );

  return (
    <div className="space-y-6">
      <TrialBanner
        schoolInfo={schoolInfo || null}
        currentUserRole={currentUserRole}
        onStartTrial={onStartTrial}
        onUpgradePremium={onUpgradePremium}
      />

      <DashboardHeader
        dayOfWeek={dayOfWeek}
        dateString={dateString}
        selectedSection={selectedSection}
        onSelectSection={setSelectedSection}
        isRealTimeSync={isRealTimeSync}
        onToggleRealTimeSync={onToggleRealTimeSync}
      />

      {schoolInfo?.schoolCode && <SchoolCodeBanner schoolInfo={schoolInfo} />}

      <SubscriptionCard
        schoolInfo={schoolInfo || null}
        currentUserRole={currentUserRole}
        onStartTrial={onStartTrial}
        onUpgradePremium={onUpgradePremium}
        onManageSubscription={() => onNavigate('billing')}
      />

      <AiExplainabilityBanner onOpen={() => setShowAiPanel(true)} />

      <ValidationPanel
        issues={stats.validationIssues}
        totalCount={stats.totalValidationIssues}
      />

      <SessionBoard
        activeSessions={stats.activeSessions}
        focusedSession={stats.focusedSession}
        focusedSessionId={stats.focusedSessionId}
        onSelectSession={stats.setFocusedSessionId}
        focusedStats={stats.focusedStats}
        onNavigate={onNavigate}
      />

      <StatsCards
        totalTeachers={stats.totalTeachers}
        teachersPresent={stats.teachersPresent}
        teachersAbsent={stats.teachersAbsent}
        halfDayTeachers={stats.halfDayTeachers}
        waitingClassesCount={stats.waitingClassesCount}
        activeProxiesCount={stats.activeProxiesCount}
        acceptedProxiesCount={stats.acceptedProxiesCount}
      />

      <QuickInsights
        totalFreePeriodsToday={stats.totalFreePeriodsToday}
        teachersAbsent={stats.teachersAbsent}
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <ScheduleList
          schedule={stats.todaySchedule}
          dayOfWeek={dayOfWeek}
          onNavigate={onNavigate}
        />
        <NotificationsPanel notifications={notifications} />
      </div>

      {showAiPanel && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 overflow-y-auto p-4 md:p-8">
          <AIExplainabilityPanel
            schoolId={schoolInfo?.schoolCode || 'SCH001'}
            onClose={() => setShowAiPanel(false)}
          />
        </div>
      )}
    </div>
  );
}
