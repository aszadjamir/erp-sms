import React, { useEffect, useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  MessageSquare,
  User,
  School as SchoolIcon
} from 'lucide-react';
import {
  ScrollProgress,
  ParticleField,
  GlowOrb,
  FadeInUp,
  SlideInLeft,
  SlideInRight,
  ScaleIn,
} from '../components/Animations';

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
    document.title = "Contact Us & Request Demo | SchoolShuffle";
    window.scrollTo(0, 0);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      <ScrollProgress />

      <ParticleField count={30} />

      {/* Header */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-24 sm:pt-32 lg:pt-40 pb-16 text-center space-y-4">
        <FadeInUp>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[12px] font-semibold rounded-full">
            <MessageSquare className="w-4 h-4" /> Demo & Support Desk
          </span>
        </FadeInUp>

        <FadeInUp delay={0.1}>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Get in touch with <span className="gradient-text">SchoolShuffle</span>
          </h1>
        </FadeInUp>

        <FadeInUp delay={0.2}>
          <p className="text-[15px] text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Have questions about automating substitute allocations, setting up multi-school sessions, or scheduling a live demo? Our team is ready to help.
          </p>
        </FadeInUp>
      </section>

      {/* Main Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

          {/* Left Column: Contact Info */}
          <div className="lg:col-span-5 space-y-6">
            <SlideInLeft>
              <div className="relative p-8 rounded-2xl overflow-hidden">
                <div className="absolute inset-0 rounded-2xl p-[1px] bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500">
                  <div className="w-full h-full bg-transparent rounded-2xl" />
                </div>
                <div className="relative bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-8 space-y-6">
                  <GlowOrb className="absolute -top-20 -right-20 w-40 h-40" color="indigo" />
                  <div className="flex items-center gap-3">
                    <img src="/logo.png" alt="SchoolShuffle" className="w-9 h-9 rounded-lg object-contain" />
                    <div>
                      <h2 className="text-lg font-bold tracking-tight">SchoolShuffle Inc.</h2>
                      <p className="text-[11px] font-medium text-gray-300 uppercase tracking-wider">Corporate Contact</p>
                    </div>
                  </div>

                  <div className="space-y-5 pt-2 border-t border-white/10 text-[13px]">

                    <div className="flex items-start gap-3">
                      <Mail className="w-4.5 h-4.5 text-gray-300 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">Email</p>
                        <p className="text-gray-400 font-mono">support@schoolshuffle.com</p>
                        <p className="text-gray-400 font-mono">aszadjamir111@gmail.com</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="w-4.5 h-4.5 text-gray-300 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">Phone</p>
                        <p className="text-gray-400 font-mono">+91 7439669046</p>
                        <p className="text-gray-400 font-mono">+91 6395409734</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="w-4.5 h-4.5 text-gray-300 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">Headquarters</p>
                        <p className="text-gray-400">Garulia main road</p>
                        <p className="text-gray-400">Kolkata, West Bengal 743133 India</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 pt-2 border-t border-white/10">
                      <Clock className="w-4.5 h-4.5 text-gray-300 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">Hours</p>
                        <p className="text-gray-400">Monday - Friday: 8:00 AM - 6:00 PM IST</p>
                        <p className="text-gray-300 text-[11px]">24/7 Critical System Monitoring</p>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </SlideInLeft>

            {/* Quick Guarantees */}
            <SlideInLeft delay={0.2}>
              <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-3">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider flex items-center gap-2 text-white">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Why Request a Demo?
                </h3>
                <ul className="space-y-2 text-[13px] font-medium text-gray-400">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Personalized walkthrough customized to your school timetable.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Live demonstration of proxy engine & notification dispatch.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Free 14-day full feature trial for your administration.</span>
                  </li>
                </ul>
              </div>
            </SlideInLeft>
          </div>

          {/* Right Column: Demo Form */}
          <div className="lg:col-span-7">
            <SlideInRight>
              <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-8">

                {isSubmitted ? (
                  <ScaleIn>
                    <div className="text-center py-12 space-y-4">
                      <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <h3 className="text-2xl font-bold">Demo Request Received!</h3>
                      <p className="text-[14px] text-gray-400 max-w-md mx-auto leading-relaxed">
                        Thank you, <strong className="text-white">{formData.name}</strong>. Our team will review your details for <strong className="text-white">{formData.schoolName}</strong> and contact you at <span className="font-mono text-indigo-400">{formData.email}</span> within 24 hours.
                      </p>
                      <div className="pt-4">
                        <button
                          onClick={() => {
                            setIsSubmitted(false);
                            setFormData({ name: '', schoolName: '', email: '', phone: '', message: '' });
                          }}
                          className="px-5 py-2.5 text-[13px] font-semibold text-gray-300 bg-white/[0.06] backdrop-blur-xl border border-white/10 hover:border-white/20 rounded-lg transition-all cursor-pointer"
                        >
                          Submit Another Inquiry
                        </button>
                      </div>
                    </div>
                  </ScaleIn>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-1">
                      <h2 className="text-xl font-bold tracking-tight">
                        Request a <span className="gradient-text">Live School Demo</span>
                      </h2>
                      <p className="text-[13px] text-gray-400">
                        Fill out the form below and an education specialist will schedule a custom walkthrough.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[12px] font-semibold text-gray-300 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-gray-300" /> Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Your Full Name"
                          className="w-full text-[13px] font-medium bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 placeholder:text-gray-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[12px] font-semibold text-gray-300 flex items-center gap-1.5">
                          <SchoolIcon className="w-3.5 h-3.5 text-gray-300" /> School Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.schoolName}
                          onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                          placeholder="e.g. St. Jude Academy"
                          className="w-full text-[13px] font-medium bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 placeholder:text-gray-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[12px] font-semibold text-gray-300 flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-gray-300" /> Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="admin@school.com"
                          className="w-full text-[13px] font-medium bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 placeholder:text-gray-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[12px] font-semibold text-gray-300 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-gray-300" /> Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 456 566 7654"
                          className="w-full text-[13px] font-medium bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 placeholder:text-gray-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[12px] font-semibold text-gray-300">
                        Message / Requirements
                      </label>
                      <textarea
                        rows={4}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Tell us about your school size, current substitute process, or features you'd like to see..."
                        className="w-full text-[13px] font-medium bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 placeholder:text-gray-400 resize-none"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 text-[13px] font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      Submit Demo Request
                    </button>

                    <p className="text-[11px] text-center text-gray-300">
                      We respect your privacy. SchoolShuffle does not share school information with third parties.
                    </p>
                  </form>
                )}

              </div>
            </SlideInRight>
          </div>

        </div>
      </section>
    </div>
  );
}
