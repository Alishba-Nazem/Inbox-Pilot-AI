import React, { useState } from 'react';
import { useEmail } from '../context/EmailContext.js';
import { X, Send, Sparkles } from 'lucide-react';

interface ComposeModalProps {
  onClose: () => void;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({ onClose }) => {
  const { sendEmail } = useEmail();
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!to || !subject || !body) return;

    setLoading(true);
    try {
      await sendEmail(to, subject, body);
      alert('Email sent successfully!');
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to send email.');
    } finally {
      setLoading(false);
    }
  };

  const handleAIEnhance = async () => {
    if (!body.trim()) return;
    setLoading(true);
    try {
      // Use the AI chat endpoint to improve writing
      const res = await fetch(`http://localhost:3001/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: [],
          query: `Enhance the following rough draft to be professional, clean, and grammatically perfect. Output ONLY the enhanced draft: "${body}"`
        })
      });
      if (res.ok) {
        const data = await res.json();
        setBody(data.answer);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#10121a] border border-[#2b304c] rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-slide-in">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-4 border-b border-[#1e2230] pb-3">
          <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
            <span>+</span> Compose New Message
          </h3>
          <button 
            onClick={onClose} 
            className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              To
            </label>
            <input
              type="email"
              required
              placeholder="recipient@example.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Subject
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Project Update Specs"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Message Body
              </label>
              
              <button
                type="button"
                onClick={handleAIEnhance}
                disabled={loading || !body.trim()}
                className="text-[10px] text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3" /> Auto-Polish with AI
              </button>
            </div>
            <textarea
              required
              rows={8}
              placeholder="Write your email body here..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2.5 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 leading-relaxed font-sans"
            />
          </div>

          {/* Action Row */}
          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#2b304c]/60 text-slate-400 hover:text-white rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg hover:shadow-violet-600/20 flex items-center gap-1.5 transition-all glow-btn"
            >
              <Send className="w-3.5 h-3.5" /> Send Message
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
export default ComposeModal;
