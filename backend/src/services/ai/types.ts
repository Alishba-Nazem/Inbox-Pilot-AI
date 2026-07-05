export interface EmailAnalysisResult {
  priorityScore: number; // 0-100
  category: string;      // Work, Internship, Job, Interview, LinkedIn, GitHub, Finance, Invoice, Security, OTP, Promotion, Newsletter, Course, Event, Personal, Spam, Google, Shopping, Social, Meetings, Delivery, Bills, Education, Travel
  sentiment: string;     // Positive, Neutral, Negative, Urgent, Excited, Complaint
  isImportant: boolean;
  replyNeeded?: boolean;
  summary: {
    twoLine: string;
    bulletPoints: string[];
    keyPoints: string[];
  };
  actionItems: string[];
  deadlines: {
    detected: string | null; // e.g. "Friday at 2 PM" or "June 20"
    countdown: string | null; // e.g. "23 hours left"
    timestamp: string | null; // ISO Date String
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
  readTimeEstimate: string; // e.g., "3 min read"
  relationshipScore: number; // 0-100 sender relationship rating
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatContext {
  activeEmailId?: string | null;
}

export interface ChatResponse {
  answer: string;
  suggestedAction?: {
    type: 'create_task' | 'add_event' | 'draft_reply' | 'archive' | 'mark_read';
    params: any;
  } | null;
}
