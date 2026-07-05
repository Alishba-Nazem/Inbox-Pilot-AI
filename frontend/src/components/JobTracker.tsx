import React, { useState, useEffect } from 'react';
import { useEmail } from '../context/EmailContext.js';
import { Trello, Plus, Briefcase, Calendar, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface JobApplication {
  id: string;
  company: string;
  role: string;
  stage: 'applied' | 'interview' | 'offer' | 'rejected' | 'follow-up';
  date: string;
  emailId?: string;
}

export const JobTracker: React.FC = () => {
  const { emails } = useEmail();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form state
  const [newCompany, setNewCompany] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newStage, setNewStage] = useState<'applied' | 'interview' | 'offer' | 'rejected' | 'follow-up'>('applied');

  // Load from AI-extracted email metadata & local storage cache
  useEffect(() => {
    const extracted: JobApplication[] = [];
    
    // Scan all emails for job applications
    emails.forEach(e => {
      if (e.jobApplicationInfo?.isJobApplication && e.jobApplicationInfo.company) {
        extracted.push({
          id: `extracted_${e.id}`,
          company: e.jobApplicationInfo.company,
          role: e.jobApplicationInfo.role || 'Software Engineer',
          stage: e.jobApplicationInfo.stage || 'applied',
          date: e.date,
          emailId: e.id
        });
      }
    });

    // Merge with manually added ones from local storage
    const local = localStorage.getItem('inboxpilot_manual_jobs');
    const manualJobs = local ? JSON.parse(local) : [];
    
    setApplications([...extracted, ...manualJobs]);
  }, [emails]);

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany || !newRole) return;

    const newJob: JobApplication = {
      id: 'job_' + Math.random().toString(36).substr(2, 9),
      company: newCompany,
      role: newRole,
      stage: newStage,
      date: new Date().toISOString()
    };

    const local = localStorage.getItem('inboxpilot_manual_jobs');
    const manualJobs = local ? JSON.parse(local) : [];
    const updated = [...manualJobs, newJob];
    
    localStorage.setItem('inboxpilot_manual_jobs', JSON.stringify(updated));
    setApplications(prev => [...prev, newJob]);
    
    // Reset form
    setNewCompany('');
    setNewRole('');
    setNewStage('applied');
    setShowAddModal(false);
  };

  const moveStage = (jobId: string, nextStage: 'applied' | 'interview' | 'offer' | 'rejected' | 'follow-up') => {
    // If it's a manual job, update in local storage
    if (jobId.startsWith('job_')) {
      const local = localStorage.getItem('inboxpilot_manual_jobs');
      let manualJobs: JobApplication[] = local ? JSON.parse(local) : [];
      manualJobs = manualJobs.map(job => job.id === jobId ? { ...job, stage: nextStage } : job);
      localStorage.setItem('inboxpilot_manual_jobs', JSON.stringify(manualJobs));
    }
    
    setApplications(prev => prev.map(job => job.id === jobId ? { ...job, stage: nextStage } : job));
  };

  const deleteJob = (jobId: string) => {
    if (jobId.startsWith('job_')) {
      const local = localStorage.getItem('inboxpilot_manual_jobs');
      let manualJobs: JobApplication[] = local ? JSON.parse(local) : [];
      manualJobs = manualJobs.filter(job => job.id !== jobId);
      localStorage.setItem('inboxpilot_manual_jobs', JSON.stringify(manualJobs));
    }
    setApplications(prev => prev.filter(job => job.id !== jobId));
  };

  const columns = [
    { id: 'applied', label: 'Applied', color: 'border-t-blue-500', bg: 'bg-blue-500/5', text: 'text-blue-400', icon: Briefcase },
    { id: 'interview', label: 'Interviewing', color: 'border-t-amber-500', bg: 'bg-amber-500/5', text: 'text-amber-400', icon: Calendar },
    { id: 'offer', label: 'Offer Received', color: 'border-t-emerald-500', bg: 'bg-emerald-500/5', text: 'text-emerald-400', icon: CheckCircle2 },
    { id: 'rejected', label: 'Rejected', color: 'border-t-rose-500', bg: 'bg-rose-500/5', text: 'text-rose-400', icon: XCircle },
    { id: 'follow-up', label: 'Follow-up Needed', color: 'border-t-violet-500', bg: 'bg-violet-500/5', text: 'text-violet-400', icon: Clock }
  ] as const;

  return (
    <div className="flex-1 bg-[#0c0d12] p-6 flex flex-col h-full overflow-y-auto">
      {/* Title Header */}
      <div className="flex items-center justify-between mb-6 border-b border-[#1e2230] pb-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-violet-600/10 border border-violet-500/20 flex items-center justify-center">
            <Trello className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Job Application Sync Board</h2>
            <p className="text-xs text-slate-500">Track career stages. Applications are auto-populated from relevant email responses.</p>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-3.5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg hover:shadow-violet-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Application
        </button>
      </div>

      {/* Columns Container */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-y-auto shrink-0 pb-12">
        {columns.map(col => {
          const ColIcon = col.icon;
          const matchingJobs = applications.filter(app => app.stage === col.id);

          return (
            <div key={col.id} className="flex flex-col rounded-2xl border border-[#1e2230] bg-[#10121a]/30 h-full max-h-[70vh]">
              {/* Column Header */}
              <div className={`p-4 border-b border-[#1e2230] border-t-2 ${col.color} rounded-t-2xl flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <ColIcon className={`w-4 h-4 ${col.text}`} />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">{col.label}</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                  {matchingJobs.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="flex-1 p-3 overflow-y-auto space-y-3">
                {matchingJobs.length === 0 ? (
                  <div className="h-24 flex items-center justify-center text-[10px] text-slate-600 text-center italic border border-dashed border-[#1e2230] rounded-xl p-2">
                    No applications
                  </div>
                ) : (
                  matchingJobs.map(job => (
                    <div 
                      key={job.id} 
                      className="bg-[#141724]/90 border border-[#2b304c]/30 hover:border-violet-500/40 p-3.5 rounded-xl transition-all shadow-sm group"
                    >
                      <h4 className="font-bold text-xs text-white leading-tight mb-0.5">{job.company}</h4>
                      <p className="text-[11px] text-slate-400 mb-2">{job.role}</p>

                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span>{new Date(job.date).toLocaleDateString()}</span>
                        {job.emailId && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-600/10 text-violet-400 border border-violet-500/20">
                            Auto-Synced
                          </span>
                        )}
                      </div>

                      {/* Moving Controls Dropdown */}
                      <div className="mt-3 pt-2.5 border-t border-[#1e2230] flex items-center justify-between">
                        <select
                          value={job.stage}
                          onChange={(e) => moveStage(job.id, e.target.value as any)}
                          className="bg-[#0e1017] border border-[#2b304c]/40 text-[9px] rounded px-1.5 py-0.5 text-slate-400 focus:outline-none"
                        >
                          <option value="applied">Applied</option>
                          <option value="interview">Interviewing</option>
                          <option value="offer">Offer</option>
                          <option value="rejected">Rejected</option>
                          <option value="follow-up">Follow-up</option>
                        </select>

                        <button
                          onClick={() => deleteJob(job.id)}
                          className="text-[9px] text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Manual Add Job Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#10121a] border border-[#2b304c] rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-slide-in">
            <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-violet-400" />
              Add Job Application Manually
            </h3>

            <form onSubmit={handleAddManual} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Stripe"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Role Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Senior Product Designer"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Initial Stage
                </label>
                <select
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value as any)}
                  className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white focus:outline-none"
                >
                  <option value="applied">Applied</option>
                  <option value="interview">Interviewing</option>
                  <option value="offer">Offer Received</option>
                  <option value="rejected">Rejected</option>
                  <option value="follow-up">Follow-up Needed</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-2 border border-[#2b304c]/60 text-slate-400 hover:text-white rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold shadow-lg"
                >
                  Add Job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default JobTracker;
