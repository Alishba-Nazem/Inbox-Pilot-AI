import React from 'react';
import { useEmail } from '../context/EmailContext.js';
import { 
  Inbox, Star, Archive, Clock, Send, BarChart3, Trello, ShieldAlert,
  Briefcase, CircleDollarSign, GraduationCap, CalendarDays, Truck, 
  FileText, Heart, Megaphone, Plane, Settings, Key, Layers,
  AlertTriangle, CheckSquare, Target
} from 'lucide-react';

interface SidebarProps {
  currentTab: 'inbox' | 'tracker' | 'insights' | 'settings';
  setCurrentTab: (tab: 'inbox' | 'tracker' | 'insights' | 'settings') => void;
  openCompose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, openCompose }) => {
  const { activeFilter, setActiveFilter, emails, authStatus, loginOAuth, logoutOAuth } = useEmail();

  const isLiveConnected = authStatus?.authenticated && authStatus?.mode === 'live';
  const isLiveAvailable = !!authStatus?.liveAvailable;

  // Count unread emails in inbox
  const unreadCount = emails.filter(e => !e.isRead && !e.isArchived && !e.isSnoozed && !e.labels.includes('SENT')).length;

  const folders = [
    { id: 'INBOX', label: 'Inbox', icon: Inbox, badge: unreadCount > 0 ? unreadCount : null },
    { id: 'STARRED', label: 'Starred', icon: Star, badge: emails.filter(e => e.isStarred && !e.isArchived).length || null },
    { id: 'SNOOZED', label: 'Snoozed', icon: Clock, badge: emails.filter(e => e.isSnoozed).length || null },
    { id: 'SENT', label: 'Sent', icon: Send, badge: null },
    { id: 'ARCHIVED', label: 'Archive', icon: Archive, badge: null },
  ];

  const smartFilters = [
    { id: 'metric:important', label: 'Important', icon: AlertTriangle, color: 'text-rose-400', count: emails.filter(e => e.isImportant && !e.isArchived).length },
    { id: 'metric:actions', label: 'Action Required', icon: CheckSquare, color: 'text-emerald-400', count: emails.filter(e => e.actionItems?.length > 0 && !e.isArchived).length },
    { id: 'metric:deadlines', label: 'Deadline', icon: Clock, color: 'text-amber-400', count: emails.filter(e => e.deadlines?.detected && !e.isArchived).length },
    { id: 'category:Work', label: 'Work', icon: Briefcase, color: 'text-violet-400', count: emails.filter(e => e.category === 'Work' && !e.isArchived).length },
    { id: 'category:Finance', label: 'Finance', icon: CircleDollarSign, color: 'text-emerald-400', count: emails.filter(e => e.category === 'Finance' && !e.isArchived).length },
    { id: 'category:Personal', label: 'Personal', icon: Heart, color: 'text-pink-400', count: emails.filter(e => e.category === 'Personal' && !e.isArchived).length },
  ];

  const categories = [
    { id: 'category:Work', label: 'Work', icon: Briefcase, color: 'text-violet-400' },
    { id: 'category:Finance', label: 'Finance', icon: CircleDollarSign, color: 'text-emerald-400' },
    { id: 'category:Education', label: 'Education', icon: GraduationCap, color: 'text-blue-400' },
    { id: 'category:Meetings', label: 'Meetings', icon: CalendarDays, color: 'text-amber-400' },
    { id: 'category:Delivery', label: 'Delivery', icon: Truck, color: 'text-orange-400' },
    { id: 'category:Bills', label: 'Bills', icon: FileText, color: 'text-rose-400' },
    { id: 'category:Social', label: 'Social', icon: Heart, color: 'text-pink-400' },
    { id: 'category:Promotions', label: 'Promotions', icon: Megaphone, color: 'text-teal-400' },
    { id: 'category:Security', label: 'Security', icon: ShieldAlert, color: 'text-red-500' },
    { id: 'category:Travel', label: 'Travel', icon: Plane, color: 'text-sky-400' }
  ];

  const handleFilterClick = (filterId: string) => {
    setCurrentTab('inbox');
    setActiveFilter(filterId);
  };

  return (
    <aside className="w-68 bg-[#0e1017] border-r border-[#1e2230] p-4 flex flex-col h-full overflow-y-auto">
      {/* Brand Logo */}
      <div className="flex items-center gap-2 mb-6 px-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-wide bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            InboxPilot
          </h1>
          <span className="text-[10px] text-violet-400 font-medium tracking-widest uppercase">
            AI Co-Pilot
          </span>
        </div>
      </div>

      <div className="px-2 mb-4">
        <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${isLiveConnected ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/20 bg-amber-500/10 text-amber-300'}`}>
          <span className={`w-2 h-2 rounded-full ${isLiveConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
          <span>{isLiveConnected ? 'Connected to Gmail' : 'Demo Mode'}</span>
        </div>
      </div>

      {/* Compose Button */}
      <button 
        onClick={openCompose}
        className="w-full py-3 mb-6 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl font-semibold text-sm shadow-lg shadow-violet-600/10 hover:shadow-violet-600/30 transition-all duration-300 flex items-center justify-center gap-2 glow-btn"
      >
        <span>+</span> Compose Email
      </button>

      {/* Main Pages Switch */}
      <div className="space-y-1 mb-6">
        <div className="text-[10px] font-bold text-slate-500 tracking-wider uppercase px-2 mb-2">
          Views
        </div>
        <button
          onClick={() => { setCurrentTab('inbox'); setActiveFilter('INBOX'); }}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
            currentTab === 'inbox' 
              ? 'bg-[#1b1e2c] text-violet-300 shadow-sm border border-[#2b304c]/30' 
              : 'text-slate-400 hover:bg-[#121520] hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            <Inbox className="w-4 h-4" />
            <span>Inbox Workspace</span>
          </div>
        </button>

        <button
          onClick={() => setCurrentTab('tracker')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
            currentTab === 'tracker' 
              ? 'bg-[#1b1e2c] text-violet-300 shadow-sm border border-[#2b304c]/30' 
              : 'text-slate-400 hover:bg-[#121520] hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            <Trello className="w-4 h-4" />
            <span>Job Tracker</span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-400 font-semibold uppercase">
            Kanban
          </span>
        </button>

        <button
          onClick={() => setCurrentTab('insights')}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
            currentTab === 'insights' 
              ? 'bg-[#1b1e2c] text-violet-300 shadow-sm border border-[#2b304c]/30' 
              : 'text-slate-400 hover:bg-[#121520] hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            <span>Insights Analytics</span>
          </div>
        </button>
      </div>

      {/* Folders */}
      <div className="space-y-1 mb-6">
        <div className="text-[10px] font-bold text-slate-500 tracking-wider uppercase px-2 mb-2">
          Folders
        </div>
        {folders.map(folder => {
          const Icon = folder.icon;
          const isActive = currentTab === 'inbox' && activeFilter === folder.id;
          return (
            <button
              key={folder.id}
              onClick={() => handleFilterClick(folder.id)}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-all duration-150 ${
                isActive 
                  ? 'bg-violet-950/20 text-violet-300 font-medium' 
                  : 'text-slate-400 hover:bg-[#121520] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-slate-400'}`} />
                <span>{folder.label}</span>
              </div>
              {folder.badge !== null && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-600/20 text-violet-400">
                  {folder.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Smart AI Filters */}
      <div className="space-y-1 mb-6">
        <div className="text-[10px] font-bold text-slate-500 tracking-wider uppercase px-2 mb-2 flex items-center gap-1">
          <Target className="w-3 h-3" /> Smart Filters
        </div>
        {smartFilters.map(filter => {
          const Icon = filter.icon;
          const isActive = currentTab === 'inbox' && activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              onClick={() => handleFilterClick(filter.id)}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-all duration-150 ${
                isActive
                  ? 'bg-violet-950/20 text-white font-medium'
                  : 'text-slate-400 hover:bg-[#121520] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-3.5 h-3.5 ${filter.color}`} />
                <span>{filter.label}</span>
              </div>
              {filter.count > 0 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-400">
                  {filter.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Smart Categories */}
      <div className="space-y-1 mb-6 flex-1">
        <div className="text-[10px] font-bold text-slate-500 tracking-wider uppercase px-2 mb-2">
          Smart AI Categories
        </div>
        <div className="max-h-48 overflow-y-auto space-y-0.5 pr-1">
          {categories.map(cat => {
            const Icon = cat.icon;
            const isActive = currentTab === 'inbox' && activeFilter === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleFilterClick(cat.id)}
                className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all duration-150 ${
                  isActive 
                    ? 'bg-violet-950/20 text-white font-medium' 
                    : 'text-slate-400 hover:bg-[#121520] hover:text-white'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${cat.color}`} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Google OAuth & Settings Footer */}
      <div className="pt-4 border-t border-[#1e2230] mt-auto">
        {authStatus && (
          <div className="bg-[#121520] p-3 rounded-xl border border-[#2b304c]/30 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Integration status</span>
              {isLiveConnected ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> Live Mode
                </span>
              ) : (
                <span className="text-amber-500 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Demo
                </span>
              )}
            </div>

            <div className="text-[10px] text-slate-400">
              {isLiveConnected
                ? `Synced with ${authStatus.account?.emailAddress || 'your Google account'}`
                : isLiveAvailable
                  ? 'Demo inbox is active until you connect Gmail'
                  : 'Using simulated mock inbox'}
            </div>

            {authStatus.lastError && (
              <div className="text-[10px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2.5 py-2">
                {authStatus.lastError}
              </div>
            )}

            {isLiveAvailable ? (
              isLiveConnected ? (
              <button
                onClick={logoutOAuth}
                className="w-full text-center py-1.5 border border-[#ef4444]/20 hover:border-[#ef4444]/60 text-[#ef4444] rounded-lg text-xs font-semibold hover:bg-[#ef4444]/5 transition-all"
              >
                Disconnect Gmail
              </button>
              ) : (
              <button
                onClick={loginOAuth}
                className="w-full text-center py-1.5 bg-violet-600/20 hover:bg-violet-600/40 text-violet-300 rounded-lg text-xs font-semibold border border-violet-600/30 transition-all flex items-center justify-center gap-1"
              >
                <Key className="w-3 h-3" /> Connect Live Gmail
              </button>
              )
            ) : (
              <div className="w-full text-center py-1.5 border border-[#2b304c]/30 text-slate-500 rounded-lg text-xs font-semibold bg-[#0f111a]">
                Demo Mode Active
              </div>
            )}
          </div>
        )}

        <button
          onClick={() => setCurrentTab('settings')}
          className={`w-full flex items-center gap-2 px-3 py-2 mt-3 rounded-lg text-xs text-slate-400 hover:text-white transition-all`}
        >
          <Settings className="w-4 h-4 text-slate-500" />
          <span>System Settings</span>
        </button>
      </div>
    </aside>
  );
};
export default Sidebar;
