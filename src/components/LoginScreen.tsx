import React, { useState } from 'react';
import { 
  GraduationCap, 
  Lock, 
  Mail, 
  School, 
  User, 
  UserCheck, 
  Sparkles, 
  PlusCircle, 
  Users, 
  ChevronRight,
  ShieldAlert,
  ArrowLeft,
  Key
} from 'lucide-react';
import { UserRole } from '../types';
import { loginUser, registerUser, createSchool, signInWithGoogleAuth, findSchoolByCode, isUnauthorizedDomainDetected } from '../lib/firebase';

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<'signin' | 'register' | 'create_school'>('signin');
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('School Admin');
  const [teacherId, setTeacherId] = useState('');
  
  // School creation fields
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolCode, setNewSchoolCode] = useState('');

  // Status handlers
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setName('');
    setSchoolCode('');
    setTeacherId('');
    setNewSchoolName('');
    setNewSchoolCode('');
    setError(null);
    setSuccess(null);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide email and password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await loginUser(email, password);
      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterAndJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name || !schoolCode) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Verify school code exists
      const school = await findSchoolByCode(schoolCode);
      if (!school) {
        throw new Error(`School with code "${schoolCode.toUpperCase()}" not found. Please verify code or create a school.`);
      }

      // 2. Register user under school tenant
      const user = await registerUser(
        email, 
        password, 
        name, 
        selectedRole, 
        school.schoolId,
        selectedRole === 'Teacher' ? (teacherId || 'EMP101') : undefined
      );

      setSuccess(`Account registered successfully for ${school.name}! Logging you in...`);
      setTimeout(() => {
        onLoginSuccess(user);
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchoolName || !newSchoolCode || !email || !password || !name) {
      setError('Please fill in all fields to register your new school tenant.');
      return;
    }

    if (newSchoolCode.length < 3) {
      setError('School code must be at least 3 characters.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Setup school tenant and seed initial schema
      const school = await createSchool(newSchoolName, newSchoolCode);
      
      // 2. Register first administrator account under this school
      const user = await registerUser(
        email,
        password,
        name,
        'School Admin',
        school.schoolId
      );

      setSuccess(`Congratulations! "${school.name}" school tenant is successfully provisioned and ready.`);
      setTimeout(() => {
        onLoginSuccess(user);
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to create school.');
    } finally {
      setLoading(false);
    }
  };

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

  const fillQuickCredentials = (em: string, pw: string) => {
    setEmail(em);
    setPassword(pw);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50/60 flex items-center justify-center p-4">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-70 pointer-events-none"></div>

      <div className="w-full max-w-md bg-white border border-slate-150 rounded-2xl shadow-xl overflow-hidden relative z-10 flex flex-col">
        {/* LOGO HEADER */}
        <div className="bg-slate-900 text-white p-6 relative">
          <div className="absolute top-4 right-4 bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full text-[9px] font-mono tracking-wider font-bold">
            MULTI-TENANT v2
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/30">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight">ProxyManager Enterprise</h1>
              <p className="text-xs text-slate-300 font-medium">Multi-School Proxy Scheduling & ERP</p>
            </div>
          </div>
        </div>

        {/* TAB NAVIGATION */}
        <div className="flex border-b border-slate-150 bg-slate-50 p-1.5 shrink-0">
          <button
            onClick={() => { setActiveTab('signin'); resetForm(); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'signin'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setActiveTab('register'); resetForm(); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'register'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Join School
          </button>
          <button
            onClick={() => { setActiveTab('create_school'); resetForm(); }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'create_school'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Provision School
          </button>
        </div>

        {/* FEEDBACK alerts */}
        {isUnauthorizedDomainDetected() && (
          <div className="mx-6 mt-4 p-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-2xl flex flex-col gap-2.5 shadow-xs">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-amber-950 block text-xs">Firebase Authorized Domain Warning</span>
                <p className="text-[10px] text-amber-800 leading-relaxed mt-0.5">
                  This hosting domain is not yet authorized in your Firebase console. We have <strong>automatically activated the high-fidelity Sandbox Simulation</strong> so you can sign in and test immediately!
                </p>
              </div>
            </div>
            
            <div className="bg-white/90 border border-amber-150 rounded-xl p-3 space-y-2 text-[10px] leading-relaxed shadow-3xs">
              <div className="font-bold text-slate-800">To authorize this domain permanently:</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-600 font-medium">
                <li>Go to your <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold underline hover:text-blue-700">Firebase Console</a>.</li>
                <li>Navigate to <strong>Authentication</strong> &gt; <strong>Settings</strong> &gt; <strong>Authorized Domains</strong>.</li>
                <li>Click <strong>Add domain</strong> and enter:
                  <div className="bg-slate-50 border border-slate-250 font-mono p-1 rounded mt-1 select-all overflow-x-auto text-[9px] font-bold text-slate-805 break-all">
                    {window.location.hostname}
                  </div>
                </li>
                <li>Click <strong>Save</strong> and refresh this page.</li>
              </ol>
            </div>
          </div>
        )}

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-150 text-red-700 text-xs rounded-xl flex items-start gap-2 animate-shake">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{error}</span>
          </div>
        )}

        {success && (
          <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-150 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
            <UserCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-semibold leading-relaxed">{success}</span>
          </div>
        )}

        {/* FORM CONTENT */}
        <div className="p-6 flex-1">
          {activeTab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    placeholder="name@school.edu"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Authenticating...' : 'Sign In To School'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {activeTab === 'register' && (
            <form onSubmit={handleRegisterAndJoin} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Full Name</label>
                  <input
                    type="text"
                    placeholder="Dr. Sameer"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">School Code</label>
                  <input
                    type="text"
                    placeholder="OAKRIDGE"
                    value={schoolCode}
                    onChange={e => setSchoolCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Role Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['School Admin', 'Teacher', 'Student'] as UserRole[]).map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSelectedRole(r)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                        selectedRole === r
                          ? 'bg-blue-50 border-blue-200 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {r.replace('School ', '')}
                    </button>
                  ))}
                </div>
              </div>

              {selectedRole === 'Teacher' && (
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Teacher Employee ID Link</label>
                  <select
                    value={teacherId}
                    onChange={e => setTeacherId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none bg-white"
                  >
                    <option value="">Select Employee Record to Map</option>
                    <option value="EMP101">EMP101 (Mrs. Neha Sharma)</option>
                    <option value="EMP102">EMP102 (Mr. Rajesh Verma)</option>
                    <option value="EMP103">EMP103 (Mrs. Priya Patel)</option>
                    <option value="EMP104">EMP104 (Mr. Amit Mishra)</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="e.g. staff@school.edu"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
              >
                Register & Join School tenant
              </button>
            </form>
          )}

          {activeTab === 'create_school' && (
            <form onSubmit={handleCreateSchool} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">New School Name</label>
                  <input
                    type="text"
                    placeholder="Hogwarts Academy"
                    value={newSchoolName}
                    onChange={e => setNewSchoolName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-450 block mb-1">Unique School Code</label>
                  <input
                    type="text"
                    placeholder="HOGWARTS"
                    value={newSchoolCode}
                    onChange={e => setNewSchoolCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono font-bold"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-150 rounded-xl">
                <span className="text-[9px] uppercase font-extrabold text-blue-600 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Initial Administrative Credentials
                </span>
                <p className="text-[10px] text-slate-400 mt-1 mb-2">Create the master School Admin login details for this brand new school.</p>
                
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Admin's Name (e.g. Albus Dumbledore)"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="email"
                      placeholder="admin@school.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      type="password"
                      placeholder="Admin Password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
              >
                Provision & Bootstrap School
              </button>
            </form>
          )}

          {/* GOOGLE SIGN IN DIVIDER */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200"></span></div>
            <div className="relative flex justify-center text-[10px] uppercase font-black tracking-wider text-slate-400"><span className="bg-white px-2">Or Use Third-Party SSO</span></div>
          </div>

          <button
            onClick={handleGoogleSignIn}
            className="w-full py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-2xs cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5.04c1.67 0 3.19.57 4.38 1.69l3.27-3.27C17.67 1.48 15.02 1 12 1 7.37 1 3.42 3.65 1.5 7.5l3.88 3C6.31 7.42 8.94 5.04 12 5.04z" />
              <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.45h6.46c-.28 1.48-1.12 2.73-2.38 3.58l3.7 2.87c2.16-2 3.71-4.94 3.71-8.55z" />
              <path fill="#FBBC05" d="M5.38 10.5C5.13 11.27 5 12.08 5 12.08s.13.81.38 1.58l-3.88 3A10.966 10.966 0 011 12.08c0-1.89.48-3.67 1.32-5.24l3.06 3.66z" />
              <path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.7-2.87c-1.18.79-2.69 1.26-4.26 1.26-3.06 0-5.69-2.38-6.62-5.46l-3.88 3C3.42 20.35 7.37 23 12 23z" />
            </svg>
            Sign In with Google Workspace
          </button>
        </div>

        {/* DEMO CREDENTIALS SHORTCUTS */}
        <div className="bg-slate-50 border-t border-slate-150 p-5 font-medium shrink-0">
          <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1.5 mb-2.5">
            <Key className="w-3.5 h-3.5 text-blue-500" /> Multi-Tenant Demo Sandboxes (Oakridge School)
          </span>
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold font-mono">admin@oakridge.edu</span>
              <button 
                onClick={() => fillQuickCredentials('admin@oakridge.edu', 'admin123')}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-bold bg-white border border-slate-200 hover:border-blue-200 px-2 py-0.5 rounded-md cursor-pointer shadow-3xs"
              >
                Fill Admin
              </button>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold font-mono">teacher@oakridge.edu</span>
              <button 
                onClick={() => fillQuickCredentials('teacher@oakridge.edu', 'teacher123')}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-bold bg-white border border-slate-200 hover:border-blue-200 px-2 py-0.5 rounded-md cursor-pointer shadow-3xs"
              >
                Fill Teacher
              </button>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold font-mono">student@oakridge.edu</span>
              <button 
                onClick={() => fillQuickCredentials('student@oakridge.edu', 'student123')}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-bold bg-white border border-slate-200 hover:border-blue-200 px-2 py-0.5 rounded-md cursor-pointer shadow-3xs"
              >
                Fill Student
              </button>
            </div>
          </div>
          <div className="text-[9px] text-slate-400 mt-3 text-center">
            Password: <span className="font-mono font-bold text-slate-600">anything</span> (min. 4 characters)
          </div>
        </div>
      </div>
    </div>
  );
}
