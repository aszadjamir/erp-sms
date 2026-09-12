import React, { useEffect } from 'react';
import { ShieldCheck, Lock, Database, Eye, FileText } from 'lucide-react';
import { FadeInUp, ScrollProgress, GlowOrb } from '../components/Animations';

export default function Privacy() {
  useEffect(() => {
    document.title = "Privacy Policy | SchoolShuffle";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-white relative">
      <ScrollProgress />

      <div className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-10 py-12 md:py-16 space-y-10">
        
        {/* Header */}
        <FadeInUp>
          <div className="space-y-4 text-center border-b border-white/10 pb-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[12px] font-semibold rounded-full">
              <ShieldCheck className="w-4 h-4" /> Data Security & Compliance
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">Privacy Policy</h1>
            <p className="text-[12px] text-gray-300 font-mono">Effective Date: July 25, 2026 &bull; Last Updated: July 2026</p>
          </div>
        </FadeInUp>

        {/* Intro */}
        <FadeInUp delay={0.1}>
          <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-xl p-6 text-[13px] text-gray-400 leading-relaxed space-y-2">
            <p className="font-semibold text-white text-[14px]">Our Commitment to Educational Privacy</p>
            <p>
              At <strong className="text-white">SchoolShuffle</strong> (accessible at schoolshuffle.com), we understand the critical sensitivity of educational records, teacher personal information, student directories, and institutional data.
            </p>
          </div>
        </FadeInUp>

        {/* Sections */}
        <div className="space-y-8 text-[13px] sm:text-[14px] text-gray-400 leading-relaxed">
          {[
            { icon: Database, title: '1. Information Collected', content: 'To provide automated substitute teacher allocation, timetable management, and school administration, SchoolShuffle collects teacher & staff data, student & parent data, school information, and login credentials.' },
            { icon: FileText, title: '2. How Information is Used', content: 'Collected information is strictly utilized to operate and improve the SchoolShuffle platform for calculating substitute assignments, processing leave requests, sending notifications, and generating reports.' },
            { icon: Lock, title: '3. Data Protection & Encryption', content: 'All data in transit is encrypted via TLS 1.3, stored data encrypted at rest using AES-256. Multi-tenant Firestore security rules isolate data between school campuses with daily automated backups.' },
            { icon: Eye, title: '4. User Privacy & Standards', content: 'We adhere to FERPA and COPPA standards. School administrators retain full ownership of institutional records. Teachers and parents can inspect or request corrections to their profile data.' },
            { icon: ShieldCheck, title: '5. Account Security', content: 'Users are responsible for maintaining login credential confidentiality. SchoolShuffle enforces strong password policies, role-based access limits, and automated logout timers.' },
            { icon: Database, title: '6. Third-Party Services', content: 'We integrate with Google Cloud & Firebase, Twilio/SMS Gateway, and Razorpay/Payment Gateway, all subject to strict data protection agreements.' },
          ].map((section, i) => (
            <FadeInUp key={i} delay={i * 0.05}>
              <section className="bg-white/[0.06] backdrop-blur-xl p-6 sm:p-8 rounded-xl border border-white/10 space-y-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <section.icon className="w-4 h-4 text-indigo-400" /> {section.title}
                </h2>
                <p>{section.content}</p>
              </section>
            </FadeInUp>
          ))}

          <div className="pt-4 border-t border-white/10 text-[12px] text-gray-300">
            <p>For questions, contact <a href="mailto:privacy@schoolshuffle.com" className="text-indigo-400 underline font-mono">privacy@schoolshuffle.com</a>.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
