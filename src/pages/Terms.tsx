import React, { useEffect } from 'react';
import { Scale, FileCheck, ShieldAlert, CreditCard, AlertCircle, CheckCircle2 } from 'lucide-react';

/**
 * SEO Meta Description Suggestion:
 * "Read SchoolShuffle's Terms & Conditions. Learn about user responsibilities, account rules, acceptable usage policy, subscription billing terms, and platform service level agreements."
 */

export default function Terms() {
  useEffect(() => {
    document.title = "Terms & Conditions | SchoolShuffle - School Management Platform";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      
      {/* Header */}
      <div className="space-y-4 text-center border-b border-slate-200 pb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-black rounded-full uppercase tracking-wider font-mono">
          <Scale className="w-4 h-4 text-blue-600" /> Legal Framework & Agreement
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Terms & Conditions
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 font-mono">
          Effective Date: July 25, 2026 • Last Updated: July 2026
        </p>
      </div>

      {/* Intro Note */}
      <div className="bg-slate-100 border border-slate-200 rounded-2xl p-6 text-xs text-slate-800 leading-relaxed font-medium space-y-2">
        <p className="font-extrabold text-slate-900 text-sm">Welcome to SchoolShuffle</p>
        <p>
          These Terms & Conditions ("Terms") govern your access to and use of the <strong>SchoolShuffle</strong> software-as-a-service platform, website (schoolshuffle.com), mobile interfaces, and associated ERP applications. By registering an account or accessing the platform, you agree to be bound by these Terms.
        </p>
      </div>

      {/* Core Terms Sections */}
      <div className="space-y-8 text-xs sm:text-sm text-slate-700 font-normal leading-relaxed">
        
        {/* Section 1 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-blue-600" /> 1. User Responsibilities
          </h2>
          <p>
            As a registered user, administrator, teacher, or staff member utilizing SchoolShuffle, you agree to:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li>Provide accurate, current, and complete school information, teacher timetables, and contact details during account onboarding.</li>
            <li>Maintain the confidentiality of administrative passwords and authorization credentials.</li>
            <li>Promptly notify SchoolShuffle technical support of any suspected security breaches or unauthorized account activity.</li>
            <li>Ensure all user roster data uploaded complies with local educational regulations and consent guidelines.</li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-blue-600" /> 2. Account Rules & Roles
          </h2>
          <p>
            SchoolShuffle utilizes role-based access controls (School Admin, Teacher, Student, Parent):
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li><strong className="text-slate-800">School Admin:</strong> Possesses full tenant control, including timetable editing, proxy rules configuration, leave approvals, and subscription management.</li>
            <li><strong className="text-slate-800">Teacher Account:</strong> Granted access to personal timetable schedules, proxy assignment notifications, and leave application pipelines.</li>
            <li><strong className="text-slate-800">Student & Parent Accounts:</strong> Granted read-only view access to relevant class schedules, daily proxy coverage notices, and academic announcements.</li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" /> 3. Service Usage & SLA
          </h2>
          <p>
            SchoolShuffle agrees to maintain a target platform availability SLA of 99.9% uptime, excluding scheduled maintenance windows. Scheduled system updates are conducted during non-school hours (weekends) with advance notification sent to school administrators.
          </p>
        </section>

        {/* Section 4 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600" /> 4. Acceptable Usage Policy
          </h2>
          <p>
            Users are strictly prohibited from engaging in any of the following activities on SchoolShuffle:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li>Attempting to bypass tenant isolation security rules or access data belonging to another school campus.</li>
            <li>Automated scraping, reverse-engineering, or decompiling platform source code.</li>
            <li>Using SMS or notification channels to transmit spam, fraudulent alerts, or unauthorized broadcasts.</li>
            <li>Uploading malicious code, viruses, or scripts intended to disrupt platform operations.</li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-600" /> 5. Subscription Terms & Renewal
          </h2>
          <p>
            SchoolShuffle offers Starter, Professional, and Enterprise subscription tiers billed on a monthly or annual cycle:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li><strong className="text-slate-800">Free Trials:</strong> 14-day trial accounts automatically revert to restricted access upon expiry unless upgraded.</li>
            <li><strong className="text-slate-800">Billing & Renewal:</strong> Subscriptions renew automatically at the end of each billing cycle unless cancelled prior to the renewal date.</li>
            <li><strong className="text-slate-800">Refund Policy:</strong> Subscription fees are non-refundable once billed, but cancellations prevent future renewal charges.</li>
          </ul>
        </section>

        {/* Section 6 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-600" /> 6. Limitation of Liability
          </h2>
          <p>
            To the maximum extent permitted by applicable law, SchoolShuffle and its parent company shall not be liable for indirect, incidental, or consequential damages resulting from lost school records, temporary service interruptions, or third-party telecommunication gateway delays.
          </p>
        </section>

        {/* Contact info for legal */}
        <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
          <p>
            For questions regarding these Terms & Conditions, please contact our legal desk at <a href="mailto:legal@schoolshuffle.com" className="text-blue-600 underline font-mono">legal@schoolshuffle.com</a>.
          </p>
        </div>

      </div>

    </div>
  );
}
