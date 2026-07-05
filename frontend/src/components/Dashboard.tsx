import React, { useState } from 'react';
import { EmailList } from './EmailList';
import { EmailDetail } from './EmailDetail';
import { AIChat } from './AIChat';
import { NotificationBanner } from './NotificationBanner';
import { Sparkles, Mail, CircleAlert, ArrowRight } from 'lucide-react';
import { useEmail } from '../context/EmailContext';

export const Dashboard: React.FC = () => {
  const { authStatus, loginOAuth, setActiveFilter } = useEmail();
  const [chatOpen, setChatOpen] = useState(false);

  const showOnboarding = !authStatus?.authenticated || authStatus.mode !== 'live';

  const openImportant = () => setActiveFilter('metric:important');
  const openActionRequired = () => setActiveFilter('metric:actions');
  const openDeadlines = () => setActiveFilter('metric:deadlines');

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(79,70,229,0.06),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.06),_transparent_35%),linear-gradient(to_bottom,#f8fafc,#f1f5f9)] text-slate-800 font-sans">
      <main className="relative flex min-w-0 flex-1 flex-col">
        {/* Header Navigation */}
        <header className="sticky top-0 z-35 border-b border-slate-200/50 bg-white/70 backdrop-blur-xl shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
          <div className="flex h-16 items-center justify-between gap-4 px-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-md shadow-indigo-600/10">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold tracking-tight text-slate-900 leading-none">InboxPilot</h1>
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">
                  AI Co-Pilot Workspace
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Demo / Live Status Tag */}
              <div className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${!showOnboarding ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${!showOnboarding ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                <span>{!showOnboarding ? 'Live Gmail Mode' : 'Demo Mode'}</span>
              </div>

              {/* Chat Toggle Button */}
              <button
                onClick={() => setChatOpen((current) => !current)}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 text-xs font-bold text-indigo-600 shadow-sm transition-all hover:bg-indigo-50 hover:text-indigo-700 hover:shadow-indigo-100"
              >
                <Sparkles className="h-4 w-4 text-indigo-500" />
                <span>InboxPilot AI</span>
              </button>

              {showOnboarding && (
                <button
                  type="button"
                  onClick={loginOAuth}
                  className="hidden sm:inline-flex h-9 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white shadow-md shadow-slate-950/10 transition-all hover:bg-slate-800"
                >
                  Connect Gmail <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Demo Mode Alert Banner */}
        {showOnboarding && (
          <div className="border-b border-amber-200/60 bg-amber-50/70 px-6 py-2.5 backdrop-blur-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-amber-800">
                <CircleAlert className="h-4 w-4 text-amber-600 shrink-0" />
                <span className="font-semibold">Simulated demo mode active. Connect your real Google account to sync live emails.</span>
              </div>
              <button
                type="button"
                onClick={loginOAuth}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 text-[11px] font-bold text-amber-800 transition-all hover:bg-amber-50"
              >
                Connect Gmail <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Top Metric Notification Cards */}
        <div className="px-6 pt-5">
          <NotificationBanner
            onActionRequired={openActionRequired}
            onDeadlines={openDeadlines}
            onImportant={openImportant}
          />
        </div>

        {/* Workspace Two-Column Content Grid */}
        <div className="flex-1 min-h-0 px-6 pb-6 pt-5">
          <div className="grid h-full min-h-0 grid-cols-1 gap-5 lg:grid-cols-[400px_1fr]">
            {/* Left Column: Email List Card */}
            <section className="flex flex-col min-h-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
              <EmailList />
            </section>
            
            {/* Right Column: Email Detail Card */}
            <section className="flex flex-col min-h-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
              <EmailDetail />
            </section>
          </div>
        </div>
      </main>

      {/* Slide-in Copilot Sidebar */}
      <AIChat open={chatOpen} onClose={() => setChatOpen(false)} />

      {/* Floating Sparkles Copilot Trigger (shown when sidebar is closed) */}
      <button
        type="button"
        onClick={() => setChatOpen(true)}
        className={`fixed bottom-6 right-6 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-blue-500 text-white shadow-[0_12px_32px_rgba(79,70,229,0.35)] transition-all hover:scale-105 hover:shadow-[0_16px_36px_rgba(79,70,229,0.5)] focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 ${chatOpen ? 'scale-0 opacity-0 pointer-events-none' : 'scale-100 opacity-100'}`}
        aria-label="Open InboxPilot AI"
      >
        <Sparkles className="h-6 w-6" />
      </button>

      {/* Backdrop overlay when sidebar is open on small screens */}
      {chatOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 cursor-default bg-black/10 backdrop-blur-xs transition-opacity lg:hidden"
          aria-hidden="true"
          onClick={() => setChatOpen(false)}
        />
      )}
    </div>
  );
};

export default Dashboard;
