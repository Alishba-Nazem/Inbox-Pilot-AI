import { AIProvider } from './provider.js';
import { EmailAnalysisResult, ChatMessage, ChatResponse, ChatContext } from './types.js';
import { DEMO_EMAILS } from '../../data/demoEmails.js';
import { queryInbox } from './chatEngine.js';

function findDemoBySubject(subject: string) {
  return DEMO_EMAILS.find(d => d.subject === subject);
}

export class MockAIProvider implements AIProvider {
  async analyzeEmail(email: {
    subject: string;
    from: string;
    body: string;
    date: string;
  }): Promise<EmailAnalysisResult> {
    const preset = findDemoBySubject(email.subject);
    if (preset) return preset.analysis;

    return this.analyzeHeuristic(email);
  }

  private analyzeHeuristic(email: {
    subject: string;
    from: string;
    body: string;
    date: string;
  }): EmailAnalysisResult {
    const text = `${email.subject} ${email.body}`.toLowerCase();

    let priorityScore = 40;
    if (text.includes('urgent') || text.includes('asap')) priorityScore += 30;
    if (text.includes('deadline') || text.includes('due date') || text.includes('due by')) priorityScore += 20;
    if (email.from.includes('director') || email.from.includes('hr@')) priorityScore += 15;
    if (text.includes('invoice') || text.includes('payment')) priorityScore += 10;
    priorityScore = Math.min(100, priorityScore);

    let category = 'Personal';
    if (text.includes('invoice') || text.includes('payment') || text.includes('rent')) category = 'Finance';
    else if (text.includes('interview') || text.includes('sprint') || text.includes('project')) category = 'Work';
    else if (text.includes('meeting') || text.includes('sync')) category = 'Meetings';
    else if (text.includes('shipped') || text.includes('delivery')) category = 'Delivery';
    else if (text.includes('security') || text.includes('suspicious')) category = 'Security';
    else if (text.includes('newsletter') || text.includes('promo')) category = 'Promotions';

    let sentiment = 'Neutral';
    if (text.includes('urgent')) sentiment = 'Urgent';
    else if (text.includes('thank') || text.includes('excited')) sentiment = 'Positive';
    else if (text.includes('complaint') || text.includes('issue')) sentiment = 'Complaint';

    const sentences = email.body.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 10);
    const twoLine = sentences.slice(0, 2).join('. ') + (sentences.length ? '.' : '');

    const actionItems: string[] = [];
    if (text.includes('submit') || text.includes('complete')) actionItems.push('Complete the requested submission.');
    if (text.includes('pay') || text.includes('invoice')) actionItems.push('Process the pending payment.');
    if (text.includes('schedule') || text.includes('rsvp')) actionItems.push('Confirm your availability or schedule a time.');
    if (text.includes('review')) actionItems.push('Review the referenced document or code.');

    let detected: string | null = null;
    let countdown: string | null = null;
    let timestamp: string | null = null;
    if (text.includes('tomorrow')) {
      detected = 'Tomorrow';
      countdown = '1 day left';
      timestamp = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    } else if (text.includes('friday')) {
      detected = 'Friday';
      countdown = 'This week';
      timestamp = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
    }

    const wordCount = email.body.split(/\s+/).length;

    return {
      priorityScore,
      category,
      sentiment,
      isImportant: priorityScore >= 75,
      summary: {
        twoLine: twoLine || email.subject,
        bulletPoints: sentences.slice(0, 4).map(s => s.length > 80 ? s.substring(0, 80) + '...' : s),
        keyPoints: sentences.slice(0, 2).map(s => s)
      },
      actionItems,
      deadlines: { detected, countdown, timestamp },
      invoiceInfo: category === 'Finance' && text.includes('invoice') ? {
        isInvoice: true,
        amount: email.body.match(/\$[0-9,.]+/)?.[0] || null,
        dueDate: detected,
        invoiceNumber: email.body.match(/inv[-\s]*\d+/i)?.[0] || null,
        vendor: email.from.split('<')[0].trim()
      } : null,
      meetingInfo: category === 'Meetings' ? {
        isMeeting: true,
        title: email.subject,
        date: detected,
        time: null,
        attendees: [email.from],
        agenda: sentences[0] || null
      } : null,
      jobApplicationInfo: text.includes('interview') ? {
        isJobApplication: true,
        company: email.from.split('@')[1]?.split('.')[0] || null,
        role: email.subject.match(/engineer|developer|analyst/i)?.[0] || null,
        stage: 'interview'
      } : null,
      spamWarning: {
        isSpam: text.includes('wire transfer') || text.includes('send $') || text.includes('secure wallet'),
        reason: text.includes('wire transfer') ? 'Requests suspicious fund transfer.' : null
      },
      readTimeEstimate: `${Math.max(1, Math.round(wordCount / 200))} min read`,
      relationshipScore: 40
    };
  }

  async generateReplySuggestions(email: {
    subject: string;
    from: string;
    body: string;
  }): Promise<{ professional: string; friendly: string; short: string; formal: string }> {
    const preset = findDemoBySubject(email.subject);
    if (preset) return preset.replies;

    const sender = email.from.split('<')[0].trim() || 'there';
    return {
      professional: `Dear ${sender},\n\nThank you for your email regarding "${email.subject}". I have reviewed the details and will follow up shortly with the requested information.\n\nBest regards`,
      friendly: `Hi ${sender}!\n\nThanks for reaching out about this. I'll take a look and get back to you soon!\n\nCheers`,
      short: `Thanks — I'll review this and respond shortly.`,
      formal: `Dear Sir or Madam,\n\nI acknowledge receipt of your correspondence dated today concerning "${email.subject}". I shall provide a detailed response at my earliest convenience.\n\nSincerely`
    };
  }

  async chatWithInbox(
    history: ChatMessage[],
    currentQuery: string,
    emails: any[],
    context?: ChatContext
  ): Promise<ChatResponse> {
    return queryInbox(currentQuery, emails, {
      activeEmailId: context?.activeEmailId,
    });
  }
}
