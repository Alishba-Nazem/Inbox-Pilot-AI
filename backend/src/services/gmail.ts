import { google } from 'googleapis';
import { CONFIG, hasGoogleCredentials, isDemoMode } from '../config.js';
import { db, EmailAIMetadata } from './db.js';
import { aiServiceFactory } from './ai/factory.js';
import { DEMO_EMAILS, DEMO_CACHE_VERSION } from '../data/demoEmails.js';

// Setup Google OAuth Client
const oauth2Client = new google.auth.OAuth2(
  CONFIG.GOOGLE_CLIENT_ID,
  CONFIG.GOOGLE_CLIENT_SECRET,
  CONFIG.GOOGLE_REDIRECT_URI
);

// Scopes for Gmail & Calendar API
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/calendar'
];

export interface GmailAccountInfo {
  emailAddress: string;
  displayName: string;
  messagesTotal: number | null;
  threadsTotal: number | null;
  historyId: string | null;
}

export interface GmailConnectionStatus {
  authenticated: boolean;
  isDemo: boolean;
  liveAvailable: boolean;
  mode: 'demo' | 'live';
  account: GmailAccountInfo | null;
  lastSyncAt: string | null;
  lastError: string | null;
}

let cachedTokens: any = null;
let cachedAccount: GmailAccountInfo | null = null;
let lastSyncAt: string | null = null;
let lastError: string | null = null;

const getErrorMessage = (err: unknown) => err instanceof Error ? err.message : 'Unknown Gmail error';

const isAuthError = (err: any) => {
  const status = err?.response?.status ?? err?.code;
  const message = `${err?.message ?? ''} ${err?.response?.data?.error ?? ''}`.toLowerCase();
  return status === 401 || status === 403 || message.includes('invalid_grant') || message.includes('unauthorized');
};

const setTokens = (tokens: any | null) => {
  cachedTokens = tokens;
  if (!tokens) {
    cachedAccount = null;
    lastSyncAt = null;
  }
};

const getActiveTokens = (tokens?: any) => tokens ?? cachedTokens;

async function ensureValidTokens(tokens: any): Promise<any> {
  oauth2Client.setCredentials(tokens);
  try {
    const { credentials } = await oauth2Client.refreshAccessToken();
    return { ...tokens, ...credentials };
  } catch (err) {
    if (isAuthError(err)) {
      throw err;
    }
    return tokens;
  }
}

async function getAuthenticatedGmailClient(tokens?: any) {
  const activeTokens = getActiveTokens(tokens);
  if (!activeTokens) {
    return null;
  }

  try {
    const validTokens = await ensureValidTokens(activeTokens);
    setTokens(validTokens);
    oauth2Client.setCredentials(validTokens);
    return google.gmail({ version: 'v1', auth: oauth2Client });
  } catch (err) {
    if (isAuthError(err)) {
      clearAuthState();
    }
    throw err;
  }
}

async function loadAccountInfo(tokens?: any): Promise<GmailAccountInfo | null> {
  const client = await getAuthenticatedGmailClient(tokens);
  if (!client) {
    return null;
  }

  const profile = await client.users.getProfile({ userId: 'me' });
  const emailAddress = profile.data.emailAddress || 'Connected Gmail Account';
  const account: GmailAccountInfo = {
    emailAddress,
    displayName: emailAddress.includes('@') ? emailAddress.split('@')[0] : 'Connected Gmail Account',
    messagesTotal: profile.data.messagesTotal ?? null,
    threadsTotal: profile.data.threadsTotal ?? null,
    historyId: profile.data.historyId ?? null
  };

  cachedAccount = account;
  lastError = null;
  return account;
}

export const clearAuthState = () => {
  setTokens(null);
  lastError = null;
};

export const getCurrentTokens = () => cachedTokens;

export const getConnectionStatus = async (): Promise<GmailConnectionStatus> => {
  if (isDemoMode() || !hasGoogleCredentials()) {
    return {
      authenticated: false,
      isDemo: true,
      liveAvailable: false,
      mode: 'demo',
      account: null,
      lastSyncAt: null,
      lastError
    };
  }

  if (cachedTokens && !cachedAccount) {
    try {
      await loadAccountInfo();
    } catch (err) {
      if (isAuthError(err)) {
        clearAuthState();
      }
      lastError = getErrorMessage(err);
    }
  }

  return {
    authenticated: !!cachedTokens,
    isDemo: !cachedTokens,
    liveAvailable: true,
    mode: cachedTokens ? 'live' : 'demo',
    account: cachedAccount,
    lastSyncAt,
    lastError
  };
};

export const getAuthUrl = () => {
  if (!hasGoogleCredentials()) {
    throw new Error('Google OAuth credentials are not configured.');
  }

  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent'
  });
};

export const getTokensFromCode = async (code: string) => {
  const { tokens } = await oauth2Client.getToken(code);
  setTokens(tokens);
  oauth2Client.setCredentials(tokens);
  try {
    await loadAccountInfo(tokens);
  } catch (err) {
    lastError = getErrorMessage(err);
  }
  return tokens;
};

/** Strip HTML tags and decode common entities for plain-text display */
function decodeEmailBody(data: string): string {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function htmlToPlainText(html: string): string {
  const withoutNoise = html
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<html[^>]*>|<\/html>/gi, '')
    .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<meta[^>]*>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<svg[^>]*>[\s\S]*?<\/svg>/gi, '')
    .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<[^>]+(?:display\s*:\s*none|visibility\s*:\s*hidden)[^>]*>[\s\S]*?<\/[^>]+>/gi, '')
    .replace(/<img[^>]+(?:width\s*=\s*["']?1["']?|height\s*=\s*["']?1["']?)[^>]*>/gi, '');

  const withStructure = withoutNoise
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|section|article|header|footer|h[1-6])>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/(ul|ol)>/gi, '\n')
    .replace(/<tr[^>]*>/gi, '\n')
    .replace(/<\/(td|th)>/gi, ' | ')
    .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, ' ');

  return withStructure
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function hashText(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

interface ExtractedEmailContent {
  plainText: string;
  html: string | null;
  attachments: Array<{ name: string; mimeType: string; size: number }>;
}

function extractEmailContent(payload: any): ExtractedEmailContent {
  const result: ExtractedEmailContent = {
    plainText: '',
    html: null,
    attachments: []
  };

  const walk = (part: any) => {
    if (!part) return;

    const mimeType = part.mimeType || '';
    const filename = part.filename || '';
    const bodyData = part.body?.data;

    if (filename && part.body?.attachmentId) {
      result.attachments.push({
        name: filename,
        mimeType: mimeType || 'application/octet-stream',
        size: Number(part.body?.size || 0)
      });
    }

    if (mimeType === 'text/plain' && bodyData && !result.plainText) {
      result.plainText = decodeEmailBody(bodyData);
    }

    if (mimeType === 'text/html' && bodyData && !result.html) {
      result.html = decodeEmailBody(bodyData);
    }

    if (part.parts && Array.isArray(part.parts)) {
      part.parts.forEach(walk);
    }

    if (!mimeType && bodyData && !result.plainText && !result.html) {
      const raw = decodeEmailBody(bodyData);
      if (/<\/?[a-z][\s\S]*>/i.test(raw)) {
        result.html = raw;
      } else {
        result.plainText = raw;
      }
    }
  };

  walk(payload);

  if (!result.plainText && result.html) {
    result.plainText = htmlToPlainText(result.html);
  }

  return result;
}

class GmailService {
  /**
   * Fetches list of emails and runs AI analysis (using cache DB if possible)
   */
  public async getEmails(tokens?: any): Promise<EmailAIMetadata[]> {
    const activeTokens = getActiveTokens(tokens);
    if (isDemoMode() || !activeTokens) {
      console.log('GmailService: Running in DEMO MODE. Fetching mock seed emails.');
      return this.getMockProcessedEmails();
    }

    try {
      const gmail = await getAuthenticatedGmailClient(activeTokens);
      if (!gmail) {
        return this.getMockProcessedEmails();
      }
      
      const response = await gmail.users.messages.list({
        userId: 'me',
        maxResults: 30,
        labelIds: ['INBOX']
      });

      const messages = response.data.messages || [];
      const processedEmails: EmailAIMetadata[] = [];

      for (const msg of messages) {
        if (!msg.id) continue;
        
        const detail = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id,
          format: 'full'
        });

        const data = detail.data;
        const headers = data.payload?.headers || [];
        const subject = headers.find(h => h.name?.toLowerCase() === 'subject')?.value || 'No Subject';
        const from = headers.find(h => h.name?.toLowerCase() === 'from')?.value || 'Unknown Sender';
        const to = headers.find(h => h.name?.toLowerCase() === 'to')?.value || '';
        const date = headers.find(h => h.name?.toLowerCase() === 'date')?.value || new Date().toISOString();
        const snippet = data.snippet || '';

        const extracted = data.payload
          ? extractEmailContent(data.payload)
          : { plainText: snippet, html: null, attachments: [] };

        const bodyPlain = (extracted.plainText || snippet).trim();
        const bodyHtml = extracted.html;
        const cacheFingerprint = hashText(`${subject}|${from}|${to}|${date}|${snippet}|${bodyPlain}`);
        const analysisVersion = `live:${cacheFingerprint}`;

        const cached = db.getEmail(msg.id);
        if (
          cached && 
          cached.analysisVersion === analysisVersion && 
          !cached.summary?.twoLine?.includes('Failed to parse')
        ) {
          processedEmails.push(cached);
          continue;
        }

        // 3. Process with AI Provider
        const aiProvider = aiServiceFactory.getProvider();
        const analysis = await aiProvider.analyzeEmail({ subject, from, body: bodyPlain, date });

        const emailMeta: EmailAIMetadata = {
          id: msg.id,
          threadId: data.threadId || msg.id,
          subject,
          from,
          to,
          date: new Date(date).toISOString(),
          body: bodyPlain,
          bodyPlain,
          bodyHtml,
          snippet,
          attachments: extracted.attachments,
          
          ...analysis,
          analysisVersion,
          
          isRead: !data.labelIds?.includes('UNREAD'),
          isStarred: data.labelIds?.includes('STARRED') || false,
          isArchived: false,
          isSnoozed: false,
          snoozeUntil: null,
          labels: data.labelIds || []
        };

        // Cache the processed result
        db.saveEmail(emailMeta);
        processedEmails.push(emailMeta);
      }

      // Sort by date descending
      lastSyncAt = new Date().toISOString();
      lastError = null;
      if (!cachedAccount) {
        await loadAccountInfo(activeTokens).catch(() => undefined);
      }
      return processedEmails.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (err) {
      if (isAuthError(err)) {
        clearAuthState();
      }
      lastError = getErrorMessage(err);
      console.error('GmailService: Error fetching live Gmail emails, falling back to mock:', err);
      return this.getMockProcessedEmails();
    }
  }

  private async getMockProcessedEmails(): Promise<EmailAIMetadata[]> {
    const processedEmails: EmailAIMetadata[] = [];

    for (const mock of DEMO_EMAILS) {
      if (db.isEmailCacheValid(mock.id, DEMO_CACHE_VERSION)) {
        const cached = db.getEmail(mock.id)!;
        processedEmails.push(cached);
        continue;
      }

      const emailMeta: EmailAIMetadata = {
        id: mock.id,
        threadId: mock.threadId,
        subject: mock.subject,
        from: mock.from,
        to: mock.to,
        date: mock.date,
        body: mock.body,
        snippet: mock.snippet,
        ...mock.analysis,
        analysisVersion: DEMO_CACHE_VERSION,
        isRead: mock.isRead ?? true,
        isStarred: mock.isStarred ?? false,
        isArchived: false,
        isSnoozed: false,
        snoozeUntil: null,
        labels: mock.labels || ['INBOX']
      };

      db.saveEmail(emailMeta);
      db.saveReplyCache(mock.id, mock.replies);
      processedEmails.push(emailMeta);
    }

    return processedEmails.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  /**
   * Mock / Live actions
   */
  public async markAsRead(id: string, isRead: boolean, tokens?: any) {
    db.updateEmail(id, { isRead });
    const activeTokens = getActiveTokens(tokens);
    if (isDemoMode() || !activeTokens) return;
    try {
      const gmail = await getAuthenticatedGmailClient(activeTokens);
      if (!gmail) return;
      if (isRead) {
        await gmail.users.messages.batchModify({
          userId: 'me',
          requestBody: {
            ids: [id],
            removeLabelIds: ['UNREAD']
          }
        });
      } else {
        await gmail.users.messages.batchModify({
          userId: 'me',
          requestBody: {
            ids: [id],
            addLabelIds: ['UNREAD']
          }
        });
      }
    } catch (err) {
      if (isAuthError(err)) {
        clearAuthState();
      }
      lastError = getErrorMessage(err);
      console.error(`GmailService: Failed to mark read: ${id}`, err);
    }
  }

  public async archiveEmail(id: string, tokens?: any) {
    db.updateEmail(id, { isArchived: true });
    const activeTokens = getActiveTokens(tokens);
    if (isDemoMode() || !activeTokens) return;
    try {
      const gmail = await getAuthenticatedGmailClient(activeTokens);
      if (!gmail) return;
      await gmail.users.messages.batchModify({
        userId: 'me',
        requestBody: {
          ids: [id],
          removeLabelIds: ['INBOX']
        }
      });
    } catch (err) {
      if (isAuthError(err)) {
        clearAuthState();
      }
      lastError = getErrorMessage(err);
      console.error(`GmailService: Failed to archive: ${id}`, err);
    }
  }

  public async sendEmail(to: string, subject: string, body: string, tokens?: any) {
    console.log(`GmailService: Sending email to: ${to}, Subject: ${subject}`);
    
    // Cache the sent email in our local list for visual continuity
    const sentEmail: EmailAIMetadata = {
      id: 'sent_' + Math.random().toString(36).substr(2, 9),
      threadId: 'thread_' + Math.random().toString(36).substr(2, 9),
      subject,
      from: 'you@inboxpilot.ai',
      to,
      date: new Date().toISOString(),
      body,
      snippet: body.substring(0, 100),
      priorityScore: 10,
      category: 'Work',
      sentiment: 'Neutral',
      isImportant: false,
      summary: {
        twoLine: 'Draft sent by user.',
        bulletPoints: ['Draft sent.'],
        keyPoints: []
      },
      actionItems: [],
      deadlines: { detected: null, countdown: null, timestamp: null },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 10,
      isRead: true,
      isStarred: false,
      isArchived: false,
      isSnoozed: false,
      snoozeUntil: null,
      labels: ['SENT']
    };
    db.saveEmail(sentEmail);

    const activeTokens = getActiveTokens(tokens);
    if (isDemoMode() || !activeTokens) return sentEmail;

    try {
      const gmail = await getAuthenticatedGmailClient(activeTokens);
      if (!gmail) return sentEmail;
      
      const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
      const messageParts = [
        `To: ${to}`,
        'Content-Type: text/html; charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${utf8Subject}`,
        '',
        body.replace(/\n/g, '<br/>')
      ];
      const message = messageParts.join('\n');
      const encodedMessage = Buffer.from(message)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage
        }
      });
      lastError = null;
      return sentEmail;
    } catch (err) {
      if (isAuthError(err)) {
        clearAuthState();
      }
      lastError = getErrorMessage(err);
      console.error('GmailService: Error sending real email:', err);
      return sentEmail;
    }
  }
}

export const gmailService = new GmailService();
export default gmailService;
