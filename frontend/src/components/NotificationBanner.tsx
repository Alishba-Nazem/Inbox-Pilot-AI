import React from 'react';
import { useEmail } from '../context/EmailContext.js';
import { AlertCircle, Calendar, CheckSquare } from 'lucide-react';

interface NotificationBannerProps {
  onActionRequired?: () => void;
  onDeadlines?: () => void;
  onImportant?: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ onActionRequired, onDeadlines, onImportant }) => {
  const { emails, activeFilter, setActiveFilter } = useEmail();

  // Compute metrics from the active emails (excluding archived/snoozed)
  const activeEmails = emails.filter(e => !e.isArchived && !e.isSnoozed);
  
  const actionRequiredCount = activeEmails.filter(e => e.actionItems && e.actionItems.length > 0).length;
  const importantCount = activeEmails.filter(e => e.isImportant).length;
  const deadlinesTodayCount = activeEmails.filter((email) => {
    const deadline = email.deadlines?.timestamp || email.deadlines?.detected;
    if (!deadline) return false;
    const deadlineDate = new Date(deadline);
    const today = new Date();
    return deadlineDate.toDateString() === today.toDateString();
  }).length;

  const metrics = [
    {
      id: 'metric:actions',
      label: 'Action required',
      count: actionRequiredCount,
      icon: CheckSquare,
      onClick: onActionRequired,
      active: activeFilter === 'metric:actions',
    },
    {
      id: 'metric:deadlines',
      label: 'Deadlines today',
      count: deadlinesTodayCount,
      icon: Calendar,
      onClick: onDeadlines,
      active: activeFilter === 'metric:deadlines',
    },
    {
      id: 'metric:important',
      label: 'Important emails',
      count: importantCount,
      icon: AlertCircle,
      onClick: onImportant,
      active: activeFilter === 'metric:important',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {metrics.map(metric => {
        const Icon = metric.icon;
        const isActive = metric.active;
        return (
          <button
            key={metric.id}
            onClick={() => {
              if (metric.id === 'metric:actions') {
                setActiveFilter(isActive ? 'INBOX' : metric.id);
                onActionRequired?.();
                return;
              }
              if (metric.id === 'metric:deadlines') {
                setActiveFilter(isActive ? 'INBOX' : metric.id);
                onDeadlines?.();
                return;
              }
              if (metric.id === 'metric:important') {
                setActiveFilter(isActive ? 'INBOX' : metric.id);
                onImportant?.();
              }
            }}
            className={`flex items-center justify-between rounded-2xl border bg-white px-4 py-3.5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
              isActive ? 'border-blue-200 ring-2 ring-blue-100' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`rounded-xl p-2 ${metric.id === 'metric:important' ? 'bg-rose-50 text-rose-500' : metric.id === 'metric:deadlines' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  {metric.label}
                </div>
                <div className="text-lg font-semibold text-slate-950">
                  {metric.count}
                </div>
              </div>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
              {isActive ? 'Filtered' : 'Show'}
            </span>
          </button>
        );
      })}
    </div>
  );
};
export default NotificationBanner;
