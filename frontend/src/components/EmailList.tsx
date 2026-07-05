import React, { useState } from 'react';
import { useEmail } from '../context/EmailContext.js';
import { Star, Search, CheckCircle, RefreshCw, Clock, Tag, Filter, Sparkles, X } from 'lucide-react';

export const EmailList: React.FC = () => {
  const {
    filteredEmails,
    activeEmail,
    setActiveEmail,
    activeFilter,
    setActiveFilter,
    markAsRead,
    toggleStar,
    archiveEmail,
    loading,
    refreshEmails,
  } = useEmail();

  const [searchTerm, setSearchTerm] = useState('');

  const quickFilters = [
    { id: 'INBOX', label: 'Inbox' },
    { id: 'STARRED', label: 'Starred' },
    { id: 'metric:actions', label: 'Action required' },
    { id: 'metric:deadlines', label: 'Deadlines' },
    { id: 'metric:important', label: 'Important' },
    { id: 'category:Work', label: 'Work' },
    { id: 'category:Finance', label: 'Finance' },
    { id: 'category:Personal', label: 'Personal' },
    { id: 'category:Jobs', label: 'Jobs' },
    { id: 'category:Promotions', label: 'Promotions' },
  ];

  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    if (val.trim()) {
      setActiveFilter(`search:${val}`);
    } else {
      setActiveFilter('INBOX');
    }
  };

  const clearSearch = () => {
    setSearchTerm('');
    setActiveFilter('INBOX');
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getCategoryBadgeStyle = (category: string) => {
    switch (category) {
      case 'Work': return 'bg-violet-50 text-violet-700 border-violet-100';
      case 'Internship': return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'Job': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'Interview': return 'bg-cyan-50 text-cyan-700 border-cyan-100';
      case 'LinkedIn': return 'bg-sky-50 text-sky-700 border-sky-100';
      case 'GitHub': return 'bg-zinc-50 text-zinc-700 border-zinc-200';
      case 'Finance': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Invoice': return 'bg-rose-50 text-rose-700 border-rose-100';
      case 'Security': return 'bg-red-50 text-red-700 border-red-100';
      case 'OTP': return 'bg-orange-50 text-orange-700 border-orange-100';
      case 'Promotion': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Newsletter': return 'bg-teal-50 text-teal-700 border-teal-100';
      case 'Course': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'Event': return 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100';
      case 'Personal': return 'bg-pink-50 text-pink-700 border-pink-100';
      case 'Spam': return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Google': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Shopping': return 'bg-yellow-50 text-yellow-700 border-yellow-100';
      case 'Social': return 'bg-sky-50 text-sky-700 border-sky-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {/* Header Search Section */}
      <div className="border-b border-slate-100 p-4 bg-white">
        <div className="relative w-full">
          <input
            type="text"
            placeholder="Search subject, body, deadlines, action items..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-10 text-sm text-slate-900 placeholder-slate-400 transition-all focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100"
          />
          <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-400" />
          {searchTerm && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>

        {/* Filters Carousel */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="flex shrink-0 items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-slate-400 mr-1">
            <Filter className="h-3 w-3" /> Filters
          </span>
          {quickFilters.map((filter) => {
            const isActive = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700 shadow-sm'
                    : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200 hover:text-slate-800'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* Refresh Header Row */}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-400 font-medium">
          <span>{filteredEmails.length} Email{filteredEmails.length !== 1 && 's'} matching</span>
          <button
            onClick={refreshEmails}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 font-semibold text-slate-600 transition-all hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin text-indigo-500' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Emails List */}
      <div className="flex-1 overflow-y-auto bg-slate-50/30 px-3 py-3">
        {loading && filteredEmails.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <RefreshCw className="h-7 w-7 animate-spin text-indigo-500" />
            <span className="text-xs font-bold uppercase tracking-wider">Loading Inbox...</span>
          </div>
        ) : filteredEmails.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center text-slate-400">
            <CheckCircle className="mb-4 h-12 w-12 text-emerald-500/20" />
            <h3 className="mb-1 font-bold text-slate-800 text-sm">Inbox Zero</h3>
            <p className="text-xs text-slate-500">No emails matched the active filter query.</p>
            {activeFilter !== 'INBOX' && (
              <button
                onClick={clearSearch}
                className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition-colors"
              >
                Reset Search Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredEmails.map((email) => {
              const isActive = activeEmail?.id === email.id;
              const actionBanner = email.actionItems?.[0];

              return (
                <div
                  key={email.id}
                  onClick={() => {
                    setActiveEmail(email);
                    if (!email.isRead) {
                      markAsRead(email.id, true);
                    }
                  }}
                  className={`group relative flex cursor-pointer flex-col rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                    isActive
                      ? 'border-indigo-200 bg-indigo-50/30 ring-1 ring-indigo-50'
                      : 'border-slate-100 bg-white hover:border-slate-200'
                  }`}
                >
                  {/* Left indicator line for Important emails */}
                  {email.isImportant && (
                    <div className="absolute left-0 top-4 h-2/3 w-1.5 rounded-r-full bg-rose-500" />
                  )}

                  {/* Header: Sender Info & Time */}
                  <div className="flex items-center justify-between gap-3 pl-1">
                    <div className="flex min-w-0 items-center gap-2">
                      {!email.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-indigo-600 animate-pulse" />}
                      <span className={`truncate text-xs ${!email.isRead ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                        {email.from.split('<')[0].trim()}
                      </span>
                      {email.isImportant && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 text-[8.5px] font-bold text-rose-600">
                          <Sparkles className="h-2.5 w-2.5" /> VIP
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-[10px] font-semibold text-slate-400">{formatDate(email.date)}</span>
                  </div>

                  {/* Body Content */}
                  <div className="mt-2 pl-1">
                    <h4 className={`text-xs tracking-tight leading-4 ${!email.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                      {email.subject}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {email.summary?.twoLine}
                    </p>
                    {actionBanner && (
                      <div className="mt-2.5 rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-2 text-[10.5px] text-emerald-950 font-medium">
                        <span className="mr-1 font-bold text-emerald-700">Action:</span>
                        {actionBanner}
                      </div>
                    )}
                  </div>

                  {/* Footer Badges & Actions */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-1">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider ${getCategoryBadgeStyle(email.category)}`}>
                      <Tag className="mr-1 h-2.5 w-2.5" /> {email.category}
                    </span>
                    {email.deadlines?.detected && (
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-100 bg-amber-50 px-2 py-0.5 text-[8.5px] font-bold text-amber-700 uppercase tracking-wider">
                        <Clock className="h-2.5 w-2.5" />
                        {email.deadlines.countdown || email.deadlines.detected}
                      </span>
                    )}

                    {/* Quick Action Buttons on Hover */}
                    <div className="ml-auto flex items-center gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStar(email.id);
                        }}
                        className={`rounded-xl p-1.5 hover:bg-slate-100 transition-colors ${email.isStarred ? 'text-amber-500' : 'text-slate-400'}`}
                        title={email.isStarred ? 'Unstar' : 'Star'}
                      >
                        <Star className={`h-3.5 w-3.5 ${email.isStarred ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          archiveEmail(email.id);
                        }}
                        className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                        title="Archive"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="M6 6l1 14h10l1-14" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmailList;
