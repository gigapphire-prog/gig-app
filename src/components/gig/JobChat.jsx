import { useEffect, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatDate } from '@/lib/gig';

export default function JobChat({ jobId, conversationId, className = '' }) {
  const { user } = useAuth();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      let conv = null;
      if (conversationId) {
        conv = await base44.entities.Conversation.get(conversationId).catch(() => null);
      } else if (jobId) {
        const page = await base44.entities.Conversation.filter({ job_id: jobId });
        conv = (page.items || [])[0] || null;
      }
      if (!active) return;
      setConversation(conv);
      if (!conv) { setMessages([]); return; }
      const list = await base44.entities.Message.filter({ conversation_id: conv.id }, { sort: 'created_date', limit: 100 });
      if (!active) return;
      setMessages(list.items || []);
      const unread = (list.items || []).filter((m) => m.recipient_id === user?.id && !m.read);
      await Promise.all(unread.map((m) => base44.entities.Message.update(m.id, { read: true }).catch(() => {})));
    };
    load();
    return () => { active = false; };
  }, [jobId, conversationId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const send = async () => {
    if (!text.trim() || !conversation || !user) return;
    setSending(true);
    const recipient = conversation.members?.find((m) => m !== user.id);
    const body = text.trim();
    setText('');
    const created = await base44.entities.Message.create({
      conversation_id: conversation.id,
      job_id: conversation.job_id,
      sender_id: user.id,
      sender_name: user.full_name || user.email,
      recipient_id: recipient || '',
      body,
      read: false,
    });
    await base44.entities.Conversation.update(conversation.id, {
      last_message: body.slice(0, 120),
      last_message_at: new Date().toISOString(),
    }).catch(() => {});
    setMessages((prev) => [...prev, created]);
    setSending(false);
  };

  if (!conversation) {
    return (
      <div className={`rounded-xl border border-dashed border-black/15 bg-white p-6 text-center ${className}`}>
        <MessageSquare className="mx-auto h-5 w-5 text-brand-ink/30" />
        <p className="mt-2 text-[12.5px] font-medium text-brand-ink/60">Messaging opens when a worker is assigned to this job.</p>
      </div>
    );
  }

  return (
    <div className={`flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white ${className}`}>
      <div className="flex-1 space-y-2.5 overflow-y-auto p-4" style={{ maxHeight: 340 }}>
        {messages.length === 0 && <p className="py-8 text-center text-[12px] text-brand-ink/40">No messages yet. Say hello.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed ${mine ? 'bg-brand-black text-white' : 'bg-brand-mist text-brand-ink'}`}>
                <p>{m.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? 'text-white/40' : 'text-brand-ink/35'}`}>{formatDate(m.created_date, true)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <div className="flex items-center gap-2 border-t border-black/10 p-2.5">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          placeholder="Write a message..."
          className="h-10 flex-1 rounded-lg border border-black/10 bg-brand-mist/60 px-3 text-[12.5px] outline-none focus:border-brand-orange"
        />
        <button
          onClick={send}
          disabled={sending || !text.trim()}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-orange text-white disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}