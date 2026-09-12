import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Crown,
  Zap,
  HelpCircle,
  ArrowRight,
  Building2,
  PhoneCall,
  Sparkles
} from 'lucide-react';
import {
  ScrollProgress,
  ParticleField,
  GlowOrb,
  FadeInUp,
  StaggerContainer,
  StaggerItem,
  TiltCard,
} from '../components/Animations';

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
      priceMonthly: 15,
      priceAnnual: 12,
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
      ctaText: 'Start Free Trial'
    },
    {
      id: 'professional',
      name: 'Professional',
      targetAudience: 'Growing schools (Up to 100 Teachers)',
      badge: 'Most Popular',
      priceMonthly: 20,
      priceAnnual: 17,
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
      ctaText: 'Get Started - 14 Days Free'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      targetAudience: 'Large school groups & trusts',
      badge: 'Multi-School',
      priceMonthly: null,
      priceAnnual: null,
      description: 'Custom multi-school management, dedicated infrastructure, and custom feature customization for school districts.',
      features: [
        'Everything in Professional, plus:',
        'Multi-school management & district portal',
        'Custom solutions & workflow integrations',
        'Dedicated account manager & 24/7 SLA',
        'Active Directory integration',
        'Unlimited Teacher & Student Accounts',
        'Custom SLA guarantees & staff training'
      ],
      popular: false,
      ctaText: 'Contact Sales'
    }
  ];

  const faqs = [
    {
      q: 'Can we try SchoolShuffle before purchasing?',
      a: 'Yes! We offer a 14-day full feature trial with no credit card required. You can test the Proxy Resolver Engine, timetabling tools, and notification pipelines immediately.'
    },
    {
      q: 'How does SchoolShuffle calculate substitute assignments?',
      a: 'Our Proxy Engine automatically cross-references teacher subject expertise, free period availability, section mapping, and daily maximum workload limits to assign proxies fairly without double-booking.'
    },
    {
      q: 'Can we switch plans or upgrade as our school grows?',
      a: 'Absolutely. You can upgrade from Starter to Professional or Enterprise at any time. Unused subscription balances are automatically prorated.'
    },
    {
      q: 'Does SchoolShuffle support multiple campuses?',
      a: 'Yes! Our Enterprise plan is engineered specifically for multi-school trusts and school groups, enabling centralized district reporting with isolated tenant data per campus.'
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      <ScrollProgress />


      {/* Header */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-24 sm:pt-32 lg:pt-40 pb-16 text-center space-y-6">
        <ParticleField count={30} />
        <div className="relative z-10 space-y-6">
          <FadeInUp>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[12px] font-semibold rounded-full">
              <Crown className="w-4 h-4" /> Transparent Pricing
            </span>
          </FadeInUp>

          <FadeInUp delay={0.1}>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
              Simple, <span className="gradient-text">predictable pricing</span> for every school
            </h1>
          </FadeInUp>

          <FadeInUp delay={0.2}>
            <p className="text-[15px] text-gray-400 max-w-2xl mx-auto leading-relaxed">
              Choose the right plan for your school's size and operational needs. All plans include full multi-tenant data isolation and secure access control.
            </p>
          </FadeInUp>

          {/* Billing Toggle */}
          <FadeInUp delay={0.3}>
            <div className="pt-2 flex items-center justify-center gap-3">
              <span className={`text-[13px] font-semibold ${billingCycle === 'monthly' ? 'text-white' : 'text-gray-300'}`}>
                Monthly
              </span>

              <button
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
                className="w-12 h-7 bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-full p-0.5 transition-colors relative cursor-pointer hover:border-indigo-500/30"
                aria-label="Toggle annual billing"
              >
                <div
                  className={`w-6 h-6 bg-gradient-to-r from-indigo-600 to-violet-600 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    billingCycle === 'annual' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                ></div>
              </button>

              <span className={`text-[13px] font-semibold flex items-center gap-2 ${billingCycle === 'annual' ? 'text-white' : 'text-gray-300'}`}>
                Annual
                <span className="text-[10px] font-semibold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Save 20%
                </span>
              </span>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan, idx) => (
            <FadeInUp key={plan.id} delay={idx * 0.1}>
              <TiltCard className="h-full">
                <div className={`rounded-2xl p-8 flex flex-col justify-between space-y-8 transition-all relative h-full ${
                  plan.popular
                    ? 'bg-white/[0.06] backdrop-blur-xl border-2 border-indigo-500/50 shadow-lg shadow-indigo-500/10 scale-[1.02] z-10'
                    : 'bg-white/[0.06] backdrop-blur-xl border border-white/10 hover:border-white/10'
                }`}>
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" /> Most Popular
                    </div>
                  )}

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold tracking-tight">
                          {plan.name}
                        </h2>
                        <span className="text-[10px] font-medium text-gray-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded-md">
                          {plan.badge}
                        </span>
                      </div>
                      <p className="text-[13px] font-medium text-gray-400">{plan.targetAudience}</p>
                    </div>

                    <div className="py-4 border-y border-white/10">
                      {plan.priceMonthly !== null ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-bold gradient-text tracking-tight">
                            ${billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly}
                          </span>
                          <span className="text-[13px] font-medium text-gray-400">
                            / month per school
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <span className="text-2xl font-bold gradient-text">Custom</span>
                          <p className="text-[13px] font-medium text-gray-400">Tailored multi-campus licenses</p>
                        </div>
                      )}
                    </div>

                    <p className="text-[13px] text-gray-400 leading-relaxed">
                      {plan.description}
                    </p>

                    <div className="space-y-3 pt-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-300">
                        Included Features
                      </span>
                      <ul className="space-y-2.5">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-[13px] font-medium text-gray-300">
                            <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-white/10">
                    <Link
                      to="/contact"
                      className={`w-full py-3 px-4 text-[13px] font-semibold rounded-lg transition-all duration-200 text-center block btn-press ${
                        plan.popular
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 hover:shadow-lg hover:shadow-indigo-500/25'
                          : 'bg-white/[0.06] backdrop-blur-xl border border-white/10 text-gray-300 hover:text-white hover:border-white/20 hover:bg-white/10'
                      }`}
                    >
                      {plan.ctaText}
                    </Link>
                  </div>
                </div>
              </TiltCard>
            </FadeInUp>
          ))}
        </div>
      </section>

      {/* Enterprise Banner */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <FadeInUp>
          <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
            <GlowOrb className="absolute -top-20 -right-20 w-60 h-60" color="indigo" />
            <div className="space-y-2 max-w-2xl relative">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold">Need Multi-School Group or District Licensing?</h3>
              </div>
              <p className="text-[13px] text-gray-400">
                We partner with school networks, district administrations, and educational trusts to provide tailored onboarding, API access, and bulk licensing.
              </p>
            </div>
            <Link
              to="/contact"
              className="px-5 py-2.5 text-[13px] font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-lg transition-all shrink-0 flex items-center gap-2"
            >
              <PhoneCall className="w-4 h-4" /> Contact Enterprise
            </Link>
          </div>
        </FadeInUp>
      </section>

      {/* FAQ */}
      <section className="max-w-5xl mx-auto px-5 sm:px-8 lg:px-10 pb-24 space-y-10">
        <FadeInUp>
          <div className="text-center space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">
              Frequently Asked <span className="gradient-text">Questions</span>
            </h2>
            <p className="text-[14px] text-gray-400">
              Got questions about SchoolShuffle pricing or setup? We're here to help.
            </p>
          </div>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {faqs.map((faq, idx) => (
            <StaggerItem key={idx}>
              <TiltCard>
                <div className="bg-white/[0.06] backdrop-blur-xl border border-white/10 p-6 rounded-xl space-y-2 h-full hover:border-indigo-500/20 transition-all duration-300 card-hover">
                  <h3 className="text-[14px] font-semibold flex items-start gap-2">
                    <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{faq.q}</span>
                  </h3>
                  <p className="text-[13px] text-gray-400 leading-relaxed pl-6">
                    {faq.a}
                  </p>
                </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>
    </div>
  );
}
