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
} from 'lucide-react';
import {
  ScrollProgress,
  ParticleField,
  GlowOrb,
  FadeInUp,
  StaggerContainer,
  StaggerItem,
  TiltCard,
} from '../components/Animations';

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
      description: 'SchoolShuffle\'s intelligent Proxy Resolver automatically evaluates teacher subject expertise, free period availability, maximum daily workload limits, and section constraints to calculate fair, conflict-free substitute assignments.',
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
      badge: 'Attendance',
      title: 'Teacher Absence Tracking',
      headline: 'Comprehensive Leave Management',
      description: 'Track planned leaves, emergency absence requests, and late arrivals in real-time. Teachers can apply for leave directly from their mobile portal, and administrators receive instant approval prompts.',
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
      badge: 'Communication',
      title: 'Automated Notifications',
      headline: 'Instant Alerts and Staff Communication',
      description: 'Keep substitute teachers informed immediately upon proxy assignment. Automated SMS, WhatsApp messages, and in-app push notifications send period details, room numbers, and subject plans directly to assigned staff.',
      highlights: [
        'Automated SMS & WhatsApp substitute dispatch',
        'In-app instant notifications with action buttons',
        'Morning daily substitute summary alerts',
        'Customizable notification templates'
      ]
    },
    {
      id: 'dashboard',
      category: 'admin',
      icon: Layers,
      badge: 'Control Center',
      title: 'School Admin Dashboard',
      headline: 'Centralized School Operations',
      description: 'A unified control panel providing real-time visibility into overall attendance, active proxy assignments, operational session statuses, timetable health scores, and daily coverage metrics.',
      highlights: [
        'Live clock & real-time operational status indicators',
        'Section-based filtering (Primary, Secondary, Higher)',
        'Interactive timeline view of daily period coverage',
        'One-click emergency proxy reassignment buttons'
      ]
    },
    {
      id: 'management',
      category: 'admin',
      icon: Users,
      badge: 'Directory',
      title: 'Teacher & Student Management',
      headline: 'Centralized User Records',
      description: 'Manage staff profiles, department structures, teacher onboarding, student rosters, and parent communication interfaces with granular role-based permissions.',
      highlights: [
        'Bulk CSV teacher/student roster import wizard',
        'Session-based Class Range Mapping',
        'Teacher subject preferences and timetable allocation',
        'Secure individual login credentials'
      ]
    },
    {
      id: 'reports',
      category: 'admin',
      icon: BarChart3,
      badge: 'Analytics',
      title: 'Reports and Analytics',
      headline: 'Data-Driven Insights',
      description: 'Generate audit-ready PDF and CSV reports on teacher attendance trends, proxy distribution equity, section performance, and operational session efficiency.',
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
      badge: 'Enterprise',
      title: 'Multi-School Support',
      headline: 'Multi-Tenant Architecture',
      description: 'Manage multiple school campuses, educational trusts, or district networks under a single master enterprise account with isolated tenant data, unified reporting, and multi-school administrator privileges.',
      highlights: [
        'Dedicated unique School Tenant Codes',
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
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      <ScrollProgress />


      {/* Header */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-24 sm:pt-32 lg:pt-40 pb-20">
        <ParticleField count={40} />
        <div className="text-center max-w-3xl mx-auto space-y-6 relative z-10">
          <FadeInUp>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[12px] font-semibold rounded-full">
              <Sparkles className="w-4 h-4" /> Platform Capabilities
            </span>
          </FadeInUp>

          <FadeInUp delay={0.1}>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
              Designed for smooth <span className="gradient-text">academic operations</span>
            </h1>
          </FadeInUp>

          <FadeInUp delay={0.2}>
            <p className="text-[15px] text-gray-400 max-w-2xl mx-auto leading-relaxed">
              SchoolShuffle equips schools with automated substitute allocation, teacher absence tracking, real-time alerts, and comprehensive operational dashboards.
            </p>
          </FadeInUp>

          {/* Category Filter */}
          <FadeInUp delay={0.3}>
            <div className="pt-4 flex flex-wrap justify-center gap-2">
              {[
                { id: 'all', label: 'All Features' },
                { id: 'substitute', label: 'Substitute Engine' },
                { id: 'admin', label: 'Admin & Reports' },
                { id: 'multi', label: 'Enterprise' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id as any)}
                  className={`px-4 py-2 text-[13px] font-medium rounded-lg transition-all cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                      : 'bg-white/[0.06] backdrop-blur-xl border border-white/10 text-gray-400 hover:text-white hover:border-white/20'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <StaggerItem key={feat.id}>
                <TiltCard className="h-full">
                  <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-xl p-6 hover:border-indigo-500/30 transition-all duration-300 flex flex-col justify-between space-y-6 h-full card-hover">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-medium uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-md">
                          {feat.badge}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h2 className="text-[15px] font-semibold text-white">
                          {feat.title}
                        </h2>
                        <p className="text-[13px] font-medium text-gray-400">
                          {feat.headline}
                        </p>
                      </div>

                      <p className="text-[13px] text-gray-400 leading-relaxed">
                        {feat.description}
                      </p>

                      <div className="pt-3 border-t border-white/10 space-y-2">
                        {feat.highlights.map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-[12px] font-medium text-gray-400">
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10">
                      <Link
                        to="/contact"
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-indigo-400 hover:text-indigo-300 transition-colors duration-200 group"
                      >
                        Request Demo <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
                      </Link>
                    </div>
                  </div>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* Security Banner */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-24">
        <FadeInUp>
          <div className="relative p-8 sm:p-12 rounded-2xl overflow-hidden">
            <div className="absolute inset-0 rounded-2xl p-[1px] bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500">
              <div className="w-full h-full bg-transparent rounded-2xl" />
            </div>
            <div className="relative bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
              <GlowOrb className="absolute -top-20 -right-20 w-60 h-60" color="indigo" />
              <div className="space-y-3 lg:col-span-2 relative">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5" /> Enterprise Security
                </span>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Built on High-Availability Cloud & Firebase Security Rules
                </h3>
                <p className="text-[13px] text-gray-400 leading-relaxed">
                  SchoolShuffle enforces encrypted multi-tenant data storage, AES-256 backup protocols, and strict Firebase Firestore security rules ensuring total data protection.
                </p>
              </div>
              <div className="flex justify-start lg:justify-end relative">
                <Link
                  to="/pricing"
                  className="px-5 py-2.5 text-[13px] font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-lg transition-all btn-press hover:shadow-lg hover:shadow-indigo-500/25"
                >
                  View Pricing
                </Link>
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>
    </div>
  );
}
