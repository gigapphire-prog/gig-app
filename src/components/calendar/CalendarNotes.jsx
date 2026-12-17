import { useCallback, useEffect, useState } from 'react';
import { Loader2, NotebookPen, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const today = () => new Date().toISOString().slice(0, 10);

const prettyDate = (value) => {
  if (!value) return '';
  const d = new Date(`${value}T12:00:00`);
  return d.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' });
};

export default function CalendarNotes({ role = 'customer' }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState(today());
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    const page = await base44.entities.CalendarNote.filter({ user_id: user.id }, { sort: '-note_date', limit: 100 });
    setNotes(page.items || []);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const add = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setError('');
    setSaving(true);
    try {
      await base44.entities.CalendarNote.create({
        user_id: user.id,
        user_email: user.email,
        role,
        note_date: date,
        body: body.trim(),
      });
      setBody('');
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not save the note');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    await base44.entities.CalendarNote.delete(id);
    await load();
  };

  return (
    <section className="mt-6 rounded-2xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold text-brand-black">
        <NotebookPen className="h-4 w-4 text-brand-orange" /> Calendar notes
      </p>
      <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/50">
        Jot down anything for a day: gate codes, part numbers, reminders. Only you can see your notes.
      </p>

      <form onSubmit={add} className="mt-4 space-y-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-lg border border-black/15 px-3 py-2.5 text-[13px] text-brand-black outline-none focus:border-brand-orange"
          required
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Add a note for this day"
          className="w-full rounded-lg border border-black/15 px-3 py-2.5 text-[13px] text-brand-black outline-none focus:border-brand-orange"
        />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={saving || !body.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <NotebookPen className="h-3.5 w-3.5" />}
          Save note
        </button>
      </form>

      <div className="mt-4 space-y-2">
        {loading ? (
          <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-brand-orange" /></div>
        ) : notes.length === 0 ? (
          <p className="text-[12px] text-brand-ink/45">No notes yet.</p>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="flex items-start justify-between gap-3 rounded-xl border border-black/10 bg-brand-mist/60 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-orange">{prettyDate(note.note_date)}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-brand-ink/80">{note.body}</p>
              </div>
              <button onClick={() => remove(note.id)} className="shrink-0 rounded-full p-1.5 text-brand-ink/35 hover:bg-black/5 hover:text-red-600" aria-label="Delete note">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}