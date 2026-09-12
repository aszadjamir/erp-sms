import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  Auth,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc as firestoreSetDoc, 
  getDoc, 
  collection, 
  getDocs, 
  onSnapshot, 
  query, 
  where,
  deleteDoc,
  runTransaction,
  limit,
  Firestore
} from 'firebase/firestore';
import { registerTeacherNotifications } from '../services/registerTeacherNotifications';

const cleanUndefined = (obj: any): any => {
  if (obj === undefined) return undefined;
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => cleanUndefined(item));
  }
  
  const cleaned: any = {};
  Object.keys(obj).forEach(key => {
    const value = obj[key];
    if (value !== undefined) {
      cleaned[key] = cleanUndefined(value);
    }
  });
  return cleaned;
};

const setDoc = (ref: any, data: any, options?: any) => {
  const cleaned = cleanUndefined(data);
  return options ? firestoreSetDoc(ref, cleaned, options) : firestoreSetDoc(ref, cleaned);
};
import { SchoolUser, SchoolInfo, UserRole, Teacher, Session, SessionAttendance, LeaveRequest, ProxyAssignment, AppNotification, SchedulingRule, SectionMapping } from '../types';

// Load default mock data when creating a school
import { INITIAL_TEACHERS, INITIAL_SESSIONS, INITIAL_LEAVES, INITIAL_PROXIES, INITIAL_RULES } from '../data/mockData';

// --- FIREBASE CONFIGURATION ---
const metaEnv = (import.meta as any).env || {};
const firebaseConfig = {
  apiKey: metaEnv.VITE_FIREBASE_API_KEY || "",
  authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: metaEnv.VITE_FIREBASE_APP_ID || ""
};

export const hasFirebaseConfig = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

export let app: FirebaseApp | null = null;
export let auth: Auth | null = null;
export let db: Firestore | null = null;

if (hasFirebaseConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    if (import.meta.env.DEV) console.log("🔥 Firebase initialized successfully with production credentials.");
  } catch (error) {
    if (import.meta.env.DEV) console.error("❌ Firebase initialization error: ", error);
  }
} else {
  if (import.meta.env.DEV) console.warn("⚠️ VITE_FIREBASE_API_KEY not configured. Firebase services are unavailable.");
}

let unauthorizedDomainDetected = false;
export const isUnauthorizedDomainDetected = (): boolean => unauthorizedDomainDetected;
export const setUnauthorizedDomainDetected = (val: boolean): void => {
  unauthorizedDomainDetected = val;
};

// --- PROMISE TIMEOUT WRAPPER ---
export const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 15000): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Firebase operation timed out."));
    }, timeoutMs);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
};

export interface SimulatedState {
  teachers: Teacher[];
  sessions: Session[];
  attendance: SessionAttendance[];
  leaves: LeaveRequest[];
  proxies: ProxyAssignment[];
  notifications: AppNotification[];
  rules: SchedulingRule;
  sectionMappings: SectionMapping;
}

// --- MULTI-TENANT REPOSITORIES AND API LAYER ---

// Create a new school (and seed initial schema for it)
export const createSchool = async (
  name: string, 
  schoolCode: string,
  affiliationId?: string,
  board?: string,
  address?: string,
  city?: string,
  email?: string,
  phone?: string,
  adminUid?: string
): Promise<SchoolInfo> => {
  const code = schoolCode.toUpperCase().trim();

  // Enforce unique School Code check using direct lookup
  const existingSchool = await findSchoolByCode(code);
  if (existingSchool) {
    throw new Error(`School Code "${code}" is already registered by another institution. School Codes must be globally unique across the platform.`);
  }

  // Use the uppercase code directly as the Firestore Document ID (e.g., "SCH_OAKRIDGE")
  const schoolId = code;

  const newSchool: SchoolInfo = {
    schoolId,
    name,
    schoolCode: code,
    affiliationId,
    board,
    address,
    city,
    email,
    phone,
    createdAt: new Date().toISOString()
  };

  if (db) {
    // 1. Create School document in Firestore using code as Document ID
    await withTimeout(setDoc(doc(db, 'schools', schoolId), newSchool));
    
    // 2. Seed initial collection tables for this school in Firestore
    const batchPromises = [
      ...INITIAL_SESSIONS.map(s => setDoc(doc(db!, 'schools', schoolId, 'sessions', s.id), s)),
      ...INITIAL_TEACHERS.map(t => setDoc(doc(db!, 'schools', schoolId, 'teachers', t.id), t)),
      ...INITIAL_LEAVES.map(l => setDoc(doc(db!, 'schools', schoolId, 'leaves', l.id), l)),
      ...INITIAL_PROXIES.map(p => setDoc(doc(db!, 'schools', schoolId, 'proxies', p.id), p)),
      setDoc(doc(db, 'schools', schoolId, 'settings', 'rules'), INITIAL_RULES)
    ];
    await withTimeout(Promise.all(batchPromises), 25000);

    // 3. Link Administrator account if provided
    if (adminUid) {
      const adminProfile = { schoolId, email: email || '', name: name || '', role: 'School Admin' as const, createdAt: new Date().toISOString() };
      await withTimeout(setDoc(doc(db, 'users', adminUid), adminProfile, { merge: true }));
      await withTimeout(setDoc(doc(db, 'schools', schoolId, 'users', adminUid), adminProfile, { merge: true }));
    }

    return newSchool;
  }

  throw new Error("Firestore is not initialized. Cannot create school.");
};

export const findSchoolByCode = async (schoolCode: string): Promise<SchoolInfo | null> => {
  const code = schoolCode.toUpperCase().trim();

  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  const schoolRef = doc(db, "schools", code);
  const snap = await withTimeout(getDoc(schoolRef));

  if (snap.exists()) {
    return { schoolCode: snap.id, ...snap.data() } as SchoolInfo;
  }

  return null;
};

// Find school by email
export const findSchoolByEmail = async (email: string): Promise<SchoolInfo | null> => {
  const emailLower = email.toLowerCase().trim();
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  const q = query(collection(db, 'schools'), where('email', '==', emailLower));
  const snap = await withTimeout(getDocs(q));
  if (!snap.empty) {
    return snap.docs[0].data() as SchoolInfo;
  }
  return null;
};

// Get School Details
export const getSchoolInfo = async (schoolId: string): Promise<SchoolInfo | null> => {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  const snap = await withTimeout(getDoc(doc(db, 'schools', schoolId)));
  return snap.exists() ? (snap.data() as SchoolInfo) : null;
};

// Real-time synchronization layer
export const subscribeToSchoolData = (
  schoolId: string,
  onUpdate: (state: SimulatedState) => void
) => {
  if (!schoolId || typeof schoolId !== 'string' || schoolId.trim() === '') {
    return () => {};
  }

  if (!db) {
    return () => {};
  }

  const state: SimulatedState = {
    teachers: [],
    sessions: [],
    attendance: [],
    leaves: [],
    proxies: [],
    notifications: [],
    rules: INITIAL_RULES,
    sectionMappings: { prePrimary: [], primary: [], secondary: [] }
  };

  let unsubscribed = false;
  let unsubAll: (() => void) | null = null;

  try {
    let teachersFirst = true;
    const unsubTeachers = onSnapshot(collection(db, 'schools', schoolId, 'teachers'), (snap) => {
      if (teachersFirst) { teachersFirst = false; }
      state.teachers = snap.docs.map(d => d.data() as Teacher);
      if (!unsubscribed) onUpdate({ ...state });
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (teachers):", error);
    });

    let sessionsFirst = true;
    const unsubSessions = onSnapshot(collection(db, 'schools', schoolId, 'sessions'), (snap) => {
      if (sessionsFirst) { sessionsFirst = false; }
      state.sessions = snap.docs.map(d => d.data() as Session);
      if (!unsubscribed) onUpdate({ ...state });
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (sessions):", error);
    });

    let attendanceFirst = true;
    const unsubAttendance = onSnapshot(collection(db, 'schools', schoolId, 'attendance'), (snap) => {
      if (attendanceFirst) { attendanceFirst = false; }
      state.attendance = snap.docs.map(d => d.data() as SessionAttendance);
      if (!unsubscribed) onUpdate({ ...state });
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (attendance):", error);
    });

    let leavesFirst = true;
    const unsubLeaves = onSnapshot(collection(db, 'schools', schoolId, 'leaves'), (snap) => {
      if (leavesFirst) { leavesFirst = false; }
      state.leaves = snap.docs.map(d => d.data() as LeaveRequest);
      if (!unsubscribed) onUpdate({ ...state });
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (leaves):", error);
    });

    let proxiesFirst = true;
    const unsubProxies = onSnapshot(collection(db, 'schools', schoolId, 'proxies'), (snap) => {
      if (proxiesFirst) { proxiesFirst = false; }
      state.proxies = snap.docs.map(d => d.data() as ProxyAssignment);
      if (!unsubscribed) onUpdate({ ...state });
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (proxies):", error);
    });

    let notificationsFirst = true;
    const unsubNotifications = onSnapshot(collection(db, 'schools', schoolId, 'notifications'), (snap) => {
      if (notificationsFirst) { notificationsFirst = false; }
      state.notifications = snap.docs.map(d => d.data() as AppNotification);
      if (!unsubscribed) onUpdate({ ...state });
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (notifications):", error);
    });

    let rulesFirst = true;
    const unsubRules = onSnapshot(doc(db, 'schools', schoolId, 'settings', 'rules'), (snap) => {
      if (rulesFirst) { rulesFirst = false; }
      if (snap.exists()) {
        state.rules = snap.data() as SchedulingRule;
        if (!unsubscribed) onUpdate({ ...state });
      }
    }, (error) => {
      if (import.meta.env.DEV) console.error("Firestore onSnapshot error (rules):", error);
    });

    unsubAll = () => {
      unsubscribed = true;
      unsubTeachers();
      unsubSessions();
      unsubAttendance();
      unsubLeaves();
      unsubProxies();
      unsubNotifications();
      unsubRules();
    };
  } catch (e) {
    if (import.meta.env.DEV) console.error("Error setting up onSnapshot subscriptions:", e);
  }

  return () => {
    if (unsubAll) {
      unsubAll();
    }
  };
};

// Push write operations to multi-tenant store
export const saveSchoolData = async (
  schoolId: string,
  collectionName: 'teachers' | 'sessions' | 'attendance' | 'leaves' | 'proxies' | 'notifications' | 'rules',
  dataId: string,
  payload: any
): Promise<void> => {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  if (collectionName === 'rules') {
    await withTimeout(setDoc(doc(db, 'schools', schoolId, 'settings', 'rules'), payload));
  } else {
    await withTimeout(setDoc(doc(db, 'schools', schoolId, collectionName, dataId), payload, { merge: true }));
  }
};

export const deleteSchoolData = async (
  schoolId: string,
  collectionName: 'teachers' | 'sessions' | 'attendance' | 'leaves' | 'proxies' | 'notifications',
  dataId: string
): Promise<void> => {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  await withTimeout(deleteDoc(doc(db, 'schools', schoolId, collectionName, dataId)));
};

// Reset database back to default initial values
export const resetSchoolDatabase = async (schoolId: string): Promise<void> => {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  // Delete and re-seed
  const batchPromises = [
    ...INITIAL_SESSIONS.map(s => setDoc(doc(db!, 'schools', schoolId, 'sessions', s.id), s)),
    ...INITIAL_TEACHERS.map(t => setDoc(doc(db!, 'schools', schoolId, 'teachers', t.id), t)),
    ...INITIAL_LEAVES.map(l => setDoc(doc(db!, 'schools', schoolId, 'leaves', l.id), l)),
    ...INITIAL_PROXIES.map(p => setDoc(doc(db!, 'schools', schoolId, 'proxies', p.id), p)),
    setDoc(doc(db, 'schools', schoolId, 'settings', 'rules'), INITIAL_RULES)
  ];
  await withTimeout(Promise.all(batchPromises), 25000);
};

// --- AUTHENTICATION API SERVICES ---

/**
 * Atomic Sequential Teacher ID Generator per School (Format: SCH001-T001, SCH001-T002)
 * Uses Firestore Transactions or atomic counter to guarantee uniqueness during concurrent registrations.
 */
export const generateNextTeacherId = async (schoolId: string, schoolCode?: string): Promise<string> => {
  let prefix = 'SCH001';
  if (schoolCode && schoolCode.trim()) {
    const clean = schoolCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    prefix = clean.length >= 3 ? clean : 'SCH001';
  } else if (schoolId) {
    const school = await getSchoolInfo(schoolId);
    if (school && school.schoolCode) {
      const clean = school.schoolCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      prefix = clean.length >= 3 ? clean : 'SCH001';
    }
  }

  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  const counterRef = doc(db, 'schools', schoolId, 'counters', 'teacherCounter');
  const nextId = await runTransaction(db, async (transaction) => {
    const counterSnap = await transaction.get(counterRef);
    let currentCount = 0;
    if (counterSnap.exists()) {
      currentCount = counterSnap.data().count || 0;
    } else {
      const teachersSnap = await getDocs(collection(db!, 'schools', schoolId, 'teachers'));
      currentCount = teachersSnap.size;
    }
    const newCount = currentCount + 1;
    transaction.set(counterRef, { count: newCount, updatedAt: new Date().toISOString() }, { merge: true });
    return `${prefix}-T${String(newCount).padStart(3, '0')}`;
  });
  return nextId;
};

export const registerUser = async (
  email: string, 
  password: string, 
  name: string, 
  role: UserRole, 
  schoolId: string,
  teacherId?: string,
  schoolCode?: string,
  phone?: string
): Promise<SchoolUser> => {
  const emailLower = email.toLowerCase().trim();

  if (!auth || !db) {
    throw new Error("Firebase Auth or Firestore is not initialized.");
  }

  // Resolve schoolId from schoolCode if it is empty but schoolCode is provided
  let finalSchoolId = schoolId;
  let finalSchoolCode = schoolCode || '';
  if (!finalSchoolId && schoolCode) {
    const schoolObj = await findSchoolByCode(schoolCode);
    if (schoolObj) {
      finalSchoolId = schoolObj.schoolId;
      finalSchoolCode = schoolObj.schoolCode;
    } else {
      throw new Error(`School with code "${schoolCode}" not found.`);
    }
  } else if (finalSchoolId) {
    const schoolObj = await getSchoolInfo(finalSchoolId);
    if (schoolObj) {
      finalSchoolCode = schoolObj.schoolCode;
    }
  }

  // Enforce hard password validation rule (min 8 characters)
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  // Auto-generate unique Teacher ID for Teacher role (Format: SCH001-T001)
  let finalTeacherId = teacherId;
  if (role === 'Teacher' && !finalTeacherId) {
    finalTeacherId = await generateNextTeacherId(finalSchoolId, finalSchoolCode);
  }

  // Create actual user with Firebase Authentication
  const credential = await withTimeout(createUserWithEmailAndPassword(auth, emailLower, password));
  const uid = credential.user.uid;

  const newUser: SchoolUser = {
    uid,
    email: emailLower,
    name,
    role,
    schoolId: finalSchoolId,
    teacherId: finalTeacherId,
    phone,
    createdAt: new Date().toISOString()
  };

  // Save user profile securely into Firestore collections
  await withTimeout(setDoc(doc(db, 'users', uid), newUser));
  if (finalSchoolId) {
    await withTimeout(setDoc(doc(db, 'schools', finalSchoolId, 'users', uid), newUser));
    
    // Also create matching skeleton Teacher profile if role is Teacher
    if (role === 'Teacher' && finalTeacherId) {
      const skeletonTeacher: Teacher = {
        id: finalTeacherId,
        name: name,
        department: 'General',
        mobile: phone || '',
        email: emailLower,
        subjects: [],
        section: 'Primary',
        status: 'Present',
        leaveBalance: 15,
        proxyCount: 0,
        proxyReceived: 0,
        attendanceRate: 100,
        lateArrivals: 0,
        totalTeachingHours: 0,
        averageWeeklyHours: 0,
        extraClasses: 0,
        isOnboarded: false,
        timetable: []
      };
      await withTimeout(setDoc(doc(db, 'schools', finalSchoolId, 'teachers', finalTeacherId), skeletonTeacher));
    }
  }

  return newUser;
};

export const findTeacherByEmailAcrossSchools = async (
  email: string
): Promise<{ teacher: any; schoolId: string } | null> => {
  const emailLower = email.toLowerCase().trim();
  if (db) {
    try {
      const schoolsSnap = await withTimeout(getDocs(collection(db, 'schools')));
      for (const schoolDoc of schoolsSnap.docs) {
        const schoolId = schoolDoc.id;
        const teachersSnap = await withTimeout(getDocs(query(collection(db, 'schools', schoolId, 'teachers'), where('email', '==', emailLower), limit(1))));
        for (const teacherDoc of teachersSnap.docs) {
          const t = teacherDoc.data();
          if (t.email && t.email.toLowerCase().trim() === emailLower) {
            return { teacher: t, schoolId };
          }
        }
      }
    } catch (err) {
      if (import.meta.env.DEV) console.warn("⚠️ Firestore cross-school search failed:", err);
    }
  }

  return null;
};

export const autoProvisionUserForFirestoreRecord = async (
  email: string,
  password: string,
  name: string,
  role: UserRole,
  schoolId: string,
  teacherId?: string,
  phone?: string,
  skipAuthCreation?: boolean,
  existingUid?: string
): Promise<SchoolUser> => {
  const emailLower = email.toLowerCase().trim();
  
  if (!auth || !db) {
    throw new Error("Firebase Auth or Firestore is not initialized.");
  }

  // 1. Create the user in Firebase Auth (or use existing uid if already created)
  let uid: string;
  if (skipAuthCreation && existingUid) {
    uid = existingUid;
  } else {
    const credential = await withTimeout(createUserWithEmailAndPassword(auth, emailLower, password));
    uid = credential.user.uid;
  }
  
  const finalSchoolId = schoolId;

  // 2. Create the User profile in Firestore
  const newUser: SchoolUser = {
    uid,
    email: emailLower,
    name,
    role,
    schoolId: finalSchoolId,
    teacherId: teacherId || '',
    phone: phone || '',
    createdAt: new Date().toISOString()
  };
  
  await withTimeout(setDoc(doc(db, 'users', uid), newUser));
  await withTimeout(setDoc(doc(db, 'schools', finalSchoolId, 'users', uid), newUser));
  
  // 3. Mark the teacher as onboarded/active in the school's teachers subcollection if teacherId is provided
  if (teacherId) {
    try {
      await withTimeout(setDoc(doc(db, 'schools', finalSchoolId, 'teachers', teacherId), { isOnboarded: true }, { merge: true }));
    } catch (e) {
      if (import.meta.env.DEV) console.warn("Could not mark teacher as onboarded in Firestore:", e);
    }
  }
  
  return newUser;
};

export const subscribeToAuthChanges = (onUserChanged: (user: SchoolUser | null) => void) => {
  if (!auth) {
    return () => {};
  }

  let unsubscribeSnapshot: (() => void) | null = null;

  let notificationRegisteredForUid: string | null = null;

  const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
    // Clean up previous snapshot listener if any
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }

    if (firebaseUser) {
      if (import.meta.env.DEV) console.log(`[Auth Log] onAuthStateChanged triggered | Firebase UID: ${firebaseUser.uid} | Email: ${firebaseUser.email}`);
      if (db) {
        try {
          // Subscribe to real-time changes of the user profile document in Firestore
          unsubscribeSnapshot = onSnapshot(
            doc(db, 'users', firebaseUser.uid),
            async (docSnap) => {
              if (docSnap.exists()) {
                const userData = docSnap.data() as SchoolUser;
                if (import.meta.env.DEV) console.log(`[Auth Log] Retrieved user profile from Firestore (Snapshot) | UID: ${firebaseUser.uid} | Email: ${firebaseUser.email} | School ID: ${userData.schoolId}`);
                localStorage.setItem('school_logged_user', JSON.stringify(userData));
                onUserChanged(userData);
                const isTeacher =
                  userData.role === 'Teacher' ||
                  String(userData.role).toLowerCase() === 'teacher';

                if (
                  isTeacher &&
                  notificationRegisteredForUid !== firebaseUser.uid
                ) {
                  notificationRegisteredForUid = firebaseUser.uid;

                  try {
                    await registerTeacherNotifications(firebaseUser, {
                      schoolId: userData.schoolId,
                      teacherId: userData.teacherId,
                      name: userData.name,
                    });

                    if (import.meta.env.DEV) console.log("[FCM] Teacher notification registered.");
                  } catch (error) {
                    notificationRegisteredForUid = null;
                    if (import.meta.env.DEV) console.error("[FCM] Registration failed:", error);
                  }
                }
              } else {
                if (import.meta.env.DEV) console.warn(`[Auth Log] Authenticated user (UID: ${firebaseUser.uid}) has no document in 'users' collection yet.`);
              }
            },
            (err) => {
              if (import.meta.env.DEV) console.warn("[Auth Log] Error in user profile onSnapshot:", err);
            }
          );
        } catch (err) {
          if (import.meta.env.DEV) console.warn("[Auth Log] Error setting up user profile subscription during onAuthStateChanged:", err);
        }
      }
    } else {
      notificationRegisteredForUid = null;
      localStorage.removeItem('school_logged_user');
      onUserChanged(null);
    }
  });

  return () => {
    unsubscribeAuth();
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
    }
  };
};

export const loginUser = async (email: string, password: string): Promise<SchoolUser> => {
  const emailLower = email.toLowerCase().trim();

  if (!auth || !db) {
    throw new Error("Firebase Auth or Firestore is not initialized.");
  }

  try {
    const credential = await withTimeout(signInWithEmailAndPassword(auth, emailLower, password));
    const uid = credential.user.uid;

    // Fetch secure profile
    const userDoc = await withTimeout(getDoc(doc(db, 'users', uid)));
    if (userDoc.exists()) {
      const userData = userDoc.data() as SchoolUser;
      if (import.meta.env.DEV) console.log(`[Auth Log] Firebase Auth login successful | UID: ${userData.uid} | Email: ${userData.email} | School ID: ${userData.schoolId}`);
      localStorage.removeItem('school_logged_user');
      localStorage.setItem('school_logged_user', JSON.stringify(userData));
      return userData;
    }
    throw new Error("User record not found in tenant registry.");
  } catch (err: any) {
    const errMsg = (err.message || err.code || String(err)).toLowerCase();
    const isUserNotFoundOrInvalid = 
      err.code === 'auth/user-not-found' || 
      err.code === 'auth/invalid-credential' ||
      errMsg.includes('user-not-found') || 
      errMsg.includes('invalid-credential') ||
      errMsg.includes('invalid credential') ||
      errMsg.includes('user not found');

    if (isUserNotFoundOrInvalid) {
      
      // 1. Check if user document already exists in Firestore 'users' collection
      let existingUser: SchoolUser | null = null;
      try {
        const userQ = query(collection(db, 'users'), where('email', '==', emailLower));
        const userSnap = await withTimeout(getDocs(userQ));
        if (!userSnap.empty) {
          existingUser = userSnap.docs[0].data() as SchoolUser;
        }
      } catch (e) {
        if (import.meta.env.DEV) console.warn("⚠️ Error checking users collection:", e);
      }

      // 2. Check if a school exists in Firestore with this email
      let existingSchool: SchoolInfo | null = null;
      if (!existingUser) {
        try {
          existingSchool = await findSchoolByEmail(emailLower);
        } catch (e) {
          if (import.meta.env.DEV) console.warn("⚠️ Error checking schools collection:", e);
        }
      }

      // 3. Check if a teacher exists in Firestore with this email
      let existingTeacherMatch: { teacher: any; schoolId: string } | null = null;
      if (!existingUser && !existingSchool) {
        try {
          existingTeacherMatch = await findTeacherByEmailAcrossSchools(emailLower);
        } catch (e) {
          if (import.meta.env.DEV) console.warn("⚠️ Error checking teachers across schools:", e);
        }
      }

      const foundMatch = existingUser || existingSchool || existingTeacherMatch;

      if (foundMatch) {
        try {
          // Attempt to create user credentials
          const createCred = await withTimeout(createUserWithEmailAndPassword(auth, emailLower, password));
          const newUid = createCred.user.uid;

          let provisionedUser: SchoolUser;
          if (existingUser) {
            const updatedUser = { ...existingUser, uid: newUid };
            await withTimeout(setDoc(doc(db, 'users', newUid), updatedUser));
            await withTimeout(setDoc(doc(db, 'schools', updatedUser.schoolId, 'users', newUid), updatedUser));
            provisionedUser = updatedUser;
          } else if (existingSchool) {
            provisionedUser = await autoProvisionUserForFirestoreRecord(
              emailLower,
              password,
              existingSchool.name || 'School Admin',
              'School Admin',
              existingSchool.schoolId,
              undefined,
              existingSchool.phone || '',
              true,
              newUid
            );
          } else {
            provisionedUser = await autoProvisionUserForFirestoreRecord(
              emailLower,
              password,
              existingTeacherMatch!.teacher.name,
              'Teacher',
              existingTeacherMatch!.schoolId,
              existingTeacherMatch!.teacher.id,
              existingTeacherMatch!.teacher.mobile || '',
              true,
              newUid
            );
          }

          if (import.meta.env.DEV) console.log(`[Auth Log] Provisioned user successful | UID: ${provisionedUser.uid} | Email: ${provisionedUser.email} | School ID: ${provisionedUser.schoolId}`);
          localStorage.removeItem('school_logged_user');
          localStorage.setItem('school_logged_user', JSON.stringify(provisionedUser));
          return provisionedUser;
        } catch (createErr: any) {
          const createErrMsg = (createErr.message || createErr.code || String(createErr)).toLowerCase();
          const isEmailInUse = 
            createErr.code === 'auth/email-already-in-use' || 
            createErrMsg.includes('email-already-in-use') ||
            createErrMsg.includes('already in use') ||
            createErrMsg.includes('already-exists');

          if (isEmailInUse) {
            throw new Error("Incorrect password (auth/wrong-password). Please verify your credentials.");
          }
          if (import.meta.env.DEV) console.error("[Login] Failed to auto-provision account in Auth:", createErr);
          throw createErr;
        }
      }
    }

    throw err;
  }
};

export const logoutUser = async (): Promise<void> => {
  if (auth) {
    try {
      await signOut(auth);
    } catch (err) {
      if (import.meta.env.DEV) console.warn("Auth signOut error:", err);
    }
  }
  localStorage.removeItem('school_logged_user');
};

// Update School Info
export const updateSchoolInfo = async (schoolId: string, updatedFields: Partial<SchoolInfo>): Promise<void> => {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  await withTimeout(setDoc(doc(db, 'schools', schoolId), updatedFields, { merge: true }));
};

// Update User Password
export const updateUserPassword = async (uid: string, newPassword: string): Promise<void> => {
  if (auth) {
    try {
      if (auth.currentUser) {
        const { updatePassword } = await import('firebase/auth');
        await withTimeout(updatePassword(auth.currentUser, newPassword));
      }
    } catch (err) {
      if (import.meta.env.DEV) console.warn("⚠️ Firebase Auth updatePassword failed:", err);
    }
  }
};

// Update School User details (email, phone, name)
export const updateSchoolUser = async (uid: string, updatedFields: Partial<SchoolUser>): Promise<void> => {
  if (!db) {
    throw new Error("Firestore is not initialized.");
  }

  if (updatedFields.schoolId) {
    try {
      const currentUserSnap = await withTimeout(getDoc(doc(db, 'users', uid)));
      if (currentUserSnap.exists()) {
        const currentUser = currentUserSnap.data() as SchoolUser;
        if (currentUser.schoolId && currentUser.schoolId !== updatedFields.schoolId) {
          await deleteDoc(doc(db, 'users', currentUser.schoolId, 'users', uid)).catch(() => {});
        }
      }
    } catch (e) {
      if (import.meta.env.DEV) console.warn("Could not fetch current user for old school cleanup:", e);
    }
  }
  await withTimeout(setDoc(doc(db, 'users', uid), updatedFields, { merge: true }));
  if (updatedFields.schoolId) {
    await withTimeout(setDoc(doc(db, 'schools', updatedFields.schoolId, 'users', uid), updatedFields, { merge: true }));
  }
};
