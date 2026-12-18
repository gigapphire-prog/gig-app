import { useCallback, useEffect, useRef, useState } from 'react';
import { Send, Loader2, Sparkles, RotateCcw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import AgentMessage from '@/components/assistant/AgentMessage';

const AGENT_NAME = 'gig_match';

export default function Assistant() {
  const { user } = useAuth();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const isWorker = user?.account_type === 'worker' && user?.role !== 'admin';

  // Every visit starts a clean chat so nobody picks up someone else's questions.
  const startFresh = useCallback(async () => {
    setLoading(true);
    setError('');
    setInput('');
    setSending(false);
    setMessages([]);
    try {
      const convo = await base44.agents.createConversation({
        agent_name: AGENT_NAME,
        metadata: { name: 'GIG Match', description: 'Jobs, workers and goal matching' },
      });
      setConversation(convo);
      setMessages(convo.messages || []);
    } catch (e) {
      setError(e.message || 'Could not start the assistant.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    startFresh();
  }, [user, startFresh]);

  useEffect(() => {
    if (!conversation?.id) return;
    const unsubscribe = base44.agents.subscribeToConversation(conversation.id, (data) => {
      setMessages(data.messages || []);
    });
    return () => unsubscribe();
  }, [conversation?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (sending && last?.role === 'assistant') setSending(false);
  }, [messages, sending]);

  const send = async (text) => {
    const content = String(text ?? input).trim();
    if (!content || !conversation || sending) return;
    setError('');
    setInput('');
    setSending(true);
    try {
      await base44.agents.addMessage(conversation, { role: 'user', content });
    } catch (e) {
      setError(e.message || 'That message did not send.');
      setSending(false);
    }
  };

  const prompts = isWorker
    ? ['Find jobs that fit my trades and state', 'Which job should I claim next?', 'Which of my tasks should I do today for my goals?', 'Where do I update my availability?']
    : ['Find the best worker for my job', 'Who are the top rated workers near me?', 'Which of my tasks should I do today for my goals?', 'Where do I post a job?'];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead
        eyebrow="GIG Match"
        title="Your matching assistant"
        subtitle={isWorker
          ? 'Describe the work you want and it finds the jobs worth claiming, using your trades, service states and rate. Ask it where anything lives in the app and it points you to the right page.'
          : 'Describe the work you need and it ranks verified workers for that trade and location, or matches your tasks to your goals. Ask it where anything lives in the app and it points you to the right page.'}
        actions={
          <button
            type="button"
            onClick={startFresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2.5 text-[12px] font-semibold disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> New chat
          </button>
        }
      />

      <div className="flex h-[62vh] min-h-[380px] flex-col rounded-2xl border border-black/10 bg-brand-mist/40">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-brand-orange" /></div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-orange text-white"><Sparkles className="h-5 w-5" /></span>
              <p className="mt-3 font-display text-[15px] font-extrabold">Ask for a match</p>
              <p className="mt-1 max-w-[320px] text-[12px] leading-relaxed text-brand-ink/50">
                {isWorker
                  ? 'Tell me your trade, the state you work in and the kind of work you want.'
                  : 'Tell me the trade, city and budget, and I will rank verified workers for it.'}
              </p>
            </div>
          ) : (
            messages.map((message, i) => <AgentMessage key={i} message={message} />)
          )}
          {sending && (
            <p className="flex items-center gap-2 text-[11.5px] text-brand-ink/45"><Loader2 className="h-3.5 w-3.5 animate-spin text-brand-orange" /> GIG Match is looking…</p>
          )}
          <div ref={endRef} />
        </div>

        {messages.length === 0 && !loading && (
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {prompts.map((p) => (
              <button key={p} type="button" onClick={() => send(p)} className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-[11.5px] font-medium text-brand-ink/65 transition hover:border-brand-orange hover:text-brand-orange">
                {p}
              </button>
            ))}
          </div>
        )}

        {error && <p className="mx-4 mb-2 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{error}</p>}

        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t border-black/10 bg-white p-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={1}
            placeholder={isWorker ? 'e.g. plumbing work near Phoenix this week' : 'e.g. a licensed electrician in Austin under $120/hr'}
            className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-black/10 px-3 py-2.5 text-[13px] outline-none focus:border-brand-orange"
          />
          <button type="submit" disabled={sending || !input.trim()} className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-brand-orange text-white disabled:opacity-50" aria-label="Send">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}