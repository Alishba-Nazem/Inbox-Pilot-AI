import { ChatResponse } from './types.js';
import { EmailAIMetadata, db } from '../db.js';

export interface ChatEngineContext {
  activeEmailId?: string | null;
}

function senderName(from: string): string {
  return from.split('<')[0].trim() || from;
}

function normalizeSearchableText(email: EmailAIMetadata): string {
  const summary = email.summary || { twoLine: '', bulletPoints: [], keyPoints: [] };
  const invoice = email.invoiceInfo;
  const meeting = email.meetingInfo;
  const job = email.jobApplicationInfo;
  const extracted = email.extractedInsights;

  const parts = [
    email.subject,
    email.from,
    email.to,
    email.body,
    email.bodyPlain || '',
    email.bodyHtml || '',
    email.snippet,
    email.category,
    email.sentiment,
    String(email.priorityScore),
    summary.twoLine,
    summary.bulletPoints.join(' '),
    summary.keyPoints.join(' '),
    email.actionItems.join(' '),
    email.labels.join(' '),
    email.deadlines?.detected || '',
    email.deadlines?.countdown || '',
    invoice?.vendor || '',
    invoice?.amount || '',
    meeting?.title || '',
    meeting?.agenda || '',
    job?.company || '',
    job?.role || '',
    extracted?.company || '',
    extracted?.people?.join(' ') || '',
    extracted?.meetingDate || '',
    extracted?.interviewDate || '',
    extracted?.salary || '',
    extracted?.location || '',
    extracted?.importantLinks?.join(' ') || '',
    email.replyNeeded ? 'reply needed' : 'no reply needed'
  ];

  // Injected category-specific search terms for absolute search coverage
  const cat = email.category.toLowerCase();
  if (cat === 'work') parts.push('work job project task assignment client');
  if (cat === 'internship') parts.push('internship intern placement vocational fall summer spring');
  if (cat === 'job') parts.push('job career position role application offer');
  if (cat === 'interview') parts.push('interview schedule recruiter call meeting screening screen');
  if (cat === 'linkedin') parts.push('linkedin social connection network profile message');
  if (cat === 'github') parts.push('github code pull request commit repo issue branch repository git');
  if (cat === 'finance') parts.push('finance bank payment transaction statement refund billing');
  if (cat === 'invoice') parts.push('invoice bill payment amount due receipt account pay vendor fee');
  if (cat === 'security') parts.push('security login password reset alert unauthorized suspicious verify authentication');
  if (cat === 'otp') parts.push('otp code verification password factor one-time pin 2fa login auth');
  if (cat === 'promotion') parts.push('promotion discount promo offer sale newsletter coupon marketing');
  if (cat === 'newsletter') parts.push('newsletter weekly digest update article subscription read info');
  if (cat === 'course') parts.push('course learning class assignment university education lecture module quiz');
  if (cat === 'event') parts.push('event calendar meeting invite schedule rsvp zoom teams meet conference');
  if (cat === 'personal') parts.push('personal private friend family chat casual message');
  if (cat === 'spam') parts.push('spam junk unsubscribe offer claim prize lottery fraud phishing');
  if (cat === 'google') parts.push('google calendar meet workspace accounts drive gmail');
  if (cat === 'shopping') parts.push('shopping store order purchase checkout cart delivery package');
  if (cat === 'social') parts.push('social facebook instagram twitter thread follow connection friend');

  return parts.join(' ').toLowerCase();
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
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
}

function fuzzyMatch(haystack: string, term: string): boolean {
  const normalizedTerm = term.toLowerCase().trim();
  if (!normalizedTerm) return false;
  if (haystack.includes(normalizedTerm)) return true;
  const tokens = haystack.split(/[^a-z0-9]+/i).filter(Boolean);
  const termTokens = normalizedTerm.split(/[^a-z0-9]+/i).filter(Boolean);
  return termTokens.every(tt =>
    tokens.some(ht => ht.includes(tt) || tt.includes(ht) || levenshteinDistance(ht, tt) <= 1)
  );
}

function matchesSearchTerm(email: EmailAIMetadata, term: string): boolean {
  const normalizedTerm = term.toLowerCase().trim();
  if (!normalizedTerm) return false;
  const haystack = normalizeSearchableText(email);
  return fuzzyMatch(haystack, normalizedTerm);
}

function searchEmails(emails: EmailAIMetadata[], term: string): EmailAIMetadata[] {
  const normalized = term.toLowerCase().trim();
  if (!normalized) return [];
  return emails.filter(email => matchesSearchTerm(email, normalized));
}

function extractSearchTerm(query: string): string | null {
  const patterns = [
    /(?:search|find|show|look for|locate)\s+(?:emails?\s+)?(about|for|from|mentioning|containing|with)?\s*(.+)$/i,
    /(?:which|what)\s+emails?\s+(?:mention|mentioning|about|with|contain|contains)\s+(.+)$/i,
    /(?:emails?\s+about|emails?\s+from)\s+(.+)$/i
  ];

  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match?.[2]) {
      return match[2].replace(/[?.!,]+$/g, '').trim();
    }
    if (match?.[1]) {
      return match[1].replace(/[?.!,]+$/g, '').trim();
    }
  }

  return null;
}

function detectActiveEmailIntent(q: string): boolean {
  const queryLower = q.toLowerCase();
  
  // Specific indicators that user wants inbox-level summaries/searches
  const inboxKeywords = [
    "today's emails", "today's email", "summarize today", "summarise today", "all emails",
    "unread", "important emails", "urgent emails", "priority emails",
    "work emails", "finance emails", "personal emails", "all deadlines",
    "action required emails", "unread emails", "search ", "find ", "look for "
  ];
  
  if (inboxKeywords.some(keyword => queryLower.includes(keyword))) {
    return false;
  }
  
  // Active email indicators
  return (
    queryLower.includes('this') ||
    queryLower.includes('it') ||
    queryLower.includes('explain') ||
    queryLower.includes('summarize') ||
    queryLower.includes('summarise') ||
    queryLower.includes('deadline') ||
    queryLower.includes('action') ||
    queryLower.includes('todo') ||
    queryLower.includes('reply') ||
    queryLower.includes('who') ||
    queryLower.includes('why') ||
    queryLower.includes('extract') ||
    queryLower.includes('salary') ||
    queryLower.includes('company') ||
    queryLower.includes('interview') ||
    queryLower.includes('ignore') ||
    queryLower.includes('important') ||
    queryLower.includes('about')
  );
}

function answerAboutActiveEmail(activeEmail: EmailAIMetadata, q: string): ChatResponse {
  const summary = activeEmail.summary?.twoLine || 'No summary available.';
  const bullets = activeEmail.summary?.bulletPoints || [];
  const actionItems = activeEmail.actionItems || [];
  const insights = activeEmail.extractedInsights;

  if (q.includes('who sent this') || q.includes('sender') || q.includes('who sent')) {
    return {
      answer: `This email was sent by **${activeEmail.from}**${activeEmail.to ? ` to **${activeEmail.to}**` : ''}.`,
      suggestedAction: null,
    };
  }

  if (q.includes('deadline') || q.includes('due')) {
    return {
      answer: activeEmail.deadlines?.detected
        ? `The deadline looks like **${activeEmail.deadlines.detected}**${activeEmail.deadlines.countdown ? ` (${activeEmail.deadlines.countdown})` : ''}.`
        : `I don't see a clear deadline in this email.`,
      suggestedAction: null,
    };
  }

  if (q.includes('why did i receive') || q.includes('why receive') || q.includes('reason')) {
    return {
      answer: insights?.reasonReceived
        ? insights.reasonReceived
        : `You likely received this because it relates to **${activeEmail.category}** and includes: ${summary}`,
      suggestedAction: null,
    };
  }

  if (q.includes('action items') || q.includes('action item') || q.includes('todo') || q.includes('to-do')) {
    return {
      answer: actionItems.length > 0
        ? `Here are the extracted action items:\n\n${actionItems.map(item => `• ${item}`).join('\n')}`
        : `No explicit action items were found in this email.`,
      suggestedAction: null,
    };
  }

  if (q.includes('interview')) {
    return {
      answer: insights?.interviewDate
        ? `Interview date: **${insights.interviewDate}**`
        : `No explicit interview date was detected in this email.`,
      suggestedAction: null,
    };
  }

  if (q.includes('company')) {
    return {
      answer: (insights?.company || activeEmail.jobApplicationInfo?.company)
        ? `Detected company: **${insights?.company || activeEmail.jobApplicationInfo?.company}**`
        : `I could not confidently detect a company name in this email.`,
      suggestedAction: null,
    };
  }

  if (q.includes('salary')) {
    return {
      answer: insights?.salary
        ? `Detected salary: **${insights.salary}**`
        : `No salary value was detected in this email.`,
      suggestedAction: null,
    };
  }

  if (q.includes('ignore')) {
    const safeToIgnore = !activeEmail.isImportant && actionItems.length === 0 && !activeEmail.deadlines?.detected;
    return {
      answer: safeToIgnore
        ? `You can probably ignore this for now. It doesn't look urgent.`
        : `I would not ignore this. It has ${activeEmail.isImportant ? 'an important priority' : 'actionable content'}${activeEmail.deadlines?.detected ? ` and a deadline (${activeEmail.deadlines.detected})` : ''}.`,
      suggestedAction: safeToIgnore ? null : { type: 'create_task', params: { title: `Review: ${activeEmail.subject}`, dueDate: activeEmail.deadlines?.timestamp } },
    };
  }

  if (q.includes('draft') || q.includes('reply')) {
    return {
      answer: `I can help draft a reply for **${activeEmail.subject}**. Open the reply suggestions or ask me to draft one in a specific tone.`,
      suggestedAction: { type: 'draft_reply', params: { emailId: activeEmail.id } },
    };
  }

  if (q.includes('is this important') || q.includes('why important') || q.includes('phishing') || q.includes('spam')) {
    const spam = activeEmail.spamWarning?.isSpam;
    const spamText = spam ? `\n\n**Warning**: This email is flagged as potential Spam/Phishing: _${activeEmail.spamWarning?.reason}_` : '';
    return {
      answer: `**${activeEmail.subject}** looks ${activeEmail.isImportant ? 'important' : 'routine'} because it has a priority score of ${activeEmail.priorityScore}/100${activeEmail.deadlines?.detected ? ` and a deadline of ${activeEmail.deadlines.detected}` : ''}.${spamText}\n\n**Summary:** ${summary}`,
      suggestedAction: null,
    };
  }

  // General details summary response
  const detailLines = bullets.length > 0
    ? bullets.map(point => `• ${point}`).join('\n')
    : actionItems.length > 0
      ? actionItems.map(point => `• ${point}`).join('\n')
      : `• ${summary}`;

  return {
    answer: `### Active Email Summary:\n**${activeEmail.subject}**\n\n**Summary:**\n${detailLines}\n\n**Category:** ${activeEmail.category} | **Priority:** ${activeEmail.priorityScore}/100`,
    suggestedAction: null,
  };
}

function isToday(dateStr: string): boolean {
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

function findActiveEmail(emails: EmailAIMetadata[], context: ChatEngineContext): EmailAIMetadata | null {
  if (!context.activeEmailId) return null;
  return emails.find(e => e.id === context.activeEmailId) || db.getEmail(context.activeEmailId);
}

function formatList(emails: EmailAIMetadata[], detail = false): string {
  return emails
    .map(e => {
      if (detail) {
        const lines = [
          `**${e.subject}**`,
          `  From: ${senderName(e.from)} | Priority: ${e.priorityScore} | ${e.category}`,
          `  ${e.summary.twoLine}`,
        ];
        if (e.deadlines?.detected) lines.push(`  Deadline: ${e.deadlines.detected}`);
        if (e.actionItems?.length) lines.push(`  Actions: ${e.actionItems.join('; ')}`);
        return lines.join('\n');
      }
      return `• **${e.subject}** — ${senderName(e.from)} (Score: ${e.priorityScore}, ${e.category})`;
    })
    .join('\n');
}

/**
 * Metadata-driven inbox query engine. Uses cached AI fields — never reprocesses email bodies.
 */
export function queryInbox(
  query: string,
  emails: EmailAIMetadata[],
  context: ChatEngineContext = {}
): ChatResponse {
  const q = query.toLowerCase().trim();
  const activeEmail = findActiveEmail(emails, context);

  // --- Draft reply for selected / active email ---
  if (
    (q.includes('draft') && q.includes('reply')) ||
    q.includes('write a reply') ||
    q.includes('compose a reply')
  ) {
    const target = activeEmail || emails.find(e => !e.isRead) || emails[0];
    if (!target) {
      return { answer: 'No emails in your inbox. Select an email first, then ask me to draft a reply.', suggestedAction: null };
    }
    const cached = db.getReplyCache(target.id);
    if (cached) {
      return {
        answer: `Here's a **professional draft** for "${target.subject}":\n\n---\n${cached.professional}\n---\n\n_Tip: Open the email detail panel for Friendly, Short, and Formal alternatives._`,
        suggestedAction: { type: 'draft_reply', params: { emailId: target.id, body: cached.professional } },
      };
    }
    return {
      answer: `Select **${target.subject}** in the detail panel — reply suggestions load automatically. Or wait a moment and ask again.`,
      suggestedAction: null,
    };
  }

  if (activeEmail && detectActiveEmailIntent(q)) {
    return answerAboutActiveEmail(activeEmail, q);
  }

  // --- Explain why email was marked important ---
  if (
    (q.includes('why') && q.includes('important')) ||
    q.includes('explain why') ||
    (q.includes('marked') && q.includes('important'))
  ) {
    const target = activeEmail || emails.find(e => e.isImportant);
    if (!target) {
      return { answer: 'Select an email in the detail panel, then ask why it was marked important.', suggestedAction: null };
    }
    const reasons: string[] = [];
    if (target.isImportant) reasons.push(`Flagged as **important** (priority ${target.priorityScore}/100)`);
    if (target.priorityScore >= 80) reasons.push('High priority score from urgency signals or sender context');
    if (target.deadlines?.detected) reasons.push(`Deadline: **${target.deadlines.detected}** (${target.deadlines.countdown || 'upcoming'})`);
    if (target.actionItems?.length > 0) reasons.push(`**${target.actionItems.length} action item(s):** ${target.actionItems.join('; ')}`);
    if (target.sentiment === 'Urgent') reasons.push('Sentiment detected as **Urgent**');
    if (target.spamWarning?.isSpam) reasons.push(`Spam alert: ${target.spamWarning.reason}`);
    if (target.invoiceInfo?.isInvoice) reasons.push(`Invoice: **${target.invoiceInfo.amount}** due ${target.invoiceInfo.dueDate}`);
    if (reasons.length === 0) reasons.push(`Priority score of ${target.priorityScore} based on content analysis`);

    return {
      answer: `**Why "${target.subject}" matters:**\n\n${reasons.map(r => `• ${r}`).join('\n')}\n\n**Summary:** ${target.summary.twoLine}`,
      suggestedAction: null,
    };
  }

  // --- Summarize today's emails ---
  if (q.includes('summarize') && (q.includes('today') || q.includes("today's"))) {
    const today = emails.filter(e => isToday(e.date));
    if (today.length === 0) {
      return { answer: "No emails dated today in your active inbox.", suggestedAction: null };
    }
    const body = today.map(e => `**${senderName(e.from)}** — ${e.summary.twoLine}`).join('\n\n');
    const unread = today.filter(e => !e.isRead).length;
    return {
      answer: `**Today's inbox (${today.length} email${today.length > 1 ? 's' : ''}, ${unread} unread):**\n\n${body}`,
      suggestedAction: null,
    };
  }

  // --- Summarize the selected email ---
  if (activeEmail && (q.includes('summarize') || q.includes('summary') || q.includes('overview'))) {
    return {
      answer: `**${activeEmail.subject}**\n\n${activeEmail.summary.twoLine}`,
      suggestedAction: null,
    };
  }

  // --- General summarize ---
  if (q.includes('summarize') || q.includes('summary') || q.includes('overview')) {
    if (emails.length === 0) return { answer: 'Your inbox is empty.', suggestedAction: null };
    const important = emails.filter(e => e.isImportant).length;
    const unread = emails.filter(e => !e.isRead).length;
    const top = emails.slice(0, 5).map(e => `• ${e.summary.twoLine}`).join('\n');
    return {
      answer: `**Inbox overview** — ${emails.length} emails, ${important} important, ${unread} unread:\n\n${top}`,
      suggestedAction: null,
    };
  }

  // --- Unread emails ---
  if (q.includes('unread')) {
    const unread = emails.filter(e => !e.isRead);
    if (unread.length === 0) return { answer: 'All caught up — no unread emails!', suggestedAction: null };
    return {
      answer: `**${unread.length} unread email${unread.length > 1 ? 's' : ''}:**\n\n${formatList(unread)}`,
      suggestedAction: null,
    };
  }

  // --- Important emails ---
  if (q.includes('important') || q.includes('urgent') || q.includes('priority')) {
    const important = emails.filter(e => e.isImportant).sort((a, b) => b.priorityScore - a.priorityScore);
    if (important.length === 0) return { answer: 'No emails flagged as important right now.', suggestedAction: null };
    return {
      answer: `**${important.length} important email${important.length > 1 ? 's' : ''}:**\n\n${formatList(important, true)}`,
      suggestedAction: null,
    };
  }

  // --- Work emails ---
  if (q.includes('work')) {
    const work = emails.filter(e => e.category === 'Work');
    if (work.length === 0) return { answer: 'No work emails found.', suggestedAction: null };
    return {
      answer: `**${work.length} work email${work.length > 1 ? 's' : ''}:**\n\n${formatList(work, true)}`,
      suggestedAction: null,
    };
  }

  // --- Finance emails ---
  if (q.includes('finance') || q.includes('invoice') || q.includes('unpaid') || q.includes('rent') || q.includes('bill')) {
    const finance = emails.filter(e => e.category === 'Finance' || e.invoiceInfo?.isInvoice);
    if (finance.length === 0) return { answer: 'No finance or invoice emails found.', suggestedAction: null };
    const list = finance.map(e => {
      const inv = e.invoiceInfo;
      const amount = inv?.amount || 'Amount TBD';
      const due = e.deadlines?.detected || inv?.dueDate || 'N/A';
      return `• **${inv?.vendor || senderName(e.from)}** — ${amount} (Due: ${due})\n  ${e.summary.twoLine}`;
    }).join('\n\n');
    return {
      answer: `**Finance & invoices (${finance.length}):**\n\n${list}`,
      suggestedAction: finance[0].invoiceInfo?.isInvoice
        ? { type: 'create_task', params: { title: `Pay ${finance[0].invoiceInfo?.vendor}`, dueDate: finance[0].deadlines?.timestamp } }
        : null,
    };
  }

  // --- Personal emails ---
  if (q.includes('personal')) {
    const personal = emails.filter(e => e.category === 'Personal');
    if (personal.length === 0) return { answer: 'No personal emails found.', suggestedAction: null };
    return {
      answer: `**${personal.length} personal email${personal.length > 1 ? 's' : ''}:**\n\n${formatList(personal)}`,
      suggestedAction: null,
    };
  }

  // --- Deadlines ---
  if (q.includes('deadline') || q.includes('due date') || (q.includes('due') && !q.includes('invoice'))) {
    const withDeadlines = emails.filter(e => e.deadlines?.detected);
    if (withDeadlines.length === 0) return { answer: 'No deadlines detected in your inbox.', suggestedAction: null };
    const list = withDeadlines.map(e =>
      `• **${e.subject}** — ${e.deadlines.detected} (${e.deadlines.countdown || 'upcoming'})`
    ).join('\n');
    return { answer: `**Upcoming deadlines (${withDeadlines.length}):**\n\n${list}`, suggestedAction: null };
  }

  // --- Action required ---
  if (q.includes('action') || q.includes('todo') || q.includes('to-do') || q.includes('need to do')) {
    const actionable = emails.filter(e => e.actionItems?.length > 0);
    if (actionable.length === 0) return { answer: 'No action items detected — inbox is clear!', suggestedAction: null };
    const list = actionable.map(e =>
      `• **${e.subject}**\n  ${e.actionItems.map(a => `→ ${a}`).join('\n  ')}`
    ).join('\n\n');
    return {
      answer: `**Emails requiring action (${actionable.length}):**\n\n${list}`,
      suggestedAction: { type: 'create_task', params: { title: `Follow up: ${actionable[0].subject}`, dueDate: actionable[0].deadlines?.timestamp } },
    };
  }

  // --- Keyword search (e.g. React) ---
  const mentionMatch = q.match(/mention(?:s|ing)?\s+(.+)|(?:which|what).*?(?:email|emails).*?(?:about|mentioning|with|containing)\s+(.+)/);
  const keyword = mentionMatch?.[1] || mentionMatch?.[2];
  const searchTerm = extractSearchTerm(q) || (keyword && keyword.length > 1 ? keyword : null);
  if (q.includes('search') || q.includes('find') || q.includes('look for') || q.includes('mention') || (q.includes('which') && q.includes('email')) || q.includes('what emails')) {
    const term = searchTerm || 'react';
    const matching = searchEmails(emails, term);
    if (matching.length > 0) {
      return {
        answer: `**${matching.length} email(s) mentioning "${term}":**\n\n${formatList(matching)}`,
        suggestedAction: null,
      };
    }
    return { answer: `No emails mentioning "${term}" found.`, suggestedAction: null };
  }

  if (q.includes('react') || q.includes('frontend') || q.includes('typescript')) {
    const term = q.includes('typescript') ? 'typescript' : 'react';
    const matching = searchEmails(emails, term);
    if (matching.length > 0) {
      return { answer: `**Emails mentioning ${term}:**\n\n${formatList(matching)}`, suggestedAction: null };
    }
    return { answer: `No emails mentioning "${term}" found.`, suggestedAction: null };
  }

  // --- Meetings ---
  if (q.includes('meeting') || q.includes('schedule') || q.includes('calendar')) {
    const meetings = emails.filter(e => e.meetingInfo?.isMeeting || e.category === 'Event');
    if (meetings.length === 0) return { answer: 'No meetings detected in your inbox.', suggestedAction: null };
    const list = meetings.map(e =>
      `• **${e.meetingInfo?.title || e.subject}** — ${e.meetingInfo?.date || e.deadlines?.detected || 'TBD'} at ${e.meetingInfo?.time || 'TBD'}`
    ).join('\n');
    return {
      answer: `**Detected meetings (${meetings.length}):**\n\n${list}`,
      suggestedAction: {
        type: 'add_event',
        params: {
          title: meetings[0].meetingInfo?.title || meetings[0].subject,
          start: meetings[0].deadlines?.timestamp,
          attendees: meetings[0].meetingInfo?.attendees || [],
        },
      },
    };
  }

  // --- Reply / what should I do today ---
  if (q.includes('reply') || q.includes('what should i') || q.includes('respond')) {
    const actionable = emails.filter(e => e.actionItems?.length > 0 && !e.isRead);
    const targets = actionable.length > 0 ? actionable : emails.filter(e => e.isImportant && !e.isRead);
    if (targets.length === 0) return { answer: 'Nothing urgent needs a reply today. Great job!', suggestedAction: null };
    const list = targets.map(e => `• **${e.subject}** — ${e.actionItems[0] || e.summary.twoLine}`).join('\n');
    return {
      answer: `**Recommended replies today:**\n\n${list}`,
      suggestedAction: { type: 'draft_reply', params: { emailId: targets[0].id } },
    };
  }

  // --- Default help ---
  return {
    answer: `I'm **InboxPilot Copilot**. Ask me anything about your inbox:\n\n• "Summarize today's emails"\n• "Show important emails"\n• "Show unread emails"\n• "Show work emails"\n• "Show finance emails"\n• "Show emails with deadlines"\n• "Show emails requiring action"\n• "Which emails mention React?"\n• "Which invoices are unpaid?"\n• "Draft a reply for the selected email"\n• "Explain why this email was marked important"`,
    suggestedAction: null,
  };
}

/** Compact metadata context string for Gemini prompts */
export function buildEmailContextForLLM(emails: EmailAIMetadata[]): string {
  return emails.map((e, i) => `
[Email #${i + 1}]
ID: ${e.id}
From: ${e.from}
Subject: ${e.subject}
Date: ${e.date}
Read: ${e.isRead ? 'Yes' : 'No'}
Category: ${e.category}
Priority: ${e.priorityScore}
Important: ${e.isImportant}
Sentiment: ${e.sentiment}
Summary: ${e.summary?.twoLine || ''}
ActionItems: ${e.actionItems?.join('; ') || 'None'}
Deadline: ${e.deadlines?.detected || 'None'} (${e.deadlines?.countdown || ''})
ReplyNeeded: ${e.replyNeeded ? 'Yes' : 'No'}
Invoice: ${e.invoiceInfo?.isInvoice ? `${e.invoiceInfo.amount} from ${e.invoiceInfo.vendor}, due ${e.invoiceInfo.dueDate}` : 'None'}
Meeting: ${e.meetingInfo?.isMeeting ? `${e.meetingInfo.title} on ${e.meetingInfo.date}` : 'None'}
InterviewDate: ${e.extractedInsights?.interviewDate || 'None'}
Company: ${e.extractedInsights?.company || e.jobApplicationInfo?.company || 'None'}
Salary: ${e.extractedInsights?.salary || 'None'}
People: ${e.extractedInsights?.people?.join('; ') || 'None'}
Location: ${e.extractedInsights?.location || 'None'}
Links: ${e.extractedInsights?.importantLinks?.join('; ') || 'None'}
Spam: ${e.spamWarning?.isSpam ? e.spamWarning.reason : 'No'}
`).join('\n');
}
