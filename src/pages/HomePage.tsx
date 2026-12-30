import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  Compass,
  FolderKanban,
  Lightbulb,
  ShieldCheck,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react';
import { formatCurrency } from '../config/pages.ts';
import { apiFetch } from '../lib/api.ts';
import type { PageId, ProjectListing, SiteContentNotice } from '../types.ts';
import { ProjectArtwork } from '../components/ui/ProjectArtwork.tsx';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  onSelectProject: (id: string) => void;
}

const SERVICES: Array<{
  num: string;
  title: string;
  summary: string;
  page: PageId;
  icon: typeof Lightbulb;
  tint: string;
}> = [
  {
    num: '01',
    title: 'Discover & Buy Projects',
    summary: 'Explore vetted final-year, AI, IoT, Web, Robotics, and Cybersecurity listings with written licences.',
    page: 'buy-ideas',
    icon: ShoppingBag,
    tint: 'bg-indigo-50 text-indigo-700',
  },
  {
    num: '02',
    title: 'Sell Original Ideas',
    summary: 'Submit unique concepts for administrator evaluation, purchase offers, and formal ownership agreements.',
    page: 'sell-ideas',
    icon: Lightbulb,
    tint: 'bg-teal-50 text-teal-700',
  },
  {
    num: '03',
    title: 'Get Structured Idea Blueprints',
    summary: 'Filter practical project blueprints by difficulty, estimated build budget, and required stack.',
    page: 'get-ideas',
    icon: Compass,
    tint: 'bg-violet-50 text-violet-700',
  },
  {
    num: '04',
    title: 'Hire Developers & Form Teams',
    summary: 'Match with student engineers, designers, and hardware leads, or send team invitations directly.',
    page: 'developers',
    icon: Users,
    tint: 'bg-sky-50 text-sky-700',
  },
  {
    num: '05',
    title: 'Project Jobs & Applications',
    summary: 'Post milestone contracts or apply with protected resume uploads and live status tracking.',
    page: 'jobs',
    icon: Briefcase,
    tint: 'bg-pink-50 text-pink-700',
  },
  {
    num: '06',
    title: 'Grant Funding & Tracking',
    summary: 'Apply for reviewed non-loan seed grants and follow every milestone through final delivery.',
    page: 'funding',
    icon: ShieldCheck,
    tint: 'bg-emerald-50 text-emerald-700',
  },
];

const FAQS = [
  {
    q: 'Can one account hold multiple roles on ProjectHub?',
    a: 'Yes. You can register as a Student, Idea Creator, Developer, and Project Buyer simultaneously, and update your roles anytime from My Profile.',
  },
  {
    q: 'Are payments and wallet balances real money in this prototype?',
    a: 'No. Checkout runs in test mode and wallet balances are simulated for demonstration. Card PINs, CVVs, and banking passwords are never stored.',
  },
  {
    q: 'Is Funding Support a student loan?',
    a: 'No. Funding Support covers reviewed educational grants and hardware sponsorships only. No loans are offered without regulatory approval.',
  },
  {
    q: 'How are academic integrity and ownership handled?',
    a: 'Idea sellers confirm they hold the right to sell, licences are recorded in writing, and all members agree to follow their college’s academic integrity policies.',
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Devika Sharma',
    role: 'B.Tech Final Year Student · Sample testimonial',
    college: 'MIT Manipal',
    quote: 'Finding a clear project blueprint, pairing with an embedded firmware developer, and tracking milestones in one dashboard saved our team weeks.',
  },
  {
    name: 'Harishankar Rao',
    role: 'Idea Creator · Sample testimonial',
    college: 'NIT Tiruchirappalli',
    quote: 'I submitted my solar leak sensor concept, received a transparent licensing offer after admin review, and kept full visibility into the agreement.',
  },
  {
    name: 'Nandini Iyer',
    role: 'Incubation Buyer · Sample testimonial',
    college: 'Forge Pilot Lab',
    quote: 'Written licence terms, structured deliverables, and verified test-mode receipts made evaluating campus prototypes straightforward.',
  },
];

export function HomePage({ onNavigate, onSelectProject }: HomePageProps) {
  const [featured, setFeatured] = useState<ProjectListing[]>([]);
  const [content, setContent] = useState<SiteContentNotice | null>(null);
  const [stats, setStats] = useState({
    projectsListed: 430,
    registeredStudents: 2845,
    verifiedDevelopers: 316,
    grantsAwarded: 148,
  });
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    apiFetch<{ projects: ProjectListing[] }>('/api/projects')
      .then((res) => setFeatured(res.projects.filter((p) => p.featured).slice(0, 6)))
      .catch(() => {});
    apiFetch<{ siteContent: SiteContentNotice; stats: typeof stats }>('/api/public/content')
      .then((res) => {
        setContent(res.siteContent);
        setStats(res.stats);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="animate-fade-in">
      {/* Announcement strip if set */}
      {content?.announcementBanner && (
        <div className="border-b border-blue-200 bg-blue-50 px-4 py-2.5 text-center text-xs font-medium text-blue-900">
          {content.announcementBanner}{' '}
          <button
            type="button"
            onClick={() => onNavigate('funding')}
            className="ml-1 cursor-pointer font-semibold underline underline-offset-2 hover:text-blue-700"
          >
            View grants
          </button>
        </div>
      )}

      {/* Hero Split */}
      <section className="bg-gradient-to-br from-[#061021] via-[#0c2247] to-[#1d4ed8] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="font-subtitle text-sm font-medium text-blue-200">
                Your Ideas. Our Support. Your Future.
              </p>
              <h1 className="mt-3 font-heading text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                Turn Your Ideas Into Reality With ProjectHub.
              </h1>
              <p className="mt-5 max-w-xl font-body text-base leading-relaxed text-blue-100">
                {content?.heroSubheadline ||
                  'One connected student innovation platform to buy vetted projects, license original ideas, hire developers, assemble teams, apply for grants, and track delivery from day one.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0b1b36] transition-colors hover:bg-blue-50 whitespace-nowrap"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('buy-ideas')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  Browse Projects
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/15 bg-navy-900 shadow-2xl">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_innovation_hub_1798621802593.jpg"
                    alt="University students collaborating on hardware and software projects inside a sunlit innovation lab"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0b1b36] to-[#1d4ed8] p-8 text-center">
                    <p className="font-heading text-xl font-semibold text-white">Student Innovation Hub</p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#061021]/80 via-[#061021]/30 to-transparent p-5">
                  <p className="font-subtitle text-xs font-medium text-blue-100">
                    Idea to verified delivery · Licensing, teams, grants, and milestone tracking
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Sample Statistics Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            <div>
              <p className="font-heading text-3xl font-bold tabular-nums text-[#0b1b36]">
                {stats.projectsListed.toLocaleString()}+
              </p>
              <p className="mt-1 text-sm text-slate-600">Vetted project listings</p>
            </div>
            <div>
              <p className="font-heading text-3xl font-bold tabular-nums text-blue-700">
                {stats.registeredStudents.toLocaleString()}+
              </p>
              <p className="mt-1 text-sm text-slate-600">Student innovators</p>
            </div>
            <div>
              <p className="font-heading text-3xl font-bold tabular-nums text-teal-700">
                {stats.verifiedDevelopers.toLocaleString()}+
              </p>
              <p className="mt-1 text-sm text-slate-600">Developers & designers</p>
            </div>
            <div>
              <p className="font-heading text-3xl font-bold tabular-nums text-emerald-700">
                {stats.grantsAwarded}
              </p>
              <p className="mt-1 text-sm text-slate-600">Reviewed grant awards</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Sample statistics shown for platform demonstration.
          </p>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-[#0b1b36] sm:text-3xl">
              Featured Projects & Prototypes
            </h2>
            <p className="mt-1 font-subtitle text-sm text-slate-600">
              Ready-to-review projects across AI, IoT, Robotics, Cybersecurity, and Cloud.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('buy-ideas')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
          >
            View all 11 domains
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => onSelectProject(project.id)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ProjectArtwork
                title={project.title}
                category={project.category}
                imageUrl={project.imageUrl}
                className="aspect-[4/3] w-full"
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{project.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-slate-700">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {project.rating}
                  </span>
                </div>
                <h3 className="mt-2 font-heading text-base font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
                  {project.title}
                </h3>
                <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">
                  {project.shortSummary}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-heading text-base font-bold tabular-nums text-[#0b1b36]">
                    {formatCurrency(project.price)}
                  </span>
                  <span className="text-xs font-semibold text-blue-700">View details</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Core Services Grid */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-[#0b1b36] sm:text-3xl">
              Built to solve every student project barrier
            </h2>
            <p className="mt-2 font-subtitle text-sm text-slate-600">
              Whether you lack an idea, a team, funding, or engineering bandwidth, every step lives inside one accountable workspace.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((svc) => (
              <button
                key={svc.num}
                type="button"
                onClick={() => onNavigate(svc.page)}
                className="group flex cursor-pointer flex-col rounded-2xl border border-slate-200 bg-slate-50/60 p-6 text-left transition-colors hover:border-blue-300 hover:bg-white"
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${svc.tint}`}>
                    <svc.icon className="h-5 w-5" />
                  </span>
                  <span className="font-heading text-sm font-semibold tabular-nums text-slate-400">
                    {svc.num}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold text-slate-900 group-hover:text-blue-700">
                  {svc.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                  {svc.summary}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                  Open service
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-[#0b1b36] sm:text-3xl">
            How ProjectHub works from idea to handover
          </h2>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-4">
          {[
            { step: '01', title: 'Register & Accept Terms', desc: 'Create your account, verify email, pick one or more roles, and agree to ownership rules.' },
            { step: '02', title: 'Choose a Service', desc: 'Buy a project, sell an idea, recruit a team, apply for grants, or post a milestone job.' },
            { step: '03', title: 'Pay or Submit Proposal', desc: 'Complete test-mode checkout with itemized fees, or submit a grant/idea review application.' },
            { step: '04', title: 'Track & Receive Files', desc: 'Follow all 8 progress stages through protected source, report, and demo submission.' },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6">
              <p className="font-heading text-sm font-bold tabular-nums text-blue-700">
                Step {item.step}
              </p>
              <h3 className="mt-2 font-heading text-base font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose Us & Testimonials */}
      <section className="border-y border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Built around trust, clarity, and academic integrity
              </h2>
              <ul className="mt-6 space-y-4 text-sm text-slate-300">
                <li className="border-b border-white/10 pb-3">
                  <strong className="block font-heading text-white">Written ownership & licence terms</strong>
                  Idea sellers confirm rights before listing, and every purchase links to a documented licence type.
                </li>
                <li className="border-b border-white/10 pb-3">
                  <strong className="block font-heading text-white">Privacy-first contact sharing</strong>
                  Personal emails and phone numbers remain locked until you grant explicit permission.
                </li>
                <li className="border-b border-white/10 pb-3">
                  <strong className="block font-heading text-white">Verified payment & dispute flow</strong>
                  Every test-mode transaction issues a reference receipt with built-in refund and complaint handling.
                </li>
                <li>
                  <strong className="block font-heading text-white">Non-loan grant review model</strong>
                  Funding starts as reviewed sponsorships and educational grants, never unapproved lending.
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <p className="mb-4 text-xs font-medium text-blue-300">
                Sample testimonials for demonstration
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                {SAMPLE_TESTIMONIALS.map((t) => (
                  <div key={t.name} className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-5">
                    <div className="flex gap-0.5 text-amber-400">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className="h-3.5 w-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-200">
                      “{t.quote}”
                    </p>
                    <div className="mt-4 border-t border-white/10 pt-3">
                      <p className="font-heading text-sm font-semibold text-white">{t.name}</p>
                      <p className="text-xs text-slate-400">{t.college}</p>
                      <p className="text-[11px] text-blue-300">{t.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + Final CTA */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-heading text-2xl font-bold tracking-tight text-[#0b1b36] sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {FAQS.map((faq, idx) => {
            const open = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <p className="px-6 pb-5 text-sm leading-relaxed text-slate-600">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl bg-gradient-to-r from-[#0b1b36] to-[#1d4ed8] p-8 text-center text-white sm:p-10">
          <FolderKanban className="mx-auto h-8 w-8 text-blue-200" />
          <h3 className="mt-3 font-heading text-2xl font-bold">
            Ready to launch your next project?
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-blue-100">
            Explore projects, submit ideas, connect with builders, or try a demo student account right away.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="cursor-pointer rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#0b1b36] hover:bg-blue-50"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="cursor-pointer rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Sign In
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
