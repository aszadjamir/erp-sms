import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  Target,
  Award,
  Zap,
  Clock,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  Building2,
  Sparkles,
  Brain,
  Cpu,
  Workflow,
  Globe,
  CalendarClock,
  BellRing,
  FileBarChart2,
} from 'lucide-react';
import {
  FadeInUp,
  SlideInLeft,
  SlideInRight,
  StaggerContainer,
  StaggerItem,
  ParticleField,
  GlowOrb,
  TiltCard,
  ScrollProgress,
} from '../components/Animations';

export default function Landing() {
  useEffect(() => {
    document.title = 'SchoolShuffle — AI-Powered School Operations';
    window.scrollTo(0, 0);
  }, []);

  const problems = [
    { icon: Clock,         title: 'Manual Substitute Searching',   desc: 'Admins spend hours every morning calling off-duty teachers to cover sudden absences.' },
    { icon: BellRing,      title: 'Communication Delays',          desc: 'No centralized system means delayed updates, missed substitutions, and unassigned periods.' },
    { icon: Users,         title: 'Classroom Disruption',          desc: 'Uncovered periods disrupt learning, leaving classrooms unmonitored and students unattended.' },
    { icon: FileBarChart2, title: 'Administrative Overload',        desc: 'Paper-based tracking and spreadsheets waste valuable leadership time on daily logistics.' },
    { icon: CalendarClock, title: 'Tracking Teacher Availability',  desc: 'Without real-time workload limits, admins risk over-assigning proxy duty to the same teachers.' },
  ];

  const benefits = [
    { icon: Zap,        title: 'Reduce Admin Work by 15h/week', desc: 'Automate proxy scheduling and leave processing so your team focuses on what matters.' },
    { icon: Clock,      title: 'Instant Substitute Assignment',  desc: 'Algorithmic matching suggests the best available teacher based on workload and section rules.' },
    { icon: Users,      title: 'Automated Staff Notifications',  desc: 'SMS, WhatsApp, and in-app alerts ensure proxy assignments are acknowledged immediately.' },
    { icon: ShieldCheck,'title': 'Conflict-Free Timetables',    desc: 'Timetable rules, session boundaries, and section mappings stay synchronized automatically.' },
    { icon: TrendingUp, title: 'Data-Driven Leadership Reports', desc: 'Export audit logs, attendance summaries, and proxy analytics for informed decisions.' },
  ];

  const techFeatures = [
    { icon: Brain,    title: 'AI-Powered Assignment Engine', desc: 'Our ML engine analyzes workloads, subject expertise, and availability to generate optimal assignments in under 0.4 seconds.' },
    { icon: Workflow, title: 'End-to-End Automation',        desc: 'Leave processing, proxy allocation, and notification dispatch happen automatically — zero manual steps.' },
    { icon: Globe,    title: 'Multi-Tenant Cloud',           desc: 'Firebase-powered architecture ensures complete data isolation between schools with 99.9% uptime SLA.' },
    { icon: Cpu,      title: 'Real-Time Sync',               desc: 'Live clock synchronization, instant conflict detection, and automatic timetable repair keep operations smooth.' },
  ];

  return (
    <div className="min-h-screen bg-transparent flex flex-col font-sans text-white antialiased overflow-x-hidden relative">
      <ScrollProgress />

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">

        <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 lg:px-10 py-28 sm:py-36 text-center">

          <FadeInUp delay={0.05}>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 mb-10">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              <span className="text-[12px] font-medium text-gray-400 tracking-wide">AI-Powered School Management Platform</span>
            </div>
          </FadeInUp>

          <FadeInUp delay={0.15}>
            <h1 className="text-5xl sm:text-6xl lg:text-[76px] font-bold tracking-[-0.03em] leading-[1.05] mb-6 text-balance">
              <span className="text-white">Automate your school </span>
              <span className="gradient-text">operations</span>
            </h1>
          </FadeInUp>

          <FadeInUp delay={0.28}>
            <p className="text-[17px] sm:text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed mb-10 font-normal">
              SchoolShuffle eliminates the daily chaos of teacher absences by automating substitute allocation, timetabling, and academic operations for K-12 institutions.
            </p>
          </FadeInUp>

          <FadeInUp delay={0.4}>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/features"
                className="group inline-flex items-center gap-2 px-6 py-3 text-[14px] font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors duration-150 shadow-lg shadow-indigo-600/25"
              >
                Explore Features
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-200" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3 text-[14px] font-medium text-gray-300 hover:text-white bg-white/[0.05] hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl transition-colors duration-150"
              >
                Request a Demo
              </Link>
            </div>
          </FadeInUp>

          {/* Subtle stat row */}
          <FadeInUp delay={0.55}>
            <div className="flex flex-wrap justify-center gap-8 mt-16 pt-10 border-t border-white/[0.07]">
              {[
                { value: '95%', label: 'Faster proxy resolution' },
                { value: '15h', label: 'Admin hours saved weekly' },
                { value: '100%', label: 'Classroom coverage' },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <div className="text-2xl font-bold text-white tracking-tight">{s.value}</div>
                  <div className="text-[12px] text-gray-600 mt-0.5 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </FadeInUp>
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 opacity-40"
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="w-5 h-8 rounded-full border border-white/30 flex items-start justify-center pt-1.5">
            <div className="w-1 h-1.5 rounded-full bg-white/60" />
          </div>
        </motion.div>
      </section>

      {/* ── TECH FEATURES ─────────────────────────────────────── */}
      <section className="relative py-24 sm:py-32 border-t border-white/[0.07]">
        <GlowOrb className="w-[360px] h-[360px] top-0 right-0 opacity-40" color="violet" />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <FadeInUp>
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-medium text-gray-400 mb-5">
                <Cpu className="w-3 h-3 text-indigo-400" /> Technology
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
                Built on intelligent automation
              </h2>
              <p className="text-[15px] text-gray-500 leading-relaxed">
                Our AI engine processes schedules, constraints, and rules to generate conflict-free assignments instantly.
              </p>
            </div>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-4" staggerDelay={0.1}>
            {techFeatures.map((feat, i) => (
              <StaggerItem key={i}>
                <TiltCard className="h-full">
                  <div className="group h-full bg-white/[0.08] hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/[0.14] rounded-2xl p-7 transition-colors duration-200">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-5">
                      <feat.icon className="w-5 h-5 text-indigo-400" />
                    </div>
                    <h3 className="text-[16px] font-semibold text-white mb-2">{feat.title}</h3>
                    <p className="text-[13px] text-gray-500 leading-relaxed">{feat.desc}</p>
                  </div>
                </TiltCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ── WHAT IS SCHOOLSHUFFLE ─────────────────────────────── */}
      <section className="relative py-24 sm:py-32 border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <SlideInLeft>
              <div className="space-y-5">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-indigo-400">
                  <Building2 className="w-3.5 h-3.5" /> Platform Overview
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
                  What is SchoolShuffle?
                </h2>
                <p className="text-[15px] text-gray-500 leading-relaxed">
                  An all-in-one EdTech platform designed to eliminate morning administrative chaos in primary and secondary schools.
                </p>
                <p className="text-[15px] text-gray-500 leading-relaxed">
                  We automate teacher absence tracking, calculate fair substitute assignments based on workload constraints, and manage school sessions seamlessly.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  {[
                    { v: '95%', l: 'Faster Proxy Resolution' },
                    { v: '100%', l: 'Classroom Coverage' },
                  ].map(s => (
                    <div key={s.l} className="p-4 bg-white/[0.08] border border-white/[0.08] rounded-xl">
                      <div className="text-2xl font-bold gradient-text">{s.v}</div>
                      <p className="text-[12px] text-gray-500 mt-1">{s.l}</p>
                    </div>
                  ))}
                </div>
              </div>
            </SlideInLeft>

            <SlideInRight>
              <div className="bg-white/[0.08] border border-white/[0.08] rounded-2xl p-7 sm:p-9 space-y-5">
                <h3 className="text-[15px] font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" /> Platform Highlights
                </h3>
                <ul className="space-y-3.5">
                  {[
                    'Automated proxy engine with zero double-booking rules',
                    'Teacher absence workflow with instant leave approvals',
                    'Dynamic session management & class range mapping',
                    'SMS, WhatsApp & in-app instant substitute notifications',
                    'Role-based portals for Admins, Teachers, Students & Parents',
                  ].map((item, idx) => (
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: 16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.08, duration: 0.45 }}
                      className="flex items-start gap-3 text-[13px] text-gray-400"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </SlideInRight>
          </div>
        </div>
      </section>

      {/* ── PROBLEMS ──────────────────────────────────────────── */}
      <section className="relative py-24 sm:py-32 border-t border-white/[0.07]">
        <GlowOrb className="w-[400px] h-[400px] top-1/2 -left-48 opacity-30" color="blue" />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <FadeInUp>
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/12 border border-rose-500/24 text-[11px] font-semibold text-rose-400 uppercase tracking-widest">
                The Challenge
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Problems schools face daily
              </h2>
              <p className="text-[14px] text-gray-500">
                Managing unscheduled absences manually creates ripple effects that disrupt learning and strain resources.
              </p>
            </div>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" staggerDelay={0.08}>
            {problems.map((prob, idx) => {
              const Icon = prob.icon;
              return (
                <StaggerItem key={idx}>
                  <div className="group h-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.07] hover:border-rose-500/20 rounded-2xl p-6 transition-colors duration-200">
                    <div className="w-9 h-9 bg-rose-500/12 border border-rose-500/18 rounded-lg flex items-center justify-center text-rose-400 mb-4">
                      <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                    </div>
                    <h3 className="text-[14px] font-semibold text-white mb-2">{prob.title}</h3>
                    <p className="text-[13px] text-gray-500 leading-relaxed">{prob.desc}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── MISSION ───────────────────────────────────────────── */}
      <section className="relative py-24 sm:py-32 border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <FadeInUp>
            <div className="bg-white/[0.08] border border-white/[0.09] rounded-2xl p-9 sm:p-12 flex flex-col md:flex-row items-start md:items-center gap-10">
              <div className="space-y-4 flex-1">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-indigo-400">
                  <Target className="w-3.5 h-3.5 text-amber-400" /> Our Mission
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
                  Transforming school operations through intelligent automation
                </h2>
                <p className="text-[14px] text-gray-500 leading-relaxed max-w-xl">
                  We empower educators to focus on teaching by handling all operational coordination — from absence detection to classroom coverage — with zero manual effort.
                </p>
              </div>
              <div className="shrink-0 bg-white/[0.08] border border-white/[0.08] p-7 rounded-xl text-center space-y-2 min-w-[160px]">
                <Award className="w-8 h-8 text-amber-400 mx-auto" />
                <p className="text-[13px] font-semibold text-white">Trusted K-12</p>
                <p className="text-[11px] text-gray-600">Architecture</p>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* ── BENEFITS ──────────────────────────────────────────── */}
      <section className="relative py-24 sm:py-32 border-t border-white/[0.07]">
        <GlowOrb className="w-[360px] h-[360px] bottom-0 right-0 opacity-30" color="emerald" />

        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
          <FadeInUp>
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/10 text-[11px] font-semibold text-gray-400 uppercase tracking-widest">
                Why SchoolShuffle
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Built for school leaders
              </h2>
              <p className="text-[14px] text-gray-500">
                Purpose-built for principals, department heads, and academic administrators.
              </p>
            </div>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" staggerDelay={0.08}>
            {benefits.map((b, idx) => {
              const Icon = b.icon;
              return (
                <StaggerItem key={idx}>
                  <TiltCard className="h-full">
                    <div className="group h-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.07] hover:border-indigo-500/20 rounded-2xl p-6 transition-colors duration-200">
                      <div className="w-9 h-9 bg-indigo-500/8 border border-indigo-500/15 rounded-lg flex items-center justify-center text-indigo-400 mb-4">
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="text-[14px] font-semibold text-white mb-2">{b.title}</h3>
                      <p className="text-[13px] text-gray-500 leading-relaxed">{b.desc}</p>
                    </div>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────── */}
      <section className="relative py-24 sm:py-32 border-t border-white/[0.07]">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 text-center">
          <FadeInUp>
            <div className="space-y-6">
              <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Ready to automate your school?
              </h2>
              <p className="text-[15px] text-gray-500 max-w-xl mx-auto leading-relaxed">
                Join schools using SchoolShuffle to eliminate manual proxy allocation and streamline daily operations.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 text-[14px] font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors duration-150 shadow-lg shadow-indigo-600/25"
                >
                  Get Started Today
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 px-6 py-3 text-[14px] font-medium text-gray-300 hover:text-white border border-white/10 hover:border-white/20 rounded-xl transition-colors duration-150"
                >
                  View Pricing
                </Link>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>
    </div>
  );
}
