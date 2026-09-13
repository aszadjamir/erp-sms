import React, { useState, useEffect } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { motion } from 'motion/react';
import { 
  Lock, 
  Mail, 
  School, 
  User, 
  UserCheck, 
  Sparkles, 
  ChevronRight,
  ShieldAlert,
  ArrowLeft,
  Key,
  Phone,
  Building2,
  MapPin,
  Globe,
  Hash,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  Briefcase,
  Users,
  ShieldCheck,
  BookOpen,
  Zap,
  FileText,
  ChevronDown,
  MessageSquare,
  HelpCircle
} from 'lucide-react';
import { UserRole } from '../types';
import { 
  auth,
  loginUser, 
  registerUser, 
  createSchool, 

  isUnauthorizedDomainDetected, 
  findSchoolByCode,
  findSchoolByEmail,
  findTeacherByEmailAcrossSchools,
  autoProvisionUserForFirestoreRecord
} from '../lib/firebase';
import QoreBackground from './QoreBackground';

const SHUFFLE_CARDS = [
  {
    id: 'card-0',
    title: 'Smart Classrooms',
    subtitle: 'Classroom Digital Twin',
    metric: '84% Utilization',
    color: 'emerald',
    icon: BookOpen,
    render: () => (
      <div className="w-full h-full p-5 flex flex-col justify-between bg-gray-900/90 border border-emerald-500/20 rounded-2xl shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white leading-tight">Smart Classrooms</h4>
              <p className="text-[10px] text-emerald-400 font-semibold">Room 104 Active</p>
            </div>
          </div>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        </div>
        
        <div className="my-3 space-y-2 bg-white/5 p-3 rounded-xl border border-white/5">
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-gray-400">Subject / Section</span>
            <span className="text-white font-semibold font-mono">Math 10-A</span>
          </div>
          <div className="flex justify-between items-center text-[10px]">
            <span className="text-gray-400">Assigned Proxy</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-emerald-400"></span> Mrs. Sharma
            </span>
          </div>
          <div className="h-1 w-full bg-gray-800 rounded-full overflow-hidden mt-1">
            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '84%' }}></div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-400 border-t border-white/5 pt-2 font-medium">
          <span>84% Classroom Util</span>
          <span className="text-emerald-400 font-bold">SLA: Perfect</span>
        </div>
      </div>
    )
  },
  {
    id: 'card-1',
    title: 'Automated Attendance',
    subtitle: 'Bio-Check Presence',
    metric: '96.4% Attendance',
    color: 'gray',
    icon: Users,
    render: () => (
      <div className="w-full h-full p-5 flex flex-col justify-between bg-gray-900/90 border border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/10 text-white rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white leading-tight">Automated Attendance</h4>
              <p className="text-[10px] text-gray-400 font-semibold">Substitute Clock-In</p>
            </div>
          </div>
          <div className="px-1.5 py-0.5 bg-white/10 border border-white/10 rounded-md text-[9px] text-white font-mono font-semibold">
            GEO-VERIFIED
          </div>
        </div>
        
        <div className="my-3 space-y-1.5">
          <div className="p-2 bg-white/5 rounded-lg border border-white/5 flex items-center justify-between text-[10px]">
            <span className="text-white font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-black/80"></span> 08:15 AM - Mrs. Jenkins
            </span>
            <span className="text-emerald-400 font-semibold text-[9px]">Verified</span>
          </div>
          <div className="p-2 bg-white/5 rounded-lg border border-white/5 flex items-center justify-between text-[10px]">
            <span className="text-white font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span> 08:32 AM - Mr. Verma
            </span>
            <span className="text-amber-400 font-semibold text-[9px]">On-Duty</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-400 border-t border-white/5 pt-2 font-medium">
          <span>96.4% Presence Today</span>
          <span className="text-white font-semibold">24 Active</span>
        </div>
      </div>
    )
  },
  {
    id: 'card-2',
    title: 'Performance Analytics',
    subtitle: 'Proxy Allocation Analysis',
    metric: '₹12,400 Saved',
    color: 'violet',
    icon: Sparkles,
    render: () => (
      <div className="w-full h-full p-5 flex flex-col justify-between bg-gray-900/90 border border-violet-500/20 rounded-2xl shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-violet-500/10 text-violet-400 rounded-xl">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white leading-tight">Performance Analytics</h4>
              <p className="text-[10px] text-violet-400 font-semibold">SaaS Optimization</p>
            </div>
          </div>
          <div className="p-1 bg-violet-500/10 rounded-lg text-violet-400">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
        </div>
        
        <div className="my-2 flex items-end justify-between px-3 h-14 pb-1">
          <div className="flex flex-col items-center gap-1">
            <div className="w-4 bg-violet-500/20 rounded-t-sm h-8 border-t border-violet-400/20"></div>
            <span className="text-[8px] text-gray-400 font-mono font-bold">M</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-4 bg-violet-500/40 rounded-t-sm h-12 border-t border-violet-400/40"></div>
            <span className="text-[8px] text-gray-400 font-mono font-bold">T</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-4 bg-violet-500 rounded-t-sm h-10 border-t border-violet-400"></div>
            <span className="text-[8px] text-gray-400 font-mono font-bold">W</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-4 bg-violet-400 rounded-t-sm h-[32px] border-t border-violet-300"></div>
            <span className="text-[8px] text-gray-400 font-mono font-bold">T</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-4 bg-emerald-500 rounded-t-sm h-[48px] border-t border-emerald-400"></div>
            <span className="text-[8px] text-gray-400 font-mono font-bold">F</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-400 border-t border-white/5 pt-2 font-medium">
          <span>₹12,400 Saved</span>
          <span className="text-violet-400 font-bold">14m Fill Time</span>
        </div>
      </div>
    )
  },
  {
    id: 'card-3',
    title: 'Proxy Management',
    subtitle: 'Schedules Resolver',
    metric: '98% Allocation Rate',
    color: 'rose',
    render: () => (
      <div className="w-full h-full p-5 flex flex-col justify-between bg-gray-900/90 border border-rose-500/20 rounded-2xl shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-rose-500/12 text-rose-400 rounded-xl">
              <img src="/logo.png" alt="" className="w-5 h-5 rounded" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white leading-tight">Proxy Management</h4>
              <p className="text-[10px] text-rose-400 font-semibold">Automatic Scheduling</p>
            </div>
          </div>
          <span className="px-1 py-0.5 bg-rose-500/12 border border-rose-500/18 rounded text-[8px] font-mono font-bold text-rose-400 uppercase">
            RESOLVER
          </span>
        </div>
        
        <div className="my-2.5 space-y-2 bg-white/5 p-2.5 rounded-xl border border-white/5 text-[10px]">
          <div className="flex items-center gap-1.5 text-gray-300">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
            <span className="text-gray-400">History Class Absent</span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-400 font-semibold bg-rose-500/12 border border-rose-500/18 rounded px-2 py-1">
            <span>Proxy: Neha Sharma Assigned</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-gray-400 border-t border-white/5 pt-2 font-medium">
          <span>98% Allocation</span>
          <span className="text-rose-400 font-bold">0.4s Resolve</span>
        </div>
      </div>
    )
  }
];

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void;
  currentUser?: any;
}

export default function LoginScreen({ onLoginSuccess, currentUser }: LoginScreenProps) {
  // Screens: 'login' | 'signup' | 'register_school'
  const [screen, setScreen] = useState<'login' | 'signup' | 'register_school'>('login');
  
  // Login Form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Signup Form fields
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupMobile, setSignupMobile] = useState('');
  const [signupMobileTouched, setSignupMobileTouched] = useState(false);
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [signupRole, setSignupRole] = useState<UserRole>('Teacher');
  const [signupSchoolCode, setSignupSchoolCode] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // School Onboarding fields (Register School Page)
  const [schoolName, setSchoolName] = useState('');
  const [affiliationId, setAffiliationId] = useState('');
  const [boardOfEducation, setBoardOfEducation] = useState('CBSE');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolCity, setSchoolCity] = useState('');
  const [schoolContactEmail, setSchoolContactEmail] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolPhoneTouched, setSchoolPhoneTouched] = useState(false);
  const [newSchoolCode, setNewSchoolCode] = useState(''); // Short code (e.g. OAKRIDGE)

  // Onboarding temp state for admin accounts
  const [tempAdminUser, setTempAdminUser] = useState<any | null>(null);

  // Forgot Password modal
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

  // Status handlers
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fallback provision state for existing Firestore records
  const [pendingProvisionData, setPendingProvisionData] = useState<{
    email: string;
    password: string;
    name: string;
    role: UserRole;
    schoolId: string;
    teacherId?: string;
    phone?: string;
  } | null>(null);
  const [provisioningLoading, setProvisioningLoading] = useState(false);

  // School lookup preview helper
  const [lookedUpSchoolName, setLookedUpSchoolName] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Load remembered credentials on component mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('school_remembered_email');
    if (rememberedEmail) {
      setLoginEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  // Auto-route to register_school if already logged in but no schoolId
  useEffect(() => {
    if (currentUser && currentUser.role === 'School Admin' && !currentUser.schoolId) {
      setTempAdminUser(currentUser);
      setSchoolContactEmail(currentUser.email);
      setSchoolPhone(currentUser.phone || '');
      setScreen('register_school');
    }
  }, [currentUser]);

  // Live lookup school code during signup
  useEffect(() => {
    let active = true;
    if (signupRole !== 'Administrator' && signupSchoolCode.trim().length >= 3) {
      const delayLookup = setTimeout(async () => {
        setLookupLoading(true);
        try {
          const school = await findSchoolByCode(signupSchoolCode.trim());
          if (active) {
            if (school) {
              setLookedUpSchoolName(school.name);
            } else {
              setLookedUpSchoolName(null);
            }
          }
        } catch (err) {
          if (active) {
            setLookedUpSchoolName(null);
          }
        } finally {
          if (active) {
            setLookupLoading(false);
          }
        }
      }, 500);

      return () => {
        active = false;
        clearTimeout(delayLookup);
      };
    } else {
      setLookedUpSchoolName(null);
    }
  }, [signupSchoolCode, signupRole]);



  const resetMessages = () => {
    setError(null);
    setSuccess(null);
    setPendingProvisionData(null);
  };

  // 1. Submit Login Page
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setError('Please provide email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    setPendingProvisionData(null);
    try {
      const user = await loginUser(loginEmail, loginPassword);
      
      // Save Remember Me persistence
      if (rememberMe) {
        localStorage.setItem('school_remembered_email', loginEmail);
      } else {
        localStorage.removeItem('school_remembered_email');
      }

      setSuccess('Sign-in successful! Welcome back.');
      localStorage.removeItem('school_logged_user');
      localStorage.setItem('school_logged_user', JSON.stringify(user));
      // onLoginSuccess removed — subscribeToAuthChanges in App.tsx already
      // calls setCurrentUser via onSnapshot when Firebase auth state changes.
      // Calling it here causes a double-setCurrentUser race that blanks the screen.
    } catch (err: any) {
      const errMsg = (err.message || err.code || String(err)).toLowerCase();
      const isUserNotFound = errMsg.includes('user-not-found') || errMsg.includes('no account exists') || errMsg.includes('user not found');
      const isWrongPassword = errMsg.includes('wrong-password') || errMsg.includes('wrong password') || errMsg.includes('invalid-credential') || errMsg.includes('invalid credential');

      if (isUserNotFound) {
        try {
          // 1. Check if a matching Firestore school document exists for that email
          const matchSchool = await findSchoolByEmail(loginEmail);
          if (matchSchool) {
            setPendingProvisionData({
              email: loginEmail,
              password: loginPassword,
              name: matchSchool.name || 'School Admin',
              role: 'School Admin',
              schoolId: matchSchool.schoolId,
              phone: matchSchool.phone || ''
            });
            setError('We found a registered School matching this email in our database, but no secure login credentials have been set up yet. Click below to instantly setup your Auth credentials and initialize your administrator account!');
          } else {
            // 2. Search Firestore for matching teacher profile across all schools
            const matchResult = await findTeacherByEmailAcrossSchools(loginEmail);
            if (matchResult) {
              // We found a record! Show a state option so the user can provision their account.
              setPendingProvisionData({
                email: loginEmail,
                password: loginPassword,
                name: matchResult.teacher.name,
                role: 'Teacher',
                schoolId: matchResult.schoolId,
                teacherId: matchResult.teacher.id,
                phone: matchResult.teacher.mobile
              });
              setError('Account not registered for login: We found your matching Teacher profile in our database, but no secure login credentials have been set up yet. Click below to instantly setup your account and sign in!');
            } else {
              setError('No account exists with this email. Please verify your spelling or sign up for a new account.');
            }
          }
        } catch (searchErr) {
          setError('No account exists with this email. Please verify your spelling or sign up for a new account.');
        }
      } else if (isWrongPassword) {
        setError('Incorrect password. Please verify your credentials or click the Forgot Password link to reset.');
      } else {
        setError(err.message || 'Incorrect password or credentials. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAutoProvisionAndLogin = async () => {
    if (!pendingProvisionData) return;
    setProvisioningLoading(true);
    setError(null);
    try {
      const user = await autoProvisionUserForFirestoreRecord(
        pendingProvisionData.email,
        pendingProvisionData.password,
        pendingProvisionData.name,
        pendingProvisionData.role,
        pendingProvisionData.schoolId,
        pendingProvisionData.teacherId,
        pendingProvisionData.phone
      );

      setSuccess('Account set up successfully! Logging you in now...');
      setPendingProvisionData(null);
      
      // Save Remember Me persistence
      if (rememberMe) {
        localStorage.setItem('school_remembered_email', loginEmail);
      } else {
        localStorage.removeItem('school_remembered_email');
      }

      localStorage.removeItem('school_logged_user');
      localStorage.setItem('school_logged_user', JSON.stringify(user));
      // onLoginSuccess removed — subscribeToAuthChanges handles setCurrentUser
    } catch (err: any) {
      setError(err.message || 'Auto-provisioning failed. Please sign up or contact support.');
    } finally {
      setProvisioningLoading(false);
    }
  };

  // 2. Submit Signup Page
  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!signupName || !signupEmail || !signupMobile || !signupPassword || !signupConfirmPassword) {
      setError('Please fill in all required registration fields.');
      return;
    }

    // Mobile number validation rule (exactly 10 digits)
    if (signupMobile.length !== 10) {
      setSignupMobileTouched(true);
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    // Password validation rules (uppercase, lowercase, special, and min length)
    if (!isPasswordValid) {
      setError('Password does not meet the safety requirements. It must contain at least 8 characters, one uppercase letter, one lowercase letter, and one special character.');
      return;
    }

    // Passwords match validation rule
    if (signupPassword !== signupConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // If joining an existing school, verify school code is supplied
    if (signupRole !== 'Administrator') {
      if (!signupSchoolCode) {
        setError(`Please specify a School Code to register as a ${signupRole}.`);
        return;
      }
      // Check if school is valid
      const school = await findSchoolByCode(signupSchoolCode);
      if (!school) {
        setError("Invalid School Code. Please check with your administrator");
        return;
      }
    }

    setLoading(true);
    setError(null);
    try {
     // Map roles
let targetRole: UserRole = 'Teacher';

if (signupRole === 'Administrator') {
  targetRole = 'School Admin';
} else if (signupRole === 'Parent') {
  targetRole = 'Parent';
} else if (signupRole === 'Substitute Teacher') {
  targetRole = 'Substitute Teacher';
}

// If Administrator, school code will be created later
const schoolCodeToSend =
  signupRole === 'Administrator'
    ? ''
    : signupSchoolCode;

const registeredUser = await registerUser(
  
  signupEmail,
  signupPassword,
  signupName,
  targetRole,
  '',
  undefined,
  schoolCodeToSend,
  signupMobile
);

if (signupRole === 'Administrator') {
  setSuccess("Account created! Let's proceed to register your school tenant.");

  setTempAdminUser(registeredUser);
  setSchoolContactEmail(signupEmail);
  setSchoolPhone(signupMobile);
  setScreen("register_school");


 

} else {

  setSuccess(`Registration successful! Joined school portal as ${signupRole}.`);

  localStorage.removeItem("school_logged_user");
  localStorage.setItem(
    "school_logged_user",
    JSON.stringify(registeredUser)
  );
  // onLoginSuccess removed — subscribeToAuthChanges handles setCurrentUser
}
    } catch (err: any) {
      setError(err.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Submit Register School Page
  const handleSchoolOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!schoolName || !newSchoolCode || !affiliationId || !boardOfEducation || !schoolAddress || !schoolCity || !schoolContactEmail || !schoolPhone) {
      setError('All school onboarding fields are mandatory to build your tenant.');
      return;
    }

    if (newSchoolCode.trim().length < 3) {
      setError('School unique code must be at least 3 characters.');
      return;
    }

    if (schoolPhone.length !== 10) {
      setSchoolPhoneTouched(true);
      setError('Please enter a valid 10-digit school phone number.');
      return;
    }

    if (!tempAdminUser) {
      setError('Administrator context was lost. Please register again.');
      setScreen('signup');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const school = await createSchool(
        schoolName,
        newSchoolCode,
        affiliationId,
        boardOfEducation,
        schoolAddress,
        schoolCity,
        schoolContactEmail,
        schoolPhone,
        tempAdminUser.uid
      );

      setSuccess(`Congratulations! "${school.name}" is successfully bootstrapped and ready!`);
      
      // Update local admin state with the new school tenant mapping
      const updatedUser = {
        ...tempAdminUser,
        schoolId: school.schoolId
      };

      localStorage.removeItem('school_logged_user');
      localStorage.setItem('school_logged_user', JSON.stringify(updatedUser));
      // onLoginSuccess removed — subscribeToAuthChanges handles setCurrentUser

    } catch (err: any) {
      setError(err.message || 'Onboarding failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (!forgotPasswordEmail.trim()) {
    setError('Please enter your email address.');
    return;
  }

  if (!auth) {
    setError('Firebase authentication is currently unavailable.');
    return;
  }

  try {
    setError(null);

    await sendPasswordResetEmail(
      auth,
      forgotPasswordEmail.trim()
    );

    setForgotPasswordSuccess(true);

    setTimeout(() => {
      setForgotPasswordOpen(false);
      setForgotPasswordSuccess(false);
      setForgotPasswordEmail('');
      setSuccess(
        'A password recovery link has been successfully dispatched.'
      );
    }, 1500);

  } catch (error: any) {
    if (import.meta.env.DEV) console.error(
      '[Auth] Password reset failed:',
      error
    );

    if (error.code === 'auth/invalid-email') {
      setError('Please enter a valid email address.');
    } else if (error.code === 'auth/too-many-requests') {
      setError(
        'Too many password reset attempts. Please try again later.'
      );
    } else {
      setError(
        'Unable to send the password recovery email. Please try again.'
      );
    }
  }
};



  const hasUpper = /[A-Z]/.test(signupPassword);
  const hasLower = /[a-z]/.test(signupPassword);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(signupPassword);
  const hasMinLength = signupPassword.length >= 8;

  const isPasswordValid = hasUpper && hasLower && hasSpecial && hasMinLength;
  const isPasswordShort = signupPassword.length > 0 && !hasMinLength;
  const isConfirmPasswordMismatched = signupConfirmPassword.length > 0 && signupConfirmPassword !== signupPassword;

  // Real-time strength calculator
  let metCriteriaCount = 0;
  if (signupPassword.length > 0) {
    if (hasMinLength) metCriteriaCount++;
    if (hasUpper) metCriteriaCount++;
    if (hasLower) metCriteriaCount++;
    if (hasSpecial) metCriteriaCount++;
  }

  let strengthLabel = '';
  let strengthColorClass = '';
  let meterWidthClass = '';

  if (signupPassword.length > 0) {
    if (metCriteriaCount <= 2) {
      strengthLabel = 'Weak';
      strengthColorClass = 'text-red-400';
      meterWidthClass = 'w-1/3 bg-red-500';
    } else if (metCriteriaCount === 3) {
      strengthLabel = 'Medium';
      strengthColorClass = 'text-amber-500';
      meterWidthClass = 'w-2/3 bg-amber-500';
    } else if (metCriteriaCount === 4) {
      strengthLabel = 'Strong';
      strengthColorClass = 'text-emerald-400';
      meterWidthClass = 'w-full bg-emerald-500';
    }
  }

  // Card shuffle setup
  const [cardsOrder, setCardsOrder] = useState(['card-0', 'card-1', 'card-2', 'card-3']);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setCardsOrder(prev => {
        const next = [...prev];
        const last = next.pop()!;
        next.unshift(last);
        return next;
      });
    }, 3800);
    return () => clearInterval(interval);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen w-full max-w-7xl mx-auto px-4 bg-transparent flex flex-col font-sans text-gray-200 antialiased selection:bg-indigo-500/30 selection:text-white overflow-x-hidden relative">
      
      {/* Single shared video bg — rendered by QoreBackground, no duplicate */}
      <QoreBackground showVideo={true} showGridLines={false} showFade={false} showBlueAccent={false} />

      {/* STICKY TOP NAVIGATION BAR */}
      <nav className="sticky top-0 z-50 bg-black/85 border-b border-white/5 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="SchoolShuffle" className="w-8 h-8 rounded-xl object-contain shadow-md" />
          <div>
            <h1 className="font-bold text-white text-sm sm:text-base tracking-tight leading-none">school-shuffle</h1>
            <p className="text-[11px] text-gray-400 font-semibold mt-0.5">SaaS Platform</p>
          </div>
        </div>

        {/* Smooth scroll links */}
        <div className="hidden md:flex items-center gap-8 text-xs font-semibold text-gray-300">
          <a href="#features" onClick={(e) => { e.preventDefault(); scrollToSection('features'); }} className="hover:text-white transition-colors">Key Features</a>
          <a href="#pricing" onClick={(e) => { e.preventDefault(); scrollToSection('pricing'); }} className="hover:text-white transition-colors">Pricing Plans</a>
          <a href="#contact" onClick={(e) => { e.preventDefault(); scrollToSection('contact'); }} className="hover:text-white transition-colors">Contact & Support</a>
        </div>

        <div>
          <button
            onClick={() => {
              setScreen('login');
              resetMessages();
              scrollToSection('hero');
            }}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1"
          >
            Sign In &rarr;
          </button>
        </div>
      </nav>

      {/* HERO & SPLIT LOGIN SECTION */}
      <div id="hero" className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative border-b border-white/5">
        
        {/* LEFT SIDE: AUTHENTICATION FORMS & BRAND HEADER */}
        <div className="w-full flex flex-col justify-center items-center p-5 sm:p-10 lg:p-16 relative">
        {/* Subtle left-panel dark tint — no backdrop-filter to keep video smooth */}
        <div className="absolute inset-0 bg-black/65 pointer-events-none" />
        
        <div className="w-full max-w-md relative z-10 space-y-6 flex flex-col justify-between min-h-[calc(100vh-8rem)] lg:min-h-0">
          
          {/* Brand Logo & Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="SchoolShuffle" className="w-12 h-12 rounded-2xl object-contain shadow-lg" />
              <div>
                <h1 className="font-bold text-white text-lg tracking-tight leading-none">School Shuffle</h1>
                <span className="text-[11px] text-gray-400 font-semibold block mt-1">Substitute & Tenant Manager</span>
              </div>
            </div>
            
            <div className="bg-white/5 border border-white/10 px-3 py-1 rounded-full text-[11px] font-mono font-semibold text-gray-400">
              SECURE ACCESS
            </div>
          </div>

          {/* Form Content Wrapper */}
          <div className="flex-1 flex flex-col justify-center py-4">
            
            {/* FEEDBACK STATUS BANNERS */}
            {error && (
              <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 text-red-300 text-xs sm:text-sm rounded-xl flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-normal">{error}</span>
                </div>
                {pendingProvisionData && (
                  <button
                    type="button"
                    onClick={handleAutoProvisionAndLogin}
                    disabled={provisioningLoading}
                    className="w-full mt-1 py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {provisioningLoading ? 'Provisioning Secure Credentials...' : 'Auto-Provision Account & Sign In →'}
                  </button>
                )}
              </div>
            )}

            {success && (
              <div className="mb-4 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs sm:text-sm rounded-xl flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="font-semibold leading-normal">{success}</span>
              </div>
            )}

            {/* SANDBOX SIMULATION ALERT */}
            {isUnauthorizedDomainDetected() && (
              <div className="mb-4 p-4 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs rounded-xl flex flex-col gap-1.5">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-amber-300 block text-xs">Sandbox Simulation Active</span>
                    <p className="text-[11px] text-amber-300 leading-relaxed mt-0.5">
                      Your current hosting environment is operating in high-fidelity simulation sandbox. You can create tenants and sign in seamlessly!
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN SWITCHER */}
            {screen === 'login' && (
              <div className="space-y-5">
                <div className="flex justify-between items-center pb-1">
                  <h2 className="text-sm sm:text-base font-bold text-white">Secure Account Sign In</h2>
                  <button 
                    onClick={() => { setScreen('signup'); resetMessages(); }}
                    className="text-xs text-white hover:text-gray-200 font-semibold cursor-pointer"
                  >
                    Create free account &rarr;
                  </button>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        required
                        placeholder="admin@yourschool.edu"
                        value={loginEmail}
                        onChange={e => setLoginEmail(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-xs font-semibold text-gray-300 block">Password</label>
                      <button 
                        type="button"
                        onClick={() => setForgotPasswordOpen(true)}
                        className="text-[11px] font-semibold text-white hover:text-gray-200 cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                      <input
                        type={showLoginPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={e => setLoginPassword(e.target.value)}
                        className="w-full pl-11 pr-11 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-300 cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me Toggle */}
                  <div className="flex items-center">
                    <input
                      id="remember_me"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="w-4 h-4 text-white border-white/20 rounded focus:ring-indigo-500/30 bg-white/5"
                    />
                    <label htmlFor="remember_me" className="ml-2 text-xs font-semibold text-gray-300 cursor-pointer select-none">
                      Remember Me
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Authenticating...' : 'Sign In to Portal'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {screen === 'signup' && (
              <div className="space-y-5">
                <div className="flex justify-between items-center pb-1">
                  <h2 className="text-sm sm:text-base font-bold text-white">Create Shuffle Account</h2>
                  <button 
                    onClick={() => { setScreen('login'); resetMessages(); }}
                    className="text-xs text-white hover:text-gray-200 font-semibold cursor-pointer"
                  >
                    Already registered? Sign in &rarr;
                  </button>
                </div>

                <form onSubmit={handleSignupSubmit} className="space-y-4">
                  {/* Onboarding Role Selection */}
                  <div>
                    <label className="text-xs font-semibold text-gray-300 block mb-2">My Onboarding Role</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['Administrator', 'Teacher', 'Substitute Teacher', 'Parent']).map(roleOption => {
                        const isSelected = signupRole === roleOption;
                        return (
                          <button
                            key={roleOption}
                            type="button"
                            onClick={() => setSignupRole(roleOption as UserRole)}
                            className={`py-2 px-1 text-[11px] sm:text-xs font-semibold rounded-lg border transition-all text-center cursor-pointer ${
                              isSelected
                                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 border-white/10 text-white shadow-sm'
                                : 'bg-white/5 hover:bg-black/80 border-white/10 text-gray-300 hover:text-white'
                            }`}
                          >
                            {roleOption}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Name & Email Group */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="Dr. Sameer Verma"
                          value={signupName}
                          onChange={e => setSignupName(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="email"
                          required
                          placeholder="staff@school.edu"
                          value={signupEmail}
                          onChange={e => setSignupEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Mobile Number & School Code */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Mobile Number (10 Digits)</label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="tel"
                          required
                          placeholder="10-digit mobile number"
                          value={signupMobile}
                          onChange={e => {
                            const numeric = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                            setSignupMobile(numeric);
                          }}
                          onBlur={() => setSignupMobileTouched(true)}
                          className={`w-full pl-10 pr-4 py-3 text-[13px] border rounded-lg focus:outline-none focus:ring-2 transition-all ${
                            signupMobileTouched && signupMobile.length !== 10
                              ? 'border-red-500/30 focus:ring-red-500/30 bg-red-500/10'
                              : 'border-white/10 focus:ring-indigo-500/30 focus:border-indigo-500 bg-white/5'
                          }`}
                        />
                      </div>
                      {signupMobileTouched && signupMobile.length !== 10 && (
                        <p className="text-[11px] text-red-400 font-semibold mt-1.5 flex items-center gap-1 leading-tight">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Please enter a valid 10-digit mobile number
                        </p>
                      )}
                    </div>

                    {signupRole !== 'Administrator' ? (
                      <div>
                        <label className="text-xs font-semibold text-gray-300 block mb-1.5">Target School Code</label>
                        <div className="relative">
                          <School className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                          <input
                            type="text"
                            required
                            placeholder="e.g. OAKRIDGE"
                            value={signupSchoolCode}
                            onChange={e => setSignupSchoolCode(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all uppercase font-mono font-semibold text-gray-200 tracking-wider"
                          />
                          {lookupLoading && (
                            <span className="absolute right-3 top-3.5 text-[10px] text-gray-400 font-semibold font-mono animate-pulse">
                              Searching...
                            </span>
                          )}
                        </div>
                        {lookedUpSchoolName && (
                          <p className="text-[11px] text-emerald-400 font-semibold mt-1.5 flex items-center gap-1 leading-tight">
                            <Check className="w-3.5 h-3.5" /> Found: {lookedUpSchoolName}
                          </p>
                        )}
                        {!lookedUpSchoolName && signupSchoolCode.trim().length >= 3 && !lookupLoading && (
                          <p className="text-[11px] text-red-400 font-semibold mt-1.5 flex items-center gap-1 leading-tight">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Invalid School Code
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <div className="bg-white/5 border border-white/10 rounded-lg p-3 text-[11px] text-gray-200 leading-normal flex gap-2">
                          <Sparkles className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                          <span>As an <strong>Administrator</strong>, you will create a new multi-tenant school after this account setup!</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Password fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Create Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type={showSignupPassword ? "text" : "password"}
                          required
                          placeholder="••••••••"
                          value={signupPassword}
                          onChange={e => setSignupPassword(e.target.value)}
                          className={`w-full pl-10 pr-10 py-3 text-[13px] border rounded-lg focus:outline-none focus:ring-2 transition-all ${
                            isPasswordShort 
                              ? 'border-red-500/30 focus:ring-red-500/30 bg-red-500/10' 
                              : isPasswordValid
                                ? 'border-emerald-500/30 focus:ring-emerald-500/30 bg-emerald-500/5'
                                : 'border-white/10 focus:ring-indigo-500/30 focus:border-indigo-500 bg-white/5'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword(!showSignupPassword)}
                          className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-300 cursor-pointer"
                        >
                          {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {signupPassword.length > 0 && (
                        <div className="mt-2 space-y-2 bg-white/5 border border-white/10 rounded-lg p-3">
                          <div className="flex justify-between items-center text-xs font-semibold text-gray-300">
                            <span>Password Strength:</span>
                            <span className={`uppercase tracking-wider font-bold ${strengthColorClass}`}>{strengthLabel}</span>
                          </div>
                          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                            <div className={`h-full transition-all duration-300 ${meterWidthClass}`} />
                          </div>
                          
                          <div className="pt-1.5 border-t border-white/5 space-y-1">
                            <div className="grid grid-cols-1 gap-1 text-[11px] font-semibold">
                              <span className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-400' : 'text-gray-400'}`}>
                                {hasMinLength ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <span className="w-3.5 h-3.5 text-center leading-none text-gray-400">×</span>}
                                At least 8 characters
                              </span>
                              <span className={`flex items-center gap-1.5 ${hasUpper ? 'text-emerald-400' : 'text-gray-400'}`}>
                                {hasUpper ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <span className="w-3.5 h-3.5 text-center leading-none text-gray-400">×</span>}
                                One uppercase letter
                              </span>
                              <span className={`flex items-center gap-1.5 ${hasLower ? 'text-emerald-400' : 'text-gray-400'}`}>
                                {hasLower ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <span className="w-3.5 h-3.5 text-center leading-none text-gray-400">×</span>}
                                One lowercase letter
                              </span>
                              <span className={`flex items-center gap-1.5 ${hasSpecial ? 'text-emerald-400' : 'text-gray-400'}`}>
                                {hasSpecial ? <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" /> : <span className="w-3.5 h-3.5 text-center leading-none text-gray-400">×</span>}
                                One special symbol
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Confirm Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          required
                          placeholder="••••••••"
                          value={signupConfirmPassword}
                          onChange={e => setSignupConfirmPassword(e.target.value)}
                          className={`w-full pl-10 pr-10 py-3 text-[13px] border rounded-lg focus:outline-none focus:ring-2 transition-all ${
                            isConfirmPasswordMismatched 
                              ? 'border-red-500/30 focus:ring-red-500/30 bg-red-500/10' 
                              : 'border-white/10 focus:ring-indigo-500/30 focus:border-indigo-500 bg-white/5'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-300 cursor-pointer"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {isConfirmPasswordMismatched && (
                        <p className="text-[11px] text-red-400 font-semibold mt-1.5 flex items-center gap-1 leading-tight">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Passwords do not match
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !isPasswordValid || isConfirmPasswordMismatched || signupMobile.length !== 10}
                    className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Creating account...' : signupRole === 'Administrator' ? 'Register Admin & Proceed &rarr;' : 'Register & Join School Tenant'}
                  </button>
                </form>
              </div>
            )}

            {screen === 'register_school' && (
              <div className="space-y-5">
                <div className="pb-1">
                  <span className="text-[11px] font-semibold text-white bg-white/10 px-2.5 py-1 rounded-md mb-2 inline-block">
                    STEP 2 OF 2: SCHOOL ONBOARDING
                  </span>
                  <h2 className="text-base font-bold text-white">Register Your School Tenant</h2>
                  <p className="text-xs text-gray-400 mt-1">Establish the official multi-tenant structure to instantly configure classes and schedule proxies.</p>
                </div>

                <form onSubmit={handleSchoolOnboardingSubmit} className="space-y-4">
                  {/* School Name & friendly code */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Official School Name</label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Your School Name"
                          value={schoolName}
                          onChange={e => setSchoolName(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Unique School Code</label>
                      <div className="relative">
                        <Hash className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. OAKRIDGE"
                          value={newSchoolCode}
                          onChange={e => setNewSchoolCode(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all uppercase font-mono font-semibold text-white tracking-wider"
                        />
                      </div>
                      <span className="text-[10px] text-gray-400 mt-1 block font-medium leading-tight">Teachers & staff will use this code to join your school.</span>
                    </div>
                  </div>

                  {/* Affiliation & Board */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Affiliation / Registration ID</label>
                      <div className="relative">
                        <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. AFF-CBSE-10293"
                          value={affiliationId}
                          onChange={e => setAffiliationId(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all font-mono text-xs uppercase"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Board of Education</label>
                      <div className="relative">
                        <BookOpen className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <select
                          required
                          value={boardOfEducation}
                          onChange={e => setBoardOfEducation(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-black/80 text-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all cursor-pointer text-xs"
                        >
                          <option value="CBSE" className="bg-black text-gray-200">CBSE (Central Board)</option>
                          <option value="ICSE" className="bg-black text-gray-200">ICSE (Indian Certificate)</option>
                          <option value="West Bengal State Board" className="bg-black text-gray-200">West Bengal State Board</option>
                          <option value="International Baccalaureate" className="bg-black text-gray-200">IB (International Baccalaureate)</option>
                          <option value="Cambridge Assessment" className="bg-black text-gray-200">Cambridge Assessment</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Complete Address & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">Complete Address</label>
                      <div className="relative">
                        <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="School Campus Address"
                          value={schoolAddress}
                          onChange={e => setSchoolAddress(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-gray-300 block mb-1.5">City</label>
                      <div className="relative">
                        <Globe className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="Hyderabad"
                          value={schoolCity}
                          onChange={e => setSchoolCity(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* School Email & School Phone (Locked from Step 1, unlock via Go Back) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-semibold text-gray-300 block">Official Contact Email</label>
                        <span className="text-[10px] bg-white/10 text-gray-400 font-semibold px-1.5 py-0.5 rounded flex items-center gap-1 border border-white/10">
                          <Lock className="w-2.5 h-2.5" /> Locked (Step 1)
                        </span>
                      </div>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="email"
                          required
                          readOnly
                          placeholder="info@yourschool.edu"
                          value={schoolContactEmail}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 text-gray-400 font-semibold rounded-lg cursor-not-allowed focus:outline-none"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1">Click "Go back" to modify Admin email.</p>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="text-xs font-semibold text-gray-300 block">School Phone Number</label>
                        <span className="text-[10px] bg-white/10 text-gray-400 font-semibold px-1.5 py-0.5 rounded flex items-center gap-1 border border-white/10">
                          <Lock className="w-2.5 h-2.5" /> Locked (Step 1)
                        </span>
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                        <input
                          type="tel"
                          required
                          readOnly
                          placeholder="4023000500"
                          value={schoolPhone}
                          className="w-full pl-10 pr-4 py-3 text-[13px] border border-white/10 bg-white/5 text-gray-400 font-semibold rounded-lg cursor-not-allowed focus:outline-none"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1">Click "Go back" to modify Admin phone.</p>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => { setScreen('signup'); resetMessages(); }}
                      className="flex-1 py-3 bg-white/10 hover:bg-white/10 text-gray-200 font-semibold rounded-lg text-xs transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" /> Go back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-[2] py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      {loading ? 'Bootstrapping School...' : 'Register & Launch School Portal'}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>

          {/* SOCIAL PROOF METRIC */}
          {screen === 'login' && (
            <div className="pt-6 border-t border-white/5 mt-6 text-center lg:text-left">
              <p className="text-[11px] font-semibold text-gray-400">Trusted by 50+ Educational Institutions</p>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mt-2.5 opacity-60 select-none">
                <span className="font-sans font-semibold text-[11px] tracking-tight text-white bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">Oakridge School</span>
                <span className="font-sans font-semibold text-[11px] tracking-tight text-white bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">DPS Global</span>
                <span className="font-sans font-semibold text-[11px] tracking-tight text-white bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">St. Xavier's</span>
                <span className="font-sans font-semibold text-[11px] tracking-tight text-white bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">DAV Public</span>
              </div>
            </div>
          )}

          {/* Footer Copyright/Indicator */}
          <div className="text-[10px] text-gray-400 text-center font-semibold pt-4 border-t border-white/5 mt-4 lg:hidden">
            &copy; 2026 school-shuffle Inc. All Rights Reserved.
          </div>

        </div>
      </div>

      {/* RIGHT SIDE: PREMIUM HERO SHUFFLE SLIDER */}
        <div className="w-full bg-black/50 backdrop-blur-sm relative overflow-hidden flex flex-col justify-between p-8 sm:p-12 border border-white/10 min-h-[500px] lg:min-h-screen rounded-2xl shadow-xl">
        {/* Ambient gradient glows */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-violet-600/10 blur-3xl pointer-events-none"></div>
        <div className="absolute top-1/2 right-1/3 w-64 h-64 rounded-full bg-blue-600/8 blur-3xl pointer-events-none"></div>

        {/* Grid lines overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none"></div>

        {/* Header bar */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="SchoolShuffle" className="w-8 h-8 rounded-xl object-contain shadow-lg" />
            <div>
              <h1 className="font-bold text-white text-base tracking-tight leading-none">school-shuffle</h1>
              <p className="text-[10px] text-gray-400 font-semibold mt-1">Multi-Tenant Platform</p>
            </div>
          </div>
          <span className="bg-white/5 border border-white/10 text-gray-300 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-mono font-semibold">
            v2.4 Premium
          </span>
        </div>

        {/* Central Visual: Stack Cards Container */}
        <div className="relative z-10 flex-1 flex flex-col justify-center items-center py-10">
          <div className="relative w-full max-w-[280px] sm:max-w-[320px] h-[300px] sm:h-[340px] flex items-center justify-center">
            {cardsOrder.map((cardId, index) => {
              const card = SHUFFLE_CARDS.find(c => c.id === cardId);
              if (!card) return null;
              
              return (
                <motion.div
                  key={cardId}
                  style={{ position: 'absolute', width: '100%', height: '100%' }}
                  animate={{
                    x: index === 0 ? 0 : (index === 1 ? 20 : (index === 2 ? 40 : 60)),
                    y: index === 0 ? 0 : (index === 1 ? 14 : (index === 2 ? 28 : 42)),
                    scale: index === 0 ? 1 : (index === 1 ? 0.94 : (index === 2 ? 0.88 : 0.82)),
                    rotate: index === 0 ? 0 : (index === 1 ? 1.2 : (index === 2 ? 2.2 : 3.2)),
                    opacity: index === 0 ? 1 : (index === 1 ? 0.85 : (index === 2 ? 0.6 : 0.35)),
                    zIndex: 40 - index * 10,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 220,
                    damping: 28,
                    mass: 0.9,
                  }}
                >
                  {card.render()}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer info message */}
        <div className="relative z-10 mt-4">
          <div className="bg-white/5 border border-white/10 backdrop-blur-lg p-5 rounded-xl">
            <h4 className="text-white text-sm font-bold flex items-center gap-2 mb-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> Continuous Timetable Optimization
            </h4>
            <p className="text-gray-400 text-xs leading-relaxed">
              Automating substitute teachers schedules, reducing class conflict rates by 94%, and tracking attendance in real-time.
            </p>
          </div>
        </div>
      </div>
      </div>

      {/* INTERACTIVE FEATURES SECTION (#features) */}
      <section id="features" className="py-24 bg-white/5 border-b border-white/5 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-[11px] font-semibold text-white bg-white/10 px-2.5 py-1 rounded-md mb-3 inline-block">
              ADMINISTRATIVE POWERHOUSE
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Built for Modern Educational Environments
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-3 leading-relaxed">
              Eliminate scheduling voids, reduce class disruption rates by up to 94%, and track institutional attendance metrics in real-time.
            </p>
          </div>

          {/* 4-Card Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1 */}
            <div className="bg-black/80 border border-white/10 p-8 rounded-xl hover:shadow-sm transition-all flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 bg-white/10 text-white rounded-xl flex items-center justify-center mb-5">
                  <Zap className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Automated Proxy Engine</h3>
                <p className="text-xs text-gray-400 mt-2.5 leading-relaxed">
                  Smart period allocation for absent teachers. Automatically schedules optimal substitute teachers based on subject expertise, weekly workloads, and free periods, eliminating scheduling conflicts in under 0.4 seconds.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-gray-400 font-semibold">
                <span>SLA: PERFECT MATCH</span>
                <span className="text-white">ACTIVE MODULE</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-black/80 border border-white/10 p-8 rounded-xl hover:shadow-sm transition-all flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center mb-5">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Teacher & PDF Reports</h3>
                <p className="text-xs text-gray-400 mt-2.5 leading-relaxed">
                  Export comprehensive performance analytics, leave trends, and attendance PDFs instantly. Empower decision-makers with structured reports formatted natively for boards of education and school trustees.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-gray-400 font-semibold">
                <span>FORMAT: PDF / CSV EXPORT</span>
                <span className="text-emerald-400">COMPLIANT REPORTS</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-black/80 border border-white/10 p-8 rounded-xl hover:shadow-sm transition-all flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 bg-violet-500/10 text-violet-400 rounded-xl flex items-center justify-center mb-5">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Real-Time Attendance</h3>
                <p className="text-xs text-gray-400 mt-2.5 leading-relaxed">
                  Live digital clock synchronization and geofenced check-ins. Tracks real-time presence, automatic leave adjustments, and instant digital proxy sign-offs from our dedicated Teacher App.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-gray-400 font-semibold">
                <span>REFRESH: REAL-TIME SYNC</span>
                <span className="text-violet-400">LIVE TRACKING</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-black/80 border border-white/10 p-8 rounded-xl hover:shadow-sm transition-all flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 bg-amber-500/10 text-amber-400 rounded-xl flex items-center justify-center mb-5">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Role Security</h3>
                <p className="text-xs text-gray-400 mt-2.5 leading-relaxed">
                  Robust multi-tier permission architecture. Individual security protocols for Principal (Super-Admin), Coordinators (scheduling, approving leaves), and Teachers (submitting leave requests and proxy approvals).
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-gray-400 font-semibold">
                <span>AUTHENTICATION: SECURE SSL</span>
                <span className="text-amber-400">VERIFIED ROLES</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* PRICING PLANS SECTION (#pricing) */}
      <section id="pricing" className="py-24 bg-black/80 border-b border-white/5 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-md mb-3 inline-block">
              TRANSPARENT TIERING
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Flexible Pricing For Any Institution Scale
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-3 leading-relaxed">
              Choose the ideal operations tier for your campus. Upgrade, downgrade, or cancel at any point from your profile.
            </p>
          </div>

          {/* Pricing Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch pt-4">
            
            {/* Plan 1: 14-Day Free Trial (HIGHLIGHTED CARD) */}
            <div className="bg-black text-white border-2 border-white/10 rounded-2xl p-8 shadow-xl flex flex-col justify-between transform md:-translate-y-4 relative z-10">
              <div className="absolute top-0 right-6 -translate-y-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-semibold px-3 py-1 rounded-full shadow-sm">
                Recommended / Trial
              </div>
              <div>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">14-Day Free Trial</span>
                <div className="flex items-baseline mt-2">
                  <span className="text-3xl font-bold tracking-tight">₹0</span>
                  <span className="text-xs text-gray-400 ml-1.5 font-semibold">/ 14-day trial</span>
                </div>
                <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                  Experience full substitute automation. Ideal for individual coordinators trying out the proxy auto-allocator with zero risk.
                </p>

                <ul className="mt-8 space-y-3.5 text-xs text-gray-300 font-medium">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-white shrink-0 stroke-[2.5]" />
                    <span>Up to 10 Teachers</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-white shrink-0 stroke-[2.5]" />
                    <span>Automated proxy engine</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-white shrink-0 stroke-[2.5]" />
                    <span>Basic roster overview</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-white shrink-0 stroke-[2.5]" />
                    <span>Standard email support</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => {
                    setScreen('signup');
                    setSignupRole('Administrator');
                    resetMessages();
                    scrollToSection('hero');
                  }}
                  className="w-full py-3 bg-white hover:bg-white/10 text-gray-900 rounded-lg text-xs font-bold transition-colors text-center cursor-pointer shadow-sm"
                >
                  Start Free Trial Now
                </button>
              </div>
            </div>

            {/* Plan 2: Standard Plan */}
            <div className="bg-black/80 border border-white/10 rounded-2xl p-8 flex flex-col justify-between hover:border-white/20 transition-colors">
              <div>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Standard Plan</span>
                <div className="flex items-baseline mt-2">
                  <span className="text-3xl font-bold text-white tracking-tight">₹999</span>
                  <span className="text-xs text-gray-400 ml-1.5 font-semibold">/ month</span>
                </div>
                <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                  For growing campuses. Ideal for single schools looking for substitute scheduling and basic PDF exports.
                </p>

                <ul className="mt-8 space-y-3.5 text-xs text-gray-300 font-medium">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Up to 50 Teachers</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Full proxy resolver engine</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>PDF & CSV reports export</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Live schedules notifications</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>24/7 Priority chat support</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => {
                    setScreen('signup');
                    setSignupRole('Administrator');
                    resetMessages();
                    scrollToSection('hero');
                  }}
                  className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition-colors text-center cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            </div>

            {/* Plan 3: Institutional Premium */}
            <div className="bg-black/80 border border-white/10 rounded-2xl p-8 flex flex-col justify-between hover:border-white/20 transition-colors">
              <div>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Institutional Premium</span>
                <div className="flex items-baseline mt-2">
                  <span className="text-3xl font-bold text-white tracking-tight">₹1,999</span>
                  <span className="text-xs text-gray-400 ml-1.5 font-semibold">/ month</span>
                </div>
                <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                  For trust networks & groups. Support for unlimited multi-tenant clusters, real-time live clock attendance tracking, and super admin access.
                </p>

                <ul className="mt-8 space-y-3.5 text-xs text-gray-300 font-medium">
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Unlimited Teachers & campuses</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Real-time live clock sync</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Advanced multi-tenant clusters</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>WhatsApp & SMS notifications</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 stroke-[2.5]" />
                    <span>Dedicated Account Manager</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => {
                    setScreen('signup');
                    setSignupRole('Administrator');
                    resetMessages();
                    scrollToSection('hero');
                  }}
                  className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition-colors text-center cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* CONTACT & SUPPORT SECTION (#contact) */}
      <section id="contact" className="py-24 bg-white/5 border-b border-white/5 relative">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-[11px] font-semibold text-white bg-white/10 px-2.5 py-1 rounded-md mb-3 inline-block">
              HELP & CONNECT
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Here To Support Your Operations
            </h2>
            <p className="text-xs sm:text-sm text-gray-400 mt-3 leading-relaxed">
              Have questions about integrating with school-shuffle? Check out our quick FAQs or talk directly to our engineering support team.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* FAQ Accordion (Left - 7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-sm font-bold text-white mb-6 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-white" /> Frequently Asked Questions
              </h3>

              {[
                {
                  q: "Can I cancel my Standard plan anytime?",
                  a: "Yes, you can cancel or downgrade from your School Profile at any time with no lock-in contracts."
                },
                {
                  q: "Does the Free Trial require a credit card?",
                  a: "No, you can sign up for the 14-Day Free Trial using just your verified school email."
                },
                {
                  q: "What is a multi-tenant cluster?",
                  a: "It allows a school trust or board to manage multiple campuses (e.g. Primary, Secondary) under one centralized admin billing plan."
                }
              ].map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div 
                    key={index} 
                    className="bg-black/80 border border-white/10 rounded-xl overflow-hidden transition-all duration-200"
                  >
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                      className="w-full px-6 py-4 flex items-center justify-between text-left font-semibold text-white hover:text-white transition-colors text-xs sm:text-sm cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-white' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-xs text-gray-400 leading-relaxed border-t border-white/5 pt-3.5 bg-white/5 animate-in fade-in duration-200">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Simple Contact Card (Right - 5 cols) */}
            <div className="lg:col-span-5 bg-black/80 border border-white/10 rounded-xl p-8">
              <h3 className="text-sm font-bold text-white mb-6 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-white" /> Help Desk Info
              </h3>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-white/10 text-white rounded-xl shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-gray-400 block">Support Email</span>
                    <a href="mailto:support@schoolshuffle.in" className="text-xs font-semibold text-white hover:text-white transition-colors">support@schoolshuffle.in</a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-gray-400 block">Phone Number</span>
                    <a href="tel:+919876543210" className="text-xs font-semibold text-white hover:text-emerald-400 transition-colors">+91 98765 43210</a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="p-3 bg-violet-500/10 text-violet-400 rounded-xl shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-gray-400 block">Office Headquarters</span>
                    <p className="text-xs font-semibold text-white leading-relaxed">
                      Tech Park Tower 4, Gachibowli, Hyderabad, TS, India
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/5 text-center">
                <p className="text-[10px] font-semibold text-gray-400">Response turnaround SLA is under 2 hours.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-black text-gray-400 py-12 px-6 border-t border-white/10 text-center text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="SchoolShuffle" className="w-5 h-5 rounded object-contain" />
            <span className="font-bold text-white">school-shuffle</span>
          </div>
          <div className="font-semibold text-[11px] space-x-6">
            <span>&copy; 2026 school-shuffle Inc. All Rights Reserved.</span>
          </div>
        </div>
      </footer>

      {/* INTERACTIVE FORGOT PASSWORD OVERLAY MODAL */}
      {forgotPasswordOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-black/80 border border-white/10 rounded-xl max-w-sm w-full p-6 shadow-2xl relative">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-2">
              <Lock className="w-5 h-5 text-white" /> Forgot Password Assistant
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              Specify your registered account email. A security recovery verification link will be dispatched instantly.
            </p>

            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-gray-400 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@school.edu"
                  value={forgotPasswordEmail}
                  onChange={e => setForgotPasswordEmail(e.target.value)}
                  className="w-full px-3 py-2 text-[13px] border border-white/10 rounded-lg bg-white/5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              {forgotPasswordSuccess && (
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-500" /> Token issued. Dispatching...
                </div>
              )}

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setForgotPasswordOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-gray-400 hover:text-white bg-white/10 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotPasswordSuccess}
                  className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:bg-white/10 rounded-lg"
                >
                  Send Recovery Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
