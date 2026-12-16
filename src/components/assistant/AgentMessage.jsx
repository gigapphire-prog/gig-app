import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ChevronDown, ChevronRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

function parse(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch (e) { return value; }
}

function ToolCall({ toolCall }) {
  const [open, setOpen] = useState(false);
  const status = String(toolCall.status || '').toLowerCase();
  const results = parse(toolCall.results, null);
  const failed = ['failed', 'error'].includes(status)
    || (typeof results === 'string' && /error|failed/i.test(results))
    || (results && typeof results === 'object' && results.success === false);
  const running = ['pending', 'running', 'in_progress'].includes(status);
  const projection = toolCall.display_projection || {};
  const name = String(toolCall.name || 'tool').replace(/_/g, ' ');

  if (projection.hide_details && projection.details_redacted) {
    const label = running
      ? (projection.active_label || 'Working...')
      : failed ? (projection.error_label || 'Failed') : (projection.label || 'Done');
    return (
      <p className={`mt-2 inline-flex items-center gap-1.5 text-[11.5px] ${failed ? 'text-red-600' : 'text-brand-ink/50'}`}>
        {running ? <Loader2 className="h-3 w-3 animate-spin" /> : failed ? <AlertCircle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
        {label}
      </p>
    );
  }

  return (
    <div className="mt-2 rounded-lg border border-black/10 bg-white/60 px-2.5 py-1.5">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-1.5 text-left text-[11.5px] font-medium text-brand-ink/60">
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {running ? <Loader2 className="h-3 w-3 animate-spin text-brand-orange" /> : failed ? <AlertCircle className="h-3 w-3 text-red-500" /> : <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
        <span className="capitalize">{name}</span>
        <span className="text-brand-ink/35">{running ? 'running' : failed ? 'failed' : 'done'}</span>
      </button>
      {open && (
        <div className="mt-1.5 space-y-1.5">
          {toolCall.arguments_string && (
            <pre className="max-h-40 overflow-auto rounded bg-brand-mist/70 p-2 text-[10.5px] leading-relaxed text-brand-ink/60">{JSON.stringify(parse(toolCall.arguments_string, toolCall.arguments_string), null, 2)}</pre>
          )}
          {results !== null && (
            <pre className="max-h-52 overflow-auto rounded bg-brand-mist/70 p-2 text-[10.5px] leading-relaxed text-brand-ink/60">{typeof results === 'string' ? results : JSON.stringify(results, null, 2)}</pre>
          )}
        </div>
      )}
    </div>
  );
}

export default function AgentMessage({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${isUser ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/80'}`}>
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="space-y-1.5">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="leading-relaxed">{children}</p>,
                a: ({ href, children }) => <a href={href} className="font-semibold text-brand-orange underline">{children}</a>,
                ul: ({ children }) => <ul className="ml-4 list-disc space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="ml-4 list-decimal space-y-1">{children}</ol>,
                strong: ({ children }) => <strong className="font-semibold text-brand-black">{children}</strong>,
              }}
            >
              {message.content || ''}
            </ReactMarkdown>
          </div>
        )}
        {(message.tool_calls || []).map((toolCall, i) => <ToolCall key={i} toolCall={toolCall} />)}
      </div>
    </div>
  );
}