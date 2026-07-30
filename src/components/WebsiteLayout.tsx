import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  GraduationCap, 
  Menu, 
  X, 
  ArrowRight, 
  ShieldCheck, 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Zap, 
  Sparkles,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export default function WebsiteLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { name: 'About', path: '/about' },
    { name: 'Features', path: '/features' },
    { name: 'Pricing', path: '/pricing' },
    { name: 'Contact', path: '/contact' },
    { name: 'Privacy Policy', path: '/privacy' },
    { name: 'Terms & Conditions', path: '/terms' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased selection:bg-blue-500/10 selection:text-blue-900">
      
      {/* Top Banner Notice */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white text-xs font-medium py-2 px-4 text-center flex items-center justify-center gap-2 shadow-xs">
        <span className="inline-flex items-center gap-1 bg-blue-500/20 border border-blue-400/30 text-blue-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
          <Sparkles className="w-3 h-3 text-amber-300" /> New Release 2026
        </span>
        <span className="hidden sm:inline">AI-powered proxy assignment & dynamic class range mapping is live!</span>
        <Link 
          to="/contact" 
          className="underline font-bold text-blue-300 hover:text-white transition-colors flex items-center gap-0.5 ml-1"
        >
          Request a Demo <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Website Header */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50 shadow-2xs transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Logo & Brand */}
          <Link to="/about" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-700 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black text-slate-900 tracking-tight font-sans">
                  School<span className="text-blue-600">Shuffle</span>
                </span>
                <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/80 px-1.5 py-0.5 rounded uppercase tracking-wider">
                  ERP
                </span>
              </div>
              <p className="text-[10px] font-bold text-slate-400 tracking-wide uppercase">Smart School Management Platform</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `px-3.5 py-2 text-xs font-bold rounded-xl transition-all ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-extrabold shadow-2xs border border-blue-100'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* CTA Actions */}
          <div className="hidden sm:flex items-center space-x-3">
            <Link
              to="/contact"
              className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-blue-700 hover:bg-slate-100/80 rounded-xl transition-all border border-transparent hover:border-slate-200"
            >
              Book Demo
            </Link>
            <button
              onClick={() => navigate('/login')}
              className="px-4.5 py-2 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-md shadow-blue-600/20 hover:shadow-blue-600/30 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              Launch App
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center space-x-2">
            <button
              onClick={() => navigate('/login')}
              className="px-3 py-1.5 text-xs font-extrabold text-white bg-blue-600 rounded-lg shadow-xs flex items-center gap-1 cursor-pointer sm:hidden"
            >
              App
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-2 shadow-lg animate-in slide-in-from-top-2 duration-150">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-extrabold border border-blue-100'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Book a Demo
              </Link>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
                className="w-full py-2.5 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs flex items-center justify-center gap-2"
              >
                <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                Launch App Dashboard
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Page View Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Website Footer */}
      <footer className="bg-slate-950 text-slate-300 pt-16 pb-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
            
            {/* Brand Column */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xl font-black text-white tracking-tight">
                    School<span className="text-blue-400">Shuffle</span>
                  </span>
                  <p className="text-[10px] font-bold text-slate-400 tracking-wide uppercase">Smart School Management Platform</p>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                SchoolShuffle automates teacher absence tracking, substitute allocation, timetabling, and daily academic operations for K-12 institutions worldwide.
              </p>

              <div className="flex items-center space-x-3 pt-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-bold text-emerald-400">
                  <ShieldCheck className="w-3 h-3" /> FERPA & COPPA Compliant
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-bold text-blue-400">
                  <CheckCircle2 className="w-3 h-3" /> 99.9% SLA Uptime
                </span>
              </div>
            </div>

            {/* Quick Links */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono">Platform</h4>
              <ul className="space-y-2 text-xs font-medium">
                <li>
                  <Link to="/features" className="hover:text-blue-400 transition-colors">Substitute Allocation</Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-blue-400 transition-colors">Absence Tracking</Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-blue-400 transition-colors">Timetable Optimizer</Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-blue-400 transition-colors">Class Range Mapping</Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-blue-400 transition-colors">Pricing & Plans</Link>
                </li>
              </ul>
            </div>

            {/* Company & Legal */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono">Company</h4>
              <ul className="space-y-2 text-xs font-medium">
                <li>
                  <Link to="/about" className="hover:text-blue-400 transition-colors">About Us</Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-blue-400 transition-colors">Contact & Demo</Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-blue-400 transition-colors">Privacy Policy</Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-blue-400 transition-colors">Terms & Conditions</Link>
                </li>
                <li>
                  <button onClick={() => navigate('/login')} className="hover:text-blue-400 text-left transition-colors cursor-pointer">
                    App Login Portal
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div className="space-y-3">
              <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono">Get in Touch</h4>
              <ul className="space-y-2.5 text-xs text-slate-400 font-medium">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <a href="mailto:support@schoolshuffle.com" className="hover:text-white transition-colors">
                    support@schoolshuffle.com
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <a href="tel:+917439669046" className="hover:text-white transition-colors">
                    +91 7439669046
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <span>Garulia main road, Kolkata, West Bengal 743133, India</span>
                </li>
                <li className="flex items-center gap-2 pt-1 text-[11px] text-slate-500 font-mono">
                  <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                  Mon - Sat: 9:00 AM - 7:00 PM IST
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Copyright & Security */}
          <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium">
            <p>© {new Date().getFullYear()} SchoolShuffle Inc. All rights reserved. schoolshuffle.com</p>
            <div className="flex items-center space-x-6 text-[11px]">
              <Link to="/privacy" className="hover:text-slate-300 transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-slate-300 transition-colors">Terms of Service</Link>
              <Link to="/contact" className="hover:text-slate-300 transition-colors">Support Desk</Link>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}