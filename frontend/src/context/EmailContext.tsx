import React, { createContext, useState, useEffect, useContext } from 'react';

export interface Email {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  body: string;
  bodyPlain?: string;
  bodyHtml?: string | null;
  snippet: string;
  attachments?: Array<{ name: string; mimeType: string; size: number }>;
  priorityScore: number;
  category: string;
  sentiment: string;
  isImportant: boolean;
  replyNeeded?: boolean;
  summary: {
    twoLine: string;
    bulletPoints: string[];
    keyPoints: string[];
  };
  actionItems: string[];
  deadlines: {
    detected: string | null;
    countdown: string | null;
    timestamp: string | null;
  };
  invoiceInfo: {
    isInvoice: boolean;
    amount: string | null;
    dueDate: string | null;
    invoiceNumber: string | null;
    vendor: string | null;
  } | null;
  meetingInfo: {
    isMeeting: boolean;
    title: string | null;
    date: string | null;
    time: string | null;
    attendees: string[];
    agenda: string | null;
  } | null;
  jobApplicationInfo: {
    isJobApplication: boolean;
    company: string | null;
    role: string | null;
    stage: 'applied' | 'interview' | 'offer' | 'rejected' | 'follow-up' | null;
  } | null;
  spamWarning: {
    isSpam: boolean;
    reason: string | null;
  };
  extractedInsights?: {
    company: string | null;
    people: string[];
    meetingDate: string | null;
    interviewDate: string | null;
    salary: string | null;
    location: string | null;
    importantLinks: string[];
    reasonReceived: string | null;
  };
  readTimeEstimate: string;
  relationshipScore: number;
  isRead: boolean;
  isStarred: boolean;
  isArchived: boolean;
  isSnoozed: boolean;
  snoozeUntil: string | null;
  labels: string[];
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  emailId?: string;
  dueDate?: string;
  status: 'pending' | 'completed';
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  emailId?: string;
  start: string;
  end?: string;
  attendees: string[];
  createdAt: string;
}

export interface UserSettings {
  vipContacts: string[];
  darkMode: boolean;
  customLabels: string[];
  replySignature: string;
}

export interface GmailAccountInfo {
  emailAddress: string;
  displayName: string;
  messagesTotal: number | null;
  threadsTotal: number | null;
  historyId: string | null;
}

export interface AuthStatus {
  authenticated: boolean;
  isDemo: boolean;
  liveAvailable: boolean;
  mode: 'demo' | 'live';
  account: GmailAccountInfo | null;
  lastSyncAt: string | null;
  lastError: string | null;
  provider: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface EmailContextType {
  emails: Email[];
  filteredEmails: Email[];
  activeEmail: Email | null;
  tasks: TaskItem[];
  events: CalendarEvent[];
  settings: UserSettings | null;
  loading: boolean;
  error: string | null;
  activeFilter: string;
  authStatus: AuthStatus | null;
  
  // Actions
  setActiveEmail: (email: Email | null) => void;
  setActiveFilter: (filter: string) => void;
  refreshEmails: () => Promise<void>;
  markAsRead: (id: string, isRead: boolean) => Promise<void>;
  toggleStar: (id: string) => Promise<void>;
  archiveEmail: (id: string) => Promise<void>;
  snoozeEmail: (id: string, until: string) => Promise<void>;
  sendEmail: (to: string, subject: string, body: string) => Promise<void>;
  getReplySuggestions: (id: string) => Promise<{ professional: string; friendly: string; short: string; formal: string }>;
  chatWithInbox: (query: string) => Promise<void>;
  chatHistory: ChatMessage[];
  chatLoading: boolean;
  clearChat: () => void;
  
  // Task Actions
  createTask: (title: string, description?: string, emailId?: string, dueDate?: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  
  // Calendar Actions
  createEvent: (title: string, description?: string, emailId?: string, start?: string, attendees?: string[]) => Promise<void>;
  
  // Settings Actions
  updateSettings: (updates: Partial<UserSettings>) => Promise<void>;
  loginOAuth: () => Promise<void>;
  logoutOAuth: () => Promise<void>;
}

const EmailContext = createContext<EmailContextType | undefined>(undefined);

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export const EmailProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [emails, setEmails] = useState<Email[]>([]);
  const [filteredEmails, setFilteredEmails] = useState<Email[]>([]);
  const [activeEmail, setActiveEmailState] = useState<Email | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState('INBOX');
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Refresh active email when email list updates (keeping attributes synced)
  const setActiveEmail = (email: Email | null) => {
    if (!email) {
      setActiveEmailState(null);
      return;
    }
    const found = emails.find(e => e.id === email.id);
    setActiveEmailState(found || email);
  };

  const fetchAuthStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/status`);
      if (res.ok) {
        const data = await res.json();
        setAuthStatus(data);
      }
    } catch (err) {
      console.error('Failed to fetch auth status:', err);
    }
  };

  const refreshEmails = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/emails`);
      if (!res.ok) throw new Error('Failed to load emails from backend');
      const data: Email[] = await res.json();
      setEmails(data);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_BASE}/tasks`);
      if (res.ok) setTasks(await res.json());
    } catch (err) {
      console.error('Failed to load tasks:', err);
    }
  };

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API_BASE}/events`);
      if (res.ok) setEvents(await res.json());
    } catch (err) {
      console.error('Failed to load events:', err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}/settings`);
      if (res.ok) setSettings(await res.json());
    } catch (err) {
      console.error('Failed to load settings:', err);
    }
  };

  // Initial load
  useEffect(() => {
    const authParams = new URLSearchParams(window.location.search);
    const authResult = authParams.get('auth');
    if (authResult) {
      if (authResult === 'error') {
        const message = authParams.get('message');
        const friendlyMessage = message ? decodeURIComponent(message) : 'Google account connection failed.';
        setError(friendlyMessage);
        window.alert(friendlyMessage);
      }

      if (authResult === 'demo') {
        const message = authParams.get('message');
        const friendlyMessage = message ? decodeURIComponent(message) : 'Demo Mode is active because Google OAuth credentials are missing.';
        setError(friendlyMessage);
        window.alert(friendlyMessage);
      }

      window.history.replaceState({}, document.title, window.location.pathname);
    }

    const loadAll = async () => {
      await fetchAuthStatus();
      await refreshEmails();
      await fetchTasks();
      await fetchEvents();
      await fetchSettings();
    };
    loadAll();
  }, []);

  // Filter application
  useEffect(() => {
    let result = [...emails];

    const levenshteinDistance = (a: string, b: string): number => {
      if (a === b) return 0;
      if (!a.length) return b.length;
      if (!b.length) return a.length;
      const matrix: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
      for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
      for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          const cost = a[i - 1] === b[j - 1] ? 0 : 1;
          matrix[i][j] = Math.min(
            matrix[i - 1][j] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j - 1] + cost
          );
        }
      }
      return matrix[a.length][b.length];
    };

    const fuzzyIncludes = (haystack: string, query: string): boolean => {
      const q = query.toLowerCase().trim();
      if (!q) return false;
      if (haystack.includes(q)) return true;
      const hayTokens = haystack.split(/[^a-z0-9]+/i).filter(Boolean);
      const qTokens = q.split(/[^a-z0-9]+/i).filter(Boolean);
      return qTokens.every(qt =>
        hayTokens.some(ht => ht.includes(qt) || qt.includes(ht) || levenshteinDistance(ht, qt) <= 1)
      );
    };

    const buildSearchHaystack = (email: Email) => [
      email.subject,
      email.from,
      email.to,
      email.body,
      email.bodyPlain || '',
      email.bodyHtml || '',
      email.snippet,
      email.category,
      email.summary?.twoLine || '',
      email.summary?.bulletPoints?.join(' ') || '',
      email.summary?.keyPoints?.join(' ') || '',
      email.actionItems?.join(' ') || '',
      email.labels?.join(' ') || '',
      email.deadlines?.detected || '',
      email.deadlines?.countdown || '',
      email.invoiceInfo?.vendor || '',
      email.invoiceInfo?.amount || '',
      email.meetingInfo?.title || '',
      email.meetingInfo?.agenda || '',
      email.jobApplicationInfo?.company || '',
      email.jobApplicationInfo?.role || '',
      email.extractedInsights?.company || '',
      email.extractedInsights?.people?.join(' ') || '',
      email.extractedInsights?.meetingDate || '',
      email.extractedInsights?.interviewDate || '',
      email.extractedInsights?.salary || '',
      email.extractedInsights?.location || '',
      email.extractedInsights?.importantLinks?.join(' ') || '',
      email.replyNeeded ? 'reply needed' : 'no reply needed'
    ].join(' ').toLowerCase();

    // Filter out archived unless viewing archive folder
    if (activeFilter !== 'ARCHIVED') {
      result = result.filter(e => !e.isArchived);
    }
    // Filter out snoozed unless viewing snooze folder
    if (activeFilter !== 'SNOOZED') {
      result = result.filter(e => !e.isSnoozed);
    }

    if (activeFilter === 'INBOX') {
      result = result.filter(e => !e.labels.includes('SENT'));
    } else if (activeFilter === 'STARRED') {
      result = result.filter(e => e.isStarred);
    } else if (activeFilter === 'ARCHIVED') {
      result = result.filter(e => e.isArchived);
    } else if (activeFilter === 'SNOOZED') {
      result = result.filter(e => e.isSnoozed);
    } else if (activeFilter === 'SENT') {
      result = result.filter(e => e.labels.includes('SENT'));
    } else if (activeFilter.startsWith('category:')) {
      const cat = activeFilter.split(':')[1];
      result = result.filter(e => e.category.toLowerCase() === cat.toLowerCase());
    } else if (activeFilter.startsWith('metric:')) {
      const metric = activeFilter.split(':')[1];
      if (metric === 'actions') {
        result = result.filter(e => e.actionItems && e.actionItems.length > 0);
      } else if (metric === 'important') {
        result = result.filter(e => e.isImportant);
      } else if (metric === 'urgent') {
        result = result.filter(e => e.priorityScore >= 80);
      } else if (metric === 'deadlines') {
        result = result.filter(e => e.deadlines?.detected !== null);
      } else if (metric === 'unread_important') {
        result = result.filter(e => !e.isRead && e.isImportant);
      }
    } else if (activeFilter.startsWith('search:')) {
      const query = activeFilter.split(':')[1].toLowerCase();
      result = result.filter(e => fuzzyIncludes(buildSearchHaystack(e), query));
    } else if (activeFilter.startsWith('label:')) {
      const customLabel = activeFilter.split(':')[1];
      result = result.filter(e => e.labels.includes(customLabel));
    } else if (activeFilter.startsWith('attachment:')) {
      const ext = activeFilter.split(':')[1].toLowerCase();
      // Heuristic detection based on extension keywords
      result = result.filter(e => e.body.toLowerCase().includes(ext) || e.snippet.toLowerCase().includes(ext));
    }

    setFilteredEmails(result);
    
    // Automatically select the first email in the filtered list if none selected
    if (result.length > 0 && (!activeEmail || !result.some(e => e.id === activeEmail.id))) {
      setActiveEmailState(result[0]);
    } else if (result.length === 0) {
      setActiveEmailState(null);
    }
  }, [emails, activeFilter]);

  // Actions implementation
  const markAsRead = async (id: string, isRead: boolean) => {
    // Optimistic UI update
    setEmails(prev => prev.map(e => e.id === id ? { ...e, isRead } : e));
    
    try {
      await fetch(`${API_BASE}/emails/${id}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStar = async (id: string) => {
    const target = emails.find(e => e.id === id);
    if (!target) return;
    const isStarred = !target.isStarred;

    setEmails(prev => prev.map(e => e.id === id ? { ...e, isStarred } : e));

    try {
      await fetch(`${API_BASE}/emails/${id}/starred`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isStarred })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const archiveEmail = async (id: string) => {
    setEmails(prev => prev.map(e => e.id === id ? { ...e, isArchived: true } : e));
    try {
      await fetch(`${API_BASE}/emails/${id}/archive`, { method: 'POST' });
    } catch (err) {
      console.error(err);
    }
  };

  const snoozeEmail = async (id: string, until: string) => {
    setEmails(prev => prev.map(e => e.id === id ? { ...e, isSnoozed: true, snoozeUntil: until } : e));
    try {
      await fetch(`${API_BASE}/emails/${id}/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snoozeUntil: until })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const sendEmail = async (to: string, subject: string, body: string) => {
    try {
      const res = await fetch(`${API_BASE}/emails/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, body })
      });
      if (res.ok) {
        // Refresh email list which includes sent email
        await refreshEmails();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getReplySuggestions = async (id: string) => {
    const res = await fetch(`${API_BASE}/emails/${id}/replies`);
    if (!res.ok) throw new Error('Failed to load reply suggestions');
    return await res.json();
  };

  const chatWithInbox = async (query: string) => {
    const userMsg: ChatMessage = { role: 'user', content: query };
    const nextHistory = [...chatHistory, userMsg];
    setChatHistory(nextHistory);
    setChatLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: nextHistory,
          query,
          activeEmailId: activeEmail?.id ?? null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setChatHistory(prev => [...prev, { role: 'assistant', content: data.answer }]);

        if (data.suggestedAction) {
          const action = data.suggestedAction;
          if (action.type === 'create_task') {
            await createTask(action.params.title, 'Generated from AI chat context.', undefined, action.params.dueDate);
          } else if (action.type === 'add_event') {
            await createEvent(action.params.title, 'Generated from AI chat context.', undefined, action.params.start, action.params.attendees);
          } else if (action.type === 'archive') {
            await archiveEmail(action.params.emailId);
          } else if (action.type === 'mark_read') {
            await markAsRead(action.params.emailId, true);
          } else if (action.type === 'draft_reply' && action.params.emailId) {
            const email = emails.find(e => e.id === action.params.emailId);
            if (email) setActiveEmailState(email);
          }
        }
      } else {
        setChatHistory(prev => [...prev, { role: 'assistant', content: 'I hit a temporary issue reaching the assistant. Please try again in a moment.' }]);
      }
    } catch (err) {
      console.error('Chat with inbox failed:', err);
      setChatHistory(prev => [...prev, { role: 'assistant', content: 'I could not reach the AI service right now. Your inbox data is still available; try again shortly.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const clearChat = () => setChatHistory([]);

  // Task synchronization implementation
  const createTask = async (title: string, description = '', emailId?: string, dueDate?: string) => {
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, emailId, dueDate })
      });
      if (res.ok) {
        await fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';

    // Optimistic UI update
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t));

    try {
      await fetch(`${API_BASE}/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (err) {
      console.error(err);
    }
  };

  const deleteTask = async (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    try {
      await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error(err);
    }
  };

  // Calendar sync implementation
  const createEvent = async (title: string, description = '', emailId?: string, start?: string, attendees: string[] = []) => {
    try {
      const res = await fetch(`${API_BASE}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, emailId, start, attendees })
      });
      if (res.ok) {
        await fetchEvents();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Settings modification
  const updateSettings = async (updates: Partial<UserSettings>) => {
    try {
      const res = await fetch(`${API_BASE}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        setSettings(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Google OAuth flow entrypoint
  const loginOAuth = async () => {
    try {
      window.location.href = `${API_BASE}/auth/login`;
    } catch (err) {
      console.error('OAuth flow failure:', err);
    }
  };

  const logoutOAuth = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
      await fetchAuthStatus();
      await refreshEmails();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <EmailContext.Provider value={{
      emails,
      filteredEmails,
      activeEmail,
      tasks,
      events,
      settings,
      loading,
      error,
      activeFilter,
      authStatus,
      chatHistory,
      chatLoading,
      
      setActiveEmail,
      setActiveFilter,
      refreshEmails,
      markAsRead,
      toggleStar,
      archiveEmail,
      snoozeEmail,
      sendEmail,
      getReplySuggestions,
      chatWithInbox,
      clearChat,
      
      createTask,
      toggleTask,
      deleteTask,
      
      createEvent,
      
      updateSettings,
      loginOAuth,
      logoutOAuth
    }}>
      {children}
    </EmailContext.Provider>
  );
};

export const useEmail = () => {
  const context = useContext(EmailContext);
  if (context === undefined) throw new Error('useEmail must be used within an EmailProvider');
  return context;
};
