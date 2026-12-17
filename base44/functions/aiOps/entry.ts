// Narrow AI and notification operations.
// Prompts and data are built on the server, so the browser can never pass an
// arbitrary prompt through the app's integration credits.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'HUF'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'advice') {
      const message = String(body.message || '').trim().slice(0, 500);
      if (!message) return Response.json({ error: 'Ask a question first' }, { status: 400 });
      const reply = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are a motivational productivity assistant. Give helpful, encouraging and actionable advice in two or three short paragraphs.\n\nUser message: ${message}`,
      });
      return Response.json({ reply });
    }

    if (action === 'market') {
      const snapshot = await base44.asServiceRole.integrations.Core.InvokeLLM({
        model: 'gemini_3_flash',
        add_context_from_internet: true,
        prompt: `Get the current market price for Tesla stock (TSLA), Bitcoin (BTC) and gold per ounce. For each, return the current price, the 24 hour change percent, and whether it looks like a buying opportunity with a one sentence reason. Today is ${new Date().toISOString().slice(0, 10)}.`,
        response_json_schema: {
          type: 'object',
          properties: {
            tesla: { type: 'object', properties: { price: { type: 'number' }, change_24h: { type: 'number' }, buying_opportunity: { type: 'boolean' }, reason: { type: 'string' } } },
            bitcoin: { type: 'object', properties: { price: { type: 'number' }, change_24h: { type: 'number' }, buying_opportunity: { type: 'boolean' }, reason: { type: 'string' } } },
            gold: { type: 'object', properties: { price: { type: 'number' }, change_24h: { type: 'number' }, buying_opportunity: { type: 'boolean' }, reason: { type: 'string' } } },
          },
        },
      });
      return Response.json({ snapshot });
    }

    if (action === 'suggestions') {
      const [goals, tasks, bets] = await Promise.all([
        base44.asServiceRole.entities.Goal.filter({ created_by_id: user.id }),
        base44.asServiceRole.entities.Task.filter({ created_by_id: user.id }),
        base44.asServiceRole.entities.Bet.filter({ created_by_id: user.id }),
      ]);
      const goalRows = arr(goals).slice(0, 5);
      const taskRows = arr(tasks);
      const betRows = arr(bets).slice(0, 10);
      const today = new Date().toISOString().slice(0, 10);
      const pendingTasks = taskRows.filter((task) => !task.completed && String(task.date || '').slice(0, 10) === today).length;
      const wins = betRows.filter((bet) => bet.result === 'win').length;
      const losses = betRows.filter((bet) => bet.result === 'loss').length;

      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `You are a personal productivity coach. Give three or four concise, actionable suggestions.\n\nGoals: ${goalRows.map((goal) => `${goal.title} (${goal.progress || 0}% complete, ${goal.priority || 'normal'} priority)`).join('; ') || 'none'}\nPending tasks today: ${pendingTasks}\nRecent record: ${betRows.length} entries, ${wins} wins, ${losses} losses\n\nReturn suggestions across goal management, task planning, risk management and productivity. Keep each to one or two sentences.`,
        response_json_schema: {
          type: 'object',
          properties: {
            suggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  text: { type: 'string' },
                  icon: { type: 'string', enum: ['target', 'zap', 'trophy', 'sparkles'] },
                },
              },
            },
          },
        },
      });
      return Response.json({ suggestions: result });
    }

    if (action === 'currency_rate') {
      const from = String(body.from || '').toUpperCase();
      if (!CURRENCIES.includes(from)) return Response.json({ error: 'Unsupported currency' }, { status: 400 });
      const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
        model: 'gemini_3_flash',
        add_context_from_internet: true,
        prompt: `Return the current exchange rate from ${from} to HUF as a single number.`,
        response_json_schema: { type: 'object', properties: { rate: { type: 'number' } } },
      });
      return Response.json({ rate: Number(result?.rate) || 1 });
    }

    if (action === 'notification_email') {
      const notificationId = String(body.notification_id || '');
      if (!notificationId) return Response.json({ error: 'Notification is required' }, { status: 400 });
      const notification = await base44.asServiceRole.entities.Notification.get(notificationId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!notification) return Response.json({ error: 'Notification not found' }, { status: 404 });
      const owns = notification.user_id === user.id || notification.created_by_id === user.id;
      if (!owns && user.role !== 'admin') {
        return Response.json({ error: 'Not your notification' }, { status: 403 });
      }
      const appUrl = req.headers.get('x-base44-app-url') || '';
      const link = notification.link ? `${appUrl}${notification.link}` : appUrl;
      await base44.asServiceRole.integrations.Core.SendEmail({
        to: user.email,
        subject: notification.title || 'GIG notification',
        body: `${notification.body || ''}\n\n${link ? `Open in GIG: ${link}` : ''}`,
        category: 'transactional',
      });
      await base44.asServiceRole.entities.Notification.update(notification.id, { read: notification.read }).catch(() => {});
      return Response.json({ ok: true });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('aiOps failed:', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}