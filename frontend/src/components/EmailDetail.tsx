import { useState, useEffect, useMemo } from 'react';
import { useEmail } from '../context/EmailContext.js';
import { 
  Archive, Mail, Clock, Sparkles, Tag, AlertCircle, ChevronRight, 
  Link2, Paperclip, Building, Calendar, MapPin, DollarSign, Eye 
} from 'lucide-react';

interface HtmlEmailViewerProps {
  html: string;
}

const HtmlEmailViewer: React.FC<HtmlEmailViewerProps> = ({ html }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #334155;
              line-height: 1.6;
              margin: 12px;
              font-size: 14px;
              background-color: transparent;
            }
            img {
              max-width: 100%;
              height: auto;
            }
            a {
              color: #4f46e5;
              text-decoration: underline;
            }
            pre {
              white-space: pre-wrap;
              word-break: break-all;
            }
          </style>
        </head>
        <body>
          ${html}
        </body>
      </html>
    `);
    doc.close();

    const handleResize = () => {
      if (iframe.contentWindow?.document.body) {
        iframe.style.height = `${iframe.contentWindow.document.body.scrollHeight + 30}px`;
      }
    };

    // Trigger height adjustment
    iframe.addEventListener('load', handleResize);
    const interval = setInterval(handleResize, 600);

    return () => {
      iframe.removeEventListener('load', handleResize);
      clearInterval(interval);
    };
  }, [html]);

  return (
    <iframe
      ref={iframeRef}
      title="Rendered Email HTML Content"
      sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin"
      className="w-full border-0 bg-transparent"
      style={{ minHeight: '280px', transition: 'height 0.2s ease' }}
    />
  );
};

export const EmailDetail: React.FC = () => {
  const { activeEmail, markAsRead, archiveEmail, snoozeEmail } = useEmail();
  const [viewMode, setViewMode] = useState<'plain' | 'html'>('plain');

  if (!activeEmail) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center bg-[#f8fafc] p-8 text-center text-slate-500">
        <div className="max-w-md space-y-4 rounded-3xl border border-dashed border-slate-200 bg-white/60 p-10 shadow-sm backdrop-blur-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-50 text-indigo-600 shadow-sm">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">Select an email to begin</h3>
          <p className="text-xs leading-5 text-slate-500">Open a message to review details, extract action items, and chat with InboxPilot AI.</p>
        </div>
      </div>
    );
  }

  const actionItems = activeEmail.actionItems || [];
  const primaryAction = actionItems[0];
  const extracted = activeEmail.extractedInsights;
  const company = extracted?.company || activeEmail.jobApplicationInfo?.company || 'Unknown';
  const renderBody = activeEmail.bodyPlain || activeEmail.body;
  const categoryClass = (category: string) => {
    switch (category) {
      case 'Work': return 'bg-violet-50 text-violet-700 border-violet-100';
      case 'Internship': return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'Job': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'Interview': return 'bg-cyan-50 text-cyan-700 border-cyan-100';
      case 'LinkedIn': return 'bg-sky-50 text-sky-700 border-sky-100';
      case 'GitHub': return 'bg-zinc-50 text-zinc-700 border-zinc-200';
      case 'Finance': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Invoice': return 'bg-rose-50 text-rose-700 border-rose-100';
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

  const getPriorityColor = (score: number) => {
    if (score >= 80) return 'bg-rose-50 text-rose-700 border-rose-100';
    if (score >= 50) return 'bg-amber-50 text-amber-700 border-amber-100';
    return 'bg-slate-50 text-slate-600 border-slate-200';
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50/50">
      {/* Top Toolbar Actions */}
      <div className="border-b border-slate-200/80 bg-white/95 px-6 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${categoryClass(activeEmail.category)}`}>
              <Tag className="mr-1.5 h-3.5 w-3.5" /> {activeEmail.category}
            </span>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${getPriorityColor(activeEmail.priorityScore)}`}>
              <AlertCircle className="mr-1.5 h-3.5 w-3.5" /> Priority: {activeEmail.priorityScore}/100
            </span>
            {activeEmail.deadlines?.detected && (
              <span className="inline-flex items-center rounded-full border border-amber-100 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                <Clock className="mr-1.5 h-3.5 w-3.5" /> {activeEmail.deadlines.countdown || activeEmail.deadlines.detected}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              onClick={() => archiveEmail(activeEmail.id)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300"
              title="Archive email"
            >
              <Archive className="h-4 w-4" /> Archive
            </button>
            <button
              onClick={() => markAsRead(activeEmail.id, !activeEmail.isRead)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300"
              title={activeEmail.isRead ? 'Mark unread' : 'Mark read'}
            >
              <Mail className="h-4 w-4" /> {activeEmail.isRead ? 'Mark unread' : 'Mark read'}
            </button>
            <button
              onClick={() => snoozeEmail(activeEmail.id, new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300"
            >
              <Clock className="h-4 w-4" /> Snooze 1d
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-6">
          {/* Header Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_4px_16px_rgba(0,0,0,0.02)]">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{activeEmail.subject}</h2>
            
            <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
              <div className="space-y-1">
                <div>
                  <span className="font-semibold text-slate-700">From:</span> {activeEmail.from}
                </div>
                <div>
                  <span className="font-semibold text-slate-700">To:</span> {activeEmail.to || 'You'}
                </div>
              </div>
              <div className="shrink-0 font-medium text-slate-400">
                {new Date(activeEmail.date).toLocaleString()}
              </div>
            </div>
          </div>

          {/* AI Insights & Summary Section */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* AI Summary Card */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
                <Sparkles className="h-4 w-4 text-indigo-500" /> AI Insights & Summary
              </div>
              
              <div className="mt-4 space-y-3">
                <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                  {activeEmail.summary.twoLine}
                </p>
                {activeEmail.summary.bulletPoints && activeEmail.summary.bulletPoints.length > 0 && (
                  <ul className="space-y-2 border-t border-blue-100/60 pt-3">
                    {activeEmail.summary.bulletPoints.slice(0, 3).map((pt, idx) => (
                      <li key={idx} className="flex gap-2 text-xs text-slate-600 leading-relaxed">
                        <span className="shrink-0 text-indigo-500 font-bold">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Action Required Checklist */}
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/30 p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <AlertCircle className="h-4 w-4 text-emerald-600" /> Action Required
              </div>
              
              <div className="mt-4 space-y-3">
                {primaryAction ? (
                  <>
                    <p className="text-sm font-semibold text-emerald-950">{primaryAction}</p>
                    {actionItems.length > 1 && (
                      <div className="space-y-1.5 border-t border-emerald-100/60 pt-3">
                        {actionItems.slice(1).map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-xs text-emerald-800">
                            <span className="mt-1 flex h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500 italic">No actions detected. Relax! This looks informational.</p>
                )}
              </div>
            </div>
          </div>

          {/* Metadata Matrix Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
              <ChevronRight className="h-4 w-4 text-slate-400" /> Message Metadata Matrix
            </div>
            
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Company</div>
                <div className="mt-1 font-semibold text-slate-700 flex items-center gap-1.5">
                  <Building className="h-3.5 w-3.5 text-slate-400" /> {company}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Interview Date</div>
                <div className="mt-1 font-semibold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" /> {extracted?.interviewDate || 'None'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Salary Details</div>
                <div className="mt-1 font-semibold text-slate-700 flex items-center gap-1.5">
                  <DollarSign className="h-3.5 w-3.5 text-slate-400" /> {extracted?.salary || 'None'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Job Location</div>
                <div className="mt-1 font-semibold text-slate-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" /> {extracted?.location || 'None'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Read Estimate</div>
                <div className="mt-1 font-semibold text-slate-700">
                  {activeEmail.readTimeEstimate || '1 min read'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Sender Relationship</div>
                <div className="mt-1 font-semibold text-slate-700">
                  {activeEmail.relationshipScore}/100 score
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Deadline Info</div>
                <div className="mt-1 font-semibold text-slate-700">
                  {activeEmail.deadlines?.detected || 'None'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Reply Needed</div>
                <div className="mt-1 font-semibold text-slate-700">
                  {activeEmail.replyNeeded ? 'Yes, response expected' : 'No'}
                </div>
              </div>
            </div>
          </div>

          {/* Email Body Card */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* View Mode Toggle Header */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-slate-400" /> Email Message Content
              </span>
              
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setViewMode('plain')}
                  className={`rounded-md px-3 py-1 font-semibold transition-colors ${viewMode === 'plain' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  Plain Text
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('html')}
                  disabled={!activeEmail.bodyHtml}
                  className={`rounded-md px-3 py-1 font-semibold transition-colors ${viewMode === 'html' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'} disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  Original HTML
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-6">
              {viewMode === 'html' && activeEmail.bodyHtml ? (
                <HtmlEmailViewer html={activeEmail.bodyHtml} />
              ) : (
                <div className="whitespace-pre-wrap font-sans text-[13px] leading-6 text-slate-700">
                  {renderBody}
                </div>
              )}
            </div>
          </div>

          {/* Attachments Section */}
          {activeEmail.attachments && activeEmail.attachments.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                <Paperclip className="h-4 w-4 text-slate-400" /> Attachments ({activeEmail.attachments.length})
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeEmail.attachments.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-700">{file.name || 'Unnamed attachment'}</p>
                      <p className="text-[10px] text-slate-400 uppercase font-medium">{file.mimeType} • {file.size} bytes</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Links Section */}
          {extracted?.importantLinks && extracted.importantLinks.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                <Link2 className="h-4 w-4 text-slate-400" /> Extracted Links
              </div>
              <div className="space-y-2">
                {extracted.importantLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate rounded-xl border border-indigo-50 bg-indigo-50/20 px-3.5 py-2.5 text-xs text-indigo-600 hover:bg-indigo-50/50 hover:text-indigo-700 transition-colors font-medium"
                  >
                    {link}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailDetail;
