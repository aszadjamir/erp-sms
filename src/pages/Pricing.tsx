import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  HelpCircle, 
  ArrowRight,
  School,
  Building2,
  Crown,
  Layers,
  PhoneCall
} from 'lucide-react';

/**
 * SEO Meta Description Suggestion:
 * "Transparent pricing plans for SchoolShuffle - Starter for small schools, Professional for growing schools, and Enterprise for school groups and districts."
 */

export default function Pricing() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  useEffect(() => {
    document.title = "Pricing Plans | SchoolShuffle - Substitute Allocation & School ERP";
    window.scrollTo(0, 0);
  }, []);

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      targetAudience: 'Small schools (Up to 25 Teachers)',
      badge: 'Small Schools',
      priceMonthly: 49,
      priceAnnual: 39,
      description: 'Essential proxy scheduling and leave tracking for primary schools and academies looking to digitize morning substitutions.',
      features: [
        'Basic substitute management',
        'Teacher absence tracking',
        'Basic admin dashboard',
        'Up to 25 Teacher Profiles',
        'Email notification alerts',
        'Standard timetable importer',
        'Community & Email Support'
      ],
      popular: false,
      ctaText: 'Start Free Trial',
      ctaStyle: 'bg-slate-900 text-white hover:bg-slate-800'
    },
    {
      id: 'professional',
      name: 'Professional',
      targetAudience: 'Growing schools (Up to 100 Teachers)',
      badge: 'Most Popular',
      priceMonthly: 129,
      priceAnnual: 99,
      description: 'Advanced automation with multi-department support, SMS notifications, and analytical attendance reports for K-12 institutions.',
      features: [
        'Everything in Starter, plus:',
        'Advanced reports and analytics',
        'Automated SMS & WhatsApp notifications',
        'Multiple departments (Primary, Secondary, Higher)',
        'Better analytics & attendance heatmaps',
        'AI Timetable Optimizer & Conflict Repair',
        'Class Range Session Mapping',
        'Priority Phone & Chat Support'
      ],
      popular: true,
      ctaText: 'Get Started - 14 Days Free',
      ctaStyle: 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/25'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      targetAudience: 'Large school groups & educational trusts',
      badge: 'Multi-School',
      priceMonthly: null,
      priceAnnual: null,
      description: 'Custom multi-school management, dedicated infrastructure, SSO integration, and custom feature customization for school districts.',
      features: [
        'Everything in Professional, plus:',
        'Multi-school management & district portal',
        'Custom solutions & workflow integrations',
        'Dedicated account manager & 24/7 SLA',
        'Custom SSO (Google Workspace, Active Directory)',
        'Unlimited Teacher & Student Accounts',
        'Custom SLA guarantees & staff training'
      ],
      popular: false,
      ctaText: 'Contact Sales / Custom Quote',
      ctaStyle: 'bg-slate-900 text-white hover:bg-slate-800'
    }
  ];

  const faqs = [
    {
      q: 'Can we try SchoolShuffle before purchasing?',
      a: 'Yes! We offer a 14-day full feature trial with no credit card required. You can test the Proxy Resolver Engine, timetabling tools, and notification pipelines immediately.'
    },
    {
      q: 'How does SchoolShuffle calculate substitute teacher assignments?',
      a: 'Our Proxy Engine automatically cross-references teacher subject expertise, free period availability, section mapping, and daily maximum workload limits to assign proxies fairly without double-booking.'
    },
    {
      q: 'Can we switch plans or upgrade as our school grows?',
      a: 'Absolutely. You can upgrade from Starter to Professional or Enterprise at any time. Unused subscription balances are automatically prorated.'
    },
    {
      q: 'Does SchoolShuffle support multiple campuses or school networks?',
      a: 'Yes! Our Enterprise plan is engineered specifically for multi-school trusts and school groups, enabling centralized district reporting with isolated tenant data per campus.'
    }
  ];

  return (
    <div className="space-y-16 py-12 md:py-16">
      
      {/* Header */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-black rounded-full uppercase tracking-wider font-mono">
          <Crown className="w-4 h-4 text-amber-500" /> Transparent Subscription Plans
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
          Simple, Predictable Pricing for Every School
        </h1>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto font-medium leading-relaxed">
          Choose the right plan for your school’s size and operational needs. All plans include full Firebase multi-tenant data isolation and secure access control.
        </p>

        {/* Monthly / Annual Toggle */}
        <div className="pt-2 flex items-center justify-center gap-3">
          <span className={`text-xs font-extrabold ${billingCycle === 'monthly' ? 'text-slate-900' : 'text-slate-500'}`}>
            Monthly Billing
          </span>

          <button
            onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
            className="w-14 h-8 bg-slate-900 rounded-full p-1 transition-colors relative cursor-pointer"
            aria-label="Toggle annual billing discount"
          >
            <div
              className={`w-6 h-6 bg-white rounded-full transition-transform shadow-xs ${
                billingCycle === 'annual' ? 'translate-x-6 bg-blue-500' : 'translate-x-0'
              }`}
            ></div>
          </button>

          <span className={`text-xs font-extrabold flex items-center gap-1.5 ${billingCycle === 'annual' ? 'text-slate-900' : 'text-slate-500'}`}>
            Annual Billing
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">
              Save 20%
            </span>
          </span>
        </div>
      </section>

      {/* Pricing Cards Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-3xl p-8 flex flex-col justify-between space-y-8 transition-all relative ${
                plan.popular
                  ? 'bg-white border-2 border-blue-600 shadow-2xl shadow-blue-600/10 scale-102 z-10'
                  : 'bg-white border border-slate-200 shadow-2xs hover:shadow-md'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-3.5 py-1 rounded-full shadow-md flex items-center gap-1 font-mono">
                  <Sparkles className="w-3 h-3 text-amber-300" /> Most Popular Choice
                </div>
              )}

              <div className="space-y-6">
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">
                      {plan.name}
                    </h2>
                    <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                      {plan.badge}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-blue-600">{plan.targetAudience}</p>
                </div>

                <div className="py-3 border-y border-slate-100">
                  {plan.priceMonthly !== null ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-black text-slate-900 tracking-tight">
                        ${billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly}
                      </span>
                      <span className="text-xs font-bold text-slate-600">
                        / month per school {billingCycle === 'annual' && '(billed annually)'}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <span className="text-2xl font-black text-slate-900">Custom Pricing</span>
                      <p className="text-xs font-semibold text-slate-600">Tailored multi-campus licenses</p>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  {plan.description}
                </p>

                <div className="space-y-3 pt-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">
                    Included Features:
                  </span>
                  <ul className="space-y-2.5">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs font-semibold text-slate-700">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

              </div>

              <div className="pt-6 border-t border-slate-100">
                <Link
                  to="/contact"
                  className={`w-full py-3.5 px-4 text-xs font-extrabold rounded-xl transition-all text-center block ${plan.ctaStyle}`}
                >
                  {plan.ctaText}
                </Link>
              </div>

            </div>
          ))}
        </div>
      </section>

      {/* Enterprise Custom Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-400" />
              <h3 className="text-lg font-black text-white">Need Multi-School Group or District Licensing?</h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              We partner with school networks, district administrations, and educational trusts to provide tailored onboarding, API access, and bulk licensing.
            </p>
          </div>
          <Link
            to="/contact"
            className="px-6 py-3 text-xs font-extrabold text-slate-900 bg-white hover:bg-slate-100 rounded-xl transition-all shrink-0 flex items-center gap-2 shadow-md"
          >
            <PhoneCall className="w-4 h-4 text-blue-600" /> Contact Enterprise Team
          </Link>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Got questions about SchoolShuffle pricing or setup? We’re here to help.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {faqs.map((faq, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-start gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>{faq.q}</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed pl-6 font-normal">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
