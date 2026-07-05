import React, { useState } from 'react';
import { useEmail } from '../context/EmailContext.js';
import { Settings, Save, Users, PenTool, Tags, Shield, RefreshCw, Mail, AlertCircle, Clock3 } from 'lucide-react';

export const SystemSettings: React.FC = () => {
  const { settings, authStatus, updateSettings, loginOAuth, logoutOAuth } = useEmail();
  const [vipInput, setVipInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [signature, setSignature] = useState(settings?.replySignature || 'Sent via InboxPilot AI');
  const [saving, setSaving] = useState(false);

  const formatSyncTime = (value: string | null) => {
    if (!value) return 'Not synced yet';
    return new Date(value).toLocaleString();
  };

  if (!settings) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#0c0d12] text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-violet-500" />
      </div>
    );
  }

  const handleSaveSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateSettings({ replySignature: signature });
    setSaving(false);
    alert('Signature updated!');
  };

  const handleAddVip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vipInput.trim() || settings.vipContacts.includes(vipInput.trim())) return;
    
    const updatedVips = [...settings.vipContacts, vipInput.trim()];
    await updateSettings({ vipContacts: updatedVips });
    setVipInput('');
  };

  const handleRemoveVip = async (vip: string) => {
    const updatedVips = settings.vipContacts.filter(v => v !== vip);
    await updateSettings({ vipContacts: updatedVips });
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagInput.trim() || settings.customLabels.includes(tagInput.trim())) return;
    
    const updatedTags = [...settings.customLabels, tagInput.trim()];
    await updateSettings({ customLabels: updatedTags });
    setTagInput('');
  };

  const handleRemoveTag = async (tag: string) => {
    const updatedTags = settings.customLabels.filter(t => t !== tag);
    await updateSettings({ customLabels: updatedTags });
  };

  return (
    <div className="flex-1 bg-[#0c0d12] p-6 overflow-y-auto scrollbar-thin">
      {/* Title Header */}
      <div className="flex items-center gap-2 mb-6 border-b border-[#1e2230] pb-4">
        <div className="w-8 h-8 rounded-lg bg-violet-600/10 border border-violet-500/20 flex items-center justify-center">
          <Settings className="w-4 h-4 text-violet-400" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">System Settings</h2>
          <p className="text-xs text-slate-500">Customize AI responses, filters, signature tags, and VIP contact weights.</p>
        </div>
      </div>

      {/* Gmail Connection Status */}
      <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5 mb-6 max-w-4xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${authStatus?.mode === 'live' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-amber-500/10 border-amber-500/20'}`}>
                <Mail className={`w-4 h-4 ${authStatus?.mode === 'live' ? 'text-emerald-400' : 'text-amber-400'}`} />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Gmail Connection</h3>
                <p className="text-xs text-slate-500">Live inbox sync, token refresh, and demo fallback status.</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className={`px-2.5 py-1 rounded-full border ${authStatus?.mode === 'live' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-amber-500/10 border-amber-500/20 text-amber-300'}`}>
                {authStatus?.mode === 'live' ? 'Live Mode' : 'Demo Mode'}
              </span>
              <span className="px-2.5 py-1 rounded-full border border-[#2b304c]/40 text-slate-300 bg-[#141724]">
                {authStatus?.authenticated ? 'Connected' : authStatus?.liveAvailable ? 'Ready to connect' : 'Demo fallback'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
              <div className="bg-[#141724] border border-[#2b304c]/40 rounded-xl p-3">
                <div className="text-slate-500 mb-1">Gmail account</div>
                <div className="font-medium text-white">{authStatus?.account?.emailAddress || 'No account connected'}</div>
                {authStatus?.account?.displayName && (
                  <div className="text-slate-500 mt-1">{authStatus.account.displayName}</div>
                )}
              </div>
              <div className="bg-[#141724] border border-[#2b304c]/40 rounded-xl p-3">
                <div className="text-slate-500 mb-1">Last sync</div>
                <div className="font-medium text-white flex items-center gap-1.5">
                  <Clock3 className="w-3.5 h-3.5 text-slate-400" />
                  {formatSyncTime(authStatus?.lastSyncAt ?? null)}
                </div>
                <div className="text-slate-500 mt-1">{authStatus?.provider ? `AI provider: ${authStatus.provider}` : 'AI provider unavailable'}</div>
              </div>
            </div>

            {authStatus?.account && (
              <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
                <span>{authStatus.account.messagesTotal ?? 0} messages</span>
                <span>{authStatus.account.threadsTotal ?? 0} threads</span>
                <span>{authStatus.account.historyId ? `History ${authStatus.account.historyId}` : 'History unavailable'}</span>
              </div>
            )}

            {authStatus?.lastError && (
              <div className="flex items-start gap-2 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 max-w-2xl">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{authStatus.lastError}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 min-w-[220px]">
            {authStatus?.liveAvailable ? (
              authStatus?.authenticated ? (
                <button
                  type="button"
                  onClick={logoutOAuth}
                  className="w-full px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 rounded-xl text-sm font-semibold transition-all"
                >
                  Disconnect Gmail
                </button>
              ) : (
                <button
                  type="button"
                  onClick={loginOAuth}
                  className="w-full px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-violet-600/20"
                >
                  Connect Gmail
                </button>
              )
            ) : (
              <div className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#2b304c]/40 bg-[#141724] text-slate-400 text-center">
                Demo Mode Active
              </div>
            )}

            <div className="text-[11px] text-slate-500 leading-relaxed">
              {authStatus?.liveAvailable
                ? 'Google OAuth credentials are configured. Connect a Gmail account to switch to Live Mode.'
                : 'No Google OAuth credentials are configured, so InboxPilot stays in Demo Mode and keeps the AI pipeline running with mock inbox data.'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        
        {/* VIP Contacts Settings */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-400" />
            VIP Contacts
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Emails from these contacts are automatically boosted to a Priority Score of 90+ and categorized as urgent.
          </p>

          <form onSubmit={handleAddVip} className="flex gap-2 mb-4">
            <input
              type="email"
              placeholder="boss@company.com"
              value={vipInput}
              onChange={(e) => setVipInput(e.target.value)}
              className="flex-1 bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold"
            >
              Add VIP
            </button>
          </form>

          {/* List of VIPs */}
          <div className="flex flex-wrap gap-2">
            {settings.vipContacts.length === 0 ? (
              <span className="text-[11px] text-slate-600 italic">No VIP contacts registered.</span>
            ) : (
              settings.vipContacts.map(vip => (
                <div key={vip} className="text-[11px] bg-violet-600/10 border border-violet-500/20 text-violet-300 px-2.5 py-1 rounded-xl flex items-center gap-1.5 font-mono">
                  <span>{vip}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveVip(vip)}
                    className="text-violet-500 hover:text-red-400 font-bold"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Email Signature Settings */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
            <PenTool className="w-4 h-4 text-violet-400" />
            AI Reply Signature
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Specify the signature automatically appended to any drafts or replies generated by InboxPilot.
          </p>

          <form onSubmit={handleSaveSignature} className="space-y-4">
            <textarea
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              rows={3}
              className="w-full bg-[#141724] border border-[#2b304c]/40 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-violet-500 leading-normal"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold shadow-lg hover:shadow-violet-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Signature'}
            </button>
          </form>
        </div>

        {/* Custom Classification Labels */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
            <Tags className="w-4 h-4 text-violet-400" />
            Custom Smart Labels
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Set up custom tagging labels that the AI engine can automatically select for categorization.
          </p>

          <form onSubmit={handleAddTag} className="flex gap-2 mb-4">
            <input
              type="text"
              placeholder="e.g. Job Application"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              className="flex-1 bg-[#141724] border border-[#2b304c]/40 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold"
            >
              Add Tag
            </button>
          </form>

          {/* List of Tags */}
          <div className="flex flex-wrap gap-2">
            {settings.customLabels.length === 0 ? (
              <span className="text-[11px] text-slate-600 italic">No custom labels defined.</span>
            ) : (
              settings.customLabels.map(tag => (
                <div key={tag} className="text-[11px] bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="text-slate-500 hover:text-red-400 font-bold"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* System & Encryption Panel */}
        <div className="bg-[#10121a]/80 border border-[#1e2230] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-violet-400" />
              Security & AI API Abstraction
            </h3>
            <p className="text-xs text-slate-500 leading-normal">
              InboxPilot handles LLM calls strictly under your own client authentication. Sensitive credentials like API keys are kept locally in the server's session memory environment, keeping all parsed emails secure and encrypted.
            </p>
          </div>
          
          <div className="mt-4 pt-3 border-t border-[#1e2230] flex justify-between text-xs text-slate-500">
            <span>Security Standard</span>
            <span className="text-emerald-400 font-semibold">AES-256 Compliant</span>
          </div>
        </div>

      </div>
    </div>
  );
};
export default SystemSettings;
