import express from 'express';
import cors from 'cors';
import { CONFIG, isDemoMode } from './config.js';
import { db } from './services/db.js';
import { gmailService, getAuthUrl, getTokensFromCode, clearAuthState, getConnectionStatus } from './services/gmail.js';
import { aiServiceFactory } from './services/ai/factory.js';
import { syncQueue } from './services/queue.js';

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());

const sendFriendlyError = (
  res: express.Response,
  statusCode: number,
  userMessage: string,
  err?: unknown
) => {
  if (err) {
    console.error(userMessage, err);
  }
  return res.status(statusCode).json({ error: userMessage });
};

const sendAuthRedirect = (res: express.Response, params: Record<string, string>) => {
  const url = new URL(CONFIG.FRONTEND_URL);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return res.redirect(url.toString());
};

// Auth Routes
app.get('/api/auth/login', (req, res) => {
  if (isDemoMode()) {
    return sendAuthRedirect(res, {
      auth: 'demo',
      message: 'Google OAuth credentials are missing. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to use Live Gmail Mode.'
    });
  }

  try {
    const url = getAuthUrl();
    return res.redirect(url);
  } catch (err: any) {
    return sendAuthRedirect(res, {
      auth: 'error',
      message: err.message || 'Unable to start Google OAuth login.'
    });
  }
});

app.get('/api/auth/url', (req, res) => {
  if (isDemoMode()) {
    return res.json({
      url: null,
      isDemo: true,
      liveAvailable: false,
      mode: 'demo',
      message: 'Demo Mode is active because Google OAuth credentials are unavailable.'
    });
  }
  try {
    const url = getAuthUrl();
    res.json({
      url,
      isDemo: false,
      liveAvailable: true,
      mode: 'live'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message, isDemo: true, liveAvailable: false, mode: 'demo' });
  }
});

app.get('/api/auth/callback', async (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code : '';

  if (isDemoMode()) {
    return sendAuthRedirect(res, { auth: 'demo' });
  }

  if (!code) {
    return sendAuthRedirect(res, { auth: 'error', message: 'Missing OAuth code.' });
  }

  try {
    await getTokensFromCode(code);
    await syncQueue.runSync().catch(console.error);
    return sendAuthRedirect(res, { auth: 'connected' });
  } catch (err: any) {
    console.error('OAuth callback failed:', err);
    return sendAuthRedirect(res, { auth: 'error', message: encodeURIComponent(err.message || 'OAuth failed') });
  }
});

app.post('/api/auth/callback', async (req, res) => {
  const { code } = req.body;
  if (isDemoMode() || !code) {
    return res.json({ success: true, isDemo: true, message: 'Demo Mode Active' });
  }

  try {
    await getTokensFromCode(code);
    await syncQueue.runSync().catch(console.error);
    res.json({ success: true, isDemo: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthState();
  res.json({ success: true });
});

app.get('/api/auth/status', async (req, res) => {
  const connection = await getConnectionStatus();
  res.json({
    ...connection,
    provider: CONFIG.DEFAULT_AI_PROVIDER
  });
});

// Emails API
app.get('/api/emails', async (req, res) => {
  try {
    const emails = await gmailService.getEmails();
    res.json(emails);
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Unable to load emails right now. Please refresh in a moment.', err);
  }
});

app.post('/api/emails/:id/read', async (req, res) => {
  const { id } = req.params;
  const { isRead } = req.body;
  try {
    await gmailService.markAsRead(id, isRead);
    res.json({ success: true });
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Could not update read status. Please try again.', err);
  }
});

app.post('/api/emails/:id/starred', async (req, res) => {
  const { id } = req.params;
  const { isStarred } = req.body;
  try {
    db.updateEmail(id, { isStarred });
    res.json({ success: true });
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Could not update star status. Please try again.', err);
  }
});

app.post('/api/emails/:id/archive', async (req, res) => {
  const { id } = req.params;
  try {
    await gmailService.archiveEmail(id);
    res.json({ success: true });
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Could not archive this email. Please try again.', err);
  }
});

app.post('/api/emails/:id/snooze', async (req, res) => {
  const { id } = req.params;
  const { snoozeUntil } = req.body; // ISO String
  try {
    db.updateEmail(id, { isSnoozed: true, snoozeUntil });
    res.json({ success: true });
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Could not snooze this email. Please try again.', err);
  }
});

app.post('/api/emails/send', async (req, res) => {
  const { to, subject, body } = req.body;
  try {
    const result = await gmailService.sendEmail(to, subject, body);
    res.json(result);
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Unable to send email right now. Please try again.', err);
  }
});

// Reply Suggestions
app.get('/api/emails/:id/replies', async (req, res) => {
  const { id } = req.params;
  try {
    const email = db.getEmail(id);
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const cached = db.getReplyCache(id);
    if (cached) {
      return res.json(cached);
    }

    const aiProvider = aiServiceFactory.getProvider();
    const suggestions = await aiProvider.generateReplySuggestions({
      subject: email.subject,
      from: email.from,
      body: email.body
    });

    db.saveReplyCache(id, suggestions);
    res.json(suggestions);
  } catch (err: any) {
    sendFriendlyError(res, 500, 'Reply suggestions are temporarily unavailable. Please retry.', err);
  }
});

// Chat with Inbox
app.post('/api/chat', async (req, res) => {
  const { history, query, activeEmailId } = req.body;
  try {
    const emails = db.getEmails().filter(e => !e.isArchived && !e.isSnoozed);
    const aiProvider = aiServiceFactory.getProvider();
    const result = await aiProvider.chatWithInbox(history || [], query, emails, { activeEmailId });
    res.json(result);
  } catch (err: any) {
    sendFriendlyError(res, 500, 'The AI assistant is temporarily unavailable. Please try again shortly.', err);
  }
});

// Tasks Sync API
app.get('/api/tasks', (req, res) => {
  res.json(db.getTasks());
});

app.post('/api/tasks', (req, res) => {
  const { title, description, emailId, dueDate } = req.body;
  const task = db.addTask({
    title,
    description: description || '',
    emailId,
    dueDate,
    status: 'pending'
  });
  res.json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const { status, title, description, dueDate } = req.body;
  db.updateTask(id, { status, title, description, dueDate });
  res.json({ success: true });
});

app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  db.deleteTask(id);
  res.json({ success: true });
});

// Calendar API
app.get('/api/events', (req, res) => {
  res.json(db.getEvents());
});

app.post('/api/events', (req, res) => {
  const { title, description, emailId, start, end, attendees } = req.body;
  const event = db.addEvent({
    title,
    description: description || '',
    emailId,
    start,
    end,
    attendees: attendees || []
  });
  res.json(event);
});

// Settings API
app.get('/api/settings', (req, res) => {
  res.json(db.getSettings());
});

app.post('/api/settings', (req, res) => {
  db.updateSettings(req.body);
  res.json(db.getSettings());
});

// Boot Server
app.listen(CONFIG.PORT, () => {
  console.log(`InboxPilot Express Server running on http://localhost:${CONFIG.PORT}`);
  
  // Start background sync queue
  syncQueue.start();
});
