import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Zap, 
  CalendarCheck, 
  BellRing, 
  Layers, 
  Users, 
  BarChart3, 
  Building2, 
  CheckCircle2, 
  ArrowRight,
  ShieldCheck,
  Clock,
  Sparkles,
  Sliders,
  Database
} from 'lucide-react';

/**
 * SEO Meta Description Suggestion:
 * "Explore SchoolShuffle features: Automated substitute teacher allocation, teacher absence tracking, real-time notifications, admin dashboard, reports & multi-school support."
 */

export default function Features() {
  useEffect(() => {
    document.title = "Platform Features | SchoolShuffle - Smart Substitute Allocation & School ERP";
    window.scrollTo(0, 0);
  }, []);

  const [activeCategory, setActiveCategory] = useState<'all' | 'substitute' | 'admin' | 'multi'>('all');

  const mainFeatures = [
    {
      id: 'substitute',
      category: 'substitute',
      icon: Zap,
      badge: 'Core Engine',
      title: 'Substitute Teacher Allocation',
      headline: 'Automatic and Efficient Substitute Assignment',
      description: 'SchoolShuffle’s intelligent Proxy Resolver automatically evaluates teacher subject expertise, free period availability, maximum daily workload limits, and section constraints to calculate fair, conflict-free substitute assignments in seconds.',
      highlights: [
        'Zero double-booking algorithm for free periods',
        'Automatic section alignment (Primary vs. Secondary)',
        'Teacher workload balancing to prevent burnout',
        'Real-time conflict detection and instant auto-repair'
      ]
    },
    {
      id: 'absence',
      category: 'substitute',
      icon: CalendarCheck,
      badge: 'Attendance Pipeline',
      title: 'Teacher Absence Tracking',
      headline: 'Comprehensive Leave Management and Attendance Monitoring',
      description: 'Track planned leaves, emergency absence requests, and late arrivals in real-time. Teachers can apply for leave directly from their mobile portal, and administrators receive instant approval prompts with substitute impact forecasts.',
      highlights: [
        'Medical, Casual, & Duty leave category tracking',
        'Real-time leave balance calculations and history logs',
        'One-click admin leave approval or rejection',
        'Integrated attendance rate & late arrival analytics'
      ]
    },
    {
      id: 'notifications',
      category: 'admin',
      icon: BellRing,
      badge: 'Communication Hub',
      title: 'Automated Notifications',
      headline: 'Instant Alerts and Staff Communication',
      description: 'Keep substitute teachers informed immediately upon proxy assignment. Automated SMS, WhatsApp messages, and in-app push notifications send period details, room numbers, and subject plans directly to assigned staff.',
      highlights: [
        'Automated SMS & WhatsApp substitute dispatch',
        'In-app instant notifications with action confirm buttons',
        'Morning daily substitute summary alerts for school leadership',
        'Customizable notification templates and delivery schedules'
      ]
    },
    {
      id: 'dashboard',
      category: 'admin',
      icon: Layers,
      badge: 'Control Center',
      title: 'School Admin Dashboard',
      headline: 'Centralized School Operations Management',
      description: 'A unified control panel providing real-time visibility into overall attendance, active proxy assignments, operational session statuses, timetable health scores, and daily coverage metrics across the institution.',
      highlights: [
        'Live clock & real-time operational status indicators',
        'Section-based filtering (Primary, Secondary, Higher Secondary)',
        'Interactive timeline view of daily period coverage',
        'One-click emergency proxy reassignment buttons'
      ]
    },
    {
      id: 'management',
      category: 'admin',
      icon: Users,
      badge: 'Directory & Roles',
      title: 'Teacher & Student Management',
      headline: 'Centralized User Records and Class Range Mapping',
      description: 'Manage staff profiles, department structures, teacher onboarding, student rosters, and parent communication interfaces with granular role-based permissions (Admin, Teacher, Student, Parent).',
      highlights: [
        'Bulk CSV teacher/student roster import wizard',
        'Session-based Class Range Mapping (e.g. Nursery to Class XII)',
        'Teacher subject preferences and timetable allocation',
        'Secure individual login credentials and password management'
      ]
    },
    {
      id: 'reports',
      category: 'admin',
      icon: BarChart3,
      badge: 'Business Intelligence',
      title: 'Reports and Analytics',
      headline: 'Data-Driven Insights for Better Decision Making',
      description: 'Generate audit-ready PDF and CSV reports on teacher attendance trends, proxy distribution equity, section performance, and operational session efficiency to guide school board and administrative decisions.',
      highlights: [
        'Downloadable PDF & Excel proxy audit logs',
        'Monthly & annual teacher attendance heatmaps',
        'Equity analytics verifying fair proxy workload distribution',
        'Custom date interval filtering and section breakdowns'
      ]
    },
    {
      id: 'multischool',
      category: 'multi',
      icon: Building2,
      badge: 'Enterprise Architecture',
      title: 'Multi-School Support',
      headline: 'Multi-Tenant Architecture for School Groups & Districts',
      description: 'Manage multiple school campuses, educational trusts, or district networks under a single master enterprise account with isolated tenant data, unified reporting, and multi-school administrator privileges.',
      highlights: [
        'Dedicated unique School Tenant Codes (e.g. SCH001, SCH002)',
        'Isolated database security per school campus',
        'Cross-campus administrator oversight and reporting',
        'Centralized license and subscription management'
      ]
    }
  ];

  const filteredFeatures = activeCategory === 'all' 
    ? mainFeatures 
    : mainFeatures.filter(f => f.category === activeCategory);

  return (
    <div className="space-y-16 py-12 md:py-16">
      
      {/* Header Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-8 sm:p-12 text-center space-y-6 relative overflow-hidden shadow-xl">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-extrabold rounded-full uppercase tracking-wider font-mono">
            <Sparkles className="w-4 h-4 text-amber-300" /> Platform Capabilities
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white max-w-3xl mx-auto leading-tight">
            Designed for Smooth Academic Operations
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto font-medium leading-relaxed">
            SchoolShuffle equips schools with automated substitute allocation, teacher absence tracking, real-time alerts, and comprehensive operational dashboards.
          </p>

          {/* Category Filter Chips */}
          <div className="pt-4 flex flex-wrap justify-center gap-2">
            {[
              { id: 'all', label: 'All Capabilities' },
              { id: 'substitute', label: 'Substitute & Leave Engine' },
              { id: 'admin', label: 'Admin Dashboard & Reports' },
              { id: 'multi', label: 'Multi-School Enterprise' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveCategory(tab.id as any)}
                className={`px-4 py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                  activeCategory === tab.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Features Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.id}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 lg:p-8 shadow-2xs hover:shadow-xl hover:border-blue-300 transition-all flex flex-col justify-between space-y-6 group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-blue-50 text-blue-700 rounded-2xl flex items-center justify-center font-bold border border-blue-100 group-hover:scale-110 transition-transform">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200 font-mono">
                      {feat.badge}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-base font-black text-slate-900 tracking-tight">
                      {feat.title}
                    </h2>
                    <p className="text-xs font-bold text-blue-600">
                      {feat.headline}
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    {feat.description}
                  </p>

                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    {feat.highlights.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-[11px] font-semibold text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Request Feature Demo <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security & Reliability Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div className="space-y-2 lg:col-span-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-blue-500/20 text-blue-300 px-2.5 py-0.5 rounded-md font-mono">
              <ShieldCheck className="w-3.5 h-3.5" /> Enterprise-Grade Security
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Built on High-Availability Cloud & Firebase Security Rules
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              SchoolShuffle enforces encrypted multi-tenant data storage, AES-256 backup protocols, and strict Firebase Firestore security rules ensuring total student and staff data protection.
            </p>
          </div>
          <div className="flex justify-start lg:justify-end">
            <Link
              to="/pricing"
              className="px-6 py-3 text-xs font-extrabold text-slate-900 bg-white hover:bg-slate-100 rounded-xl transition-all shadow-md"
            >
              View Pricing & Plans
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
