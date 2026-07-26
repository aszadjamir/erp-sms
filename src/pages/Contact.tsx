import React, { useEffect, useState } from 'react';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send, 
  CheckCircle2, 
  Building2, 
  GraduationCap, 
  Sparkles,
  ShieldCheck,
  MessageSquare,
  User,
  School as SchoolIcon
} from 'lucide-react';

/**
 * SEO Meta Description Suggestion:
 * "Get in touch with SchoolShuffle. Request a live school demo, contact our technical support team, or discuss enterprise district licensing."
 */

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    schoolName: '',
    email: '',
    phone: '',
    message: ''
  });

  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    document.title = "Contact Us & Request Demo | SchoolShuffle - Smart School Management";
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // UI only - simulate request submission
    setIsSubmitted(true);
  };

  return (
    <div className="space-y-16 py-12 md:py-16">
      
      {/* Header Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-black rounded-full uppercase tracking-wider font-mono">
          <MessageSquare className="w-4 h-4 text-blue-600" /> Demo & Support Desk
        </span>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
          Get in Touch with SchoolShuffle
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto font-medium leading-relaxed">
          Have questions about automating substitute teacher allocations, setting up multi-school sessions, or scheduling a live school demo? Our education team is ready to help.
        </p>
      </section>

      {/* Main Grid: Contact Cards + Demo Form */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Left Column: Contact Info & Company Cards */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 space-y-6 border border-slate-800 shadow-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-white tracking-tight">SchoolShuffle Inc.</h2>
                  <p className="text-[10px] font-bold text-blue-300 uppercase tracking-wider font-mono">Official Corporate Contact</p>
                </div>
              </div>

              <div className="space-y-4 pt-2 border-t border-slate-800 text-xs">
                
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-extrabold text-white">Email Communications</p>
                    <p className="text-slate-300 font-mono">support@schoolshuffle.com</p>
                    <p className="text-slate-300 font-mono">sales@schoolshuffle.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-extrabold text-white">Phone & Toll-Free Line</p>
                    <p className="text-slate-300 font-mono">+1 (800) 555-SHUFFLE</p>
                    <p className="text-slate-300 font-mono">+1 (555) 234-5678</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-extrabold text-white">Headquarters Address</p>
                    <p className="text-slate-300">SchoolShuffle Inc.</p>
                    <p className="text-slate-300">100 Education Way, Suite 400</p>
                    <p className="text-slate-300">Austin, TX 78701, USA</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-2 border-t border-slate-800">
                  <Clock className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-extrabold text-white">Operational Desk Hours</p>
                    <p className="text-slate-300">Monday - Friday: 8:00 AM - 6:00 PM EST</p>
                    <p className="text-slate-400 text-[10px]">24/7 Critical System Monitoring for Active Tenants</p>
                  </div>
                </div>

              </div>
            </div>

            {/* Quick Guarantees Card */}
            <div className="bg-blue-50/80 border border-blue-100 rounded-3xl p-6 space-y-3">
              <h3 className="text-xs font-black text-blue-900 uppercase tracking-wider font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" /> Why Request a Demo?
              </h3>
              <ul className="space-y-2 text-xs font-semibold text-blue-950">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Personalized walkthrough customized to your school timetable structure.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Live demonstration of proxy assignment engine & SMS notification dispatch.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Free 14-day full feature trial setup for your administration.</span>
                </li>
              </ul>
            </div>

          </div>

          {/* Right Column: Demo Request Form (UI Only) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-md">
            
            {isSubmitted ? (
              <div className="text-center py-12 space-y-4 animate-in fade-in duration-200">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-black text-slate-900">Demo Request Received!</h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong className="text-slate-900">{formData.name}</strong>. Our school technology team will review your details for <strong className="text-slate-900">{formData.schoolName}</strong> and contact you at <span className="font-mono text-blue-600">{formData.email}</span> within 24 hours.
                </p>
                <div className="pt-4">
                  <button
                    onClick={() => {
                      setIsSubmitted(false);
                      setFormData({ name: '', schoolName: '', email: '', phone: '', message: '' });
                    }}
                    className="px-6 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-1">
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    Request a Live School Demo
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Fill out the form below and an education specialist will schedule a custom walkthrough for your institution.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-600" /> Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Principal Sarah Jenkins"
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white"
                    />
                  </div>

                  {/* School Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                      <SchoolIcon className="w-3.5 h-3.5 text-blue-600" /> School Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.schoolName}
                      onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                      placeholder="e.g. St. Jude Academy"
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-blue-600" /> Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="admin@school.com"
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white"
                    />
                  </div>

                  {/* Phone */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-blue-600" /> Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-700">
                    Message / School Operations Requirements
                  </label>
                  <textarea
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us about your school size, current substitute process, or specific features you'd like to see..."
                    className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Submit Demo Request
                </button>

                <p className="text-[10px] text-center text-slate-400 font-medium">
                  We respect your privacy. SchoolShuffle does not share school information with third parties.
                </p>
              </form>
            )}

          </div>

        </div>
      </section>

    </div>
  );
}
