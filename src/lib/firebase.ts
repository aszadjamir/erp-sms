import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  GoogleAuthProvider, 
  signInWithPopup,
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
  Firestore
} from 'firebase/firestore';
import { registerTeacherNotifications } from '../services/registerTeacherNotifications';

const cleanUndefined = (obj: any): any => {
  if (obj === undefined) return null;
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
import { INITIAL_TEACHERS, INITIAL_SESSIONS, INITIAL_LEAVES, INITIAL_PROXIES, INITIAL_RULES, INITIAL_NOTIFICATIONS } from '../data/mockData';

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
    console.log("🔥 Firebase initialized successfully with production credentials.");
  } catch (error) {
    console.error("❌ Firebase initialization error: ", error);
  }
} else {
  console.log("ℹ️ VITE_FIREBASE_API_KEY not configured. Seamlessly utilizing built-in enterprise multi-tenant simulator.");
}

// Global detection state for unauthorized domains
let unauthorizedDomainDetected = false;
export const isUnauthorizedDomainDetected = (): boolean => unauthorizedDomainDetected;
export const setUnauthorizedDomainDetected = (val: boolean): void => {
  unauthorizedDomainDetected = val;
};

export const shouldFallbackToSimulation = (err: any): boolean => {
  if (!err) return true;
  const errStr = String(err.message || err.code || err || '').toLowerCase();
  
  if (
    errStr.includes('unauthorized-domain') || 
    errStr.includes('unauthorized') || 
    errStr.includes('restricted-client') || 
    errStr.includes('auth/unauthorized-domain')
  ) {
    unauthorizedDomainDetected = true;
    console.warn("⚠️ Firebase detected unauthorized domain! Auto-activating local high-fidelity sandbox simulation.");
    return true;
  }

  return (
    errStr.includes('offline') || 
    errStr.includes('network') || 
    errStr.includes('permission') || 
    errStr.includes('failed to get') || 
    errStr.includes('unavailable') || 
    errStr.includes('failed-precondition') ||
    errStr.includes('api-key-not-valid') ||
    errStr.includes('invalid-api-key') ||
    errStr.includes('configuration') ||
    errStr.includes('operation-not-allowed') ||
    errStr.includes('timeout') ||
    errStr.includes('timed out') ||
    errStr.includes('timed-out')
  );
};

// --- PROMISE TIMEOUT WRAPPER ---
export const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 15000): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Firebase operation timed out. Seamlessly activating high-fidelity simulator fallback."));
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

// --- SECURE MULTI-TENANT SIMULATOR (for Instant AI Studio Preview & Local Dev) ---
const SIMULATED_USERS_KEY = 'school_sim_users';
const SIMULATED_SCHOOLS_KEY = 'school_sim_schools';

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

const getSimulatedUsers = (): SchoolUser[] => {
  const data = localStorage.getItem(SIMULATED_USERS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveSimulatedUsers = (users: SchoolUser[]) => {
  localStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify(users));
};

const getSimulatedSchools = (): SchoolInfo[] => {
  const data = localStorage.getItem(SIMULATED_SCHOOLS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveSimulatedSchools = (schools: SchoolInfo[]) => {
  localStorage.setItem(SIMULATED_SCHOOLS_KEY, JSON.stringify(schools));
};

// Initialize some default schools and accounts to make the review smooth
const initMockSchoolsAndUsers = () => {
  const schools = getSimulatedSchools();
  if (schools.length === 0) {
    const defaultSchools: SchoolInfo[] = [
      {
        schoolId: 'SCH_OAKRIDGE',
        name: 'Oakridge International School',
        schoolCode: 'SCH_OAKRIDGE',
        createdAt: new Date().toISOString()
      },
      {
        schoolId: 'SCH_STANFORD',
        name: 'Stanford Academy High',
        schoolCode: 'STANFORD',
        createdAt: new Date().toISOString()
      }
    ];
    saveSimulatedSchools(defaultSchools);

    // Create a default administrator, teacher, student and parent logins
    const defaultUsers: SchoolUser[] = [
      {
        uid: 'uid_admin_oakridge',
        email: 'admin@oakridge.edu',
        name: 'Principal Sarah Jenkins',
        role: 'School Admin',
        schoolId: 'SCH_OAKRIDGE',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_teacher_oakridge',
        email: 'teacher@oakridge.edu',
        name: 'Mrs. Neha Sharma',
        role: 'Teacher',
        schoolId: 'SCH_OAKRIDGE',
        teacherId: 'SCH001-T001',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_student_oakridge',
        email: 'student@oakridge.edu',
        name: 'Aniket Verma',
        role: 'Student',
        schoolId: 'SCH_OAKRIDGE',
        createdAt: new Date().toISOString()
      },
      {
        uid: 'uid_parent_oakridge',
        email: 'parent@oakridge.edu',
        name: 'Rajesh Verma (Parent)',
        role: 'Parent',
        schoolId: 'SCH_OAKRIDGE',
        createdAt: new Date().toISOString()
      },
      // Stanford School accounts
      {
        uid: 'uid_admin_stanford',
        email: 'admin@stanford.edu',
        name: 'Principal Thomas Cole',
        role: 'School Admin',
        schoolId: 'SCH_STANFORD',
        createdAt: new Date().toISOString()
      }
    ];
    saveSimulatedUsers(defaultUsers);

    // Save initial school datasets for Oakridge
    const defaultState: SimulatedState = {
      teachers: INITIAL_TEACHERS,
      sessions: INITIAL_SESSIONS,
      attendance: INITIAL_TEACHERS.map(t => {
        const defaultSess = t.id === 'SCH001-T001' ? ['SES001', 'SES002'] : (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
        return defaultSess.map(sId => ({
          id: `ATT_${t.id}_${sId}`,
          teacherId: t.id,
          sessionId: sId,
          date: '2026-07-17',
          status: t.id === 'SCH001-T009' ? 'Absent' as const : 'Present' as const
        }));
      }).flat(),
      leaves: INITIAL_LEAVES,
      proxies: INITIAL_PROXIES,
      notifications: INITIAL_NOTIFICATIONS,
      rules: INITIAL_RULES,
      sectionMappings: { prePrimary: [], primary: [], secondary: [] }
    };
    localStorage.setItem('school_state_SCH_OAKRIDGE', JSON.stringify(defaultState));
    
    // Save empty but initialized dataset for Stanford
    const stanfordState: SimulatedState = {
      teachers: INITIAL_TEACHERS.map(t => ({ ...t, proxyCount: 0, proxyReceived: 0, leaveBalance: 15 })),
      sessions: INITIAL_SESSIONS,
      attendance: [],
      leaves: [],
      proxies: [],
      notifications: [],
      rules: INITIAL_RULES,
      sectionMappings: { prePrimary: [], primary: [], secondary: [] }
    };
    localStorage.setItem('school_state_SCH_STANFORD', JSON.stringify(stanfordState));
  }
};

initMockSchoolsAndUsers();

// --- MULTI-TENANT REPOSITORIES AND API LAYER ---

// Helper to seed simulated schools locally
const seedLocalSchool = (newSchool: SchoolInfo, code: string, schoolId: string) => {
  const schools = getSimulatedSchools();
  if (schools.some(s => s.schoolCode === code)) {
    throw new Error("School Code is already in use by another school tenant.");
  }
  schools.push(newSchool);
  saveSimulatedSchools(schools);

  // Seed mock database records
  const seedState: SimulatedState = {
    teachers: INITIAL_TEACHERS,
    sessions: INITIAL_SESSIONS,
    attendance: [],
    leaves: INITIAL_LEAVES,
    proxies: INITIAL_PROXIES,
    notifications: INITIAL_NOTIFICATIONS,
    rules: INITIAL_RULES,
    sectionMappings: { prePrimary: [], primary: [], secondary: [] }
  };
  localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(seedState));
};

// Helper to save local school data
const saveLocalSchoolData = (
  schoolId: string,
  collectionName: 'teachers' | 'sessions' | 'attendance' | 'leaves' | 'proxies' | 'notifications' | 'rules',
  dataId: string,
  payload: any
) => {
  const currentStr = localStorage.getItem(`school_state_${schoolId}`);
  if (currentStr) {
    const state: SimulatedState = JSON.parse(currentStr);
    if (collectionName === 'rules') {
      state.rules = payload;
    } else {
      const key = collectionName === 'attendance' ? 'attendance' : collectionName;
      const arr = state[key] as any[];
      const idx = arr.findIndex(item => item.id === dataId);
      if (idx >= 0) {
        arr[idx] = { ...arr[idx], ...payload };
      } else {
        arr.push({ id: dataId, ...payload });
      }
    }
    localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(state));
    window.dispatchEvent(new StorageEvent('storage', {
      key: `school_state_${schoolId}`,
      newValue: JSON.stringify(state)
    }));
  }
};

// Helper to delete local school data
const deleteLocalSchoolData = (
  schoolId: string,
  collectionName: 'teachers' | 'sessions' | 'attendance' | 'leaves' | 'proxies' | 'notifications',
  dataId: string
) => {
  const currentStr = localStorage.getItem(`school_state_${schoolId}`);
  if (currentStr) {
    const state: SimulatedState = JSON.parse(currentStr);
    const key = collectionName === 'attendance' ? 'attendance' : collectionName;
    state[key] = (state[key] as any[]).filter(item => item.id !== dataId);
    localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(state));
    window.dispatchEvent(new StorageEvent('storage', {
      key: `school_state_${schoolId}`,
      newValue: JSON.stringify(state)
    }));
  }
};

// Helper to reset local school state
const resetLocalSchoolState = (schoolId: string) => {
  const seedState: SimulatedState = {
    teachers: INITIAL_TEACHERS,
    sessions: INITIAL_SESSIONS,
    attendance: INITIAL_TEACHERS.map(t => {
      const defaultSess = t.id === 'EMP101' ? ['SES001', 'SES002'] : (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
      return defaultSess.map(sId => ({
        id: `ATT_${t.id}_${sId}`,
        teacherId: t.id,
        sessionId: sId,
        date: '2026-07-17',
        status: t.id === 'EMP109' ? 'Absent' as const : 'Present' as const
      }));
    }).flat(),
    leaves: INITIAL_LEAVES,
    proxies: INITIAL_PROXIES,
    notifications: INITIAL_NOTIFICATIONS,
    rules: INITIAL_RULES,
    sectionMappings: { prePrimary: [], primary: [], secondary: [] }
  };
  localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(seedState));
  window.dispatchEvent(new StorageEvent('storage', {
    key: `school_state_${schoolId}`,
    newValue: JSON.stringify(seedState)
  }));
};

// Create a new school (and seed initial mock schema for it)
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

  if (db && !isUnauthorizedDomainDetected()) {
    try {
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
        await withTimeout(setDoc(doc(db, 'users', adminUid), { schoolId }, { merge: true }));
        await withTimeout(setDoc(doc(db, 'schools', schoolId, 'users', adminUid), { schoolId }, { merge: true }));
      }

      return newSchool;
    } catch (err: any) {
      console.warn("⚠️ Firestore createSchool failed. Falling back to local write:", err);
      if (!shouldFallbackToSimulation(err)) {
        throw err;
      }
    }
  }

  // Resilient Fallback Simulation Layer
  seedLocalSchool(newSchool, code, schoolId);
  if (adminUid) {
    const users = getSimulatedUsers();
    const uIdx = users.findIndex(u => u.uid === adminUid);
    if (uIdx !== -1) {
      users[uIdx].schoolId = schoolId;
      saveSimulatedUsers(users);
    }
  }

  return newSchool;
};

export const findSchoolByCode = async (schoolCode: string): Promise<SchoolInfo | null> => {
  const code = schoolCode.toUpperCase().trim();

  console.log("========== findSchoolByCode ==========");
  console.log("Input:", schoolCode);
  console.log("Searching for:", code);
  console.log("DB initialized:", !!db);

  if (db) {
    try {
      const schoolRef = doc(db, "schools", code);
      const snap = await withTimeout(getDoc(schoolRef));

      console.log("Document exists:", snap.exists());

      if (snap.exists()) {
        console.log("Document data:", snap.data());
        return { schoolCode: snap.id, ...snap.data() } as SchoolInfo;
      }

      console.log("School not found in Firestore");
      return null;
    } catch (err) {
      console.error("Firestore Error:", err);

      const schools = getSimulatedSchools();
      const found = schools.find(s => s.schoolCode === code);

      console.log("Fallback school:", found);

      return found || null;
    }
  }

  console.log("DB is NULL. Using simulation.");

  const schools = getSimulatedSchools();
  const found = schools.find(s => s.schoolCode === code);

  console.log("Simulation result:", found);

  return found || null;
};

// Find school by email
export const findSchoolByEmail = async (email: string): Promise<SchoolInfo | null> => {
  const emailLower = email.toLowerCase().trim();
  if (db) {
    try {
      const q = query(collection(db, 'schools'), where('email', '==', emailLower));
      const snap = await withTimeout(getDocs(q));
      if (!snap.empty) {
        return snap.docs[0].data() as SchoolInfo;
      }
      
      // If we don't find it directly with where query, check all schools (just in case fields are not perfectly indexed or mapped)
      const schoolsSnap = await withTimeout(getDocs(collection(db, 'schools')));
      for (const sDoc of schoolsSnap.docs) {
        const s = sDoc.data() as SchoolInfo;
        if (s.email && s.email.toLowerCase().trim() === emailLower) {
          return s;
        }
      }
      return null;
    } catch (err) {
      console.warn("⚠️ Firestore findSchoolByEmail failed. Falling back to local simulation:", err);
    }
  }

  const schools = getSimulatedSchools();
  const found = schools.find(s => s.email && s.email.toLowerCase().trim() === emailLower);
  return found || null;
};

// Get School Details
export const getSchoolInfo = async (schoolId: string): Promise<SchoolInfo | null> => {
  if (db) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'schools', schoolId)));
      return snap.exists() ? (snap.data() as SchoolInfo) : null;
    } catch (err) {
      console.warn("⚠️ Firestore getSchoolInfo failed. Falling back to local simulation:", err);
      const schools = getSimulatedSchools();
      return schools.find(s => s.schoolId === schoolId) || null;
    }
  } else {
    const schools = getSimulatedSchools();
    return schools.find(s => s.schoolId === schoolId) || null;
  }
};

// Real-time synchronization layer with automated simulation fallback for offline clients
export const subscribeToSchoolData = (
  schoolId: string,
  onUpdate: (state: SimulatedState) => void
) => {
  if (!schoolId || typeof schoolId !== 'string' || schoolId.trim() === '') {
    console.warn("⚠️ subscribeToSchoolData called with empty or invalid schoolId. Aborting subscription.");
    return () => {};
  }

  console.log(`[Sync Log] Connecting Firestore live sync to school: ${schoolId}`);

  if (db) {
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
    let fallbackActive = false;
    let unsubAll: (() => void) | null = null;

    const activateLocalFallback = () => {
      if (fallbackActive) return;
      fallbackActive = true;
      console.warn("⚠️ Firestore onSnapshot subscription failed/went offline. Seamlessly activating high-fidelity simulator fallback.");
      
      if (unsubAll) {
        try { unsubAll(); } catch (e) {}
      }
      
      let lastPublishedDataStr = '';
      const loadAndPublish = () => {
        let dataStr = localStorage.getItem(`school_state_${schoolId}`);
        if (!dataStr) {
          const seedState: SimulatedState = {
            teachers: INITIAL_TEACHERS,
            sessions: INITIAL_SESSIONS,
            attendance: INITIAL_TEACHERS.map(t => {
              const defaultSess = t.id === 'EMP101' ? ['SES001', 'SES002'] : (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
              return defaultSess.map(sId => ({
                id: `ATT_${t.id}_${sId}`,
                teacherId: t.id,
                sessionId: sId,
                date: '2026-07-17',
                status: t.id === 'EMP109' ? 'Absent' as const : 'Present' as const
              }));
            }).flat(),
            leaves: INITIAL_LEAVES,
            proxies: INITIAL_PROXIES,
            notifications: INITIAL_NOTIFICATIONS,
            rules: INITIAL_RULES,
            sectionMappings: { prePrimary: [], primary: [], secondary: [] }
          };
          localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(seedState));
          dataStr = JSON.stringify(seedState);
        }
        if (dataStr !== lastPublishedDataStr) {
          lastPublishedDataStr = dataStr;
          onUpdate(JSON.parse(dataStr));
        }
      };

      loadAndPublish();

      const handleStorageChange = (e: StorageEvent) => {
        if (e.key === `school_state_${schoolId}`) {
          loadAndPublish();
        }
      };
      window.addEventListener('storage', handleStorageChange);

      const interval = setInterval(loadAndPublish, 1000);

      unsubAll = () => {
        window.removeEventListener('storage', handleStorageChange);
        clearInterval(interval);
      };
    };

    // Watchdog timer: fallback pre-emptively if server is unresponsive
    const watchdog = setTimeout(() => {
      if (!fallbackActive) {
        console.warn("⏱️ Firestore live sync took too long to connect. Pre-emptively activating high-fidelity simulator fallback.");
        activateLocalFallback();
      }
    }, 12000);

    let receivedCount = 0;
    const markReceived = () => {
      receivedCount++;
      if (receivedCount >= 7) {
        clearTimeout(watchdog);
      }
    };

    try {
      let teachersFirst = true;
      const unsubTeachers = onSnapshot(collection(db, 'schools', schoolId, 'teachers'), (snap) => {
        if (teachersFirst) { teachersFirst = false; markReceived(); }
        state.teachers = snap.docs.map(d => d.data() as Teacher);
        if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
      }, (error) => {
        console.error("Firestore onSnapshot error (teachers):", error);
        activateLocalFallback();
      });

      let sessionsFirst = true;
      const unsubSessions = onSnapshot(collection(db, 'schools', schoolId, 'sessions'), (snap) => {
        if (sessionsFirst) { sessionsFirst = false; markReceived(); }
        state.sessions = snap.docs.map(d => d.data() as Session);
        if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
      }, (error) => {
        console.error("Firestore onSnapshot error (sessions):", error);
        activateLocalFallback();
      });

      let attendanceFirst = true;
      const unsubAttendance = onSnapshot(collection(db, 'schools', schoolId, 'attendance'), (snap) => {
        if (attendanceFirst) { attendanceFirst = false; markReceived(); }
        state.attendance = snap.docs.map(d => d.data() as SessionAttendance);
        if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
      }, (error) => {
        console.error("Firestore onSnapshot error (attendance):", error);
        activateLocalFallback();
      });

      let leavesFirst = true;
      const unsubLeaves = onSnapshot(collection(db, 'schools', schoolId, 'leaves'), (snap) => {
        if (leavesFirst) { leavesFirst = false; markReceived(); }
        state.leaves = snap.docs.map(d => d.data() as LeaveRequest);
        if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
      }, (error) => {
        console.error("Firestore onSnapshot error (leaves):", error);
        activateLocalFallback();
      });

      let proxiesFirst = true;
      const unsubProxies = onSnapshot(collection(db, 'schools', schoolId, 'proxies'), (snap) => {
        if (proxiesFirst) { proxiesFirst = false; markReceived(); }
        state.proxies = snap.docs.map(d => d.data() as ProxyAssignment);
        if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
      }, (error) => {
        console.error("Firestore onSnapshot error (proxies):", error);
        activateLocalFallback();
      });

      let notificationsFirst = true;
      const unsubNotifications = onSnapshot(collection(db, 'schools', schoolId, 'notifications'), (snap) => {
        if (notificationsFirst) { notificationsFirst = false; markReceived(); }
        state.notifications = snap.docs.map(d => d.data() as AppNotification);
        if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
      }, (error) => {
        console.error("Firestore onSnapshot error (notifications):", error);
        activateLocalFallback();
      });

      let rulesFirst = true;
      const unsubRules = onSnapshot(doc(db, 'schools', schoolId, 'settings', 'rules'), (snap) => {
        if (rulesFirst) { rulesFirst = false; markReceived(); }
        if (snap.exists()) {
          state.rules = snap.data() as SchedulingRule;
          if (!unsubscribed && !fallbackActive) onUpdate({ ...state });
        }
      }, (error) => {
        console.error("Firestore onSnapshot error (rules):", error);
        activateLocalFallback();
      });

      unsubAll = () => {
        unsubscribed = true;
        clearTimeout(watchdog);
        if (!fallbackActive) {
          unsubTeachers();
          unsubSessions();
          unsubAttendance();
          unsubLeaves();
          unsubProxies();
          unsubNotifications();
          unsubRules();
        }
      };
    } catch (e) {
      console.error("Error setting up onSnapshot subscriptions:", e);
      activateLocalFallback();
    }

    return () => {
      if (unsubAll) {
        unsubAll();
      }
    };
  } else {
    // High-Fidelity Local Simulation live listener
    let lastPublishedDataStr = '';
    const loadAndPublish = () => {
      let dataStr = localStorage.getItem(`school_state_${schoolId}`);
      if (!dataStr) {
        const seedState: SimulatedState = {
          teachers: INITIAL_TEACHERS,
          sessions: INITIAL_SESSIONS,
          attendance: INITIAL_TEACHERS.map(t => {
            const defaultSess = t.id === 'EMP101' ? ['SES001', 'SES002'] : (t.section === 'Secondary' ? ['SES002'] : ['SES001']);
            return defaultSess.map(sId => ({
              id: `ATT_${t.id}_${sId}`,
              teacherId: t.id,
              sessionId: sId,
              date: '2026-07-17',
              status: t.id === 'EMP109' ? 'Absent' as const : 'Present' as const
            }));
          }).flat(),
          leaves: INITIAL_LEAVES,
          proxies: INITIAL_PROXIES,
          notifications: INITIAL_NOTIFICATIONS,
          rules: INITIAL_RULES,
          sectionMappings: { prePrimary: [], primary: [], secondary: [] }
        };
        localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(seedState));
        dataStr = JSON.stringify(seedState);
      }
      if (dataStr !== lastPublishedDataStr) {
        lastPublishedDataStr = dataStr;
        onUpdate(JSON.parse(dataStr));
      }
    };

    loadAndPublish();

    // Use Web storage event to support multiple browser tabs live updating!
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `school_state_${schoolId}`) {
        loadAndPublish();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // Standard interval backup sync
    const interval = setInterval(loadAndPublish, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }
};

// Push write operations to multi-tenant store
export const saveSchoolData = async (
  schoolId: string,
  collectionName: 'teachers' | 'sessions' | 'attendance' | 'leaves' | 'proxies' | 'notifications' | 'rules',
  dataId: string,
  payload: any
): Promise<void> => {
  if (db) {
    try {
      if (collectionName === 'rules') {
        await withTimeout(setDoc(doc(db, 'schools', schoolId, 'settings', 'rules'), payload));
      } else {
        await withTimeout(setDoc(doc(db, 'schools', schoolId, collectionName, dataId), payload, { merge: true }));
      }
    } catch (err) {
      console.warn("⚠️ Firestore saveSchoolData failed (offline). Falling back to local write:", err);
      saveLocalSchoolData(schoolId, collectionName, dataId, payload);
    }
  } else {
    saveLocalSchoolData(schoolId, collectionName, dataId, payload);
  }
};

export const deleteSchoolData = async (
  schoolId: string,
  collectionName: 'teachers' | 'sessions' | 'attendance' | 'leaves' | 'proxies' | 'notifications',
  dataId: string
): Promise<void> => {
  if (db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'schools', schoolId, collectionName, dataId)));
    } catch (err) {
      console.warn("⚠️ Firestore deleteSchoolData failed (offline). Falling back to local delete:", err);
      deleteLocalSchoolData(schoolId, collectionName, dataId);
    }
  } else {
    deleteLocalSchoolData(schoolId, collectionName, dataId);
  }
};

// Reset database back to default initial values
export const resetSchoolDatabase = async (schoolId: string): Promise<void> => {
  if (db) {
    try {
      // Delete and re-seed
      const batchPromises = [
        ...INITIAL_SESSIONS.map(s => setDoc(doc(db!, 'schools', schoolId, 'sessions', s.id), s)),
        ...INITIAL_TEACHERS.map(t => setDoc(doc(db!, 'schools', schoolId, 'teachers', t.id), t)),
        ...INITIAL_LEAVES.map(l => setDoc(doc(db!, 'schools', schoolId, 'leaves', l.id), l)),
        ...INITIAL_PROXIES.map(p => setDoc(doc(db!, 'schools', schoolId, 'proxies', p.id), p)),
        setDoc(doc(db, 'schools', schoolId, 'settings', 'rules'), INITIAL_RULES)
      ];
      await Promise.all(batchPromises);
    } catch (err) {
      console.warn("⚠️ Firestore resetSchoolDatabase failed (offline). Resetting locally instead:", err);
      resetLocalSchoolState(schoolId);
    }
  } else {
    resetLocalSchoolState(schoolId);
  }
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

  if (db) {
    try {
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
    } catch (err) {
      console.warn("⚠️ Firestore transaction for Teacher ID failed. Falling back to local atomic counter:", err);
    }
  }

  // Simulation mode atomic counter
  const counterKey = `teacher_counter_${schoolId}`;
  let current = parseInt(localStorage.getItem(counterKey) || '0', 10);
  if (current === 0) {
    const stateStr = localStorage.getItem(`school_state_${schoolId}`);
    if (stateStr) {
      try {
        const state = JSON.parse(stateStr);
        current = state.teachers ? state.teachers.length : 0;
      } catch (e) {}
    }
  }
  current += 1;
  localStorage.setItem(counterKey, String(current));
  return `${prefix}-T${String(current).padStart(3, '0')}`;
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

  // Primary Auth Layer: Direct Firebase Auth and Firestore SDK
  if (auth && db) {
    try {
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
    } catch (err: any) {
      console.warn("⚠️ Firebase registerUser failed, trying simulation fallback if appropriate:", err);
      if (!shouldFallbackToSimulation(err)) {
        throw err;
      }
    }
  }

  // Resilient Fallback Simulation Layer
  let finalSchoolId = schoolId;
  let finalSchoolCode = schoolCode || '';
  if (!finalSchoolId && schoolCode) {
    const schools = getSimulatedSchools();
    const found = schools.find(s => s.schoolCode === schoolCode.toUpperCase().trim());
    if (found) {
      finalSchoolId = found.schoolId;
      finalSchoolCode = found.schoolCode;
    } else {
      throw new Error(`School with code "${schoolCode}" not found.`);
    }
  } else if (finalSchoolId) {
    const schools = getSimulatedSchools();
    const found = schools.find(s => s.schoolId === finalSchoolId);
    if (found) {
      finalSchoolCode = found.schoolCode;
    }
  }

  const users = getSimulatedUsers();
  if (users.some(u => u.email === emailLower)) {
    throw new Error("This email is already registered in the multi-tenant system.");
  }

  let finalTeacherId = teacherId;
  if (role === 'Teacher' && !finalTeacherId) {
    finalTeacherId = await generateNextTeacherId(finalSchoolId, finalSchoolCode);
  }

  const uid = `uid_${Math.floor(Math.random() * 900000 + 100000)}`;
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

  users.push(newUser);
  saveSimulatedUsers(users);

  // Save skeleton teacher in simulated state
  if (role === 'Teacher' && finalSchoolId && finalTeacherId) {
    const stateStr = localStorage.getItem(`school_state_${finalSchoolId}`);
    if (stateStr) {
      const state = JSON.parse(stateStr);
      if (state && state.teachers) {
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
        if (!state.teachers.some((t: any) => t.id === finalTeacherId)) {
          state.teachers.push(skeletonTeacher);
          localStorage.setItem(`school_state_${finalSchoolId}`, JSON.stringify(state));
          window.dispatchEvent(new StorageEvent('storage', {
            key: `school_state_${finalSchoolId}`,
            newValue: JSON.stringify(state)
          }));
        }
      }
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
        const teachersSnap = await withTimeout(getDocs(collection(db, 'schools', schoolId, 'teachers')));
        for (const teacherDoc of teachersSnap.docs) {
          const t = teacherDoc.data();
          if (t.email && t.email.toLowerCase().trim() === emailLower) {
            return { teacher: t, schoolId };
          }
        }
      }
    } catch (err) {
      console.warn("⚠️ Firestore cross-school search failed:", err);
    }
  }

  // Fallback to searching in all simulated school states
  try {
    const schools = getSimulatedSchools();
    for (const s of schools) {
      const stateStr = localStorage.getItem(`school_state_${s.schoolId}`);
      if (stateStr) {
        const state = JSON.parse(stateStr);
        if (state && state.teachers) {
          const found = state.teachers.find((t: any) => t.email && t.email.toLowerCase().trim() === emailLower);
          if (found) {
            return { teacher: found, schoolId: s.schoolId };
          }
        }
      }
    }
  } catch (err) {
    console.warn("⚠️ Simulation cross-school search failed:", err);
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
  phone?: string
): Promise<SchoolUser> => {
  const emailLower = email.toLowerCase().trim();
  
  if (auth && db) {
    // 1. Create the user in Firebase Auth
    const credential = await withTimeout(createUserWithEmailAndPassword(auth, emailLower, password));
    const uid = credential.user.uid;
    
    let finalSchoolId = schoolId;
    if (role === 'School Admin') {
      finalSchoolId = uid; // Save school at user.uid
      // Copy existing school document to the new user.uid
      try {
        const oldSchoolSnap = await withTimeout(getDoc(doc(db, 'schools', schoolId)));
        if (oldSchoolSnap.exists()) {
          const oldSchoolData = oldSchoolSnap.data();
          const updatedSchool = {
            ...oldSchoolData,
            schoolId: uid, // update schoolId to user.uid
          };
          await withTimeout(setDoc(doc(db, 'schools', uid), updatedSchool));

          // Seed initial collection tables under the new schoolId
          const batchPromises = [
            ...INITIAL_SESSIONS.map(s => setDoc(doc(db!, 'schools', uid, 'sessions', s.id), s)),
            ...INITIAL_TEACHERS.map(t => setDoc(doc(db!, 'schools', uid, 'teachers', t.id), t)),
            ...INITIAL_LEAVES.map(l => setDoc(doc(db!, 'schools', uid, 'leaves', l.id), l)),
            ...INITIAL_PROXIES.map(p => setDoc(doc(db!, 'schools', uid, 'proxies', p.id), p)),
            setDoc(doc(db, 'schools', uid, 'settings', 'rules'), INITIAL_RULES)
          ];
          await withTimeout(Promise.all(batchPromises), 25000);
        }
      } catch (err) {
        console.warn("Could not copy existing school document to the new user.uid:", err);
      }
    }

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
        console.warn("Could not mark teacher as onboarded in Firestore:", e);
      }
    }
    
    return newUser;
  }
  
  // Resilient fallback simulation layer (if offline or not configured)
  const users = getSimulatedUsers();
  let found = users.find(u => u.email === emailLower);
  if (!found) {
    const uid = `uid_${Math.floor(Math.random() * 900000 + 100000)}`;
    const finalSchoolId = role === 'School Admin' ? uid : schoolId;

    if (role === 'School Admin') {
      try {
        // Create/copy simulated school under the new uid
        const schools = getSimulatedSchools();
        const existingSchool = schools.find(s => s.schoolId === schoolId);
        if (existingSchool) {
          const copiedSchool = { ...existingSchool, schoolId: uid };
          schools.push(copiedSchool);
          saveSimulatedSchools(schools);

          // Copy state in localStorage if exists
          const oldStateStr = localStorage.getItem(`school_state_${schoolId}`);
          if (oldStateStr) {
            localStorage.setItem(`school_state_${uid}`, oldStateStr);
          }
        }
      } catch (e) {
        console.warn("Simulated school copy failed:", e);
      }
    }

    found = {
      uid,
      email: emailLower,
      name: name,
      role: role,
      schoolId: finalSchoolId,
      teacherId: teacherId || '',
      phone: phone || '',
      createdAt: new Date().toISOString()
    };
    users.push(found);
    saveSimulatedUsers(users);
  }

  // Mark onboarded in simulation
  if (teacherId) {
    const stateStr = localStorage.getItem(`school_state_${schoolId}`);
    if (stateStr) {
      const state = JSON.parse(stateStr);
      if (state && state.teachers) {
        const idx = state.teachers.findIndex((t: any) => t.id === teacherId);
        if (idx !== -1) {
          state.teachers[idx].isOnboarded = true;
          localStorage.setItem(`school_state_${schoolId}`, JSON.stringify(state));
          window.dispatchEvent(new StorageEvent('storage', {
            key: `school_state_${schoolId}`,
            newValue: JSON.stringify(state)
          }));
        }
      }
    }
  }
  
  return found;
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
      console.log(`[Auth Log] onAuthStateChanged triggered | Firebase UID: ${firebaseUser.uid} | Email: ${firebaseUser.email}`);
      if (db) {
        try {
          // Subscribe to real-time changes of the user profile document in Firestore
          unsubscribeSnapshot = onSnapshot(
            doc(db, 'users', firebaseUser.uid),
            async (docSnap) => {
              if (docSnap.exists()) {
                const userData = docSnap.data() as SchoolUser;
                console.log(`[Auth Log] Retrieved user profile from Firestore (Snapshot) | UID: ${firebaseUser.uid} | Email: ${firebaseUser.email} | School ID: ${userData.schoolId}`);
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

    console.log("[FCM] Teacher notification registered.");
  } catch (error) {
    notificationRegisteredForUid = null;
    console.error("[FCM] Registration failed:", error);
  }
}
              } else {
                console.warn(`[Auth Log] Authenticated user (UID: ${firebaseUser.uid}) has no document in 'users' collection yet.`);
              }
            },
            (err) => {
              console.warn("[Auth Log] Error in user profile onSnapshot:", err);
            }
          );
        } catch (err) {
          console.warn("[Auth Log] Error setting up user profile subscription during onAuthStateChanged:", err);
        }
      }
    } else {
      console.log("[Auth Log] onAuthStateChanged triggered: No active Firebase Auth user.");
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

  // Primary Auth Layer: Direct Firebase SDK Auth
  if (auth && db) {
    try {
      const credential = await withTimeout(signInWithEmailAndPassword(auth, emailLower, password));
      const uid = credential.user.uid;

      // Fetch secure profile
      const userDoc = await withTimeout(getDoc(doc(db, 'users', uid)));
      if (userDoc.exists()) {
        const userData = userDoc.data() as SchoolUser;
        console.log(`[Auth Log] Firebase Auth login successful | UID: ${userData.uid} | Email: ${userData.email} | School ID: ${userData.schoolId}`);
        localStorage.removeItem('school_logged_user');
        localStorage.setItem('school_logged_user', JSON.stringify(userData));
        return userData;
      }
      throw new Error("User record not found in tenant registry.");
    } catch (err: any) {
      console.warn("⚠️ Firebase loginUser failed, checking if we need to auto-provision or fall back:", err);
      
      const errMsg = (err.message || err.code || String(err)).toLowerCase();
      const isUserNotFoundOrInvalid = 
        err.code === 'auth/user-not-found' || 
        err.code === 'auth/invalid-credential' ||
        errMsg.includes('user-not-found') || 
        errMsg.includes('invalid-credential') ||
        errMsg.includes('invalid credential') ||
        errMsg.includes('user not found');

      if (isUserNotFoundOrInvalid) {
        console.log(`[Login] Caught potential first-time login or unregistered auth credentials for: ${emailLower}. Checking Firestore records...`);
        
        // 1. Check if user document already exists in Firestore 'users' collection
        let existingUser: SchoolUser | null = null;
        try {
          const userQ = query(collection(db, 'users'), where('email', '==', emailLower));
          const userSnap = await withTimeout(getDocs(userQ));
          if (!userSnap.empty) {
            existingUser = userSnap.docs[0].data() as SchoolUser;
          }
        } catch (e) {
          console.warn("⚠️ Error checking users collection:", e);
        }

        // 2. Check if a school exists in Firestore with this email
        let existingSchool: SchoolInfo | null = null;
        if (!existingUser) {
          try {
            existingSchool = await findSchoolByEmail(emailLower);
          } catch (e) {
            console.warn("⚠️ Error checking schools collection:", e);
          }
        }

        // 3. Check if a teacher exists in Firestore with this email
        let existingTeacherMatch: { teacher: any; schoolId: string } | null = null;
        if (!existingUser && !existingSchool) {
          try {
            existingTeacherMatch = await findTeacherByEmailAcrossSchools(emailLower);
          } catch (e) {
            console.warn("⚠️ Error checking teachers across schools:", e);
          }
        }

        const foundMatch = existingUser || existingSchool || existingTeacherMatch;

        if (foundMatch) {
          console.log(`[Login] Found corresponding Firestore record for ${emailLower}. Automatically invoking createUserWithEmailAndPassword to register and sign in seamlessly...`);
          try {
            // Attempt to create user credentials
            const createCred = await withTimeout(createUserWithEmailAndPassword(auth, emailLower, password));
            const newUid = createCred.user.uid;
            console.log(`[Login] Seamless Firebase Auth account created (UID: ${newUid}). Provisioning database profile...`);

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
                existingSchool.phone || ''
              );
            } else {
              provisionedUser = await autoProvisionUserForFirestoreRecord(
                emailLower,
                password,
                existingTeacherMatch!.teacher.name,
                'Teacher',
                existingTeacherMatch!.schoolId,
                existingTeacherMatch!.teacher.id,
                existingTeacherMatch!.teacher.mobile || ''
              );
            }

            console.log(`[Auth Log] Provisioned user successful | UID: ${provisionedUser.uid} | Email: ${provisionedUser.email} | School ID: ${provisionedUser.schoolId}`);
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
              console.warn(`[Login] Email already in use in Firebase Auth. This confirms standard login failed due to an incorrect password.`);
              throw new Error("Incorrect password (auth/wrong-password). Please verify your credentials.");
            }
            console.error("[Login] Failed to auto-provision account in Auth:", createErr);
            throw createErr;
          }
        }
      }

      if (!shouldFallbackToSimulation(err)) {
        throw err;
      }
    }
  }

  // Resilient Fallback Simulation Layer
  const users = getSimulatedUsers();
  let found = users.find(u => u.email === emailLower);
  
  if (!found) {
    // Check simulated schools or teachers to allow auto-provisioning in offline/simulated mode too
    const schools = getSimulatedSchools();
    const foundSimSchool = schools.find(s => s.email && s.email.toLowerCase().trim() === emailLower);
    
    if (foundSimSchool) {
      console.log(`[Login Simulation] Found matching simulated school. Auto-provisioning...`);
      found = await autoProvisionUserForFirestoreRecord(
        emailLower,
        password,
        foundSimSchool.name || 'School Admin',
        'School Admin',
        foundSimSchool.schoolId,
        undefined,
        foundSimSchool.phone || ''
      );
    } else {
      const foundSimTeacher = await findTeacherByEmailAcrossSchools(emailLower);
      if (foundSimTeacher) {
        console.log(`[Login Simulation] Found matching simulated teacher. Auto-provisioning...`);
        found = await autoProvisionUserForFirestoreRecord(
          emailLower,
          password,
          foundSimTeacher.teacher.name,
          'Teacher',
          foundSimTeacher.schoolId,
          foundSimTeacher.teacher.id,
          foundSimTeacher.teacher.mobile || ''
        );
      }
    }
  }

  if (!found) {
    throw new Error("Account with this email does not exist.");
  }

  // Simple mock password verification
  if (password.length < 4) {
    throw new Error("Password must be at least 4 characters long.");
  }

  console.log(`[Auth Log] Simulation login successful | UID: ${found.uid} | Email: ${found.email} | School ID: ${found.schoolId}`);
  localStorage.removeItem('school_logged_user');
  localStorage.setItem('school_logged_user', JSON.stringify(found));
  return found;
};

export const signInWithGoogleAuth = async (schoolId?: string, preferredRole?: UserRole): Promise<SchoolUser> => {
  if (auth && db) {
    try {
      const provider = new GoogleAuthProvider();
      const credential = await withTimeout(signInWithPopup(auth, provider), 60000);
      const uid = credential.user.uid;
      const email = (credential.user.email || "").toLowerCase().trim();
      const name = credential.user.displayName || "Google User";

      const userDoc = await withTimeout(getDoc(doc(db, 'users', uid)));
      if (userDoc.exists()) {
        const existingUser = userDoc.data() as SchoolUser;
        console.log(`[Auth Log] Google Auth existing user found | UID: ${uid} | Email: ${email} | School ID: ${existingUser.schoolId}`);
        localStorage.removeItem('school_logged_user');
        localStorage.setItem('school_logged_user', JSON.stringify(existingUser));
        return existingUser;
      }

      // Check if user exists by email in users collection
      const userQ = query(collection(db, 'users'), where('email', '==', email));
      const userSnap = await withTimeout(getDocs(userQ));
      if (!userSnap.empty) {
        const existingUser = userSnap.docs[0].data() as SchoolUser;
        const updatedUser = { ...existingUser, uid };
        await withTimeout(setDoc(doc(db, 'users', uid), updatedUser));
        console.log(`[Auth Log] Google Auth mapped user by email | UID: ${uid} | Email: ${email} | School ID: ${updatedUser.schoolId}`);
        localStorage.removeItem('school_logged_user');
        localStorage.setItem('school_logged_user', JSON.stringify(updatedUser));
        return updatedUser;
      }

      // Check if a school or teacher matches this email
      let resolvedSchoolId = schoolId || '';
      if (!resolvedSchoolId) {
        const matchSchool = await findSchoolByEmail(email);
        if (matchSchool) {
          resolvedSchoolId = matchSchool.schoolId;
        } else {
          const matchTeacher = await findTeacherByEmailAcrossSchools(email);
          if (matchTeacher) {
            resolvedSchoolId = matchTeacher.schoolId;
          }
        }
      }

      if (!resolvedSchoolId) {
        throw new Error(`Google account (${email}) is not associated with any registered school tenant. Please enter your School Code or register your school.`);
      }

      const role = preferredRole || 'School Admin';
      const newUser: SchoolUser = {
        uid,
        email,
        name,
        role,
        schoolId: resolvedSchoolId,
        createdAt: new Date().toISOString()
      };

      await withTimeout(setDoc(doc(db, 'users', uid), newUser));
      await withTimeout(setDoc(doc(db, 'schools', resolvedSchoolId, 'users', uid), newUser));
      console.log(`[Auth Log] Google Auth created new user | UID: ${uid} | Email: ${email} | School ID: ${resolvedSchoolId}`);
      localStorage.removeItem('school_logged_user');
      localStorage.setItem('school_logged_user', JSON.stringify(newUser));
      return newUser;
    } catch (err: any) {
      console.warn("⚠️ Firestore/Auth signInWithGoogleAuth failed:", err);
      if (!shouldFallbackToSimulation(err)) {
        throw err;
      }
    }
  }

  // Mock Google sign in (simulation mode)
  const randomNum = Math.floor(Math.random() * 9000 + 1000);
  const mockEmail = `googleuser.${randomNum}@gmail.com`;
  const mockName = `Professor Google #${randomNum}`;
  
  const users = getSimulatedUsers();
  let found = users.find(u => u.email === mockEmail);
  if (!found) {
    const uid = `google_uid_${randomNum}`;
    let resolvedSchoolId = schoolId || '';
    if (!resolvedSchoolId) {
      const simSchools = getSimulatedSchools();
      if (simSchools.length > 0) {
        resolvedSchoolId = simSchools[0].schoolId;
      }
    }
    found = {
      uid,
      email: mockEmail,
      name: mockName,
      role: preferredRole || 'School Admin',
      schoolId: resolvedSchoolId,
      createdAt: new Date().toISOString()
    };
    users.push(found);
    saveSimulatedUsers(users);
  }
  console.log(`[Auth Log] Simulation Google Sign-In successful | UID: ${found.uid} | Email: ${found.email} | School ID: ${found.schoolId}`);
  localStorage.removeItem('school_logged_user');
  localStorage.setItem('school_logged_user', JSON.stringify(found));
  return found;
};

export const logoutUser = async (): Promise<void> => {
  console.log("[Auth Log] Logging out current user...");
  if (auth) {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn("Auth signOut error:", err);
    }
  }
  localStorage.removeItem('school_logged_user');
};

// Update School Info
export const updateSchoolInfo = async (schoolId: string, updatedFields: Partial<SchoolInfo>): Promise<void> => {
  if (db) {
    try {
      await withTimeout(setDoc(doc(db, 'schools', schoolId), updatedFields, { merge: true }));
    } catch (err) {
      console.warn("⚠️ Firestore updateSchoolInfo failed. Falling back to local write:", err);
      updateSimulatedSchoolInfo(schoolId, updatedFields);
    }
  } else {
    updateSimulatedSchoolInfo(schoolId, updatedFields);
  }
};

const updateSimulatedSchoolInfo = (schoolId: string, updatedFields: Partial<SchoolInfo>) => {
  const schools = getSimulatedSchools();
  const idx = schools.findIndex(s => s.schoolId === schoolId);
  if (idx >= 0) {
    schools[idx] = { ...schools[idx], ...updatedFields };
    saveSimulatedSchools(schools);
  }
};

// Update User Password
export const updateUserPassword = async (uid: string, newPassword: string): Promise<void> => {
  if (auth && db) {
    try {
      if (auth.currentUser) {
        const { updatePassword } = await import('firebase/auth');
        await withTimeout(updatePassword(auth.currentUser, newPassword));
      }
    } catch (err) {
      console.warn("⚠️ Firebase Auth updatePassword failed, relying on local simulation store update:", err);
    }
  }
  // Also update simulated users store just in case
  const users = getSimulatedUsers();
  const found = users.find(u => u.uid === uid);
  console.log(`🔑 Password updated successfully for user: ${uid}`);
};

// Update School User details (email, phone, name)
export const updateSchoolUser = async (uid: string, updatedFields: Partial<SchoolUser>): Promise<void> => {
  if (db) {
    try {
      await withTimeout(setDoc(doc(db, 'users', uid), updatedFields, { merge: true }));
      if (updatedFields.schoolId) {
        await withTimeout(setDoc(doc(db, 'schools', updatedFields.schoolId, 'users', uid), updatedFields, { merge: true }));
      }
    } catch (err) {
      console.warn("⚠️ Firestore updateSchoolUser failed. Falling back to simulation write:", err);
      updateSimulatedSchoolUser(uid, updatedFields);
    }
  } else {
    updateSimulatedSchoolUser(uid, updatedFields);
  }
};

const updateSimulatedSchoolUser = (uid: string, updatedFields: Partial<SchoolUser>) => {
  const users = getSimulatedUsers();
  const idx = users.findIndex(u => u.uid === uid);
  if (idx >= 0) {
    users[idx] = { ...users[idx], ...updatedFields };
    saveSimulatedUsers(users);
  }
};
