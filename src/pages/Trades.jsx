import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import TradeIcon from '@/components/gig/TradeIcon';

export default function Trades() {
  const [trades, setTrades] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [t, a] = await Promise.all([
        base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }),
        base44.entities.ServiceArea.filter({ active: true }, { sort: 'launch_order' }),
      ]);
      setTrades(t.items || []);
      setAreas(a.items || []);
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div>
      <section className="border-b border-black/10 bg-brand-mist">
        <div className="container-gig py-14 sm:py-16">
          <p className="eyebrow text-brand-orange">Browse trades</p>
          <h1 className="mt-3 max-w-[720px] font-display text-[clamp(2rem,4.6vw,3.2rem)] font-black leading-[1] tracking-[-0.04em]">
            Skilled professionals, by trade.
          </h1>
          <p className="mt-4 max-w-[560px] text-[13.5px] leading-relaxed text-brand-ink/60">
            Pick a trade to see verified workers and open jobs in the Phoenix metro. Regulated trades require approved
            Arizona licensing before work can be accepted.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/marketplace" className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white">
              <Search className="h-4 w-4" /> Search the marketplace
            </Link>
            <Link to="/post-job" className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-6 py-3 text-[13px] font-semibold">
              Post a job <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-gig">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-40 animate-pulse rounded-xl bg-brand-mist" />)}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trades.map((t) => (
                <Link
                  key={t.id}
                  to={`/marketplace?trade=${encodeURIComponent(t.name)}`}
                  className="card-lift group rounded-xl border border-black/10 bg-white p-5 hover:border-brand-orange/40"
                >
                  <div className="flex items-start justify-between">
                    <TradeIcon trade={t.name} size="lg" />
                    <ArrowRight className="h-4 w-4 text-brand-ink/20 transition group-hover:text-brand-orange" />
                  </div>
                  <p className="mt-4 text-[15px] font-semibold text-brand-black">{t.name}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/55">{t.description}</p>
                  <p className="mt-3 text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/40">
                    {t.requires_license ? 'Licensed trade' : 'No license required'}
                  </p>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-12 rounded-2xl border border-black/10 bg-brand-mist/60 p-6">
            <p className="flex items-center gap-2 text-[13px] font-semibold"><MapPin className="h-4 w-4 text-brand-orange" /> Service areas</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {areas.map((a) => (
                <span key={a.id} className="rounded-full border border-black/10 bg-white px-3 py-1 text-[12px] font-medium text-brand-ink/65">{a.city}, {a.state}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}