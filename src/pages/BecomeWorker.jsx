import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CalendarClock, Wallet, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { money } from '@/lib/gig';

export default function BecomeWorker() {
  const [settings, setSettings] = useState(null);
  const [trades, setTrades] = useState([]);

  useEffect(() => {
    const load = async () => {
      const [s, t] = await Promise.all([
        base44.entities.PlatformSettings.list('-created_date', 1),
        base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }),
      ]);
      setSettings((s.items || [])[0] || null);
      setTrades(t.items || []);
    };
    load();
  }, []);

  const rate = settings?.general_labor_commission_rate ?? 10;
  const example = 300;
  const commission = Math.round(example * (rate / 100) * 100) / 100;

  return (
    <div>
      <section className="relative overflow-hidden border-b border-black/10 bg-brand-black text-white">
        <div className="absolute inset-0 grid-lines-dark opacity-50" />
        <div className="container-gig relative grid gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="eyebrow text-brand-orange">For workers</p>
            <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.6rem)] font-black leading-[0.96] tracking-[-0.04em]">
              Find work. Accept work.<br /><span className="text-brand-orange">Get paid.</span>
            </h1>
            <p className="mt-5 max-w-[500px] text-[14px] leading-relaxed text-white/60">
              GIG gives trades professionals a steady stream of same-day and scheduled jobs, with verification,
              scheduling and payments handled in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register?type=worker" className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white">
                Create a worker account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/how-it-works" className="rounded-full border border-white/20 px-6 py-3 text-[13px] font-semibold text-white">
                How it works
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <p className="eyebrow text-[10px] text-white/40">Example job split</p>
            <div className="mt-4 space-y-3 text-[13px]">
              <div className="flex items-center justify-between"><span className="text-white/60">Customer pays</span><span className="font-semibold">{money(example)}</span></div>
              <div className="flex items-center justify-between"><span className="text-white/60">GIG commission ({rate}%)</span><span className="font-semibold text-brand-orange">-{money(commission)}</span></div>
              <div className="border-t border-white/10 pt-3 flex items-center justify-between"><span className="text-white/60">Worker earnings</span><span className="font-display text-lg font-extrabold">{money(example - commission)}</span></div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-white/40">
              Commission is configured by GIG and recorded on every completed job. The rate shown applies at the time of booking.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-gig">
          <p className="eyebrow text-brand-orange">What you need</p>
          <h2 className="mt-3 font-display text-2xl font-extrabold">Verification keeps the marketplace working.</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: BadgeCheck, title: 'Identity', copy: 'Government-issued ID submitted through the verification center.' },
              { icon: ShieldCheck, title: 'Trade licensing', copy: 'For regulated trades: license number, classification, issuing authority and expiration.' },
              { icon: CalendarClock, title: 'Availability', copy: 'Set the days, hours and maximum daily jobs you can take.' },
              { icon: Wallet, title: 'Payout details', copy: 'GIG sends approved payouts to your bank account after completed work.' },
              { icon: CheckCircle2, title: 'Insurance & certifications', copy: 'Upload trade certifications and insurance documents where applicable.' },
              { icon: BadgeCheck, title: 'Business verification', copy: 'Licensed contracting businesses can record their business details for review.' },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="rounded-xl border border-black/10 bg-brand-mist/50 p-5">
                  <Icon className="h-5 w-5 text-brand-orange" />
                  <p className="mt-3 text-[13px] font-semibold">{c.title}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/55">{c.copy}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-y border-black/10 bg-brand-mist py-14">
        <div className="container-gig">
          <p className="eyebrow text-brand-orange">Open trades</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {trades.map((t) => (
              <span key={t.id} className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-brand-ink/70">
                {t.name}{t.requires_license ? ' · licensed' : ''}
              </span>
            ))}
          </div>
          <div className="mt-8 rounded-2xl bg-brand-orange p-6 text-white sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-xl font-extrabold">Ready to take your first job?</p>
              <p className="mt-1 text-[12.5px] text-white/80">Create your profile, complete verification, start earning.</p>
            </div>
            <Link to="/register?type=worker" className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-black px-6 py-3 text-[13px] font-semibold text-white sm:mt-0">
              Join GIG <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}