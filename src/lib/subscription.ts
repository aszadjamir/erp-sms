import { SchoolInfo } from '../types';
import { doc, setDoc, getFirestore } from 'firebase/firestore';

export interface SubscriptionDetails {
  plan: 'Free' | 'Premium';
  trialActive: boolean;
  trialUsed: boolean;
  premiumFeaturesEnabled: boolean;
  trialStartDate: string | null;
  trialEndDate: string | null;
  subscriptionStatus: 'inactive' | 'active_trial' | 'active' | 'expired';
  subscriptionStartDate: string | null;
  subscriptionExpiry: string | null;
  remainingTrialDays: number;
  isPremium: boolean;
}

export const TRIAL_DURATION_DAYS = 14;

/**
 * Computes dynamic subscription details for a given school.
 * Handles auto-expiry of free trial when remainingTrialDays reaches 0.
 */
export function computeSchoolSubscription(school: SchoolInfo | null | undefined): SubscriptionDetails {
  if (!school) {
    return {
      plan: 'Free',
      trialActive: false,
      trialUsed: false,
      premiumFeaturesEnabled: false,
      trialStartDate: null,
      trialEndDate: null,
      subscriptionStatus: 'inactive',
      subscriptionStartDate: null,
      subscriptionExpiry: null,
      remainingTrialDays: 0,
      isPremium: false,
    };
  }

  const plan: 'Free' | 'Premium' = school.plan || 'Free';
  const trialUsed = school.trialUsed ?? false;
  let trialActive = school.trialActive ?? false;
  let remainingTrialDays = 0;
  let subscriptionStatus: 'inactive' | 'active_trial' | 'active' | 'expired' =
    school.subscriptionStatus || (plan === 'Premium' ? 'active' : 'inactive');

  if (plan === 'Premium') {
    return {
      plan: 'Premium',
      trialActive: false,
      trialUsed,
      premiumFeaturesEnabled: true,
      trialStartDate: school.trialStartDate || null,
      trialEndDate: school.trialEndDate || null,
      subscriptionStatus: 'active',
      subscriptionStartDate: school.subscriptionStartDate || school.createdAt,
      subscriptionExpiry: school.subscriptionExpiry || null,
      remainingTrialDays: 0,
      isPremium: true,
    };
  }

  // Handle Free Trial calculations
  if (school.trialStartDate) {
    const start = new Date(school.trialStartDate).getTime();
    const now = new Date().getTime();
    const elapsedDays = (now - start) / (1000 * 60 * 60 * 24);
    const calculatedRemaining = Math.max(0, Math.ceil(TRIAL_DURATION_DAYS - elapsedDays));

    if (calculatedRemaining <= 0) {
      trialActive = false;
      remainingTrialDays = 0;
      subscriptionStatus = 'expired';
    } else {
      trialActive = true;
      remainingTrialDays = calculatedRemaining;
      subscriptionStatus = 'active_trial';
    }
  } else if (trialActive) {
    if (!school.trialStartDate) {
      // Data corruption: trialActive is true but trialStartDate is missing.
      // Force trial inactive to prevent infinite free trials.
      trialActive = false;
      subscriptionStatus = 'inactive';
    } else {
      remainingTrialDays = TRIAL_DURATION_DAYS;
      subscriptionStatus = 'active_trial';
    }
  }

  const isPremium = (plan as string) === 'Premium' || (trialActive && remainingTrialDays > 0);

  return {
    plan,
    trialActive: trialActive && remainingTrialDays > 0,
    trialUsed: trialUsed || trialActive || !!school.trialStartDate,
    premiumFeaturesEnabled: isPremium,
    trialStartDate: school.trialStartDate || null,
    trialEndDate: school.trialEndDate || null,
    subscriptionStatus,
    subscriptionStartDate: school.subscriptionStartDate || null,
    subscriptionExpiry: school.subscriptionExpiry || null,
    remainingTrialDays,
    isPremium,
  };
}

/**
 * Security check: Verifies if a school has active premium access (via Premium plan or active Free Trial).
 */
export function checkPremiumAccess(school: SchoolInfo | null | undefined): boolean {
  const details = computeSchoolSubscription(school);
  return details.isPremium;
}

/**
 * Activates 14-Day Free Trial for a school (Enforces One Trial Per School Limit).
 */
export async function activateSchoolFreeTrial(
  schoolId: string,
  currentSchool: SchoolInfo
): Promise<{ success: boolean; message: string; updatedSchool?: SchoolInfo }> {
  const currentSub = computeSchoolSubscription(currentSchool);

  if (currentSub.trialUsed && !currentSub.trialActive) {
    return {
      success: false,
      message: 'This school has already used its one-time Free Trial. Upgrade to Premium to unlock all features.',
    };
  }

  if (currentSub.trialActive) {
    return {
      success: false,
      message: `Free Trial is already active with ${currentSub.remainingTrialDays} days remaining.`,
    };
  }

  if (currentSub.plan === 'Premium') {
    return {
      success: false,
      message: 'School is already on an active Premium Subscription.',
    };
  }

  const now = new Date();
  const endDate = new Date(now.getTime() + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000);

  const updatedSchool: SchoolInfo = {
    ...currentSchool,
    plan: 'Free',
    trialActive: true,
    trialUsed: true,
    trialStartDate: now.toISOString(),
    trialEndDate: endDate.toISOString(),
    subscriptionStatus: 'active_trial',
    premiumFeaturesEnabled: true,
    remainingTrialDays: TRIAL_DURATION_DAYS,
  };

  // Save to localStorage simulator
  try {
    const data = localStorage.getItem('school_sim_schools');
    if (data) {
      const schools: SchoolInfo[] = JSON.parse(data);
      const idx = schools.findIndex(s => s.schoolId === schoolId);
      if (idx >= 0) {
        schools[idx] = { ...schools[idx], ...updatedSchool };
        localStorage.setItem('school_sim_schools', JSON.stringify(schools));
      }
    }
  } catch (_err) {
    // localStorage save failed, non-critical
  }

  // Save to Firestore if connected
  try {
    const metaEnv = (import.meta as any).env || {};
    if (metaEnv.VITE_FIREBASE_API_KEY && metaEnv.VITE_FIREBASE_PROJECT_ID) {
      const db = getFirestore();
      if (db) {
        await setDoc(doc(db, 'schools', schoolId), updatedSchool, { merge: true });
      }
    }
  } catch (_err) {
    // Firestore save failed, non-critical
  }

  return {
    success: true,
    message: `🎉 Free Trial activated! You now have full access to all Premium ERP features for ${TRIAL_DURATION_DAYS} days.`,
    updatedSchool,
  };
}

/**
 * Upgrades a school to Premium Subscription.
 */
export async function upgradeSchoolToPremium(
  schoolId: string,
  currentSchool: SchoolInfo,
  durationDays = 365
): Promise<{ success: boolean; message: string; updatedSchool?: SchoolInfo }> {
  const now = new Date();
  const expiryDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

  const updatedSchool: SchoolInfo = {
    ...currentSchool,
    plan: 'Premium',
    trialActive: false,
    subscriptionStatus: 'active',
    premiumFeaturesEnabled: true,
    subscriptionStartDate: now.toISOString(),
    subscriptionExpiry: expiryDate.toISOString(),
    remainingTrialDays: 0,
  };

  // Save to localStorage simulator
  try {
    const data = localStorage.getItem('school_sim_schools');
    if (data) {
      const schools: SchoolInfo[] = JSON.parse(data);
      const idx = schools.findIndex(s => s.schoolId === schoolId);
      if (idx >= 0) {
        schools[idx] = { ...schools[idx], ...updatedSchool };
        localStorage.setItem('school_sim_schools', JSON.stringify(schools));
      }
    }
  } catch (_err) {
    // localStorage save failed, non-critical
  }

  // Save to Firestore if connected
  try {
    const metaEnv = (import.meta as any).env || {};
    if (metaEnv.VITE_FIREBASE_API_KEY && metaEnv.VITE_FIREBASE_PROJECT_ID) {
      const db = getFirestore();
      if (db) {
        await setDoc(doc(db, 'schools', schoolId), updatedSchool, { merge: true });
      }
    }
  } catch (_err) {
    // Firestore save failed, non-critical
  }

  return {
    success: true,
    message: '⚡ Premium Subscription successfully activated! All enterprise features are unlocked.',
    updatedSchool,
  };
}
