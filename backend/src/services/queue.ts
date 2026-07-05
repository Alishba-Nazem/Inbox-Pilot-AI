import { isDemoMode } from '../config.js';
import { gmailService } from './gmail.js';
import { db } from './db.js';

class BackgroundSyncQueue {
  private timer: NodeJS.Timeout | null = null;
  private isProcessing = false;

  public start() {
    console.log('BackgroundSyncQueue: Starting background sync monitor (5-minute interval).');
    
    // Run an initial sync in the background
    this.runSync().catch(err => console.error('Initial background sync failed:', err));
    
    this.timer = setInterval(() => {
      this.runSync().catch(err => console.error('Periodic background sync failed:', err));
    }, 5 * 60 * 1000); // 5 minutes
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('BackgroundSyncQueue: Stopped background sync monitor.');
    }
  }

  public async runSync(tokens?: any) {
    if (this.isProcessing) {
      console.log('BackgroundSyncQueue: Sync already in progress, skipping...');
      return;
    }

    this.isProcessing = true;
    console.log('BackgroundSyncQueue: Beginning email cache synchronization...');
    
    try {
      // Fetch latest emails to trigger AI parsing and local DB caching
      const emails = await gmailService.getEmails(tokens);
      
      // Auto-Label Rules (Smart Filters)
      this.runAutoLabeling(emails);
      
      // Check reminders (Follow-up Reminder)
      this.checkFollowUpReminders(emails);

      console.log(`BackgroundSyncQueue: Completed sync. Cache contains ${emails.length} emails.`);
    } catch (err) {
      console.error('BackgroundSyncQueue: Error during sync:', err);
    } finally {
      this.isProcessing = false;
    }
  }

  private runAutoLabeling(emails: any[]) {
    // Basic smart auto-label assignment rules
    emails.forEach(email => {
      const labels = [...(email.labels || [])];
      let updated = false;

      // Auto check VIP
      const settings = db.getSettings();
      const senderEmail = email.from.match(/<([^>]+)>/)?.[1] || email.from;
      if (settings.vipContacts.some((vip: string) => senderEmail.toLowerCase().includes(vip.toLowerCase()))) {
        if (!labels.includes('VIP')) {
          labels.push('VIP');
          updated = true;
        }
      }

      // Auto label Invoices
      if (email.invoiceInfo?.isInvoice && !labels.includes('Invoice')) {
        labels.push('Invoice');
        updated = true;
      }

      // Auto label Job Applications
      if (email.jobApplicationInfo?.isJobApplication && !labels.includes('Job Application')) {
        labels.push('Job Application');
        updated = true;
      }

      if (updated) {
        db.updateEmail(email.id, { labels });
      }
    });
  }

  private checkFollowUpReminders(emails: any[]) {
    const daysThreshold = 3;
    const now = new Date();

    emails.forEach(email => {
      // Check if email is Work/Education and sent by someone else, and we haven't replied
      if (
        (email.category === 'Work' || email.category === 'Education') &&
        email.from !== 'you@inboxpilot.ai' &&
        !email.isRead
      ) {
        const receivedDate = new Date(email.date);
        const diffTime = Math.abs(now.getTime() - receivedDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays >= daysThreshold) {
          // Flag that follow up reminder is needed
          // Save in a field or trigger a notification task
        }
      }
    });
  }
}

export const syncQueue = new BackgroundSyncQueue();
export default syncQueue;
