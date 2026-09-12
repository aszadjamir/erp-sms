import React, { useEffect } from 'react';
import { Scale, FileCheck, ShieldAlert, CreditCard, AlertCircle, CheckCircle2 } from 'lucide-react';
import { FadeInUp, ScrollProgress } from '../components/Animations';

export default function Terms() {
  useEffect(() => {
    document.title = "Terms & Conditions | SchoolShuffle";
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
              <Scale className="w-4 h-4" /> Legal Framework
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">Terms & Conditions</h1>
            <p className="text-[12px] text-gray-300 font-mono">Effective Date: July 25, 2026 &bull; Last Updated: July 2026</p>
          </div>
        </FadeInUp>

        {/* Intro */}
        <FadeInUp delay={0.1}>
          <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-xl p-6 text-[13px] text-gray-400 leading-relaxed space-y-2">
            <p className="font-semibold text-white text-[14px]">Welcome to SchoolShuffle</p>
            <p>
              These Terms & Conditions govern your access to and use of the <strong className="text-white">SchoolShuffle</strong> software-as-a-service platform, website, mobile interfaces, and associated ERP applications.
            </p>
          </div>
        </FadeInUp>

        {/* Sections */}
        <div className="space-y-8 text-[13px] sm:text-[14px] text-gray-400 leading-relaxed">
          {[
            { icon: FileCheck, title: '1. User Responsibilities', content: 'Provide accurate school information, maintain credential confidentiality, promptly notify support of security breaches, and ensure roster data complies with local regulations.' },
            { icon: ShieldAlert, title: '2. Account Rules & Roles', content: 'School Admin has full tenant control. Teacher accounts access timetables and leave pipelines. Student & Parent accounts have read-only access to schedules and announcements.' },
            { icon: CheckCircle2, title: '3. Service Usage & SLA', content: 'SchoolShuffle maintains a 99.9% uptime SLA excluding scheduled maintenance windows conducted during non-school hours with advance notification.' },
            { icon: AlertCircle, title: '4. Acceptable Usage Policy', content: 'Users may not bypass tenant isolation, scrape or reverse-engineer the platform, transmit spam via notification channels, or upload malicious code.' },
            { icon: CreditCard, title: '5. Subscription Terms', content: 'Free trials automatically revert to restricted access upon expiry. Subscriptions renew automatically unless cancelled. Fees are non-refundable once billed.' },
            { icon: Scale, title: '6. Limitation of Liability', content: 'SchoolShuffle shall not be liable for indirect, incidental, or consequential damages resulting from lost records, service interruptions, or third-party delays.' },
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
            <p>For questions, contact <a href="mailto:legal@schoolshuffle.com" className="text-indigo-400 underline font-mono">legal@schoolshuffle.com</a>.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
