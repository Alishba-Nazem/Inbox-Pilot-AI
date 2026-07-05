import { GoogleGenerativeAI } from '@google/generative-ai';
import { CONFIG } from '../../config.js';
import { AIProvider } from './provider.js';
import { EmailAnalysisResult, ChatMessage, ChatResponse, ChatContext } from './types.js';
import { buildEmailContextForLLM, queryInbox } from './chatEngine.js';

export class GeminiProvider implements AIProvider {
  private genAI: GoogleGenerativeAI;

  private readonly allowedCategories = [
    'Work',
    'Internship',
    'Job',
    'Interview',
    'LinkedIn',
    'GitHub',
    'Finance',
    'Invoice',
    'Security',
    'OTP',
    'Promotion',
    'Newsletter',
    'Course',
    'Event',
    'Personal',
    'Spam',
    'Google',
    'Shopping',
    'Social'
  ];

  constructor() {
    this.genAI = new GoogleGenerativeAI(CONFIG.GEMINI_API_KEY);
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
    cleaned = cleaned.trim();
    // Sometimes there is leading or trailing junk around JSON
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }
    return cleaned;
  }

  private extractJson(text: string): string | null {
    try {
      const cleaned = this.cleanJson(text);
      JSON.parse(cleaned);
      return cleaned;
    } catch {
      // Attempt relaxed parsing or brace matching
      const cleaned = text.trim();
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        const candidate = cleaned.slice(start, end + 1);
        try {
          JSON.parse(candidate);
          return candidate;
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  private detectCategory(subject: string, body: string, from: string): string {
    const haystack = `${subject} ${body} ${from}`.toLowerCase();
    if (/\botp\b|one[-\s]?time\s+password|verification\s+code|2fa|two[-\s]?factor/i.test(haystack)) return 'OTP';
    if (/security|suspicious|password reset|signin alert|login alert|phishing|verify account/i.test(haystack)) return 'Security';
    if (/invoice|amount due|payment due|bill|billing|subscription|receipt/i.test(haystack)) return 'Invoice';
    if (/internship|intern\b/i.test(haystack)) return 'Internship';
    if (/interview|recruiter|hiring|talent|screening/i.test(haystack)) return 'Interview';
    if (/job\s+application|position|role|offer letter|career/i.test(haystack)) return 'Job';
    if (/linkedin/i.test(haystack)) return 'LinkedIn';
    if (/github|pull request|issue #|repository|commit/i.test(haystack)) return 'GitHub';
    if (/newsletter|digest|weekly update/i.test(haystack)) return 'Newsletter';
    if (/promo|discount|sale|offer ends|limited time/i.test(haystack)) return 'Promotion';
    if (/course|lesson|module|assignment|quiz|class/i.test(haystack)) return 'Course';
    if (/meeting|calendar|invite|zoom|google meet|teams/i.test(haystack)) return 'Event';
    if (/event|webinar|conference|summit/i.test(haystack)) return 'Event';
    if (/shipment|tracking|delivery|order #|arriving/i.test(haystack)) return 'Shopping';
    if (/amazon|flipkart|shop|cart|purchase/i.test(haystack)) return 'Shopping';
    if (/google|no-reply@google|accounts.google/i.test(haystack)) return 'Google';
    if (/finance|bank|transaction|statement|refund/i.test(haystack)) return 'Finance';
    if (/spam|claim prize|wire transfer|lottery|crypto giveaway/i.test(haystack)) return 'Spam';
    if (/social|friend request|commented|mentioned you/i.test(haystack)) return 'Social';
    if (/work|project|client|sprint|review|deadline/i.test(haystack)) return 'Work';
    return 'Personal';
  }

  private parseAnalysisFromLooseText(text: string, email: { subject: string; from: string; body: string }): Partial<EmailAnalysisResult> {
    const plain = text.replace(/\r/g, '').trim();
    const lines = plain.split('\n').map(l => l.trim()).filter(Boolean);
    const bulletLines = lines.filter(l => /^[-*•]/.test(l)).map(l => l.replace(/^[-*•]\s*/, ''));

    const summaryMatch = plain.match(/summary\s*[:\-]\s*([\s\S]*?)(?:\n\s*(?:priority|deadline|action|required|reply needed|category)\s*[:\-]|$)/i);
    const priorityMatch = plain.match(/priority\s*[:\-]\s*(high|medium|low|\d{1,3})/i);
    const deadlineMatch = plain.match(/deadline\s*[:\-]\s*([^\n]+)/i);
    const actionMatch = plain.match(/(?:action required|action items?)\s*[:\-]\s*([\s\S]*?)(?:\n\s*(?:deadline|priority|reply needed|category)\s*[:\-]|$)/i);
    const replyNeededMatch = plain.match(/reply\s*needed\s*[:\-]\s*(yes|no|true|false)/i);
    const companyMatch = plain.match(/company\s*[:\-]\s*([^\n]+)/i);
    const interviewDateMatch = plain.match(/interview\s*date\s*[:\-]\s*([^\n]+)/i);
    const salaryMatch = plain.match(/salary\s*[:\-]\s*([^\n]+)/i);
    const locationMatch = plain.match(/location\s*[:\-]\s*([^\n]+)/i);
    const links = Array.from(new Set((plain.match(/https?:\/\/[^\s)>]+/g) || [])));

    let summaryText = summaryMatch?.[1]?.trim() || '';
    if (!summaryText) {
      // Synthesize a summary satisfying our criteria
      const summaryParts = [];
      summaryParts.push(`About: ${email.subject}`);
      if (companyMatch?.[1]) summaryParts.push(`Company: ${companyMatch[1]}`);
      if (deadlineMatch?.[1]) summaryParts.push(`Deadline: ${deadlineMatch[1]}`);
      summaryText = summaryParts.join(' • ');
    }

    const actionItems = actionMatch?.[1]
      ? actionMatch[1].split(/\n|;|\.|•/).map(s => s.trim()).filter(Boolean).slice(0, 3)
      : bulletLines.slice(0, 3);

    let priorityScore = 55;
    const priorityRaw = (priorityMatch?.[1] || '').toLowerCase();
    if (priorityRaw === 'high') priorityScore = 85;
    else if (priorityRaw === 'medium') priorityScore = 60;
    else if (priorityRaw === 'low') priorityScore = 35;
    else if (priorityRaw) {
      const n = Number(priorityRaw);
      if (!Number.isNaN(n)) priorityScore = Math.max(0, Math.min(100, n));
    }

    const inferredCategory = this.detectCategory(email.subject, email.body, email.from);

    return {
      priorityScore,
      category: inferredCategory,
      isImportant: priorityScore >= 75,
      replyNeeded: replyNeededMatch ? /yes|true/i.test(replyNeededMatch[1]) : actionItems.length > 0,
      summary: {
        twoLine: summaryText,
        bulletPoints: (bulletLines.length > 0 ? bulletLines : lines.slice(0, 3)).slice(0, 3),
        keyPoints: lines.slice(0, 2)
      },
      actionItems,
      deadlines: {
        detected: deadlineMatch?.[1]?.trim() || null,
        countdown: null,
        timestamp: null
      },
      extractedInsights: {
        company: companyMatch?.[1]?.trim() || null,
        people: Array.from(new Set((`${email.from} ${plain}`.match(/[A-Z][a-z]+\s+[A-Z][a-z]+/g) || []).slice(0, 6))),
        meetingDate: null,
        interviewDate: interviewDateMatch?.[1]?.trim() || null,
        salary: salaryMatch?.[1]?.trim() || null,
        location: locationMatch?.[1]?.trim() || null,
        importantLinks: links,
        reasonReceived: null
      }
    };
  }

  private fallbackAnalysis(email: { subject: string; body: string }): EmailAnalysisResult {
    const urgentPattern = /urgent|asap|deadline|action required|immediate/i;
    const isUrgent = urgentPattern.test(`${email.subject} ${email.body}`);
    const score = isUrgent ? 85 : 45;
    const sentences = email.body
      .split(/(?<=[.!?])\s+/)
      .map(part => part.trim())
      .filter(part => part.length > 15);
    const leadSentence = sentences[0] || email.body.trim().slice(0, 160);
    
    // Auto-extract company name from subject or sender
    const companyMatch = email.subject.match(/at\s+([A-Za-z0-9\s]+)/i) || email.body.match(/from\s+([A-Za-z0-9\s]+)/i);
    const company = companyMatch ? companyMatch[1].trim().split(' ')[0] : 'Unknown';

    // Auto-extract dates
    const dateMatch = email.body.match(/(?:by|on|before)\s+([A-Za-z]+\s+\d{1,2}(?:\s*,\s*\d{4})?|\d{1,2}\s+[A-Za-z]+)/i);
    const deadline = dateMatch ? dateMatch[1] : null;

    // Create a 3 bullet points summary
    const bullets = [
      `About: ${email.subject.replace(/re:\s*/i, '')}`,
      `Details: ${leadSentence}`,
      deadline ? `Important date: ${deadline}` : `Focus: Routine communication`
    ].slice(0, 3);

    const summary = bullets.join(' • ');

    const links = Array.from(new Set((email.body.match(/https?:\/\/[^\s)>]+/g) || [])));
    const people = Array.from(new Set((email.body.match(/[A-Z][a-z]+\s+[A-Z][a-z]+/g) || []).slice(0, 6)));
    const category = this.detectCategory(email.subject, email.body, '');

    return {
      priorityScore: score,
      category,
      sentiment: isUrgent ? 'Urgent' : 'Neutral',
      isImportant: isUrgent,
      replyNeeded: isUrgent,
      summary: {
        twoLine: summary,
        bulletPoints: bullets,
        keyPoints: sentences.slice(0, 2)
      },
      actionItems: isUrgent ? ['Review this email and respond if needed'] : [],
      deadlines: {
        detected: deadline,
        countdown: deadline ? 'Upcoming' : null,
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
        company: company !== 'Unknown' ? company : null,
        role: null,
        stage: null
      },
      spamWarning: {
        isSpam: false,
        reason: null
      },
      extractedInsights: {
        company: company !== 'Unknown' ? company : null,
        people,
        meetingDate: null,
        interviewDate: null,
        salary: email.body.match(/\$\s?\d[\d,]*(?:\.\d{2})?/i)?.[0] || null,
        location: null,
        importantLinks: links,
        reasonReceived: null
      },
      readTimeEstimate: '1 min read',
      relationshipScore: 50
    };
  }

  private normalizeAnalysis(
    analysis: Partial<EmailAnalysisResult>,
    email: { subject: string; from: string; body: string; date: string }
  ): EmailAnalysisResult {
    const fallback = this.fallbackAnalysis(email);
    const fallbackInvoice = fallback.invoiceInfo ?? {
      isInvoice: false,
      amount: null,
      dueDate: null,
      invoiceNumber: null,
      vendor: null
    };
    const fallbackMeeting = fallback.meetingInfo ?? {
      isMeeting: false,
      title: null,
      date: null,
      time: null,
      attendees: [],
      agenda: null
    };
    const fallbackJob = fallback.jobApplicationInfo ?? {
      isJobApplication: false,
      company: null,
      role: null,
      stage: null
    };
    const fallbackInsights = fallback.extractedInsights ?? {
      company: null,
      people: [],
      meetingDate: null,
      interviewDate: null,
      salary: null,
      location: null,
      importantLinks: [],
      reasonReceived: null
    };

    const normalizedCategory = analysis.category && this.allowedCategories.includes(analysis.category)
      ? analysis.category
      : this.detectCategory(email.subject, email.body, email.from);

    return {
      ...fallback,
      ...analysis,
      category: normalizedCategory,
      replyNeeded: analysis.replyNeeded ?? fallback.replyNeeded ?? false,
      summary: {
        twoLine: analysis.summary?.twoLine ?? fallback.summary.twoLine,
        bulletPoints: (analysis.summary?.bulletPoints ?? fallback.summary.bulletPoints).slice(0, 3),
        keyPoints: (analysis.summary?.keyPoints ?? fallback.summary.keyPoints).slice(0, 2)
      },
      deadlines: {
        ...fallback.deadlines,
        ...(analysis.deadlines || {})
      },
      invoiceInfo: analysis.invoiceInfo === null
        ? null
        : {
            isInvoice: analysis.invoiceInfo?.isInvoice ?? fallbackInvoice.isInvoice,
            amount: analysis.invoiceInfo?.amount ?? fallbackInvoice.amount,
            dueDate: analysis.invoiceInfo?.dueDate ?? fallbackInvoice.dueDate,
            invoiceNumber: analysis.invoiceInfo?.invoiceNumber ?? fallbackInvoice.invoiceNumber,
            vendor: analysis.invoiceInfo?.vendor ?? fallbackInvoice.vendor
          },
      meetingInfo: analysis.meetingInfo === null
        ? null
        : {
            isMeeting: analysis.meetingInfo?.isMeeting ?? fallbackMeeting.isMeeting,
            title: analysis.meetingInfo?.title ?? fallbackMeeting.title,
            date: analysis.meetingInfo?.date ?? fallbackMeeting.date,
            time: analysis.meetingInfo?.time ?? fallbackMeeting.time,
            attendees: analysis.meetingInfo?.attendees ?? fallbackMeeting.attendees,
            agenda: analysis.meetingInfo?.agenda ?? fallbackMeeting.agenda
          },
      jobApplicationInfo: analysis.jobApplicationInfo === null
        ? null
        : {
            isJobApplication: analysis.jobApplicationInfo?.isJobApplication ?? fallbackJob.isJobApplication,
            company: analysis.jobApplicationInfo?.company ?? fallbackJob.company,
            role: analysis.jobApplicationInfo?.role ?? fallbackJob.role,
            stage: analysis.jobApplicationInfo?.stage ?? fallbackJob.stage
          },
      spamWarning: {
        ...fallback.spamWarning,
        ...(analysis.spamWarning || {})
      },
      extractedInsights: {
        ...fallbackInsights,
        company: analysis.extractedInsights?.company ?? fallbackInsights.company,
        people: analysis.extractedInsights?.people ?? fallbackInsights.people,
        meetingDate: analysis.extractedInsights?.meetingDate ?? fallbackInsights.meetingDate,
        interviewDate: analysis.extractedInsights?.interviewDate ?? fallbackInsights.interviewDate,
        salary: analysis.extractedInsights?.salary ?? fallbackInsights.salary,
        location: analysis.extractedInsights?.location ?? fallbackInsights.location,
        importantLinks: analysis.extractedInsights?.importantLinks ?? fallbackInsights.importantLinks,
        reasonReceived: analysis.extractedInsights?.reasonReceived ?? fallbackInsights.reasonReceived
      }
    };
  }

  async analyzeEmail(email: {
    subject: string;
    from: string;
    body: string;
    date: string;
  }): Promise<EmailAnalysisResult> {
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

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
  "priorityScore": number (0 to 100 representing how urgent/important it is based on deadlines, keywords, VIP sender, etc),
  "category": string (Must be one of: "Work", "Internship", "Job", "Interview", "LinkedIn", "GitHub", "Finance", "Invoice", "Security", "OTP", "Promotion", "Newsletter", "Course", "Event", "Personal", "Spam", "Google", "Shopping", "Social"),
  "sentiment": string (Must be one of: "Positive", "Neutral", "Negative", "Urgent", "Excited", "Complaint"),
  "isImportant": boolean (true if priorityScore >= 75 or has urgent deadlines/important senders),
  "replyNeeded": boolean,
  "summary": {
    "twoLine": "Generate a concise bulleted summary combining: what the email is about, why it matters, what the user should do, dates/deadlines, company name, and key action items. Keep it short.",
    "bulletPoints": ["What is it about (bullet 1)", "Why it matters & dates (bullet 2)", "What to do & action items (bullet 3)"],
    "keyPoints": ["important take-away 1", "important take-away 2"]
  },
  "actionItems": ["action item 1", "action item 2"],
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
    "attendees": ["attendee email or name 1", "attendee email or name 2"],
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
  "extractedInsights": {
    "company": "company name or null",
    "people": ["person 1", "person 2"],
    "meetingDate": "meeting date text or null",
    "interviewDate": "interview date text or null",
    "salary": "salary text or null",
    "location": "location text or null",
    "importantLinks": ["url1", "url2"],
    "reasonReceived": "why this email was sent to the user"
  },
  "readTimeEstimate": "estimated reading time (e.g. '1 min read', '5 min read')",
  "relationshipScore": number (0 to 100 rating based on tone, sender context, and apparent interaction closeness)
}
`;

    try {
      const response = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });

      const text = response.response.text();
      const jsonText = this.extractJson(text);
      if (jsonText) {
        const parsed = JSON.parse(jsonText) as Partial<EmailAnalysisResult>;
        return this.normalizeAnalysis(parsed, email);
      }

      // Gemini may return markdown/plain text despite JSON mode.
      const looseParsed = this.parseAnalysisFromLooseText(text, email);
      return this.normalizeAnalysis(looseParsed, email);
    } catch (err) {
      console.error('Failed to parse Gemini response in analyzeEmail, using fallback logic:', err);
      return this.fallbackAnalysis(email);
    }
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
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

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

Respond strictly with JSON matching this structure (no other text, no markdown block formatting other than raw JSON):
{
  "professional": "reply draft",
  "friendly": "reply draft",
  "short": "reply draft",
  "formal": "reply draft"
}
`;

    try {
      const response = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      });
      const text = response.response.text();
      return JSON.parse(this.cleanJson(text));
    } catch (err) {
      console.error('Failed to parse suggestions from Gemini:', err);
      return {
        professional: 'Thank you for your message. I have received it and will look into it shortly.',
        friendly: 'Thanks for reaching out! I will check this out and get back to you soon.',
        short: 'Got it, thank you!',
        formal: 'Dear Sender, thank you for your communication. I shall review your message and provide a formal response in due course.'
      };
    }
  }

  async chatWithInbox(
    history: ChatMessage[],
    currentQuery: string,
    emails: any[],
    context?: ChatContext
  ): Promise<ChatResponse> {
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const emailSummaries = buildEmailContextForLLM(emails);
    const activeEmail = context?.activeEmailId
      ? emails.find((e: any) => e.id === context.activeEmailId)
      : null;

    const activeContext = activeEmail
      ? `\nCurrently selected email:\nID: ${activeEmail.id}\nFrom: ${activeEmail.from}\nSubject: ${activeEmail.subject}\nDate: ${activeEmail.date}\nCategory: ${activeEmail.category}\nPriority Score: ${activeEmail.priorityScore}/100\nIs Important: ${activeEmail.isImportant}\nReply Needed: ${activeEmail.replyNeeded}\nSummary: ${activeEmail.summary?.twoLine || ''}\nAction items: ${activeEmail.actionItems?.join('; ') || 'None'}\nBody: ${activeEmail.body}`
      : '';

    const chatHistoryText = history.map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join('\n');

    const prompt = `
You are InboxPilot's Chat Copilot, a highly intelligent and conversational AI assistant similar to ChatGPT.
You have access to the user's active inbox email list metadata, and the currently selected/opened email.

If the user asks questions with pronouns or implicitly referring to an email (e.g., "summarize this", "explain this", "what is this", "should I reply", "is this important", "what should I do", "who sent this", "what is the deadline", "what company is this", "what salary is mentioned", "extract action items", "draft reply", "reply professionally", "reply casually", "extract deadlines", "extract action items"), they are referring to the currently selected email. Respond using the full content and details of the selected email.

Selected Email details:
${activeEmail ? activeContext : 'No email is currently selected.'}

Inbox Email List Metadata:
${emailSummaries}

Guidelines:
1. Speak conversationally and directly. Do not output code fences unless asked. Use formatting (bolding, lists) to present details beautifully.
2. If the user asks for actions like drafting a reply, creating a task, adding an event, archiving or marking read, you must suggest the appropriate action using the "suggestedAction" field of the JSON.
3. Be smart and helpful, just like ChatGPT.
4. Never output "Sorry I could not process that request" unless a system error occurred.

CONVERSATION HISTORY:
${chatHistoryText}

USER QUERY: "${currentQuery}"

Respond strictly with a JSON object in this format:
{
  "answer": "Your markdown answer here. Keep it detailed, helpful, and natural.",
  "suggestedAction": {
    "type": "create_task" | "add_event" | "draft_reply" | "archive" | "mark_read" | null,
    "params": {
      // For create_task: { "title": "...", "dueDate": "ISO Date" }
      // For add_event: { "title": "...", "start": "ISO Date", "attendees": [...] }
      // For draft_reply: { "emailId": "..." }
      // For archive: { "emailId": "..." }
      // For mark_read: { "emailId": "..." }
    }
  } or null
}
`;

    try {
      const response = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      });
      const text = response.response.text();
      const jsonText = this.extractJson(text);
      if (!jsonText) {
        throw new Error('Gemini returned non-JSON chat output.');
      }
      return JSON.parse(jsonText) as ChatResponse;
    } catch (err) {
      console.error('Gemini chat failed, falling back to metadata engine:', err);
      return queryInbox(currentQuery, emails, { activeEmailId: context?.activeEmailId });
    }
  }
}
