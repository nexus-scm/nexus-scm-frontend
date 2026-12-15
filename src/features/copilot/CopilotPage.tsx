import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { useApp } from '../../app/AppContext';
import { copilotApi } from '../../api/services';
import type { CopilotRecommendedAction } from '../../types/api';

interface CopilotMessage {
  id: string;
  sender: 'user' | 'copilot';
  text: string;
  actions?: CopilotRecommendedAction[];
}

const PRESETS = [
  'Show blocked or exception orders',
  'Which SKUs are below safety stock?',
  'Summarize carrier NDR exceptions',
  'Check warehouse utilization & pick rates',
];

export const CopilotPage: React.FC = () => {
  const { refreshWorkspaceData, notify, notifyApiError } = useApp();

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [executingKey, setExecutingKey] = useState<string | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'm1',
      sender: 'copilot',
      text: 'Connected to live OMS, IMS, WMS, and TMS state. Ask about order exceptions, low-stock SKUs, NDR shipments, or warehouse throughput to run diagnostics and execute actions.',
    },
  ]);

  const executeAction = async (action: CopilotRecommendedAction, key: string) => {
    setExecutingKey(key);
    try {
      const actionType = action.actionType ?? action.type;
      const targetIds = action.targetIds ?? (action.targetId ? [action.targetId] : undefined);
      const res = await copilotApi.execute({ actionType, targetIds });
      await refreshWorkspaceData();
      const summary = res?.message ?? res?.summary ?? `Executed ${action.label}.`;
      notify('Copilot Action Executed', summary, 'success');
      setMessages((prev) => [
        ...prev,
        {
          id: `exec-${Date.now()}`,
          sender: 'copilot',
          text: summary,
        },
      ]);
    } catch (err) {
      notifyApiError(err, 'Copilot Action Failed');
    } finally {
      setExecutingKey(null);
    }
  };

  const sendQuery = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || sending) return;

    const userMsg: CopilotMessage = { id: `u-${Date.now()}`, sender: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await copilotApi.query(trimmed);
      const replyText = res.reply ?? res.answer ?? res.message ?? res.text ?? 'Completed live supply chain query.';
      const actions: CopilotRecommendedAction[] =
        res.actions && res.actions.length > 0 ? res.actions : res.action ? [res.action] : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          sender: 'copilot',
          text: replyText,
          actions,
        },
      ]);
    } catch (err) {
      notifyApiError(err, 'Copilot Query Failed');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'copilot',
          text: 'Unable to complete the copilot query right now. Please check your permissions or try again.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Nexus Operations Copilot"
        subtitle="Query live OMS, IMS, WMS, and TMS state in plain language and trigger instant operational remediation"
        breadcrumbs={[{ label: 'Intelligence' }, { label: 'Ops Copilot' }]}
      />

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={sending}
            onClick={() => sendQuery(p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium hover:border-brand-primary disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-primary dark:text-dark-primary" /> {p}
          </button>
        ))}
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg flex flex-col h-[480px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-xl rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-brand-primary text-white'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {m.actions.map((act, idx) => {
                      const key = `${m.id}-${act.id ?? idx}`;
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={executingKey === key}
                          onClick={() => executeAction(act, key)}
                          className="px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-50"
                        >
                          {executingKey === key ? 'Executing...' : act.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-lg px-4 py-2.5 text-xs bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant">
                Querying live supply chain telemetry...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuery(input);
          }}
          className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2"
        >
          <input
            value={input}
            disabled={sending}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about blocked orders, low-stock SKUs, carrier NDRs, or warehouse throughput..."
            className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm focus:outline-none focus:border-brand-primary disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-secondary disabled:opacity-40 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" /> {sending ? 'Running...' : 'Run Query'}
          </button>
        </form>
      </div>
    </div>
  );
};
