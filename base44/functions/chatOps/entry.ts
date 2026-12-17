// Job conversation messages.
// The sender identity is always taken from the signed-in session, and the caller
// must be a member of the conversation, so a message can never be forged into
// another user's inbox.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_BODY = 4000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'send');
    const conversationId = String(body.conversation_id || '');
    if (!conversationId) return Response.json({ error: 'Conversation is required' }, { status: 400 });

    const conversation = await base44.asServiceRole.entities.Conversation.get(conversationId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!conversation) return Response.json({ error: 'Conversation not found' }, { status: 404 });

    const members = conversation.members || [];
    if (!members.includes(user.id) && user.role !== 'admin') {
      return Response.json({ error: 'You are not part of this conversation' }, { status: 403 });
    }

    if (action === 'mark_read') {
      await base44.asServiceRole.entities.Message.updateMany(
        { conversation_id: conversationId, recipient_id: user.id, read: false },
        { $set: { read: true } },
      );
      return Response.json({ ok: true });
    }

    const text = String(body.body || '').trim().slice(0, MAX_BODY);
    if (!text) return Response.json({ error: 'Write a message first' }, { status: 400 });

    const recipient = members.find((member) => member !== user.id) || '';
    const created = await base44.asServiceRole.entities.Message.create({
      conversation_id: conversation.id,
      job_id: conversation.job_id || '',
      sender_id: user.id,
      sender_name: user.full_name || user.email,
      recipient_id: recipient,
      body: text,
      read: false,
    });

    await base44.asServiceRole.entities.Conversation.update(conversation.id, {
      last_message: text.slice(0, 120),
      last_message_at: new Date().toISOString(),
    }).catch((err) => console.error('chatOps: conversation touch failed', err?.message));

    return Response.json({ ok: true, message: created });
  } catch (error) {
    console.error('chatOps failed:', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}