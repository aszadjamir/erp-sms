import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Bell, 
  BookOpen, 
  Clock, 
  Search, 
  School, 
  FileText,
  UserCheck,
  MapPin,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Teacher, ProxyAssignment, AppNotification } from '../types';

interface StudentParentViewProps {
  currentUser: {
    name: string;
    role: string;
    email: string;
    schoolId: string;
  };
  schoolName: string;
  proxies: ProxyAssignment[];
  notifications: AppNotification[];
  teachers: Teacher[];
  dateString: string;
}

export default function StudentParentView({
  currentUser,
  schoolName,
  proxies,
  notifications,
  teachers,
  dateString
}: StudentParentViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  
  // Filter proxies that belong to today
  const todaysProxies = useMemo(() => proxies.filter(p => p.date === dateString), [proxies, dateString]);

  // Filter based on class name or subject search
  const filteredProxies = todaysProxies.filter(p => 
    p.className.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.proxyTeacherName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl relative overflow-hidden shadow-md">
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px] opacity-10 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-[10px] bg-blue-600 font-black tracking-wider uppercase px-2.5 py-1 rounded-full text-white">
              {currentUser.role} Portal
            </span>
            <h2 className="text-xl font-extrabold tracking-tight">Welcome Back, {currentUser.name}!</h2>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="flex items-center gap-1"><School className="w-3.5 h-3.5 text-blue-400" /> {schoolName}</span>
              <span>•</span>
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-blue-400" /> Simulated Date: {dateString}</span>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 text-xs shrink-0">
            <span className="block font-bold text-slate-200">ERP Status</span>
            <span className="font-mono font-bold text-emerald-400 flex items-center gap-1 mt-0.5">
              ● Online & Synced
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Proxy schedule search and display */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-950 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  Today's Substitute Schedule
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Check if your classes have substitute teachers or schedule adjustments today.</p>
              </div>

              {/* Simple Filter Search */}
              <div className="relative shrink-0 sm:w-48">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search Class/Subject"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* List */}
            {filteredProxies.length > 0 ? (
              <div className="space-y-3">
                {filteredProxies.map(p => (
                  <div 
                    key={p.id} 
                    className="p-3.5 rounded-xl border border-slate-150 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded text-[10px]">
                          Class {p.className}
                        </span>
                        <span className="font-bold text-slate-800">{p.subject}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-450 text-[10px]">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-slate-450" /> Period {p.period} ({p.time})</span>
                        <span>•</span>
                        <span className="font-medium">Regular: {p.absentTeacherName}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:self-center shrink-0">
                      <div className="p-1 bg-emerald-50 text-emerald-700 rounded-md">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Substitute Teacher</span>
                        <span className="font-extrabold text-slate-800">{p.proxyTeacherName}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-200 bg-slate-50/50 rounded-xl space-y-2">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <h4 className="font-bold text-slate-700 text-xs">No substitutes found</h4>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto">There are no active substitute schedules or proxy assignments listed for your search queries today.</p>
              </div>
            )}
          </div>
        </div>

        {/* Notices and Announcements */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-950 flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-500" />
              Notice Board
            </h3>

            <div className="space-y-3.5">
              {(showAllNotifications ? notifications : notifications.slice(0, 4)).map(n => (
                <div key={n.id} className="text-xs space-y-1">
                  <span className="text-[9px] font-black text-slate-400 tracking-wider block uppercase">{n.sentAt}</span>
                  <span className="font-bold text-slate-800 block">{n.title}</span>
                  <p className="text-[10px] text-slate-500 leading-relaxed font-medium">{n.message}</p>
                  <div className="h-px bg-slate-100 pt-1"></div>
                </div>
              ))}
              {!showAllNotifications && notifications.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllNotifications(true)}
                  className="w-full text-[10px] font-bold text-blue-600 hover:text-blue-800 py-2 text-center cursor-pointer"
                >
                  Show All ({notifications.length}) Notifications
                </button>
              )}
              {showAllNotifications && notifications.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllNotifications(false)}
                  className="w-full text-[10px] font-bold text-slate-500 hover:text-slate-700 py-2 text-center cursor-pointer"
                >
                  Show Less
                </button>
              )}
              {notifications.length === 0 && (
                <p className="text-center text-[10px] text-slate-400 py-4">No new school announcements currently available.</p>
              )}
            </div>
          </div>

          {/* School Details Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">School Information</h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2 text-slate-650">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 block">{schoolName}</span>
                </div>
              </div>
              <div className="flex items-start gap-2 text-slate-650">
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800 block">Digital Portal Services</span>
                  <a href="#portal" className="text-[10px] text-blue-600 hover:underline font-bold">https://portal.school.edu</a>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
