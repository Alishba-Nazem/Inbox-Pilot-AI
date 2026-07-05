import { OpenAI } from 'openai';
import { CONFIG } from '../../config.js';
import { AIProvider } from './provider.js';
import { EmailAnalysisResult, ChatMessage, ChatResponse, ChatContext } from './types.js';
import { buildEmailContextForLLM, queryInbox } from './chatEngine.js';

export class OpenAIProvider implements AIProvider {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({ apiKey: CONFIG.OPENAI_API_KEY });
  }

  private cleanJson(text: string): string {
    let cleaned = text.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.substring(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.substring(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }
    return cleaned.trim();
  }

  async analyzeEmail(email: {
    subject: string;
    from: string;
    body: string;
    date: string;
  }): Promise<EmailAnalysisResult> {
    const prompt = `
You are InboxPilot, an advanced AI email assistant. Analyze the following email:
Date: ${email.date}
Sender: ${email.from}
Subject: ${email.subject}
Body:
${email.body}

Produce a strict JSON response. Do not include any text other than valid JSON.
The JSON must adhere EXACTLY to this schema:
{
  "priorityScore": number (0 to 100 representing how urgent/important it is based on deadlines, key keywords, VIP sender, etc),
  "category": string (Must be one of: "Work", "Finance", "Shopping", "Education", "Personal", "Meetings", "Delivery", "Bills", "Social", "Promotions", "Security", "Travel"),
  "sentiment": string (Must be one of: "Positive", "Neutral", "Negative", "Urgent", "Excited", "Complaint"),
  "isImportant": boolean (true if priorityScore >= 75 or has urgent deadlines/important senders),
  "summary": {
    "twoLine": "Exactly 1 or 2 lines summarizing the email context",
    "bulletPoints": ["bullet point 1", "bullet point 2", "bullet point 3"],
    "keyPoints": ["important take-away 1", "important take-away 2"]
  },
  "actionItems": ["action item 1", "action item 2"], // empty list if no action needed
  "deadlines": {
    "detected": "detected deadline text (e.g. 'Friday at 2 PM' or 'June 20') or null if none",
    "countdown": "estimated remaining time (e.g. '23 hours left', '4 days left') or null if none",
    "timestamp": "ISO Date String representation of the deadline or null if none"
  },
  "invoiceInfo": {
    "isInvoice": boolean,
    "amount": "amount string (e.g., '$150.00') or null",
    "dueDate": "ISO Date or date string or null",
    "invoiceNumber": "invoice number string or null",
    "vendor": "vendor/billing company name or null"
  },
  "meetingInfo": {
    "isMeeting": boolean,
    "title": "meeting title or null",
    "date": "meeting date or null",
    "time": "meeting time or null",
    "attendees": ["attendee email or name 1", "attendee email or name 2"], // empty if none
    "agenda": "agenda summary or null"
  },
  "jobApplicationInfo": {
    "isJobApplication": boolean,
    "company": "company name or null",
    "role": "applied role or null",
    "stage": "applied" | "interview" | "offer" | "rejected" | "follow-up" | null
  },
  "spamWarning": {
    "isSpam": boolean,
    "reason": "reason why it is flagged as spam/phishing (e.g. urgent payment, unknown sender, suspicious links) or null if not spam"
  },
  "readTimeEstimate": "estimated reading time (e.g. '1 min read', '5 min read')",
  "relationshipScore": number (0 to 100 rating based on tone, sender context, and apparent interaction closeness)
}
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' }
      });

      const text = response.choices[0].message.content || '{}';
      return JSON.parse(text) as EmailAnalysisResult;
    } catch (err) {
      console.error('Failed to parse OpenAI response in analyzeEmail:', err);
      return this.getFallbackAnalysis(email);
    }
  }

  private getFallbackAnalysis(email: { subject: string; body: string }): EmailAnalysisResult {
    const isUrgent = /urgent|asap|deadline|action required|immediate/i.test(email.subject + ' ' + email.body);
    const score = isUrgent ? 85 : 45;
    const sentences = email.body
      .split(/(?<=[.!?])\s+/)
      .map(part => part.trim())
      .filter(part => part.length > 20);
    const leadSentence = sentences[0] || email.body.trim().slice(0, 160);
    const summary = leadSentence
      ? `${email.subject}. ${leadSentence}`.replace(/\s+/g, ' ').trim()
      : email.subject;
    
    return {
      priorityScore: score,
      category: 'Work',
      sentiment: isUrgent ? 'Urgent' : 'Neutral',
      isImportant: isUrgent,
      summary: {
        twoLine: summary,
        bulletPoints: sentences.slice(0, 3),
        keyPoints: sentences.slice(0, 2)
      },
      actionItems: isUrgent ? ['Review this urgent email'] : [],
      deadlines: {
        detected: null,
        countdown: null,
        timestamp: null
      },
      invoiceInfo: {
        isInvoice: false,
        amount: null,
        dueDate: null,
        invoiceNumber: null,
        vendor: null
      },
      meetingInfo: {
        isMeeting: false,
        title: null,
        date: null,
        time: null,
        attendees: [],
        agenda: null
      },
      jobApplicationInfo: {
        isJobApplication: false,
        company: null,
        role: null,
        stage: null
      },
      spamWarning: {
        isSpam: false,
        reason: null
      },
      readTimeEstimate: '1 min read',
      relationshipScore: 50
    };
  }

  async generateReplySuggestions(email: {
    subject: string;
    from: string;
    body: string;
  }): Promise<{
    professional: string;
    friendly: string;
    short: string;
    formal: string;
  }> {
    const prompt = `
You are InboxPilot reply generator. Read this email:
Sender: ${email.from}
Subject: ${email.subject}
Body:
${email.body}

Generate 4 short reply suggestions in various styles:
- professional: Polite, professional, and clear.
- friendly: Warm, helpful, and conversational.
- short: Direct, rapid, one-sentence confirmation.
- formal: Respectful, traditional business communication.

Respond strictly with JSON matching this structure (no other text):
{
  "professional": "reply draft",
  "friendly": "reply draft",
  "short": "reply draft",
  "formal": "reply draft"
}
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' }
      });
      const text = response.choices[0].message.content || '{}';
      return JSON.parse(text);
    } catch (err) {
      console.error('Failed to parse suggestions from OpenAI:', err);
      return {
        professional: 'Thank you for your message. I have received it and will look into it shortly.',
        friendly: 'Thanks for reaching out! I will check this out and get back to you soon.',
        short: 'Got it, thank you!',
        formal: 'Dear Sender, thank you for your communication. I shall review your message and provide a response.'
      };
    }
  }

  async chatWithInbox(
    history: ChatMessage[],
    currentQuery: string,
    emails: any[],
    context?: ChatContext
  ): Promise<ChatResponse> {
    const emailSummaries = buildEmailContextForLLM(emails);
    const activeEmail = context?.activeEmailId
      ? emails.find((e: any) => e.id === context.activeEmailId)
      : null;
    const activeContext = activeEmail
      ? `\nCurrently selected email: "${activeEmail.subject}" (ID: ${activeEmail.id})`
      : '';

    const chatHistoryText = history.map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n');

    const prompt = `
You are InboxPilot's Chat Copilot. Answer using ONLY the email metadata below.

EMAIL METADATA:
${emailSummaries}
${activeContext}

CONVERSATION:
${chatHistoryText}

USER QUERY: "${currentQuery}"

Respond with JSON: { "answer": "markdown answer", "suggestedAction": null or { "type": "...", "params": {} } }
`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' }
      });
      const text = response.choices[0].message.content || '{}';
      return JSON.parse(text) as ChatResponse;
    } catch (err) {
      console.error('OpenAI chat failed, falling back to metadata engine:', err);
      return queryInbox(currentQuery, emails, { activeEmailId: context?.activeEmailId });
    }
  }
}
