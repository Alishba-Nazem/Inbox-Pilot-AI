import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useEmail } from '../context/EmailContext.js';
import { MessageSquare, Send, Sparkles, Trash2, Bot, User, Loader2, X } from 'lucide-react';

const SUGGESTED_PROMPTS = [
  'Summarize this email',
  'What should I do?',
  'Is this phishing?',
  'Draft reply',
  'Reply professionally',
  'Reply casually',
  'Extract deadlines',
  'Extract action items'
];

function ChatMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <div className="space-y-2">
      {lines.map((line, li) => {
        if (line === '---') {
          return <hr key={li} className="my-2 border-slate-100" />;
        }

        const isBullet = line.startsWith('• ') || line.startsWith('- ') || line.startsWith('→ ');
        const content = isBullet ? line.replace(/^[•\-→]\s*/, '') : line;
        
        // Match bold and italic markdown tags
        const parts = content.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
        const rendered = parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith('_') && part.endsWith('_')) {
            return <em key={i} className="text-[11px] text-slate-400 italic">{part.slice(1, -1)}</em>;
          }
          return <span key={i}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div key={li} className="flex gap-2 pl-1.5">
              <span className="shrink-0 text-indigo-500 font-bold">•</span>
              <span className="text-slate-600">{rendered}</span>
            </div>
          );
        }

        if (!line.trim()) return <div key={li} className="h-1.5" />;
        return <p key={li} className="text-slate-600 leading-relaxed">{rendered}</p>;
      })}
    </div>
  );
}

interface AIChatProps {
  open: boolean;
  onClose: () => void;
}

export const AIChat: React.FC<AIChatProps> = ({ open, onClose }) => {
  const { chatHistory, chatWithInbox, clearChat, chatLoading, authStatus } = useEmail();
  const [query, setQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = useCallback(async (text?: string) => {
    const q = (text ?? query).trim();
    if (!q || chatLoading) return;
    setQuery('');
    await chatWithInbox(q);
    inputRef.current?.focus();
  }, [query, chatLoading, chatWithInbox]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, chatLoading, open]);

  return (
    <aside
      className={`fixed top-0 right-0 z-50 flex h-screen w-full max-w-[440px] flex-col border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
        open ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
      }`}
      aria-label="AI Chat Assistant"
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 bg-slate-50/50">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 shadow-sm">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 leading-none">InboxPilot Copilot</h3>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              {authStatus?.isDemo ? 'Demo Mode' : `${authStatus?.provider || 'AI'} engine`}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-1.5">
          {chatHistory.length > 0 && (
            <button
              onClick={clearChat}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              title="Clear chat history"
              aria-label="Clear chat history"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            aria-label="Close AI drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto bg-slate-50/30 p-5 space-y-4">
        {chatHistory.length === 0 ? (
          <div className="flex h-full flex-col justify-center py-10">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 shadow-sm">
                <MessageSquare className="h-6 w-6" aria-hidden="true" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">ChatGPT-powered Inbox Copilot</h4>
              <p className="px-6 text-xs text-slate-400 mt-1 leading-relaxed">
                Analyze active emails, extract salaries, companies, or deadlines, and draft replies instantly.
              </p>
            </div>

            <div className="space-y-2.5">
              <span className="px-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Suggested prompts
              </span>
              <div className="grid grid-cols-2 gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    disabled={chatLoading}
                    className="rounded-xl border border-slate-150 bg-white px-3 py-2.5 text-left text-xs font-semibold text-slate-600 transition-all hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-50 shadow-sm"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {chatHistory.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={index}
                  className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-sm text-xs font-bold ${
                      isUser ? 'bg-indigo-600 text-white' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                    }`}
                    aria-hidden="true"
                  >
                    {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                  </div>
                  <div className={`flex max-w-[82%] flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                    <span className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      {isUser ? 'You' : 'Copilot'}
                    </span>
                    <div
                      className={`rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                        isUser
                          ? 'rounded-tr-sm bg-slate-900 text-white'
                          : 'rounded-tl-sm border border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {isUser ? msg.content : <ChatMarkdown text={msg.content} />}
                    </div>
                  </div>
                </div>
              );
            })}

            {chatLoading && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2.5 text-xs text-slate-500 font-semibold">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-500" aria-hidden="true" />
                    <span>Analyzing active email content...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Suggested prompts footer carousel */}
      {chatHistory.length > 0 && !chatLoading && (
        <div className="border-t border-slate-100 bg-white px-4 pt-2.5">
          <div className="flex gap-2 overflow-x-auto pb-2.5 scrollbar-none">
            {SUGGESTED_PROMPTS.slice(0, 5).map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSend(prompt)}
                className="shrink-0 rounded-xl border border-slate-250 bg-slate-50/50 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-indigo-200 hover:text-indigo-600 shadow-xs"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Input form */}
      <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Ask anything about the active email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={chatLoading}
            aria-label="Chat message input"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-900 placeholder-slate-400 transition-all focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100/60 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={chatLoading || !query.trim()}
            aria-label="Send message"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white transition-all hover:bg-slate-800 disabled:opacity-40 shadow-md"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </aside>
  );
};

export default AIChat;
