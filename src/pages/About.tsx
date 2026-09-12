import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  Target,
  Award,
  Users,
  Zap,
  Clock,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Building2,
} from 'lucide-react';
import {
  ScrollProgress,
  ParticleField,
  GlowOrb,
  FadeInUp,
  SlideInLeft,
  SlideInRight,
  StaggerContainer,
  StaggerItem,
  TiltCard,
} from '../components/Animations';

export default function About() {
  useEffect(() => {
    document.title = "About Us | SchoolShuffle - Smart School Operations & Substitute Allocation";
    window.scrollTo(0, 0);
  }, []);

  const problems = [
    {
      title: "Manual Substitute Searching",
      desc: "School administrators spend hours every morning manually calling or texting off-duty teachers to cover sudden absences."
    },
    {
      title: "Communication Delays",
      desc: "Lacking a centralized system leads to delayed updates, missed substitutions, and unassigned classroom periods."
    },
    {
      title: "Classroom Disruption",
      desc: "Uncovered periods disrupt student learning schedules, leading to unmonitored classrooms and compromised education quality."
    },
    {
      title: "Administrative Overload",
      desc: "Paper-based tracking and manual spreadsheets burden school staff, wasting valuable leadership time on daily logistics."
    },
    {
      title: "Tracking Teacher Availability",
      desc: "Without real-time workload limits and session schedules, administrators risk over-assigning proxy duty to the same teachers."
    }
  ];

  const benefits = [
    {
      icon: Zap,
      title: "Reduce Administrative Work",
      desc: "Automate routine proxy scheduling and leave processing, saving up to 15 hours of administrative effort each week."
    },
    {
      icon: Clock,
      title: "Assign Substitutes Instantly",
      desc: "Algorithmic proxy matching suggests the best available teachers based on department, workload, and section rules."
    },
    {
      icon: Users,
      title: "Improve Staff Communication",
      desc: "Instant automated notifications via SMS, WhatsApp, and in-app alerts ensure proxy duty assignments are acknowledged."
    },
    {
      icon: ShieldCheck,
      title: "Maintain Organized Operations",
      desc: "Keep timetable rules, session timing boundaries, and section mappings synchronized across the entire institution."
    },
    {
      icon: TrendingUp,
      title: "Data-Driven Reports",
      desc: "Export structured audit logs, attendance summaries, and proxy workload analytics for informed leadership decisions."
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      <ScrollProgress />

      <ParticleField count={30} />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-24 sm:pt-32 lg:pt-40 pb-20">
        <div className="max-w-3xl space-y-8">
          <FadeInUp>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[12px] font-semibold rounded-full">
              <img src="/logo.png" alt="" className="w-4 h-4 rounded" /> School Management Technology
            </span>
          </FadeInUp>

          <FadeInUp delay={0.1}>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] text-balance">
              About <span className="gradient-text">SchoolShuffle</span>
            </h1>
          </FadeInUp>

          <FadeInUp delay={0.2}>
            <p className="text-lg sm:text-xl text-gray-400 font-normal leading-relaxed max-w-2xl">
              SchoolShuffle is a smart school management platform designed to simplify teacher absence management and substitute allocation. We help schools save time, improve communication, and maintain smooth academic operations.
            </p>
          </FadeInUp>

          <FadeInUp delay={0.3}>
            <div className="pt-4 flex flex-wrap gap-3">
              <Link
                to="/features"
                className="px-6 py-3 text-[14px] font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-lg transition-all flex items-center gap-2 btn-press hover:shadow-lg hover:shadow-indigo-500/25 group"
              >
                Explore Features <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-200" />
              </Link>
              <Link
                to="/contact"
                className="px-6 py-3 text-[14px] font-semibold text-gray-300 bg-white/[0.06] backdrop-blur-xl border border-white/10 hover:border-white/20 hover:bg-white/10 rounded-lg transition-all flex items-center gap-2 btn-press"
              >
                Request a Demo
              </Link>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* What is SchoolShuffle */}
      <section className="relative border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <SlideInLeft>
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-lg">
                  <Building2 className="w-4 h-4" /> Comprehensive Solution
                </div>

                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                  What is <span className="gradient-text">SchoolShuffle</span>?
                </h2>

                <p className="text-[15px] text-gray-400 leading-relaxed">
                  SchoolShuffle is an all-in-one education technology solution built explicitly to eliminate morning administrative chaos in primary and secondary schools.
                </p>

                <p className="text-[15px] text-gray-400 leading-relaxed">
                  Our platform automates teacher absence tracking, calculates fair substitute assignments based on teacher timetables and workload constraints, and manages operational school sessions seamlessly across multiple departments.
                </p>

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <TiltCard>
                    <div className="p-5 bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-xl space-y-1">
                      <span className="text-3xl font-bold gradient-text">95%</span>
                      <p className="text-[13px] font-medium text-gray-400">Faster Proxy Resolution</p>
                    </div>
                  </TiltCard>
                  <TiltCard>
                    <div className="p-5 bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-xl space-y-1">
                      <span className="text-3xl font-bold gradient-text">100%</span>
                      <p className="text-[13px] font-medium text-gray-400">Classroom Coverage</p>
                    </div>
                  </TiltCard>
                </div>
              </div>
            </SlideInLeft>

            <SlideInRight>
              <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 p-8 sm:p-10 rounded-2xl space-y-8">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" /> Platform Highlights
                </h3>
                <ul className="space-y-4">
                  {[
                    "Automated Proxy Engine with zero double-booking rules",
                    "Teacher absence workflow with instant leave approvals",
                    "Dynamic Session Management & Class Range Mapping",
                    "SMS, WhatsApp, & In-App instant substitute notifications",
                    "Role-based portals for Admins, Teachers, Students, & Parents"
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-[14px] font-medium text-gray-300">
                      <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SlideInRight>
          </div>
        </div>
      </section>

      {/* The Problem Section */}
      <section className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28 space-y-14">
          <FadeInUp>
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-rose-400 bg-rose-500/12 border border-rose-500/18 px-3 py-1.5 rounded-lg">
                The Operational Challenge
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Problems schools face every day
              </h2>
              <p className="text-[14px] text-gray-400 font-medium">
                Managing unscheduled teacher absences manually creates ripple effects that disrupt learning, frustrate staff, and strain administrative resources.
              </p>
            </div>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {problems.map((prob, idx) => (
              <StaggerItem key={idx}>
                <TiltCard>
                  <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 p-6 rounded-xl hover:border-rose-500/20 transition-all duration-300 space-y-3 h-full card-hover">
                    <div className="w-9 h-9 bg-rose-500/12 border border-rose-500/18 rounded-lg flex items-center justify-center text-rose-400 group-hover:border-rose-500/30 transition-colors duration-300">
                      <AlertTriangle className="w-4.5 h-4.5" />
                    </div>
                    <h3 className="text-[14px] font-semibold text-white">{prob.title}</h3>
                    <p className="text-[13px] text-gray-400 leading-relaxed">{prob.desc}</p>
                  </div>
                </TiltCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Our Mission */}
      <section className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28">
          <FadeInUp>
            <div className="relative p-8 sm:p-12 rounded-2xl overflow-hidden">
              <div className="absolute inset-0 rounded-2xl p-[1px] bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500">
                <div className="w-full h-full bg-transparent rounded-2xl" />
              </div>
              <div className="relative flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="space-y-4 max-w-2xl">
                  <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-gray-400 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
                    <Target className="w-4 h-4 text-amber-400" /> Our Core Mission
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                    Transforming school operations through <span className="gradient-text">intelligent automation</span>
                  </h2>
                  <p className="text-[14px] text-gray-400 leading-relaxed">
                    SchoolShuffle aims to transform school operations through technology by providing reliable automation and better coordination. We empower educators to focus on teaching while our engine handles operational coordination.
                  </p>
                </div>
                <div className="shrink-0 bg-white/[0.06] backdrop-blur-xl border border-white/10 p-8 rounded-xl text-center space-y-3">
                  <Award className="w-10 h-10 text-amber-400 mx-auto" />
                  <p className="text-[13px] font-semibold text-white">Trusted K-12 Architecture</p>
                  <p className="text-[11px] text-gray-400">Built for Modern Educational Standards</p>
                </div>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* Why Schools Should Choose SchoolShuffle */}
      <section className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28 space-y-14">
          <FadeInUp>
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-lg">
                Proven Advantages
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Why choose <span className="gradient-text">SchoolShuffle</span>
              </h2>
              <p className="text-[14px] text-gray-400 font-medium">
                Designed specifically for school leaders, department heads, and academic administrators.
              </p>
            </div>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b, idx) => {
              const Icon = b.icon;
              return (
                <StaggerItem key={idx}>
                  <TiltCard>
                    <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 p-6 rounded-xl hover:border-indigo-500/30 transition-all space-y-3 h-full">
                      <div className="w-9 h-9 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center text-indigo-400">
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      <h3 className="text-[14px] font-semibold text-white">{b.title}</h3>
                      <p className="text-[13px] text-gray-400 leading-relaxed">{b.desc}</p>
                    </div>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-24">
        <FadeInUp>
          <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-10 sm:p-14 text-center space-y-6 relative overflow-hidden">
            <GlowOrb className="absolute -top-20 -right-20 w-60 h-60" color="indigo" />
            <GlowOrb className="absolute -bottom-20 -left-20 w-60 h-60" color="violet" />
            <div className="relative">
              <h3 className="text-3xl font-bold tracking-tight">Ready to simplify your school operations?</h3>
              <p className="text-[15px] text-gray-400 max-w-xl mx-auto mt-4">
                Join forward-thinking schools using SchoolShuffle to automate daily proxy allocations and absence workflows.
              </p>
              <div className="flex justify-center pt-6">
                <Link
                  to="/contact"
                  className="px-6 py-3 text-[14px] font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-lg transition-all btn-press hover:shadow-lg hover:shadow-indigo-500/25"
                >
                  Get Started Today
                </Link>
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>
    </div>
  );
}
