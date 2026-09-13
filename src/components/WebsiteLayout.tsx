import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { ScrollProgress } from './Animations';
import QoreBackground from './QoreBackground';

export default function WebsiteLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { name: 'About', path: '/about' },
    { name: 'Features', path: '/features' },
    { name: 'Pricing', path: '/pricing' },
    { name: 'Team', path: '/team' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <div className="website-layout min-h-screen bg-transparent flex flex-col font-sans text-white antialiased selection:bg-indigo-500/30 selection:text-white relative">
      <QoreBackground showGridLines={true} showFade={false} showBlueAccent={false} videoName="galaxy" />
      <ScrollProgress />


      <motion.header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/[0.10] backdrop-blur-xl border-b border-white/[0.16] shadow-lg shadow-indigo-950/20'
            : 'bg-white/[0.10] backdrop-blur-xl border-b border-white/[0.16] shadow-lg shadow-indigo-950/20'
        }`}
        style={{
          transition: 'background-color 0.35s ease, border-color 0.35s ease, box-shadow 0.35s ease',
        }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-[62px] flex items-center justify-between">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/logo.png"
              alt="SchoolShuffle"
              className="w-8 h-8 rounded-lg object-contain group-hover:opacity-90 transition-opacity"
            />
            <span className="text-[15px] font-bold text-white tracking-tight">SchoolShuffle</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `px-3.5 py-2 text-[13px] font-medium rounded-md transition-colors duration-150 ${
                    isActive ? 'text-white' : 'text-gray-400 hover:text-white'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* CTAs */}
          <div className="hidden sm:flex items-center gap-2.5">
            <Link
              to="/contact"
              className="px-3.5 py-2 text-[13px] font-medium text-gray-400 hover:text-white transition-colors duration-150"
            >
              Book Demo
            </Link>
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-2 text-[13px] font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
            >
              Sign In
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile toggle */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => navigate('/login')}
              className="px-3 py-1.5 text-[12px] font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md sm:hidden cursor-pointer transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileMenuOpen ? (
                  <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.12 }}>
                    <X className="w-5 h-5" />
                  </motion.span>
                ) : (
                  <motion.span key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.12 }}>
                    <Menu className="w-5 h-5" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden bg-[#030a1e]/95 backdrop-blur-xl border-b border-white/10 overflow-hidden"
            >
              <div className="px-5 py-4 space-y-0.5">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `block px-4 py-2.5 text-[13px] font-medium rounded-lg transition-colors ${
                        isActive ? 'text-white bg-white/5' : 'text-gray-400 hover:text-white'
                      }`
                    }
                  >
                    {item.name}
                  </NavLink>
                ))}
                <div className="pt-3 border-t border-white/10 flex flex-col gap-2 mt-2">
                  <Link
                    to="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 text-[13px] font-medium text-gray-300 border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    Book a Demo
                  </Link>
                  <button
                    onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}
                    className="w-full py-2.5 text-[13px] font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    Sign In <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* ── PAGE CONTENT ─────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          className="relative z-10 flex-1"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>

      {/* ── FOOTER ──────────────────────────────────────────── */}
      <footer className="relative bg-[#020818] text-gray-400 pt-16 pb-10 border-t border-white/[0.07] z-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12 mb-14">

            {/* Brand */}
            <div className="lg:col-span-2 space-y-5">
              <div className="flex items-center gap-2.5">
                <img src="/logo.png" alt="SchoolShuffle" className="w-8 h-8 rounded-lg object-contain" />
                <span className="text-[15px] font-bold text-white tracking-tight">SchoolShuffle</span>
              </div>
              <p className="text-[13px] text-gray-500 leading-relaxed max-w-xs">
                AI-powered school operations platform. Automates substitute allocation, timetabling, and absence management for K-12 institutions.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-[11px] font-medium text-gray-400">
                  <ShieldCheck className="w-3 h-3 text-emerald-500" /> FERPA & COPPA
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.07] text-[11px] font-medium text-gray-400">
                  <CheckCircle2 className="w-3 h-3 text-indigo-400" /> 99.9% Uptime SLA
                </span>
              </div>
            </div>

            {/* Platform */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-semibold text-white/50 uppercase tracking-widest">Platform</h4>
              <ul className="space-y-2.5 text-[13px]">
                {['Substitute Allocation', 'Absence Tracking', 'Timetable Optimizer', 'Class Range Mapping', 'Pricing & Plans'].map(l => (
                  <li key={l}><Link to="/features" className="text-gray-500 hover:text-white transition-colors duration-150">{l}</Link></li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-semibold text-white/50 uppercase tracking-widest">Company</h4>
              <ul className="space-y-2.5 text-[13px]">
                <li><Link to="/about" className="text-gray-500 hover:text-white transition-colors duration-150">About Us</Link></li>
                <li><Link to="/contact" className="text-gray-500 hover:text-white transition-colors duration-150">Contact & Demo</Link></li>
                <li><Link to="/privacy" className="text-gray-500 hover:text-white transition-colors duration-150">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-gray-500 hover:text-white transition-colors duration-150">Terms & Conditions</Link></li>
                <li><button onClick={() => navigate('/login')} className="text-gray-500 hover:text-white transition-colors duration-150 cursor-pointer text-left text-[13px]">App Login</button></li>
              </ul>
            </div>

            {/* Contact */}
            <div className="space-y-4">
              <h4 className="text-[11px] font-semibold text-white/50 uppercase tracking-widest">Contact</h4>
              <ul className="space-y-3 text-[13px]">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                  <a href="mailto:support@schoolshuffle.com" className="text-gray-500 hover:text-white transition-colors duration-150">support@schoolshuffle.com</a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-gray-600 shrink-0" />
                  <a href="tel:+917439669046" className="text-gray-500 hover:text-white transition-colors duration-150">+91 74396 69046</a>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gray-600 shrink-0 mt-0.5" />
                  <span className="text-gray-500">Kolkata, West Bengal, India</span>
                </li>
                <li className="flex items-center gap-2 text-[12px] text-gray-600">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  Mon–Sat, 9 AM – 7 PM IST
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-gray-600">
            <p>&copy; {new Date().getFullYear()} SchoolShuffle. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <Link to="/privacy" className="hover:text-gray-400 transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-gray-400 transition-colors">Terms</Link>
              <Link to="/contact" className="hover:text-gray-400 transition-colors">Support</Link>
            </div>
          </div>

        </div>
      </footer>
    </div>
  );
}
