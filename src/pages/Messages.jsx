import { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import JobChat from '@/components/gig/JobChat';
import EmptyState from '@/components/gig/EmptyState';
import { formatDate } from '@/lib/gig';

export default function Messages() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const page = await base44.entities.Conversation.filter({ members: user.id }, { sort: '-last_message_at', limit: 50 });
      const items = page.items || [];
      setConversations(items);
      setSelected(items[0]?.id || null);
      setLoading(false);
    };
    load();
  }, [user]);

  const active = conversations.find((c) => c.id === selected);

  return (
    <div>
      <PageHead eyebrow="Messages" title="Job conversations" subtitle="Messages are tied to a job and visible to the two participants." />

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="A conversation opens automatically when a worker is assigned to a job. You can message from the job page."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
            <div className="max-h-[520px] overflow-y-auto">
              {conversations.map((c) => {
                const other = user.id === c.customer_id ? c.worker_name : c.customer_name;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelected(c.id)}
                    className={`block w-full border-b border-black/5 px-4 py-3 text-left transition ${selected === c.id ? 'bg-brand-mist/70' : 'hover:bg-brand-mist/40'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[12.5px] font-semibold">{other || 'Job conversation'}</p>
                      <span className="shrink-0 text-[10px] text-brand-ink/35">{c.last_message_at ? formatDate(c.last_message_at) : ''}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[11.5px] text-brand-ink/50">{c.job_title || 'Job'}</p>
                    <p className="mt-1 truncate text-[11px] text-brand-ink/40">{c.last_message || 'No messages yet'}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 rounded-lg border border-black/10 bg-white px-4 py-2.5">
              <p className="text-[12.5px] font-semibold">{active?.job_title || 'Conversation'}</p>
              <p className="text-[11px] text-brand-ink/45">
                With {user.id === active?.customer_id ? active?.worker_name : active?.customer_name}
              </p>
            </div>
            <JobChat conversationId={selected} />
          </div>
        </div>
      )}
    </div>
  );
}