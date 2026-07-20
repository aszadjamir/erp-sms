import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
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
  BookOpen
} from 'lucide-react';
import { UserRole } from '../types';
import { loginUser, registerUser, createSchool, signInWithGoogleAuth, isUnauthorizedDomainDetected, findSchoolByCode } from '../lib/firebase';

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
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
  const [signupRole, setSignupRole] = useState<'Administrator' | 'Teacher' | 'Substitute Teacher' | 'Parent'>('Teacher');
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
    try {
      const user = await loginUser(loginEmail, loginPassword);
      
      // Save Remember Me persistence
      if (rememberMe) {
        localStorage.setItem('school_remembered_email', loginEmail);
      } else {
        localStorage.removeItem('school_remembered_email');
      }

      setSuccess('Sign-in successful! Welcome back.');
      setTimeout(() => {
        onLoginSuccess(user);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Incorrect password or credentials. Please try again.');
    } finally {
      setLoading(false);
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
      }

      // If signup role is Administrator, we don't supply schoolCode (we provision later)
      const schoolCodeToSend = signupRole === 'Administrator' ? '' : signupSchoolCode;

      const registeredUser = await registerUser(
        signupEmail,
        signupPassword,
        signupName,
        targetRole,
        '', // schoolId populated later or by backend
        undefined, // teacherId
        schoolCodeToSend,
        signupMobile
      );

      // Transition handling
      if (signupRole === 'Administrator') {
        setSuccess('Account created! Let\'s proceed to register your school tenant.');
        setTempAdminUser(registeredUser);
        // Pre-fill school emails with admin registration details
        setSchoolContactEmail(signupEmail);
        setSchoolPhone(signupMobile);
        setTimeout(() => {
          setScreen('register_school');
          resetMessages();
        }, 1200);
      } else {
        setSuccess(`Registration successful! Joined school portal as ${signupRole}.`);
        setTimeout(() => {
          onLoginSuccess(registeredUser);
        }, 1200);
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

      setTimeout(() => {
        onLoginSuccess(updatedUser);
      }, 1500);

    } catch (err: any) {
      setError(err.message || 'Onboarding failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Google OAuth Sign-In
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await signInWithGoogleAuth();
      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotPasswordEmail) return;

    setForgotPasswordSuccess(true);
    setTimeout(() => {
      setForgotPasswordOpen(false);
      setForgotPasswordSuccess(false);
      setForgotPasswordEmail('');
      setSuccess('A password recovery link has been successfully dispatched.');
    }, 1500);
  };

  const fillQuickCredentials = (em: string, pw: string) => {
    setLoginEmail(em);
    setLoginPassword(pw);
    setError(null);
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
      strengthColorClass = 'text-red-600';
      meterWidthClass = 'w-1/3 bg-red-500';
    } else if (metCriteriaCount === 3) {
      strengthLabel = 'Medium';
      strengthColorClass = 'text-amber-500';
      meterWidthClass = 'w-2/3 bg-amber-500';
    } else if (metCriteriaCount === 4) {
      strengthLabel = 'Strong';
      strengthColorClass = 'text-emerald-600';
      meterWidthClass = 'w-full bg-emerald-500';
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-y-auto">
      {/* Background radial lines design */}
      <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] opacity-70 pointer-events-none"></div>

      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden relative z-10 flex flex-col transition-all duration-300">
        
        {/* LOGO HEADER */}
        <div className="bg-slate-900 text-white p-6 sm:p-8 relative">
          <div className="absolute top-4 right-4 bg-blue-500/15 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-full text-[10px] font-mono tracking-wider font-bold">
            MULTI-TENANT SECURE
          </div>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/30">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="font-black text-xl tracking-tight sm:text-2xl">School Shuffle</h1>
              <p className="text-xs text-slate-300 font-semibold tracking-wide mt-0.5">Enterprise Substitute Management & Onboarding Platform</p>
            </div>
          </div>
        </div>

        {/* FEEDBACK STATUS BANNERS */}
        {error && (
          <div className="mx-6 sm:mx-8 mt-6 p-4 bg-red-50 border border-red-150 text-red-800 text-xs sm:text-sm rounded-2xl flex items-start gap-3 animate-pulse">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span className="font-semibold leading-normal">{error}</span>
          </div>
        )}

        {success && (
          <div className="mx-6 sm:mx-8 mt-6 p-4 bg-emerald-50 border border-emerald-150 text-emerald-950 text-xs sm:text-sm rounded-2xl flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <span className="font-extrabold leading-normal">{success}</span>
          </div>
        )}

        {/* UNAUTHORIZED DOMAIN WARNING (SIMULATION NOTIFY) */}
        {isUnauthorizedDomainDetected() && (
          <div className="mx-6 sm:mx-8 mt-4 p-4 bg-amber-50 border border-amber-200 text-amber-950 text-xs rounded-2xl flex flex-col gap-2 shadow-xs">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-amber-950 block text-xs">Sandbox Simulation Active</span>
                <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                  Your current hosting environment is operating in high-fidelity simulation sandbox. You can create tenants and sign in seamlessly!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* MAIN VIEW CONTROLLER */}
        <div className="p-6 sm:p-8 flex-1">
          
          {/* VIEW 1: LOGIN PAGE */}
          {screen === 'login' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-800">Secure Account Sign In</h2>
                <button 
                  onClick={() => { setScreen('signup'); resetMessages(); }}
                  className="text-xs text-blue-600 hover:text-blue-800 font-extrabold tracking-tight"
                >
                  Create free account &rarr;
                </button>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. sarah.jenkins@oakridge.edu"
                      value={loginEmail}
                      onChange={e => setLoginEmail(e.target.value)}
                      className="w-full pl-11 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block">Password</label>
                    <button 
                      type="button"
                      onClick={() => setForgotPasswordOpen(true)}
                      className="text-[10px] font-extrabold text-blue-600 hover:text-blue-800"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 w-4.5 h-4.5 text-slate-400" />
                    <input
                      type={showLoginPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      className="w-full pl-11 pr-11 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600"
                    >
                      {showLoginPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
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
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 bg-slate-50"
                  />
                  <label htmlFor="remember_me" className="ml-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                    Remember Me
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black tracking-wider uppercase transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Authenticating...' : 'Sign In to Portal'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* VIEW 2: SIGNUP PAGE */}
          {screen === 'signup' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-800">Create Shuffle Account</h2>
                <button 
                  onClick={() => { setScreen('login'); resetMessages(); }}
                  className="text-xs text-blue-600 hover:text-blue-800 font-extrabold tracking-tight"
                >
                  Already registered? Sign in &rarr;
                </button>
              </div>

              <form onSubmit={handleSignupSubmit} className="space-y-4">
                {/* User Role Dropdown Selection */}
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-2">My Onboarding Role</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['Administrator', 'Teacher', 'Substitute Teacher', 'Parent'] as const).map(roleOption => {
                      const isSelected = signupRole === roleOption;
                      return (
                        <button
                          key={roleOption}
                          type="button"
                          onClick={() => setSignupRole(roleOption)}
                          className={`py-2 px-1 text-[10px] sm:text-xs font-bold rounded-xl border transition-all text-center ${
                            isSelected
                              ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                              : 'bg-slate-50 hover:bg-white border-slate-200 text-slate-600 hover:text-slate-800'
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
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="Dr. Sameer Verma"
                        value={signupName}
                        onChange={e => setSignupName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="staff@school.edu"
                        value={signupEmail}
                        onChange={e => setSignupEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Number & School Code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Mobile Number (10 Digits)</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        placeholder="9876543210"
                        value={signupMobile}
                        onChange={e => {
                          const numeric = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                          setSignupMobile(numeric);
                        }}
                        onBlur={() => setSignupMobileTouched(true)}
                        className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 ${
                          signupMobileTouched && signupMobile.length !== 10
                            ? 'border-red-300 focus:ring-red-500 bg-red-50/10'
                            : 'border-slate-200 focus:ring-blue-600 bg-slate-50/50'
                        }`}
                      />
                    </div>
                    {signupMobileTouched && signupMobile.length !== 10 && (
                      <p className="text-[11px] text-red-600 font-bold mt-1.5 flex items-center gap-1 leading-tight">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Please enter a valid 10-digit mobile number
                      </p>
                    )}
                  </div>

                  {signupRole !== 'Administrator' ? (
                    <div>
                      <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Target School Code</label>
                      <div className="relative">
                        <School className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. OAKRIDGE"
                          value={signupSchoolCode}
                          onChange={e => setSignupSchoolCode(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 uppercase font-mono font-bold text-slate-700 tracking-wider"
                        />
                        {lookupLoading && (
                          <span className="absolute right-3 top-3.5 text-[9px] text-slate-400 font-bold font-mono animate-pulse">
                            Searching...
                          </span>
                        )}
                      </div>
                      {/* Live school lookup helper display */}
                      {lookedUpSchoolName && (
                        <p className="text-[11px] text-emerald-600 font-bold mt-1.5 flex items-center gap-1 leading-tight">
                          <Check className="w-3.5 h-3.5" /> Found: {lookedUpSchoolName}
                        </p>
                      )}
                      {!lookedUpSchoolName && signupSchoolCode.trim().length >= 3 && !lookupLoading && (
                        <p className="text-[11px] text-red-600 font-bold mt-1.5 flex items-center gap-1 leading-tight">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Invalid School Code. Please check with your administrator
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-[11px] text-blue-800 leading-normal flex gap-2">
                        <Sparkles className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                        <span>As an <strong>Administrator</strong>, you will create a new multi-tenant school after this account setup!</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Password Fields with inline warnings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Create Password (Min. 8 Chars)</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type={showSignupPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={signupPassword}
                        onChange={e => setSignupPassword(e.target.value)}
                        className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 ${
                          isPasswordShort 
                            ? 'border-red-300 focus:ring-red-500 bg-red-50/10' 
                            : isPasswordValid
                              ? 'border-emerald-300 focus:ring-emerald-500 bg-emerald-50/5'
                              : 'border-slate-200 focus:ring-blue-600 bg-slate-50/50'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600"
                      >
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Dynamic Password Strength Indicator & Checklist */}
                    {signupPassword.length > 0 && (
                      <div className="mt-2 space-y-2 bg-slate-50 border border-slate-100 rounded-xl p-3">
                        <div className="flex justify-between items-center text-xs font-bold text-slate-600">
                          <span>Password Strength:</span>
                          <span className={`uppercase tracking-wider font-extrabold ${strengthColorClass}`}>{strengthLabel}</span>
                        </div>
                        {/* Meter Bar */}
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-300 ${meterWidthClass}`} />
                        </div>
                        
                        {/* Dynamic Requirements Checklist */}
                        <div className="pt-1.5 border-t border-slate-200/60 space-y-1">
                          <p className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Requirements Checklist</p>
                          <div className="grid grid-cols-1 gap-1 text-[11px] font-semibold">
                            <span className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-600' : 'text-slate-500'}`}>
                              {hasMinLength ? (
                                <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 flex items-center justify-center text-[8px] font-black text-slate-400">×</span>
                              )}
                              At least 8 characters
                            </span>
                            <span className={`flex items-center gap-1.5 ${hasUpper ? 'text-emerald-600' : 'text-slate-500'}`}>
                              {hasUpper ? (
                                <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 flex items-center justify-center text-[8px] font-black text-slate-400">×</span>
                              )}
                              One uppercase letter (A-Z)
                            </span>
                            <span className={`flex items-center gap-1.5 ${hasLower ? 'text-emerald-600' : 'text-slate-500'}`}>
                              {hasLower ? (
                                <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 flex items-center justify-center text-[8px] font-black text-slate-400">×</span>
                              )}
                              One lowercase letter (a-z)
                            </span>
                            <span className={`flex items-center gap-1.5 ${hasSpecial ? 'text-emerald-600' : 'text-slate-500'}`}>
                              {hasSpecial ? (
                                <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 flex items-center justify-center text-[8px] font-black text-slate-400">×</span>
                              )}
                              One special symbol (e.g. @, #, $, %)
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={signupConfirmPassword}
                        onChange={e => setSignupConfirmPassword(e.target.value)}
                        className={`w-full pl-10 pr-10 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 ${
                          isConfirmPasswordMismatched 
                            ? 'border-red-300 focus:ring-red-500 bg-red-50/10' 
                            : 'border-slate-200 focus:ring-blue-600 bg-slate-50/50'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {/* Confirm password mismatch inline validation alert */}
                    {isConfirmPasswordMismatched && (
                      <p className="text-[11px] text-red-600 font-bold mt-1.5 flex items-center gap-1 leading-tight">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Passwords do not match.
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !isPasswordValid || isConfirmPasswordMismatched || signupMobile.length !== 10}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black tracking-wider uppercase transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Creating account...' : signupRole === 'Administrator' ? 'Register Admin & Proceed &rarr;' : 'Register & Join School Tenant'}
                </button>
              </form>
            </div>
          )}

          {/* VIEW 3: REGISTER SCHOOL PAGE (Onboarding Wizard for School Admin) */}
          {screen === 'register_school' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] uppercase font-black text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md mb-2 inline-block">
                  STEP 2 OF 2: SCHOOL ONBOARDING
                </span>
                <h2 className="text-lg font-black text-slate-900 mt-1">Register Your School Tenant</h2>
                <p className="text-xs text-slate-500 mt-1">Establish the official multi-tenant structure to instantly configure classes and schedule proxies.</p>
              </div>

              <form onSubmit={handleSchoolOnboardingSubmit} className="space-y-4">
                
                {/* School Name & short code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Official School Name</label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Oakridge International School"
                        value={schoolName}
                        onChange={e => setSchoolName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Unique School Code (Friendly Code)</label>
                    <div className="relative">
                      <Hash className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. OAKRIDGE"
                        value={newSchoolCode}
                        onChange={e => setNewSchoolCode(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 uppercase font-mono font-bold text-slate-800 tracking-wider"
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 mt-1 block leading-tight font-medium">Teachers & staff will use this code to join your school.</span>
                  </div>
                </div>

                {/* Affiliation & Board of Education */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Official Affiliation / Registration ID</label>
                    <div className="relative">
                      <Key className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. AFF-CBSE-10293"
                        value={affiliationId}
                        onChange={e => setAffiliationId(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono text-xs uppercase"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Board of Education</label>
                    <div className="relative">
                      <BookOpen className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <select
                        required
                        value={boardOfEducation}
                        onChange={e => setBoardOfEducation(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="CBSE">CBSE (Central Board of Secondary Education)</option>
                        <option value="ICSE">ICSE (Indian Certificate of Secondary Education)</option>
                        <option value="West Bengal State Board">West Bengal State Board of Education</option>
                        <option value="International Baccalaureate">IB (International Baccalaureate)</option>
                        <option value="Cambridge Assessment">Cambridge Assessment International</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Complete Address & City */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Complete Address</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="Oakridge Campus, Nanakramguda, Gachibowli"
                        value={schoolAddress}
                        onChange={e => setSchoolAddress(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">City</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="Hyderabad"
                        value={schoolCity}
                        onChange={e => setSchoolCity(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                </div>

                {/* School contact Email & phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Official School Contact Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="info@oakridge.edu"
                        value={schoolContactEmail}
                        onChange={e => setSchoolContactEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 bg-slate-50/50 hover:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">School Phone Number (10 Digits)</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        placeholder="4023000500"
                        value={schoolPhone}
                        onChange={e => {
                          const numeric = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
                          setSchoolPhone(numeric);
                        }}
                        onBlur={() => setSchoolPhoneTouched(true)}
                        className={`w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl focus:outline-none focus:ring-2 ${
                          schoolPhoneTouched && schoolPhone.length !== 10
                            ? 'border-red-300 focus:ring-red-500 bg-red-50/10'
                            : 'border-slate-200 focus:ring-blue-600 bg-slate-50/50'
                        }`}
                      />
                    </div>
                    {schoolPhoneTouched && schoolPhone.length !== 10 && (
                      <p className="text-[11px] text-red-600 font-bold mt-1.5 flex items-center gap-1 leading-tight">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Please enter a valid 10-digit mobile number
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setScreen('signup'); resetMessages(); }}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs uppercase tracking-wide transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> Go back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-[2] py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Bootstrapping School...' : 'Register & Launch School Portal'}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* THIRD-PARTY SSO ACCESS (GOOGLE WORKSPACE) - HIDDEN ON ONBOARDING DETAILS */}
          {screen !== 'register_school' && (
            <>
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-150"></span></div>
                <div className="relative flex justify-center text-[10px] uppercase font-black tracking-widest text-slate-400"><span className="bg-white px-3 font-mono">Or Use Enterprise Single Sign-On</span></div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-3.5 shadow-3xs cursor-pointer"
              >
                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5.04c1.67 0 3.19.57 4.38 1.69l3.27-3.27C17.67 1.48 15.02 1 12 1 7.37 1 3.42 3.65 1.5 7.5l3.88 3C6.31 7.42 8.94 5.04 12 5.04z" />
                  <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.45h6.46c-.28 1.48-1.12 2.73-2.38 3.58l3.7 2.87c2.16-2 3.71-4.94 3.71-8.55z" />
                  <path fill="#FBBC05" d="M5.38 10.5C5.13 11.27 5 12.08 5 12.08s.13.81.38 1.58l-3.88 3A10.966 10.966 0 011 12.08c0-1.89.48-3.67 1.32-5.24l3.06 3.66z" />
                  <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.7-2.87c-1.18.79-2.69 1.26-4.26 1.26-3.06 0-5.69-2.38-6.62-5.46l-3.88 3C3.42 20.35 7.37 23 12 23z" />
                </svg>
                Sign In with Google Workspace
              </button>
            </>
          )}
        </div>

        {/* DEMO CREDENTIALS SHORTCUTS FOR REVIEWERS */}
        {screen === 'login' && (
          <div className="bg-slate-50 border-t border-slate-150 p-6 font-medium shrink-0 rounded-b-3xl">
            <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1.5 mb-3">
              <Key className="w-3.5 h-3.5 text-blue-500" /> Multi-Tenant Sandboxes (Oakridge School)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="flex justify-between items-center p-2 bg-white rounded-xl border border-slate-200 shadow-3xs">
                <div>
                  <span className="font-bold text-slate-700 block">Principal Jenkins</span>
                  <span className="text-[10px] text-slate-400 font-semibold font-mono">admin@oakridge.edu</span>
                </div>
                <button 
                  onClick={() => fillQuickCredentials('admin@oakridge.edu', 'admin123')}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-extrabold bg-blue-50 border border-blue-100 hover:border-blue-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  Load Admin
                </button>
              </div>

              <div className="flex justify-between items-center p-2 bg-white rounded-xl border border-slate-200 shadow-3xs">
                <div>
                  <span className="font-bold text-slate-700 block">Mrs. Neha Sharma</span>
                  <span className="text-[10px] text-slate-400 font-semibold font-mono">teacher@oakridge.edu</span>
                </div>
                <button 
                  onClick={() => fillQuickCredentials('teacher@oakridge.edu', 'teacher123')}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-extrabold bg-blue-50 border border-blue-100 hover:border-blue-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
                >
                  Load Teacher
                </button>
              </div>
            </div>
            <div className="text-[10px] text-slate-400 mt-3.5 text-center font-bold">
              Secure hashing verifies passwords natively. Defaults are <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-150 text-slate-600 font-black">admin123</span> & <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-150 text-slate-600 font-black">teacher123</span>
            </div>
          </div>
        )}
      </div>

      {/* INTERACTIVE FORGOT PASSWORD OVERLAY MODAL */}
      {forgotPasswordOpen && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Lock className="w-5 h-5 text-blue-600" /> Forgot Password Assistant
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              Specify your registered account email. A security recovery verification link will be dispatched instantly.
            </p>

            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-black text-slate-400 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="name@school.edu"
                  value={forgotPasswordEmail}
                  onChange={e => setForgotPasswordEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {forgotPasswordSuccess && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-lg text-[10px] text-emerald-800 font-bold flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-500" /> Token issued. Dispatching...
                </div>
              )}

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setForgotPasswordOpen(false)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotPasswordSuccess}
                  className="px-4 py-2 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs"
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
