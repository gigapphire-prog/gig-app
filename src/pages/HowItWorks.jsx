import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, FileCheck2, CreditCard, MapPin, CheckCircle2 } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const CUSTOMER = [
  ['Post a job', 'Describe the work, set a budget and choose today, tomorrow, a future date, one week or one month ahead.'],
  ['Find a qualified professional', 'Browse verified workers by trade, location, rate and rating — or let qualified workers apply to your job.'],
  ['Confirm your booking', 'Book a worker directly or select from applicants. The booking is assigned to exactly one worker.'],
  ['Get the work completed', 'Track the job from on the way to in progress, review completion photos and approve the finished work.'],
];

const WORKER = [
  ['Create your profile', 'Add your trades, skills, experience, service radius and rates.'],
  ['Complete verification', 'Submit identification and any required trade licensing. A GIG administrator reviews every submission.'],
  ['Find available jobs', 'Filter same-day work and advance bookings by trade, location, distance and pay.'],
  ['Accept work', 'Claim an open job or submit an application with your quote.'],
  ['Complete the job', 'Mark yourself on the way, start the work, upload completion photos and request approval.'],
  ['Get paid through the platform', 'Earnings, commission and payouts are recorded on every completed job.'],
];

const FAQS = [
  ['Who can work on GIG?', 'Independent trades professionals, licensed contracting businesses and general labor providers can apply. Regulated trades require approved state licensing before those jobs can be accepted.'],
  ['Which states does GIG operate in?', 'GIG supports all 50 states and every state has its own compliance profile. Bookings open state by state and trade by trade once GIG completes its licensing, insurance and consumer protection review, so some states are still pending.'],
  ['How is the commission calculated?', 'GIG records a commission percentage on each completed job. The rate is set by the platform and shown in the job total before booking.'],
  ['What happens if there is a problem on a job?', 'Either party can open a dispute from the job page. The job is flagged, payment status is held as disputed, and a GIG administrator reviews the case.'],
  ['Can I book the same worker again?', 'Yes. Worker profiles show availability and pricing, and you can start a new booking from their profile at any time.'],
];

export default function HowItWorks() {
  return (
    <div>
      <section className="border-b border-black/10 bg-brand-black text-white">
        <div className="container-gig py-16 sm:py-20">
          <p className="eyebrow text-brand-orange">About GIG</p>
          <h1 className="mt-4 max-w-[760px] font-display text-[clamp(2.2rem,5vw,3.6rem)] font-black leading-[0.98] tracking-[-0.04em]">
            A working marketplace for the people who build.
          </h1>
          <p className="mt-5 max-w-[560px] text-[14px] leading-relaxed text-white/60">
            GIG connects skilled professionals with the customers and businesses that need them — with verification,
            scheduling, communication and payments in one place. Work today. Get paid today.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/post-job" className="rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white">Post a job</Link>
            <Link to="/become-a-worker" className="rounded-full border border-white/20 px-6 py-3 text-[13px] font-semibold text-white">Work with GIG</Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-gig grid gap-10 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/10 p-6 sm:p-8">
            <p className="eyebrow text-brand-orange">For customers</p>
            <h2 className="mt-3 font-display text-2xl font-extrabold">Four steps to finished work.</h2>
            <div className="mt-6 space-y-5">
              {CUSTOMER.map(([title, copy], i) => (
                <div key={title} className="flex gap-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-orange text-[11px] font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="text-[13.5px] font-semibold">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-brand-ink/55">{copy}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/register" className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-orange">
              Create a customer account <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="rounded-2xl bg-brand-mist p-6 sm:p-8">
            <p className="eyebrow text-brand-orange">For workers</p>
            <h2 className="mt-3 font-display text-2xl font-extrabold">Six steps from profile to payout.</h2>
            <div className="mt-6 space-y-4">
              {WORKER.map(([title, copy], i) => (
                <div key={title} className="flex gap-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-orange/40 bg-white text-[11px] font-bold text-brand-orange">{i + 1}</span>
                  <div>
                    <p className="text-[13.5px] font-semibold">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-brand-ink/55">{copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-black/10 bg-brand-mist py-16">
        <div className="container-gig grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: 'Role-based access', copy: 'Customers, workers and administrators each get a separate workspace with server-enforced permissions.' },
            { icon: FileCheck2, title: 'Trade-aware verification', copy: 'Regulated trades require approved credentials before a worker can accept that work.' },
            { icon: CreditCard, title: 'Recorded payments', copy: 'Every job total, commission and worker earning is stored against the job record.' },
            { icon: MapPin, title: 'Local operations', copy: 'Service areas, licensing rules and trade categories are managed state by state across the United States.' },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="rounded-xl border border-black/10 bg-white p-5">
                <Icon className="h-5 w-5 text-brand-orange" />
                <p className="mt-3 text-[13px] font-semibold">{b.title}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/55">{b.copy}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-gig grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow text-brand-orange">FAQ</p>
            <h2 className="mt-3 font-display text-2xl font-extrabold">How GIG handles the details.</h2>
            <div className="mt-5 space-y-2.5 text-[12.5px] text-brand-ink/55">
              {['Same-day and advance booking', 'Worker verification and credentials', 'Commission and payout records', 'Disputes reviewed by administrators'].map((t) => (
                <p key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-orange" /> {t}</p>
              ))}
            </div>
          </div>
          <Accordion type="single" collapsible>
            {FAQS.map(([q, a], i) => (
              <AccordionItem key={q} value={`faq-${i}`} className="border-black/10">
                <AccordionTrigger className="py-4 text-left text-[13.5px] font-semibold hover:no-underline">{q}</AccordionTrigger>
                <AccordionContent className="pb-4 text-[12.5px] leading-relaxed text-brand-ink/60">{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </div>
  );
}