import React, { useState, useEffect } from 'react';
import { 
  School, 
  User, 
  Lock, 
  Mail, 
  Phone, 
  MapPin, 
  Award, 
  CheckCircle, 
  Save, 
  Key, 
  Globe, 
  Building, 
  AlertCircle, 
  Calendar,
  LockKeyhole,
  Check,
  Eye,
  EyeOff,
  Database,
  Copy
} from 'lucide-react';
import { SchoolUser, SchoolInfo } from '../types';
import { getSchoolInfo, updateSchoolInfo, updateSchoolUser, updateUserPassword } from '../lib/firebase';

interface ProfileViewProps {
  currentUser: SchoolUser;
  onUpdateCurrentUser: (user: SchoolUser) => void;
  onSchoolInfoUpdate?: () => void;
}

export default function ProfileView({ currentUser, onUpdateCurrentUser, onSchoolInfoUpdate }: ProfileViewProps) {
  const [loading, setLoading] = useState(true);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  
  // School Info Form State
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [schoolBoard, setSchoolBoard] = useState('CBSE');
  const [schoolAffiliation, setSchoolAffiliation] = useState('');
  const [schoolCity, setSchoolCity] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);

  // Admin User Form State
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  // Password Update Form State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);

  // Status Alerts
  const [schoolAlert, setSchoolAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [adminAlert, setAdminAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [passAlert, setPassAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Load School Info on Mount
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const info = await getSchoolInfo(currentUser.schoolId);
        if (info) {
          setSchoolInfo(info);
          setSchoolName(info.name || '');
          setSchoolCode(info.schoolCode || '');
          setSchoolAddress(info.address || '');
          setSchoolPhone(info.phone || '');
          setSchoolEmail(info.email || '');
          setSchoolBoard(info.board || 'CBSE');
          setSchoolAffiliation(info.affiliationId || '');
          setSchoolCity(info.city || '');
        }
        setAdminName(currentUser.name || '');
        setAdminPhone(currentUser.phone || '');
        setAdminEmail(currentUser.email || '');
      } catch (error) {
        if (import.meta.env.DEV) console.error("Error loading profile school info:", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUser?.uid]);

  // Handle saving School Settings
  const handleSaveSchoolInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSchoolAlert(null);
    if (!schoolName.trim()) {
      setSchoolAlert({ type: 'error', msg: 'School Name is required.' });
      return;
    }
    if (!schoolCode.trim()) {
      setSchoolAlert({ type: 'error', msg: 'School Code is required.' });
      return;
    }

    try {
      const payload: Partial<SchoolInfo> = {
        name: schoolName,
        schoolCode: schoolCode.toUpperCase(),
        address: schoolAddress,
        phone: schoolPhone,
        email: schoolEmail,
        board: schoolBoard,
        affiliationId: schoolAffiliation,
        city: schoolCity
      };
      await updateSchoolInfo(currentUser.schoolId, payload);
      if (onSchoolInfoUpdate) {
        onSchoolInfoUpdate();
      }
      setSchoolAlert({ type: 'success', msg: 'School profile updated successfully!' });
      
      // Auto-clear success message after 4s
      setTimeout(() => setSchoolAlert(null), 4000);
    } catch (err: any) {
      setSchoolAlert({ type: 'error', msg: err.message || 'Failed to save school profile.' });
    }
  };

  // Handle saving Admin Account settings
  const handleSaveAdminInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAlert(null);
    if (!adminName.trim()) {
      setAdminAlert({ type: 'error', msg: 'Administrator Name is required.' });
      return;
    }

    try {
      const payload: Partial<SchoolUser> = {
        name: adminName,
        phone: adminPhone,
        email: adminEmail
      };
      await updateSchoolUser(currentUser.uid, payload);
      
      // Dispatch updated state up to App component
      const updatedUser: SchoolUser = {
        ...currentUser,
        ...payload
      };
      onUpdateCurrentUser(updatedUser);
      setAdminAlert({ type: 'success', msg: 'Administrator user settings saved successfully!' });
      
      // Auto-clear success message after 4s
      setTimeout(() => setAdminAlert(null), 4000);
    } catch (err: any) {
      setAdminAlert({ type: 'error', msg: err.message || 'Failed to save administrator settings.' });
    }
  };

  // Handle saving password changes
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassAlert(null);

    if (!oldPassword) {
      setPassAlert({ type: 'error', msg: 'Please enter your current password.' });
      return;
    }
    if (!newPassword) {
      setPassAlert({ type: 'error', msg: 'Please provide a new password.' });
      return;
    }
    if (newPassword.length < 6) {
      setPassAlert({ type: 'error', msg: 'New password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassAlert({ type: 'error', msg: 'New passwords do not match.' });
      return;
    }

    try {
      // Verify old password before updating
      const pwdKey = 'school_sim_passwords_' + currentUser.schoolId;
      const pwdStore = JSON.parse(localStorage.getItem(pwdKey) || '{}');
      if (pwdStore[currentUser.uid] && pwdStore[currentUser.uid] !== oldPassword) {
        setPassAlert({ type: 'error', msg: 'Current password is incorrect.' });
        return;
      }

      await updateUserPassword(currentUser.uid, newPassword);
      setPassAlert({ type: 'success', msg: 'Password security credentials updated successfully!' });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      
      // Auto-clear success message after 4s
      setTimeout(() => setPassAlert(null), 4000);
    } catch (err: any) {
      setPassAlert({ type: 'error', msg: err.message || 'Failed to change security password.' });
    }
  };

  // Calculate Password Strength Meter
  const getPasswordStrength = () => {
    if (!newPassword) return { score: 0, label: 'None', color: 'bg-slate-200' };
    let score = 0;
    if (newPassword.length >= 6) score += 1;
    if (newPassword.length >= 10) score += 1;
    if (/[A-Z]/.test(newPassword)) score += 1;
    if (/[0-9]/.test(newPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassword)) score += 1;

    switch (score) {
      case 1: return { score: 20, label: 'Very Weak', color: 'bg-rose-500' };
      case 2: return { score: 40, label: 'Weak', color: 'bg-amber-500' };
      case 3: return { score: 60, label: 'Fair', color: 'bg-yellow-500' };
      case 4: return { score: 80, label: 'Strong', color: 'bg-emerald-500' };
      case 5: return { score: 100, label: 'Excellent', color: 'bg-blue-600' };
      default: return { score: 0, label: 'None', color: 'bg-slate-200' };
    }
  };

  const strength = getPasswordStrength();

  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center p-8 bg-white rounded-3xl border border-slate-100 shadow-xs">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Syncing Secure Tenant Registry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in font-sans pb-12">
      {/* HEADER BAR */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 bottom-0 translate-y-1/3 translate-x-1/12 opacity-10">
          <School className="w-96 h-96" />
        </div>
        
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 bg-white/10 px-3.5 py-1 rounded-full border border-white/10 text-xs font-black uppercase tracking-wider">
            <Building className="w-3.5 h-3.5 text-blue-300" />
            Security & Profile Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{schoolName || 'Manage School Registry'}</h1>
          <p className="text-xs sm:text-sm text-blue-100 font-bold max-w-2xl leading-relaxed">
            Configure enterprise school metadata settings, verify multi-tenant registration identifiers, and maintain security credentials.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT & CENTER: School Profile & Admin user Info */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* SECTION 1: School Profile Settings */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <School className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 tracking-tight">School Profile Settings</h2>
                  <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wide">Enterprise Registry Information</p>
                </div>
              </div>
              {schoolCode && (
                <button
                  type="button"
                  id="profile-copy-school-code-btn"
                  onClick={() => {
                    navigator.clipboard.writeText(schoolCode);
                    setCodeCopied(true);
                    setTimeout(() => setCodeCopied(false), 2000);
                  }}
                  title="Copy School Code for Teachers"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-mono font-extrabold text-blue-700 transition-all cursor-pointer shadow-3xs"
                >
                  <Key className="w-3 h-3 text-blue-500" />
                  <span>CODE: {schoolCode}</span>
                  {codeCopied ? (
                    <span className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-0.5 ml-1">
                      <Check className="w-3 h-3 text-emerald-600" /> Copied!
                    </span>
                  ) : (
                    <Copy className="w-3 h-3 text-blue-400 hover:text-blue-700 ml-1" />
                  )}
                </button>
              )}
            </div>

            {schoolAlert && (
              <div className={`p-4 rounded-xl flex items-center gap-3 border text-xs font-bold leading-relaxed transition-all ${
                schoolAlert.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {schoolAlert.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{schoolAlert.msg}</span>
              </div>
            )}

            <form onSubmit={handleSaveSchoolInfo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">School Name</label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={e => setSchoolName(e.target.value)}
                    placeholder="e.g. Your School Name"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">School Registration Code (Read-Only)</label>
                  <input
                    type="text"
                    value={schoolCode}
                    disabled
                    placeholder="OAKRIDGE"
                    className="w-full px-4 py-2 border border-slate-200 bg-slate-100/80 rounded-xl text-xs font-mono font-bold text-slate-500 cursor-not-allowed"
                  />
                  <p className="text-[9px] text-slate-400 font-medium mt-1 uppercase">Used by teachers for registration & onboarding</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Affiliated Board</label>
                  <select
                    value={schoolBoard}
                    onChange={e => setSchoolBoard(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 transition-all"
                  >
                    <option value="CBSE">CBSE Board</option>
                    <option value="ICSE">ICSE Board</option>
                    <option value="IB">International Baccalaureate (IB)</option>
                    <option value="IGCSE">IGCSE</option>
                    <option value="State Board">State Board</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Affiliation Number / ID</label>
                  <input
                    type="text"
                    value={schoolAffiliation}
                    onChange={e => setSchoolAffiliation(e.target.value)}
                    placeholder="e.g. CBSE-AFF-2026-X"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">City</label>
                  <input
                    type="text"
                    value={schoolCity}
                    onChange={e => setSchoolCity(e.target.value)}
                    placeholder="e.g. New Delhi"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Contact Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="email"
                      value={schoolEmail}
                      onChange={e => setSchoolEmail(e.target.value)}
                      placeholder="office@yourschool.edu"
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Primary Office Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={schoolPhone}
                      onChange={e => setSchoolPhone(e.target.value)}
                      placeholder="+1 (555) 019-2834"
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Complete Campus Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-400" />
                  <textarea
                    value={schoolAddress}
                    onChange={e => setSchoolAddress(e.target.value)}
                    placeholder="101 Academic Way, Education Sector, Block C"
                    rows={2}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save School Settings
                </button>
              </div>
            </form>
          </div>

          {/* SECTION 2: Administrator Profile Settings */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 tracking-tight">Administrator Profile Settings</h2>
                <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wide">Account Identity Details</p>
              </div>
            </div>

            {adminAlert && (
              <div className={`p-4 rounded-xl flex items-center gap-3 border text-xs font-bold leading-relaxed transition-all ${
                adminAlert.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {adminAlert.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{adminAlert.msg}</span>
              </div>
            )}

            <form onSubmit={handleSaveAdminInfo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Administrator Name</label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={e => setAdminName(e.target.value)}
                    placeholder="Principal Jenkins"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">System Privilege Level</label>
                  <input
                    type="text"
                    value={currentUser.role}
                    disabled
                    className="w-full px-4 py-2 border border-slate-200 bg-slate-100/80 rounded-xl text-xs font-bold text-slate-500 cursor-not-allowed uppercase tracking-wider font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Account Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={e => setAdminEmail(e.target.value)}
                      placeholder="admin@yourschool.edu"
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Direct Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={adminPhone}
                      onChange={e => setAdminPhone(e.target.value)}
                      placeholder="+1 (555) 015-8812"
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Admin Identity
                </button>
              </div>
            </form>
          </div>

        </div>

        {/* RIGHT COLUMN: Change Password & Security summary */}
        <div className="space-y-8">
          
          {/* Change Password Panel */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <LockKeyhole className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 tracking-tight">Security Credentials</h2>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Change Master Password</p>
              </div>
            </div>

            {passAlert && (
              <div className={`p-4.5 rounded-xl flex items-start gap-3 border text-[11px] font-bold leading-relaxed transition-all ${
                passAlert.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {passAlert.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{passAlert.msg}</span>
              </div>
            )}

            <form onSubmit={handleSavePassword} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Current Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={oldPassword}
                    onChange={e => setOldPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-500">New Master Password</label>
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="text-[10px] text-blue-600 hover:text-blue-800 font-extrabold uppercase focus:outline-none"
                  >
                    {showPasswords ? 'Hide' : 'Reveal'}
                  </button>
                </div>
                
                <div className="relative">
                  <Key className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-black tracking-wider text-slate-500 block mb-1.5">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 bg-slate-50 focus:bg-white transition-all"
                  />
                </div>
              </div>

              {/* Password Strength Meter */}
              {newPassword && (
                <div className="bg-slate-50 border border-slate-150 rounded-xl p-3 space-y-2">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span className="text-slate-400 uppercase">STRENGTH:</span>
                    <span className={strength.score >= 60 ? 'text-emerald-600' : 'text-amber-600'}>
                      {strength.label}
                    </span>
                  </div>
                  
                  {/* Progress Bar Container */}
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${strength.color}`} 
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>

                  <ul className="text-[9px] text-slate-400 font-semibold uppercase space-y-1 mt-1">
                    <li className="flex items-center gap-1">
                      <span className={newPassword.length >= 6 ? 'text-emerald-500' : 'text-slate-300'}>✓</span>
                      Minimum 6 Characters
                    </li>
                    <li className="flex items-center gap-1">
                      <span className={/[A-Z]/.test(newPassword) ? 'text-emerald-500' : 'text-slate-300'}>✓</span>
                      Includes Uppercase Letter
                    </li>
                    <li className="flex items-center gap-1">
                      <span className={/[0-9]/.test(newPassword) ? 'text-emerald-500' : 'text-slate-300'}>✓</span>
                      Includes Number
                    </li>
                  </ul>
                </div>
              )}

              <button
                type="submit"
                disabled={!newPassword || newPassword !== confirmPassword}
                className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer ${
                  newPassword && newPassword === confirmPassword
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                    : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                Change Password
              </button>
            </form>
          </div>

          {/* Security Policy Information */}
          <div className="bg-slate-900 text-slate-300 rounded-3xl border border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-2 text-white">
              <Award className="w-5 h-5 text-amber-400" />
              <h3 className="text-xs font-black uppercase tracking-wider font-mono">Platform Integrity</h3>
            </div>
            
            <p className="text-[11px] leading-relaxed text-slate-400">
              All credentials and configuration variables are isolated at the database schema level using secure Firestore Rule protocols. Multi-tenant school codes enforce strict container isolation so no information leaks across school systems.
            </p>

            <div className="space-y-2 border-t border-slate-800 pt-3 text-[10px] font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">TENANT ID:</span>
                <span className="text-slate-400 font-bold">{currentUser.schoolId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ROLE PRIVILEGE:</span>
                <span className="text-slate-400 font-bold text-blue-400">SCHOOL_ADMIN</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">API CHANNELS:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  SECURE_TLS_WSS
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
