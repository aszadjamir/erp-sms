import React, { useMemo } from 'react';
import { 
  Lock, 
  Zap, 
  Check, 
  ShieldAlert, 
  Sparkles, 
  Clock, 
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  GraduationCap
} from 'lucide-react';

interface GuardUser {
  isLoggedIn: boolean;
  hasActivatedTrial: boolean;
  trialStartDate: string | null;
  isPremiumPaid: boolean;
}

interface SubscriptionGuardProps {
  user: GuardUser;
  activeTab?: string;
  onActivateTrial: () => void;
  onSelectPayment: () => void;
  children: React.ReactNode;
}

export default function SubscriptionGuard({ 
  children 
}: SubscriptionGuardProps) {
  // Free Plan allows core ERP access; premium features are guarded via UnlockPremiumModal in components.
  return <>{children}</>;
}
