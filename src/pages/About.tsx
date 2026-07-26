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
  GraduationCap,
  Sparkles,
  Building2,
  FileCheck
} from 'lucide-react';

/**
 * SEO Meta Description Suggestion:
 * "Discover SchoolShuffle - the smart school management platform that automates teacher absence tracking, substitute allocation, and daily school operations for K-12 institutions."
 */

export default function About() {
  useEffect(() => {
    document.title = "About Us | SchoolShuffle - Smart School Operations & Substitute Allocation";
    window.scrollTo(0, 0);
  }, []);

  const problems = [
    {
      title: "Manual Substitute Teacher Searching",
      desc: "School administrators spend hours every morning manually calling or texting off-duty teachers to cover sudden absences."
    },
    {
      title: "Delays in Communication",
      desc: "Lacking a centralized system leads to delayed updates, missed substitutions, and unassigned classroom periods."
    },
    {
      title: "Classroom Disruption",
      desc: "Uncovered periods disrupt student learning schedules, leading to unmonitored classrooms and compromised education quality."
    },
    {
      title: "Excessive Administrative Workload",
      desc: "Paper-based tracking and manual spreadsheets burden school staff, wasting valuable leadership time on daily logistics."
    },
    {
      title: "Difficulty Tracking Teacher Availability",
      desc: "Without real-time workload limits and session schedules, administrators risk over-assigning proxy duty to the same teachers."
    }
  ];

  const benefits = [
    {
      icon: Zap,
      title: "Reduce Manual Administrative Work",
      desc: "Automate routine proxy scheduling and leave processing, saving up to 15 hours of administrative effort each week."
    },
    {
      icon: Clock,
      title: "Quickly Assign Substitute Teachers",
      desc: "Algorithmic proxy matching suggests the best available teachers based on department, workload, and section rules in seconds."
    },
    {
      icon: Users,
      title: "Improve Communication Between Staff",
      desc: "Instant automated notifications via SMS, WhatsApp, and in-app alerts ensure proxy duty assignments are acknowledged instantly."
    },
    {
      icon: ShieldCheck,
      title: "Maintain Organized School Operations",
      desc: "Keep timetable rules, session timing boundaries, and section mappings synchronized across the entire institution."
    },
    {
      icon: TrendingUp,
      title: "Data-Driven Operational Reports",
      desc: "Export structured audit logs, attendance summaries, and proxy workload analytics for informed leadership decisions."
    }
  ];

  return (
    <div className="space-y-16 py-12 md:py-16">
      
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-8 sm:p-12 lg:p-16 relative overflow-hidden shadow-xl">
          <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="max-w-3xl space-y-6 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold rounded-full uppercase tracking-wider font-mono">
              <GraduationCap className="w-4 h-4 text-blue-400" /> School Management Technology
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
              About SchoolShuffle
            </h1>

            <p className="text-base sm:text-lg text-slate-200 font-medium leading-relaxed">
              SchoolShuffle is a smart school management platform designed to simplify teacher absence management and substitute allocation. We help schools save time, improve communication, and maintain smooth academic operations.
            </p>

            <div className="pt-4 flex flex-wrap gap-4">
              <Link
                to="/features"
                className="px-6 py-3 text-xs font-extrabold text-slate-900 bg-white hover:bg-slate-100 rounded-xl shadow-md transition-all flex items-center gap-2"
              >
                Explore Features <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="px-6 py-3 text-xs font-extrabold text-white bg-blue-600/80 hover:bg-blue-600 border border-blue-400/30 rounded-xl transition-all flex items-center gap-2"
              >
                Request School Demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What is SchoolShuffle */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-blue-600 font-mono bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">
              <Building2 className="w-4 h-4" /> Comprehensive Solution
            </div>
            
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              What is SchoolShuffle?
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              SchoolShuffle is an all-in-one education technology solution built explicitly to eliminate morning administrative chaos in primary and secondary schools.
            </p>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              Our platform automates teacher absence tracking, calculates fair substitute assignments based on teacher timetables and workload constraints, and manages operational school sessions seamlessly across multiple departments and campuses.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
                <span className="text-2xl sm:text-3xl font-black text-blue-600">95%</span>
                <p className="text-xs font-bold text-slate-700">Faster Proxy Resolution</p>
              </div>
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
                <span className="text-2xl sm:text-3xl font-black text-blue-600">100%</span>
                <p className="text-xs font-bold text-slate-700">Classroom Coverage</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-tr from-blue-50 to-indigo-50/50 p-8 sm:p-10 rounded-3xl border border-blue-100 space-y-6">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" /> Platform Highlights
            </h3>
            <ul className="space-y-3.5">
              {[
                "Automated Proxy Engine with zero double-booking rules",
                "Teacher absence workflow with instant leave approvals",
                "Dynamic Session Management & Class Range Mapping",
                "SMS, WhatsApp, & In-App instant substitute notifications",
                "Role-based portals for Admins, Teachers, Students, & Parents"
              ].map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm font-semibold text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* The Problem Section */}
      <section className="bg-slate-100/70 py-16 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-black uppercase tracking-wider text-rose-600 font-mono bg-rose-50 px-3 py-1 rounded-lg border border-rose-100">
              The Operational Challenge
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              The Problems Schools Face Every Day
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Managing unscheduled teacher absences manually creates ripple effects that disrupt learning, frustrate staff, and strain administrative resources.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {problems.map((prob, idx) => (
              <div 
                key={idx}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all space-y-3"
              >
                <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 font-bold border border-rose-100">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{prob.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">{prob.desc}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Our Mission */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-8 sm:p-12 rounded-3xl shadow-lg flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-200 font-mono bg-white/10 px-3 py-1 rounded-lg">
              <Target className="w-4 h-4 text-amber-300" /> Our Core Mission
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Transforming School Operations Through Intelligent Automation
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed font-medium">
              SchoolShuffle aims to transform school operations through technology by providing reliable automation and better coordination. We empower educators to focus on teaching while our engine handles operational coordination effortlessly.
            </p>
          </div>
          <div className="shrink-0 bg-white/10 p-6 rounded-2xl border border-white/20 backdrop-blur-xs text-center space-y-2">
            <Award className="w-10 h-10 text-amber-300 mx-auto" />
            <p className="text-xs font-extrabold text-white">Trusted K-12 Architecture</p>
            <p className="text-[10px] text-blue-200">Built for Modern Educational Standards</p>
          </div>
        </div>
      </section>

      {/* Why Schools Should Choose SchoolShuffle */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-black uppercase tracking-wider text-blue-600 font-mono bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">
            Proven Advantages
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Why Schools Should Choose SchoolShuffle
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            Designed specifically for school leaders, department heads, and academic administrators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((b, idx) => {
            const Icon = b.icon;
            return (
              <div 
                key={idx}
                className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-blue-300 hover:shadow-md transition-all space-y-3"
              >
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-700 border border-blue-100 font-bold">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{b.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 text-center space-y-6">
          <h3 className="text-2xl font-black tracking-tight">Ready to Simplify Your School Operations?</h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Join forward-thinking schools using SchoolShuffle to automate daily proxy allocations and absence workflows.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              to="/contact"
              className="px-6 py-3 text-xs font-extrabold text-slate-900 bg-white hover:bg-slate-100 rounded-xl shadow-md transition-all"
            >
              Get Started Today
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
