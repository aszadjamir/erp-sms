import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Github,
  Linkedin,
  Instagram,
  Globe,
  Mail,
  Phone,
  Code2,
  Shield,
  Brain,
  Rocket,
  Building2,
  ExternalLink,
} from 'lucide-react';
import {
  ScrollProgress,
  ParticleField,
  GlowOrb,
} from '../components/Animations';

const ctoImage = '/CTO.png';

const FadeInUp = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <div
    className="animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both"
    style={{ animationDelay: `${delay}s` }}
  >
    {children}
  </div>
);

const teamMembers = [
  {
    name: 'Harshit Kumar',
    role: 'CTO & Founder',
    image: ctoImage,
    bio: 'Tech Entrepreneur, Full-Stack Developer, and Founder of XyloTech. Passionate about building AI-powered solutions and scalable systems that solve real-world problems. Started building software at 17 and hasn\'t stopped since.',
    longBio: 'Harshit is a self-taught full-stack developer and tech entrepreneur who founded XyloTech to build innovative digital solutions. With expertise spanning AI/ML, cloud infrastructure, cybersecurity, and mobile development, he leads the technical vision behind SchoolShuffle. When he\'s not coding, he\'s exploring new technologies and mentoring the next generation of developers.',
    skills: [
      { name: 'Full Stack Development', icon: Code2, color: 'text-blue-400' },
      { name: 'AI & Machine Learning', icon: Brain, color: 'text-purple-400' },
      { name: 'Cloud & DevOps', icon: Rocket, color: 'text-emerald-400' },
      { name: 'Cybersecurity', icon: Shield, color: 'text-amber-400' },
    ],
    stats: [
      { label: 'Years Experience', value: '5+' },
      { label: 'Projects Delivered', value: '50+' },
      { label: 'GitHub Repos', value: '27' },
      { label: 'Top Coder Rank', value: '#1373 India' },
    ],
    social: [
      { name: 'GitHub', icon: Github, url: 'https://github.com/XyloTech' },
      { name: 'LinkedIn', icon: Linkedin, url: 'https://linkedin.com/in/h4sho' },
      { name: 'Instagram', icon: Instagram, url: 'https://instagram.com/h4sh.o' },
      { name: 'Website', icon: Globe, url: 'https://xylotech.in' },
    ],
    contact: {
      email: 'harshit@xylotech.in',
      phone: '+91 8009777385',
      website: 'xylotech.in',
      websiteUrl: 'https://xylotech.in',
    },
    currentWork: [
      'Building AI-powered educational tools',
      'Developing scalable SaaS platforms',
      'Running VaptLabs – VAPT & cybersecurity services',
      'Creating print automation software',
    ],
    quote: '"Your Vision, My Code – Building Impossible Solutions in Record Time"',
  },
];

const techStack = [
  'React', 'TypeScript', 'Node.js', 'Firebase', 'Kotlin', 'Python',
  'AWS', 'Docker', 'Tailwind CSS', 'PostgreSQL', 'MongoDB', 'GraphQL',
];

const portfolioProjects = [
  {
    title: 'SchoolShuffle',
    category: 'EdTech SaaS',
    summary: 'A smart school operations platform that automates substitute allocation, leave workflows, timetable logic, and communication for administrators and teachers.',
    impact: 'Built to reduce admin workload and keep classroom coverage consistent.',
    icon: Building2,
    color: 'text-indigo-400',
    border: 'border-indigo-500/20',
    bg: 'bg-indigo-500/10',
  },
  {
    title: 'VaptLabs',
    category: 'Cybersecurity Services',
    summary: 'Security testing and vulnerability assessment workflows focused on helping businesses identify, validate, and fix exploitable weaknesses.',
    impact: 'Supports stronger security posture and faster remediation cycles.',
    icon: Shield,
    color: 'text-amber-400',
    border: 'border-amber-500/20',
    bg: 'bg-amber-500/10',
  },
  {
    title: 'AI Automation Systems',
    category: 'Product Engineering',
    summary: 'Custom automation tools that combine AI, backend systems, and workflow design to remove repetitive operational work from growing teams.',
    impact: 'Turns manual business processes into reliable, measurable automation.',
    icon: Brain,
    color: 'text-purple-400',
    border: 'border-purple-500/20',
    bg: 'bg-purple-500/10',
  },
  {
    title: 'Scalable Web Platforms',
    category: 'Full-Stack Development',
    summary: 'Modern web applications designed for speed, maintainability, and clean user experience across dashboards, internal tools, and client-facing products.',
    impact: 'Focuses on shipping polished products quickly without sacrificing scale.',
    icon: Code2,
    color: 'text-emerald-400',
    border: 'border-emerald-500/20',
    bg: 'bg-emerald-500/10',
  },
];

export default function Team() {
  useEffect(() => {
    document.title = 'Team | SchoolShuffle - CTO Profile & Portfolio';
    window.scrollTo(0, 0);
  }, []);

  const member = teamMembers[0];

  return (
    <div className="min-h-screen bg-transparent text-white relative overflow-hidden">
      <ScrollProgress />

      <ParticleField count={30} />

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-24 sm:pt-32 lg:pt-40 pb-20">
        <div className="max-w-3xl space-y-8">
          <FadeInUp>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[12px] font-semibold rounded-full">
              <Building2 className="w-4 h-4" /> Meet the Team
            </span>
          </FadeInUp>

          <FadeInUp delay={0.1}>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] text-balance">
              The Mind Behind <span className="gradient-text">SchoolShuffle</span>
            </h1>
          </FadeInUp>

          <FadeInUp delay={0.2}>
            <p className="text-lg text-gray-400 leading-relaxed max-w-2xl">
              SchoolShuffle is built by a passionate developer who believes technology can transform how schools operate. Here's the story behind the platform.
            </p>
          </FadeInUp>
        </div>
      </section>

      {/* Team Member Card */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <FadeInUp delay={0.3}>
          <div className="relative bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-violet-500/5" />

            <div className="relative grid lg:grid-cols-5 gap-0">
              {/* Photo Side */}
              <div className="lg:col-span-2 relative">
                <div className="aspect-[3/4] lg:aspect-auto lg:h-full">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = `
                          <div class="w-full h-full bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center">
                            <div class="text-center">
                              <div class="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-5xl font-bold mb-4">
                                H
                              </div>
                              <p class="text-gray-400 text-sm">Harshit Kumar</p>
                            </div>
                          </div>
                        `;
                      }
                    }}
                  />
                </div>
              </div>

              {/* Info Side */}
              <div className="lg:col-span-3 p-8 lg:p-12 space-y-8">
                <div>
                  <p className="text-indigo-400 font-semibold text-sm mb-1">{member.role}</p>
                  <h2 className="text-3xl lg:text-4xl font-bold text-white">{member.name}</h2>
                  <p className="text-gray-400 mt-1 flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    <a href={member.contact.websiteUrl} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 transition-colors">
                      {member.contact.website}
                    </a>
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="text-gray-300 leading-relaxed">{member.bio}</p>
                  <p className="text-gray-400 leading-relaxed">{member.longBio}</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {member.stats.map((stat, i) => (
                    <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-white">{stat.value}</p>
                      <p className="text-[11px] text-gray-400 mt-1">{stat.label}</p>
                    </div>
                  ))}
                </div>

                {/* Skills */}
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">Core Expertise</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {member.skills.map((skill, i) => {
                      const Icon = skill.icon;
                      return (
                        <div key={i} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
                          <Icon className={`w-5 h-5 ${skill.color}`} />
                          <span className="text-sm text-gray-300">{skill.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Social Links */}
                <div className="flex flex-wrap gap-3">
                  {member.social.map((s, i) => {
                    const Icon = s.icon;
                    return (
                      <a
                        key={i}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-all"
                      >
                        <Icon className="w-4 h-4" />
                        {s.name}
                        <ExternalLink className="w-3 h-3 opacity-50" />
                      </a>
                    );
                  })}
                </div>

                {/* Quote */}
                <div className="bg-gradient-to-r from-indigo-500/10 to-violet-500/10 border border-indigo-500/20 rounded-xl p-5">
                  <p className="text-indigo-300 italic text-sm">{member.quote}</p>
                </div>
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* What I'm Working On */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <FadeInUp delay={0.4}>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Current Work */}
            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <Rocket className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="text-lg font-bold text-white">What I'm Building</h3>
              </div>
              <ul className="space-y-3">
                {member.currentWork.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-gray-300 text-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Tech Stack */}
            <div className="bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Code2 className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-lg font-bold text-white">Tech Stack</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {techStack.map((tech, i) => (
                  <span
                    key={i}
                    className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs font-medium text-gray-300 hover:bg-white/10 transition-colors"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* Portfolio */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-20">
        <FadeInUp delay={0.45}>
          <div className="space-y-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-violet-500/10 text-violet-400 border border-violet-500/20 text-[12px] font-semibold rounded-full">
                <Rocket className="w-4 h-4" /> Portfolio
              </span>
              <h3 className="text-3xl sm:text-4xl font-bold text-white mt-4">
                Selected work across products, automation, and security
              </h3>
              <p className="text-gray-400 mt-3 leading-relaxed">
                A snapshot of the kinds of platforms and systems Harshit builds as CTO, founder, and full-stack product engineer.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {portfolioProjects.map((project, index) => {
                const Icon = project.icon;
                return (
                  <div
                    key={project.title}
                    className={`bg-white/[0.03] backdrop-blur-xl border ${project.border} rounded-2xl p-7 hover:bg-white/[0.05] transition-all`}
                  >
                    <div className={`w-11 h-11 rounded-xl ${project.bg} ${project.border} border flex items-center justify-center mb-5`}>
                      <Icon className={`w-5 h-5 ${project.color}`} />
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="text-xl font-bold text-white">{project.title}</h4>
                        <span className="text-[11px] uppercase tracking-[0.18em] text-gray-500">
                          {project.category}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">{project.summary}</p>
                      <p className="text-sm text-gray-400 leading-relaxed">{project.impact}</p>
                      <div className="pt-2">
                        <span className="text-xs text-indigo-300 font-medium">
                          Project {index + 1}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* Contact Section */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-24">
        <FadeInUp delay={0.5}>
          <div className="bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-blue-500/10 border border-white/10 rounded-2xl p-8 lg:p-12 text-center">
            <h3 className="text-2xl font-bold text-white mb-4">Want to Collaborate?</h3>
            <p className="text-gray-400 mb-8 max-w-lg mx-auto">
              Open to partnerships, consulting, and building innovative solutions together. Let's connect.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a
                href={`mailto:${member.contact.email}`}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition-all"
              >
                <Mail className="w-4 h-4" />
                Send Email
              </a>
              <a
                href={`https://wa.me/918009777385`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl text-sm font-semibold transition-all"
              >
                <Phone className="w-4 h-4" />
                WhatsApp
              </a>
              <Link
                to="/contact"
                className="flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl text-sm font-semibold transition-all"
              >
                Contact Form
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </FadeInUp>
      </section>
    </div>
  );
}
