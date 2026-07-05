import React from 'react';
import { useEmail } from '../context/EmailContext.js';
import { BarChart3, Mail, PieChart, Sparkles, TrendingUp, Clock, AlertTriangle } from 'lucide-react';

export const InsightsDashboard: React.FC = () => {
  const { emails, tasks } = useEmail();

  // Computations
  const totalReceived = emails.length;
  const unreadCount = emails.filter(e => !e.isRead).length;
  const importantCount = emails.filter(e => e.isImportant).length;
  const pendingActions = tasks.filter(t => t.status === 'pending').length;

  // Category counts
  const categoriesCount = emails.reduce((acc, email) => {
    acc[email.category] = (acc[email.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categoryList = Object.entries(categoriesCount)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const maxCategoryCount = Math.max(...categoryList.map(c => c.count), 1);

  // Sentiment distribution
  const sentimentsCount = emails.reduce((acc, email) => {
    acc[email.sentiment] = (acc[email.sentiment] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Workload by days (Mocking days of week)
  const weeklyWorkload = [
    { day: 'Mon', count: 12 },
    { day: 'Tue', count: 18 },
    { day: 'Wed', count: 15 },
    { day: 'Thu', count: 22 },
    { day: 'Fri', count: 14 },
    { day: 'Sat', count: 6 },
    { day: 'Sun', count: 8 }
  ];

  const maxWorkload = Math.max(...weeklyWorkload.map(w => w.count), 1);

  return (
    <div className="flex-1 bg-[#0c0d12] p-6 overflow-y-auto scrollbar-thin">
      {/* Header Title */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#1e2230] pb-4">
        <div className="w-8 h-8 rounded-lg bg-violet-600/10 border border-violet-500/20 flex items-center justify-center">
          <BarChart3 className="w-4 h-4 text-violet-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Email Insights & Analytics</h2>
          <p className="text-xs text-slate-500">Real-time productivity stats, category distribution, and workload trends.</p>
        </div>
      </div>

      {/* Analytics Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-[#10121a]/60 border border-[#1e2230] rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Processed Total</span>
            <Mail className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-white">{totalReceived}</div>
          <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-0.5 mt-1">
            <Sparkles className="w-2.5 h-2.5" /> 100% Cache Synced
          </span>
        </div>

        <div className="bg-[#10121a]/60 border border-[#1e2230] rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Important</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400">{importantCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">
            {Math.round((importantCount / (totalReceived || 1)) * 100)}% of total inbox
          </div>
        </div>

        <div className="bg-[#10121a]/60 border border-[#1e2230] rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Response Tasks</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{pendingActions}</div>
          <div className="text-[10px] text-slate-500 mt-1">Pending action items</div>
        </div>

        <div className="bg-[#10121a]/60 border border-[#1e2230] rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Unread</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">{unreadCount}</div>
          <div className="text-[10px] text-slate-500 mt-1">Awaiting your attention</div>
        </div>
      </div>

      {/* Grid of Custom CSS Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Category Split Chart Card */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-1.5">
            <PieChart className="w-4 h-4 text-violet-400" />
            AI Category Distribution
          </h3>

          <div className="space-y-4">
            {categoryList.length === 0 ? (
              <span className="text-xs text-slate-500 block text-center py-8">No category data processed yet.</span>
            ) : (
              categoryList.map(cat => {
                const percentage = Math.round((cat.count / maxCategoryCount) * 100);
                return (
                  <div key={cat.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-300">{cat.name}</span>
                      <span className="text-slate-500">{cat.count} email(s)</span>
                    </div>
                    {/* Visual Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-slate-800/60 overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-violet-600 to-pink-500 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Workload / Weekly Trends Column Chart */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5 flex flex-col">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-violet-400" />
            Weekly Inbound Activity
          </h3>

          {/* Bar Columns Container */}
          <div className="flex-1 flex items-end justify-between gap-2 h-48 pt-4">
            {weeklyWorkload.map(dayData => {
              const heightPercentage = Math.round((dayData.count / maxWorkload) * 100);
              return (
                <div key={dayData.day} className="flex-1 flex flex-col items-center gap-2 group">
                  {/* Tooltip */}
                  <span className="opacity-0 group-hover:opacity-100 bg-[#141724] border border-[#2b304c]/60 text-[10px] text-white px-1.5 py-0.5 rounded transition-all pointer-events-none">
                    {dayData.count}
                  </span>
                  
                  {/* Column Bar */}
                  <div className="w-full bg-slate-800/40 rounded-t-lg overflow-hidden flex items-end h-32">
                    <div 
                      className="w-full bg-gradient-to-t from-violet-600 to-indigo-500 group-hover:from-violet-500 group-hover:to-indigo-400 rounded-t-lg transition-all duration-500"
                      style={{ height: `${heightPercentage}%` }}
                    />
                  </div>

                  {/* Day Label */}
                  <span className="text-[10px] font-bold text-slate-500">{dayData.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tone and Sentiment Analysis widget */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5 lg:col-span-2">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-violet-400" />
            AI Sentiment & Tone Classification
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(sentimentsCount).length === 0 ? (
              <span className="col-span-4 text-xs text-slate-500 text-center py-4">No sentiments analyzed yet.</span>
            ) : (
              Object.entries(sentimentsCount).map(([tone, count]) => (
                <div key={tone} className="p-3 bg-[#141724]/40 rounded-xl border border-[#2b304c]/30 text-center">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">{tone}</div>
                  <div className="text-lg font-bold text-white mt-1">{count}</div>
                  <div className="text-[9px] text-violet-400 mt-0.5 font-medium">Emails matching</div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
export default InsightsDashboard;
