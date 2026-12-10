import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { useApp } from '../../app/AppContext';

interface CopilotMessage {
  id: string;
  sender: 'user' | 'copilot';
  text: string;
  actionLabel?: string;
}

const PRESETS = [
  'Show delayed orders in US-East',
  'Which SKUs are below safety stock in Newark FC-02?',
  'Summarize carrier NDR exceptions this week',
];

export const CopilotPage: React.FC = () => {
  const { notify } = useApp();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'm1',
      sender: 'copilot',
      text: 'Hello! I am Nexus AI Copilot (UI Demo Mode). Ask me about delayed orders, inventory imbalances, or carrier exceptions.',
    },
  ]);

  const sendQuery = (prompt: string) => {
    if (!prompt.trim()) return;
    const userMsg: CopilotMessage = { id: `u-${Date.now()}`, sender: 'user', text: prompt };
    const replyMsg: CopilotMessage = {
      id: `c-${Date.now() + 1}`,
      sender: 'copilot',
      text: `Simulated analysis for "${prompt}": Found 14 priority orders at Newark FC-02 and 12 units of NX-MED-900 available for transfer from Chicago Hub-01.`,
      actionLabel: 'Stage Rebalance Transfer (UI Demo)',
    };
    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setInput('');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Nexus AI Copilot — Natural Language Ops"
        subtitle="Root-cause diagnostics, conversational supply chain queries, and recommended actions (Simulated UI)"
        breadcrumbs={[{ label: 'Intelligence' }, { label: 'AI Copilot' }]}
      />

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendQuery(p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-xs font-medium"
          >
            <Sparkles className="w-3 h-3" /> {p}
          </button>
        ))}
      </div>

      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-lg flex flex-col h-[460px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-xl rounded-lg px-4 py-3 text-sm ${
                  m.sender === 'user'
                    ? 'bg-brand-primary text-white'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <p>{m.text}</p>
                {m.actionLabel && (
                  <button
                    type="button"
                    onClick={() => notify('Action Staged (UI Demo)', 'Rebalance transfer draft TRF-4092 queued for approval.', 'success', true)}
                    className="mt-2.5 px-3 py-1.5 rounded bg-brand-primary text-white text-xs font-medium"
                  >
                    {m.actionLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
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
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Nexus AI Copilot about orders, inventory, or SLAs..."
            className="flex-1 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 text-sm focus:outline-none focus:border-brand-primary"
          />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-primary text-white text-xs font-medium">
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
};
