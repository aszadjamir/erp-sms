import React, { useEffect } from 'react';
import { ShieldCheck, Lock, Database, Eye, FileText, CheckCircle2 } from 'lucide-react';

/**
 * SEO Meta Description Suggestion:
 * "Read SchoolShuffle's Privacy Policy. Learn how we collect, protect, and handle teacher data, student records, school information, and account security in compliance with FERPA and COPPA standards."
 */

export default function Privacy() {
  useEffect(() => {
    document.title = "Privacy Policy | SchoolShuffle - Educational Data Protection";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      
      {/* Header */}
      <div className="space-y-4 text-center border-b border-slate-200 pb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-black rounded-full uppercase tracking-wider font-mono">
          <ShieldCheck className="w-4 h-4 text-blue-600" /> Data Security & Compliance
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Privacy Policy
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 font-mono">
          Effective Date: July 25, 2026 • Last Updated: July 2026
        </p>
      </div>

      {/* Intro Note */}
      <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-6 text-xs text-blue-950 leading-relaxed font-medium space-y-2">
        <p className="font-extrabold text-blue-900 text-sm">Our Commitment to Educational Privacy</p>
        <p>
          At <strong>SchoolShuffle</strong> (accessible at schoolshuffle.com), we understand the critical sensitivity of educational records, teacher personal information, student directories, and institutional data. This Privacy Policy outlines how we collect, process, store, and safeguard your data when using our School ERP and Substitute Management Platform.
        </p>
      </div>

      {/* Core Policy Sections */}
      <div className="space-y-8 text-xs sm:text-sm text-slate-700 font-normal leading-relaxed">
        
        {/* Section 1 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-600" /> 1. Information Collected
          </h2>
          <p>
            To provide automated substitute teacher allocation, timetable management, and school administration, SchoolShuffle collects the following categories of data:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li>
              <strong className="text-slate-800">Teacher & Staff Data:</strong> Full name, official email address, mobile phone number, department, subject specializations, employment ID, leave balances, attendance logs, and daily timetable schedules.
            </li>
            <li>
              <strong className="text-slate-800">Student & Parent Data:</strong> Student rosters, assigned section/class, parent contact emails, and optional emergency contact numbers provided by school administrators.
            </li>
            <li>
              <strong className="text-slate-800">School Information:</strong> Institutional name, campus address, tenant code, session timings, period structures, and department configurations.
            </li>
            <li>
              <strong className="text-slate-800">Login Details & Credentials:</strong> Encrypted user authentication credentials, role privileges (Admin, Teacher, Student, Parent), session tokens, and security logs.
            </li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" /> 2. How Information is Used
          </h2>
          <p>
            Collected information is strictly utilized to operate and improve the SchoolShuffle platform. Specifically, data is used to:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li>Calculate fair, conflict-free substitute assignments based on teacher schedules.</li>
            <li>Process teacher leave requests and notify school leadership in real-time.</li>
            <li>Send automated proxy duty SMS, WhatsApp, and in-app notifications to assigned staff.</li>
            <li>Generate administrative attendance reports, heatmaps, and downloadable audit logs.</li>
            <li>Authenticate user access and maintain tenant security boundaries.</li>
          </ul>
          <p className="text-xs text-amber-800 font-bold bg-amber-50 p-3 rounded-xl border border-amber-200 mt-2">
            Important Guarantee: SchoolShuffle NEVER sells, rents, or monetizes teacher or student data to advertisers or third-party brokers.
          </p>
        </section>

        {/* Section 3 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-600" /> 3. Data Protection & Encryption
          </h2>
          <p>
            SchoolShuffle implements robust technical and administrative security measures to prevent unauthorized access, alteration, or disclosure of institutional data:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li><strong className="text-slate-800">Data Encryption:</strong> All data in transit is encrypted via TLS 1.3 standards, and stored data is encrypted at rest using AES-256 standards.</li>
            <li><strong className="text-slate-800">Tenant Isolation:</strong> Multi-tenant Firestore database security rules isolate data between school campuses using strict tenant authorization checks.</li>
            <li><strong className="text-slate-800">Automated Backups:</strong> Daily automated cloud database snapshots protect against hardware or operational failures.</li>
          </ul>
        </section>

        {/* Section 4 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Eye className="w-4 h-4 text-blue-600" /> 4. User Privacy & Educational Standards
          </h2>
          <p>
            We adhere to international educational privacy standards, including FERPA (Family Educational Rights and Privacy Act) and COPPA (Children’s Online Privacy Protection Act):
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li>School administrators retain full ownership and control over all institutional records.</li>
            <li>Teachers and parents can inspect or request corrections to their personal profile data.</li>
            <li>Upon subscription termination, schools may request complete data export and permanent cloud database deletion.</li>
          </ul>
        </section>

        {/* Section 5 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" /> 5. Account Security
          </h2>
          <p>
            Users are responsible for maintaining the confidentiality of their login credentials. SchoolShuffle enforces strong password policies, role-based access limits, and automated logout timers on public workstations to protect administrative portals.
          </p>
        </section>

        {/* Section 6 */}
        <section className="space-y-3 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-2xs">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-600" /> 6. Third-Party Services
          </h2>
          <p>
            To deliver full ERP functionality, SchoolShuffle integrates with vetted cloud service providers subject to strict data protection agreements:
          </p>
          <ul className="space-y-2 pl-4 list-disc text-slate-600 font-medium">
            <li><strong className="text-slate-800">Google Cloud & Firebase:</strong> Authentication, encrypted Firestore database hosting, and serverless infrastructure.</li>
            <li><strong className="text-slate-800">Twilio / SMS Gateway:</strong> Dispatching proxy duty SMS and WhatsApp notifications to verified teacher phone numbers.</li>
            <li><strong className="text-slate-800">Razorpay / Payment Gateway:</strong> Processing subscription payments securely (SchoolShuffle never stores full credit card or banking details).</li>
          </ul>
        </section>

        {/* Contact info for privacy */}
        <div className="pt-4 border-t border-slate-200 text-xs text-slate-500">
          <p>
            If you have questions regarding this Privacy Policy or wish to exercise data subject rights, please contact our Data Protection Officer at <a href="mailto:privacy@schoolshuffle.com" className="text-blue-600 underline font-mono">privacy@schoolshuffle.com</a>.
          </p>
        </div>

      </div>

    </div>
  );
}
