import fs from 'fs';
import { CONFIG } from '../config.js';

export interface EmailAIMetadata {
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
  
  // AI Processed Results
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
  readTimeEstimate: string; // e.g. "2 min read"
  relationshipScore: number; // 0-100 sender relationship rating

  // User States
  isRead: boolean;
  isStarred: boolean;
  isArchived: boolean;
  isSnoozed: boolean;
  snoozeUntil: string | null;
  labels: string[];
  analysisVersion?: string;
}

export interface ReplySuggestions {
  professional: string;
  friendly: string;
  short: string;
  formal: string;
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

export interface DatabaseSchema {
  emails: Record<string, EmailAIMetadata>;
  replyCache: Record<string, ReplySuggestions>;
  settings: UserSettings;
  tasks: TaskItem[];
  events: CalendarEvent[];
}

const defaultSchema: DatabaseSchema = {
  emails: {},
  replyCache: {},
  settings: {
    vipContacts: ['boss@work.com', 'client@agency.com', 'family@home.net'],
    darkMode: true,
    customLabels: ['Job Application', 'Interview', 'Invoices', 'Work', 'Personal'],
    replySignature: 'Sent via InboxPilot AI'
  },
  tasks: [],
  events: []
};

class DatabaseService {
  private data: DatabaseSchema = { ...defaultSchema };

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(CONFIG.DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(CONFIG.DB_FILE_PATH, 'utf8');
        const parsed = JSON.parse(fileContent);
        this.data = { ...defaultSchema, ...parsed, replyCache: parsed.replyCache || {} };
      } else {
        this.save();
      }
    } catch (err) {
      console.error('Error loading local database, resetting to default:', err);
      this.data = { ...defaultSchema };
      this.save();
    }
  }

  private save() {
    try {
      fs.writeFileSync(CONFIG.DB_FILE_PATH, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to save to local database:', err);
    }
  }

  // Email API
  public getEmail(id: string): EmailAIMetadata | null {
    return this.data.emails[id] || null;
  }

  public getEmails(): EmailAIMetadata[] {
    return Object.values(this.data.emails);
  }

  public saveEmail(email: EmailAIMetadata) {
    this.data.emails[email.id] = email;
    this.save();
  }

  public updateEmail(id: string, updates: Partial<EmailAIMetadata>) {
    if (this.data.emails[id]) {
      this.data.emails[id] = { ...this.data.emails[id], ...updates };
      this.save();
    }
  }

  // Reply suggestion cache
  public getReplyCache(id: string): ReplySuggestions | null {
    return this.data.replyCache[id] || null;
  }

  public saveReplyCache(id: string, suggestions: ReplySuggestions) {
    this.data.replyCache[id] = suggestions;
    this.save();
  }

  public isEmailCacheValid(id: string, version: string): boolean {
    const email = this.data.emails[id];
    if (!email) return false;
    if (email.summary?.twoLine?.includes('Failed to parse')) return false;
    return email.analysisVersion === version;
  }

  // Settings
  public getSettings(): UserSettings {
    return this.data.settings;
  }

  public updateSettings(updates: Partial<UserSettings>) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
  }

  // Tasks
  public getTasks(): TaskItem[] {
    return this.data.tasks;
  }

  public addTask(task: Omit<TaskItem, 'id' | 'createdAt'>): TaskItem {
    const newTask: TaskItem = {
      ...task,
      id: 'task_' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    this.data.tasks.push(newTask);
    this.save();
    return newTask;
  }

  public updateTask(id: string, updates: Partial<TaskItem>) {
    const index = this.data.tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      this.data.tasks[index] = { ...this.data.tasks[index], ...updates };
      this.save();
    }
  }

  public deleteTask(id: string) {
    this.data.tasks = this.data.tasks.filter(t => t.id !== id);
    this.save();
  }

  // Events
  public getEvents(): CalendarEvent[] {
    return this.data.events;
  }

  public addEvent(event: Omit<CalendarEvent, 'id' | 'createdAt'>): CalendarEvent {
    const newEvent: CalendarEvent = {
      ...event,
      id: 'evt_' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    this.data.events.push(newEvent);
    this.save();
    return newEvent;
  }
}

export const db = new DatabaseService();
export default db;
