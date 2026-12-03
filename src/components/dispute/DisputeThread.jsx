import { useEffect, useState } from 'react';
import { Loader2, Send, Paperclip, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PrivateFiles from '@/components/gig/PrivateFiles';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

// Shared case conversation: the customer, the worker and GIG support all see these messages.
export default function DisputeThread({ disputeId, isAdmin = false, closed = false, onPosted }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const res = await base44.functions.invoke('disputeOps', { action: 'messages', dispute_id: disputeId });
    setMessages(arr(res.data?.messages));
    setLoading(false);
  };

  useEffect(() => { if (disputeId) load(); }, [disputeId]);

  const upload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = [];
      for (const file of files) {
        const res = await base44.integrations.Core.UploadPrivateFile({ file });
        if (res?.file_uri) uploaded.push(res.file_uri);
      }
      setAttachments((a) => [...a, ...uploaded]);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const send = async () => {
    if (!text.trim() && attachments.length === 0) return;
    setSending(true);
    setError('');
    try {
      const res = await base44.functions.invoke('disputeOps', { action: 'message', dispute_id: disputeId, body: text, attachments });
      if (res.data?.error) throw new Error(res.data.error);
      setText('');
      setAttachments([]);
      await load();
      onPosted?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-[14px] font-extrabold">Case conversation</p>
        <span className="text-[10px] text-brand-ink/40">Visible to both parties and GIG</span>
      </div>

      {loading ? (
        <div className="mt-3 h-16 animate-pulse rounded-lg bg-brand-mist/60" />
      ) : (
        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
          {messages.length === 0 && <p className="text-[11.5px] text-brand-ink/45">No messages yet. Add evidence or ask a question here.</p>}
          {messages.map((m) => (
            <div key={m.id} className={`rounded-lg border p-2.5 ${m.author_role === 'admin' ? 'border-brand-orange/30 bg-brand-orange/5' : 'border-black/10'}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11.5px] font-semibold">{m.author_name}{m.author_role === 'admin' ? ' · GIG support' : ''}</p>
                <span className="text-[10px] text-brand-ink/35">{formatDate(m.created_date, true)}</span>
              </div>
              {m.body && <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-brand-ink/65">{m.body}</p>}
              {Array.isArray(m.attachments) && m.attachments.length > 0 && (
                <div className="mt-1.5"><PrivateFiles uris={m.attachments} label="Evidence" /></div>
              )}
            </div>
          ))}
        </div>
      )}

      {closed && !isAdmin ? (
        <p className="mt-3 rounded-lg bg-brand-mist/60 px-3 py-2 text-[11px] text-brand-ink/50">This dispute is closed. Contact GIG support if you need it reopened.</p>
      ) : (
        <div className="mt-3 border-t border-black/5 pt-3">
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isAdmin ? 'Message both parties about this case' : 'Add a reply or explain what happened'}
            className="w-full rounded-lg border border-black/10 px-3 py-2 text-[12px] outline-none focus:border-brand-orange"
          />
          {attachments.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {attachments.map((uri, i) => (
                <span key={uri} className="inline-flex items-center gap-1 rounded-full bg-brand-mist px-2 py-1 text-[10px] text-brand-ink/60">
                  File {i + 1}
                  <button onClick={() => setAttachments((a) => a.filter((x) => x !== uri))} className="text-red-500"><X className="h-2.5 w-2.5" /></button>
                </span>
              ))}
            </div>
          )}
          {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
          <div className="mt-2 flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-brand-ink/55">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
              {uploading ? 'Uploading...' : 'Attach evidence'}
              <input type="file" multiple accept="image/*,.pdf" onChange={upload} className="hidden" disabled={uploading} />
            </label>
            <button onClick={send} disabled={sending || (!text.trim() && attachments.length === 0)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-40">
              {sending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />} Send
            </button>
          </div>
          <p className="mt-1 text-[10px] text-brand-ink/40">Evidence is stored privately and is only visible to the people on this case.</p>
        </div>
      )}
    </div>
  );
}