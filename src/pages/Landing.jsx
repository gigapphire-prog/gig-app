import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, ArrowUpRight, ShieldCheck, Clock, CreditCard, MapPin, BadgeCheck,
  FileCheck2, Star, CalendarCheck, Plus, CheckCircle2, Users, TrendingUp,
} from 'lucide-react';
import TradeIcon from '@/components/gig/TradeIcon';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion';

const HERO_IMG = 'https://media.base44.com/images/public/6b053946fb46d9c675ebc6d9/44da1b56ea65e4a5d6d925958ad9c571_generated_image.png';
const CREW_IMG = 'https://media.base44.com/images/public/6b053946fb46d9c675ebc6d9/8d6274088bed4c49c9e5a91eaf5d112e_generated_image.png';

const TRADES = [
  { name: 'HVAC', key: 'hvac', blurb: 'Install, service and repair' },
  { name: 'Plumbing', key: 'plumbing', blurb: 'Leaks, lines and fixtures' },
  { name: 'Roofing', key: 'roofing', blurb: 'Repairs and replacements' },
  { name: 'Drywall', key: 'drywall', blurb: 'Hang, finish and patch' },
  { name: 'Electrical', key: 'electrical', blurb: 'Wiring and diagnostics' },
  { name: 'Automotive', key: 'automotive', blurb: 'Mobile maintenance' },
  { name: 'General Labor', key: 'general-labor', blurb: 'Crews and site support' },
];

const CUSTOMER_STEPS = [
  { title: 'Post a job', copy: 'Describe the work, set your budget and pick a time — today, tomorrow or weeks ahead.' },
  { title: 'Find a qualified professional', copy: 'Review verified workers, credentials, ratings and pricing side by side.' },
  { title: 'Confirm your booking', copy: 'Book directly or choose from applicants. Your job is locked to one worker.' },
  { title: 'Get the work completed', copy: 'Track progress, approve completion and pay securely through GIG.' },
];

const WORKER_STEPS = [
  { title: 'Create your profile', copy: 'Add your trades, experience, rates and service area in minutes.' },
  { title: 'Complete verification', copy: 'Upload your license and ID. A GIG reviewer checks every submission.' },
  { title: 'Find available jobs', copy: 'See same-day work and advance bookings matched to your trade and radius.' },
  { title: 'Accept work', copy: 'Claim an open job or apply with your quote. One worker per booking.' },
  { title: 'Complete the job', copy: 'Check in, upload completion photos and request customer approval.' },
  { title: 'Get paid through the platform', copy: 'Earnings and commission are recorded on every job. Payouts go to your account.' },
];

const FAQS = [
  {
    q: 'What is GIG?',
    a: 'GIG is a nationwide marketplace for skilled labor. Customers post jobs or book verified trades professionals directly, and workers find same-day and scheduled work with payment handled through the platform. Bookings open in each state as GIG completes its licensing and insurance review.',
  },
  {
    q: 'How does verification work?',
    a: 'Workers submit identification, trade credentials and licensing where required. A GIG administrator reviews each submission. Workers cannot claim regulated work until the required credentials are approved, and verification status is shown on worker profiles.',
  },
  {
    q: 'How much does GIG charge?',
    a: 'GIG records a commission on each completed job. The rate is set by the platform and shown before you confirm a booking. Workers keep the remainder of the agreed job amount. An optional worker subscription may be offered separately.',
  },
  {
    q: 'When do workers get paid?',
    a: 'Once the customer approves the completed job, the payment is processed through our payment provider and the worker payout is recorded. Timing depends on the payment provider and the worker’s connected account.',
  },
  {
    q: 'Can I book same-day work?',
    a: 'Yes. Same-day, next-day, future-dated, one-week and one-month scheduling are all supported. Availability depends on which workers are free at the time you request.',
  },
  {
    q: 'Which areas does GIG serve?',
    a: 'GIG is built for all 50 states. Each state has its own compliance profile covering contractor licensing, insurance, tax and consumer protection rules. Bookings open in a state only after GIG has reviewed and approved those requirements, so availability varies by state and trade.',
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

export default function Landing() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-black/10">
        <div className="absolute inset-0 grid-lines opacity-60" />
        <div className="container-gig relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div>
            <motion.div {...fadeUp} className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
              <span className="eyebrow text-[10px] text-brand-ink/70">Nationwide · 50-state compliance</span>
            </motion.div>
            <motion.h1
              {...fadeUp}
              transition={{ duration: 0.7, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 font-display text-[clamp(2.9rem,7vw,4.6rem)] font-black leading-[0.92] tracking-[-0.045em] text-brand-black text-balance"
            >
              WORK TODAY.
              <br />
              GET PAID <span className="text-brand-orange">TODAY.</span>
            </motion.h1>
            <motion.p
              {...fadeUp}
              transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 max-w-[520px] text-[15px] leading-relaxed text-brand-ink/65 sm:text-base"
            >
              GIG connects skilled professionals with businesses and customers who need reliable help.
              Find work today or book skilled professionals when you need them.
            </motion.p>
            <motion.div {...fadeUp} transition={{ duration: 0.7, delay: 0.18 }} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/trades"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-[14px] font-semibold text-white shadow-[0_16px_34px_-16px_rgba(255,107,0,1)] transition hover:brightness-95"
              >
                Find a Professional <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/register"
                className="group inline-flex items-center justify-center gap-2 rounded-full border border-brand-black/15 bg-white px-7 py-3.5 text-[14px] font-semibold text-brand-black transition hover:border-brand-black/40"
              >
                Start Working <ArrowUpRight className="h-4 w-4" />
              </Link>
            </motion.div>
            <motion.div {...fadeUp} transition={{ duration: 0.7, delay: 0.24 }} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] font-medium text-brand-ink/55">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-orange" /> Verified credentials</span>
              <span className="inline-flex items-center gap-1.5"><CreditCard className="h-4 w-4 text-brand-orange" /> Secure platform payments</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand-orange" /> Local, verified trades</span>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[22px] border border-black/10 bg-brand-mist shadow-[0_40px_80px_-50px_rgba(0,0,0,0.55)]">
              <img src={HERO_IMG} alt="HVAC technician on a rooftop" className="h-[400px] w-full object-cover sm:h-[470px]" />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 text-white">
                <div>
                  <p className="eyebrow text-[9.5px] text-white/70">Live marketplace</p>
                  <p className="mt-1 font-display text-lg font-extrabold leading-tight">Same-day jobs,<br />verified workers.</p>
                </div>
                <span className="rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold backdrop-blur">Nationwide</span>
              </div>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="absolute -left-3 top-6 rounded-xl border border-black/10 bg-white px-4 py-3 shadow-lg sm:-left-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50"><BadgeCheck className="h-4 w-4 text-brand-orange" /></span>
                <div>
                  <p className="text-[11px] font-semibold text-brand-ink">Credential checked</p>
                  <p className="text-[10.5px] text-brand-ink/50">Licensed & verified</p>
                </div>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.6 }}
              className="absolute -bottom-4 right-2 rounded-xl border border-black/10 bg-brand-black px-4 py-3 text-white shadow-xl sm:right-6"
            >
              <p className="eyebrow text-[9px] text-white/50">Commission recorded</p>
              <p className="mt-1 font-display text-[15px] font-extrabold">Transparent job totals</p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* TRADES */}
      <section className="border-b border-black/10 bg-white py-14">
        <div className="container-gig">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow text-brand-orange">Browse trades</p>
              <h2 className="mt-3 font-display text-[clamp(1.7rem,3.4vw,2.4rem)] font-extrabold leading-tight text-brand-black">
                Skilled labor across every major trade.
              </h2>
            </div>
            <Link to="/trades" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-black hover:text-brand-orange">
              See all trades <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {TRADES.map((t, i) => (
              <motion.div key={t.key} {...fadeUp} transition={{ duration: 0.5, delay: i * 0.04 }}>
                <Link
                  to={`/marketplace?trade=${encodeURIComponent(t.name)}`}
                  className="card-lift group flex h-full items-start gap-3 rounded-xl border border-black/10 bg-white p-4 hover:border-brand-orange/40"
                >
                  <TradeIcon trade={t.key} />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-brand-black">{t.name}</p>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-brand-ink/50">{t.blurb}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
            <Link
              to="/marketplace"
              className="card-lift flex h-full items-center gap-3 rounded-xl border border-dashed border-black/20 bg-brand-mist/60 p-4 text-brand-ink/60 hover:border-brand-orange/50 hover:text-brand-black"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white"><Plus className="h-5 w-5" /></span>
              <span className="text-[13px] font-semibold">Browse the full marketplace</span>
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-brand-mist py-16 sm:py-20">
        <div className="container-gig">
          <div className="max-w-[640px]">
            <p className="eyebrow text-brand-orange">How GIG works</p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,3.6vw,2.6rem)] font-extrabold leading-[1.05] text-brand-black">
              Two sides. One marketplace built for real work.
            </h2>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <motion.div {...fadeUp} className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-black text-white"><Users className="h-4 w-4" /></span>
                <p className="font-display text-lg font-extrabold">For customers</p>
              </div>
              <ol className="mt-6 space-y-4">
                {CUSTOMER_STEPS.map((s, i) => (
                  <li key={s.title} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-orange/30 bg-orange-50 text-[11px] font-bold text-brand-orange">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-[13.5px] font-semibold text-brand-black">{s.title}</p>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-brand-ink/55">{s.copy}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link to="/post-job" className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-orange">
                Post your first job <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>

            <motion.div {...fadeUp} transition={{ duration: 0.6, delay: 0.08 }} className="relative overflow-hidden rounded-2xl bg-brand-black p-6 text-white sm:p-8">
              <div className="absolute inset-0 grid-lines-dark opacity-60" />
              <div className="relative">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-orange"><TrendingUp className="h-4 w-4" /></span>
                  <p className="font-display text-lg font-extrabold">For workers</p>
                </div>
                <ol className="mt-6 grid gap-4 sm:grid-cols-2">
                  {WORKER_STEPS.map((s, i) => (
                    <li key={s.title} className="flex gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-bold text-brand-orange">
                        {i + 1}
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-white">{s.title}</p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/50">{s.copy}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <Link to="/become-a-worker" className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white">
                  Start working with GIG <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="border-y border-black/10 bg-white py-16 sm:py-20">
        <div className="container-gig grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="relative overflow-hidden rounded-2xl">
            <img src={CREW_IMG} alt="Skilled trades crew on a job site" className="h-[320px] w-full object-cover sm:h-[420px]" />
            <div className="absolute bottom-4 left-4 rounded-lg bg-white/95 px-4 py-3 shadow-lg backdrop-blur">
              <p className="text-[12px] font-semibold text-brand-black">Built for the trades</p>
              <p className="text-[11px] text-brand-ink/55">Real work. Real verification. Real payments.</p>
            </div>
          </div>
          <div>
            <p className="eyebrow text-brand-orange">Why GIG</p>
            <h2 className="mt-3 font-display text-[clamp(1.7rem,3.4vw,2.4rem)] font-extrabold leading-tight text-brand-black">
              Less chasing. More working.
            </h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {[
                { icon: Clock, title: 'Same-day or scheduled', copy: 'Book for today, tomorrow, next week or a month out. Workers set the hours they actually work.' },
                { icon: FileCheck2, title: 'Credentials on file', copy: 'Licenses, certifications and ID documents are reviewed before regulated work is offered.' },
                { icon: CreditCard, title: 'Payments in one place', copy: 'Job amounts, platform commission and worker earnings are recorded on every completed job.' },
                { icon: Star, title: 'Two-sided reviews', copy: 'Customers and workers rate each other after completion, building accountability both ways.' },
                { icon: CalendarCheck, title: 'No double bookings', copy: 'A booking is assigned to exactly one worker. Other applicants are notified when it is taken.' },
                { icon: MapPin, title: 'Local by design', copy: 'Trade categories, licensing rules and service areas are managed state by state across all 50 states.' },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <div key={b.title} className="rounded-xl border border-black/8 bg-brand-mist/50 p-4">
                    <Icon className="h-5 w-5 text-brand-orange" strokeWidth={1.9} />
                    <p className="mt-3 text-[13px] font-semibold text-brand-black">{b.title}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/55">{b.copy}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section className="bg-brand-black py-16 text-white sm:py-20">
        <div className="container-gig">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <div>
              <p className="eyebrow text-brand-orange">Trust & verification</p>
              <h2 className="mt-3 font-display text-[clamp(1.8rem,3.6vw,2.6rem)] font-extrabold leading-[1.05]">
                Verified before the work starts.
              </h2>
              <p className="mt-4 max-w-[380px] text-[13.5px] leading-relaxed text-white/55">
                GIG reviews identity and trade credentials before a worker can offer regulated services.
                Uploading a document does not approve an account — an administrator reviews every submission.
              </p>
              <Link to="/become-a-worker" className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[12.5px] font-semibold text-brand-black">
                Worker requirements <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { title: 'Identity review', copy: 'Government ID submitted and reviewed by the GIG team.' },
                { title: 'Trade licensing', copy: 'License number, classification, issuing authority and expiration recorded.' },
                { title: 'Job-level matching', copy: 'Workers without required credentials cannot accept regulated jobs.' },
                { title: 'Secure file access', copy: 'Private documents are never published on public profiles.' },
              ].map((c, i) => (
                <div key={c.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
                  <span className="font-display text-[11px] font-bold text-brand-orange">0{i + 1}</span>
                  <p className="mt-2 text-[13.5px] font-semibold">{c.title}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-white/50">{c.copy}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-gig grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow text-brand-orange">Questions</p>
            <h2 className="mt-3 font-display text-[clamp(1.7rem,3.4vw,2.3rem)] font-extrabold leading-tight text-brand-black">
              Good to know before you start.
            </h2>
            <p className="mt-4 text-[13px] leading-relaxed text-brand-ink/55">
              Still have a question? Reach the GIG team and we'll point you in the right direction.
            </p>
            <Link to="/contact" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-black hover:text-brand-orange">
              Contact GIG <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={f.q} value={`item-${i}`} className="border-black/10">
                <AccordionTrigger className="py-4 text-left text-[13.5px] font-semibold text-brand-black hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-[12.5px] leading-relaxed text-brand-ink/60">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-black/10 bg-brand-orange">
        <div className="container-gig flex flex-col items-start justify-between gap-6 py-12 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-[clamp(1.6rem,3.4vw,2.3rem)] font-black leading-tight text-white">
              Ready to work today?
            </h2>
            <p className="mt-1.5 text-[13px] text-white/80">Post a job or join as a verified trades professional.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-black px-6 py-3 text-[13px] font-semibold text-white">
              Create an account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/post-job" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-[13px] font-semibold text-brand-black">
              Post a job
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}