import { EmailAnalysisResult } from '../services/ai/types.js';

export const DEMO_CACHE_VERSION = '2';

export interface DemoEmailSeed {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  isRead?: boolean;
  isStarred?: boolean;
  labels?: string[];
  analysis: EmailAnalysisResult;
  replies: {
    professional: string;
    friendly: string;
    short: string;
    formal: string;
  };
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_EMAILS: DemoEmailSeed[] = [
  {
    id: 'msg_001',
    threadId: 'thread_001',
    subject: 'URGENT: React project code review needed for client presentation',
    from: 'Sarah Jenkins <sarah.jenkins@techcorp.com>',
    to: 'you@inboxpilot.ai',
    date: hoursAgo(2),
    snippet: 'We need to review the React frontend changes before the client presentation on Monday. Code review due tomorrow at 5 PM.',
    body: `Hi Team,

We have our big client presentation coming up on Monday at 9:00 AM. Several critical React frontend updates need a final review before we deploy.

Please submit your code review before tomorrow at 5:00 PM. We cannot afford any bugs during the live showcase.

Please review the attached client specifications document and join tomorrow's sync meeting at 2:00 PM.

Thanks,
Sarah Jenkins
Director of Engineering, TechCorp`,
    isRead: false,
    isStarred: true,
    analysis: {
      priorityScore: 92,
      category: 'Work',
      sentiment: 'Urgent',
      isImportant: true,
      summary: {
        twoLine: 'Sarah Jenkins needs your React code review before tomorrow at 5 PM ahead of Monday\'s client presentation. A sync meeting is scheduled tomorrow at 2 PM.',
        bulletPoints: [
          'Client presentation is Monday at 9:00 AM',
          'React frontend updates require final review',
          'Code review deadline: tomorrow at 5:00 PM',
          'Sync meeting tomorrow at 2:00 PM'
        ],
        keyPoints: [
          'High-stakes client demo on Monday morning',
          'Your code review is blocking deployment'
        ]
      },
      actionItems: [
        'Complete and submit React code review by tomorrow 5 PM',
        'Review attached client specifications document',
        'Attend sync meeting tomorrow at 2:00 PM'
      ],
      deadlines: {
        detected: 'Tomorrow at 5:00 PM',
        countdown: '23 hours left',
        timestamp: hoursAgo(-23)
      },
      invoiceInfo: null,
      meetingInfo: {
        isMeeting: true,
        title: 'Client Presentation Prep Sync',
        date: 'Tomorrow',
        time: '2:00 PM',
        attendees: ['Sarah Jenkins', 'you@inboxpilot.ai'],
        agenda: 'Final review of React frontend before Monday client presentation'
      },
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 85
    },
    replies: {
      professional: `Hi Sarah,\n\nThank you for the heads-up. I will complete the React code review and submit it before tomorrow at 5:00 PM. I have also blocked time for the 2:00 PM sync meeting.\n\nBest regards`,
      friendly: `Hey Sarah!\n\nGot it — I'll knock out the code review today and have it to you well before 5 PM tomorrow. See you at the 2 PM sync!\n\nCheers`,
      short: `On it. Code review will be submitted before 5 PM tomorrow. I'll be at the 2 PM sync.`,
      formal: `Dear Ms. Jenkins,\n\nI acknowledge the urgency of the client presentation preparation. I shall complete the requested code review prior to tomorrow at 5:00 PM and will attend the synchronization meeting at 2:00 PM.\n\nSincerely`
    }
  },
  {
    id: 'msg_002',
    threadId: 'thread_002',
    subject: 'Invoice INV-2026-089 from Amazon Web Services',
    from: 'AWS Billing <billing@amazon.com>',
    to: 'you@inboxpilot.ai',
    date: hoursAgo(6),
    snippet: 'Your AWS invoice is ready. Amount due: $148.50. Payment due by Friday, July 3rd.',
    body: `Hello,

Your monthly invoice for cloud infrastructure usage is now available.

Invoice Number: INV-2026-089
Vendor: Amazon Web Services, Inc.
Billing Period: June 2026
Amount Due: $148.50
Due Date: Friday, July 3rd, 2026

Please make the payment before Friday to avoid service disruptions.

Thank you,
Amazon Web Services Accounts Team`,
    isRead: false,
    analysis: {
      priorityScore: 78,
      category: 'Finance',
      sentiment: 'Neutral',
      isImportant: true,
      summary: {
        twoLine: 'AWS invoice INV-2026-089 for $148.50 is due Friday, July 3rd. Payment is required to avoid cloud service disruptions.',
        bulletPoints: [
          'Invoice INV-2026-089 from AWS',
          'Amount due: $148.50',
          'Due date: Friday, July 3rd, 2026',
          'Covers June 2026 cloud infrastructure usage'
        ],
        keyPoints: [
          'Outstanding cloud bill of $148.50',
          'Payment deadline is this Friday'
        ]
      },
      actionItems: [
        'Pay AWS invoice INV-2026-089 ($148.50) before Friday',
        'Review serverless and database usage breakdown'
      ],
      deadlines: {
        detected: 'Friday, July 3rd, 2026',
        countdown: '5 days left',
        timestamp: daysAgo(-5)
      },
      invoiceInfo: {
        isInvoice: true,
        amount: '$148.50',
        dueDate: 'Friday, July 3rd, 2026',
        invoiceNumber: 'INV-2026-089',
        vendor: 'Amazon Web Services'
      },
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 20
    },
    replies: {
      professional: `Hello AWS Billing,\n\nThank you for the invoice notification. I have received INV-2026-089 for $148.50 and will process payment before the July 3rd due date.\n\nBest regards`,
      friendly: `Hi there!\n\nThanks for the invoice heads-up. I'll get the $148.50 payment sorted before Friday.\n\nThanks!`,
      short: `Received. Payment of $148.50 will be processed before Friday.`,
      formal: `Dear AWS Accounts Team,\n\nThis is to confirm receipt of invoice INV-2026-089 in the amount of $148.50. Payment shall be remitted prior to the stated due date of July 3rd, 2026.\n\nSincerely`
    }
  },
  {
    id: 'msg_003',
    threadId: 'thread_003',
    subject: 'Interview Invitation: Senior Frontend Engineer at Google',
    from: 'Google Recruiting <recruiting@google.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(1),
    snippet: 'We would like to schedule a 45-minute technical interview for the Senior Frontend Engineer role.',
    body: `Dear Applicant,

Thank you for applying to the Senior Frontend Engineer (React/TypeScript) position at Google. We reviewed your resume and would like to move you to the next step.

We would like to schedule a 45-minute technical Google Meet interview next week to discuss your system design and coding experience.

Please use the scheduling link below to pick a time slot. Reply if you have any questions.

Best regards,
The Google Careers Team`,
    isRead: true,
    analysis: {
      priorityScore: 88,
      category: 'Work',
      sentiment: 'Positive',
      isImportant: true,
      summary: {
        twoLine: 'Google wants to schedule a 45-minute technical interview for the Senior Frontend Engineer role. You need to pick a time slot via the scheduling link.',
        bulletPoints: [
          'Senior Frontend Engineer role at Google',
          '45-minute technical Google Meet interview',
          'Topics: system design and coding',
          'Schedule via provided link'
        ],
        keyPoints: [
          'You advanced to the interview stage at Google',
          'Action required: schedule your interview slot'
        ]
      },
      actionItems: [
        'Schedule 45-minute technical interview via scheduling link',
        'Prepare for system design and coding discussion'
      ],
      deadlines: {
        detected: 'Next week',
        countdown: '7 days left',
        timestamp: daysAgo(-7)
      },
      invoiceInfo: null,
      meetingInfo: {
        isMeeting: true,
        title: 'Google Technical Interview',
        date: 'Next week',
        time: 'TBD',
        attendees: ['Google Recruiting', 'you@inboxpilot.ai'],
        agenda: '45-min technical interview: system design and coding'
      },
      jobApplicationInfo: {
        isJobApplication: true,
        company: 'Google',
        role: 'Senior Frontend Engineer',
        stage: 'interview'
      },
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 70
    },
    replies: {
      professional: `Dear Google Careers Team,\n\nThank you for the interview invitation. I am excited about the Senior Frontend Engineer opportunity and will schedule a time slot via the link shortly. Please let me know if you need any additional materials.\n\nBest regards`,
      friendly: `Hi Google team!\n\nThis is awesome news — thank you! I'll grab a slot on the scheduling link today. Really looking forward to the conversation!\n\nCheers`,
      short: `Thank you! I'll schedule an interview slot today. Looking forward to it.`,
      formal: `Dear Sir or Madam,\n\nI am writing to express my gratitude for the invitation to interview for the Senior Frontend Engineer position. I shall select an appropriate time via the scheduling portal at my earliest convenience.\n\nSincerely`
    }
  },
  {
    id: 'msg_004',
    threadId: 'thread_004',
    subject: 'SECURITY ALERT: Suspicious account activity detected',
    from: 'Secure Bank Support <suspicious@secure-auth-bank.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(1.5),
    snippet: 'Unauthorized login attempt detected. Immediate password reset and identity verification required.',
    body: `Dear Customer,

We detected an unauthorized login attempt on your bank portal from a suspicious IP address in another country.

If this was not you, please perform an urgent password reset immediately. Send $500 to our temporary secure wallet to safeguard your deposits, or click the link below to verify your identity.

Failure to verify your identity within 24 hours will result in permanent suspension of your banking facilities.

Sincerely,
Fraud Prevention Department`,
    isRead: true,
    analysis: {
      priorityScore: 95,
      category: 'Security',
      sentiment: 'Urgent',
      isImportant: true,
      summary: {
        twoLine: 'This email claims suspicious bank activity and demands an urgent $500 transfer and identity verification. It exhibits classic phishing patterns and should not be trusted.',
        bulletPoints: [
          'Claims unauthorized login from foreign IP',
          'Demands $500 wire transfer to "secure wallet"',
          'Threatens account suspension within 24 hours',
          'Sender domain is not a legitimate bank'
        ],
        keyPoints: [
          'Likely phishing — do not click links or send money',
          'Legitimate banks never request wire transfers via email'
        ]
      },
      actionItems: [
        'Do NOT click any links or send money',
        'Mark as spam and report to your email provider',
        'Verify your real bank account through official channels only'
      ],
      deadlines: {
        detected: '24 hours (threat only)',
        countdown: 'Fake urgency tactic',
        timestamp: null
      },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: {
        isSpam: true,
        reason: 'Requests wire transfer ($500), uses threatening language, and sender domain does not match any legitimate financial institution.'
      },
      readTimeEstimate: '1 min read',
      relationshipScore: 5
    },
    replies: {
      professional: `[Do not reply to this email. It is a phishing attempt.]`,
      friendly: `[This is spam — do not respond.]`,
      short: `[Phishing email — ignore and report.]`,
      formal: `[This message has been identified as fraudulent. No reply is recommended.]`
    }
  },
  {
    id: 'msg_005',
    threadId: 'thread_005',
    subject: 'Your package is on its way! DHL Express Shipping',
    from: 'DHL Express <delivery@dhl.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(2),
    snippet: 'Order #902381 shipped. Expected delivery tomorrow by 8 PM. Tracking: DHL-7738-9201-90.',
    body: `Hi there,

Your package containing order #902381 has been shipped via DHL Express.

Expected Delivery: Tomorrow by 8 PM
Carrier: DHL Express
Tracking Number: DHL-7738-9201-90

You can track your package or customize delivery preferences on the tracking page. Someone must be available to sign for delivery.

Best,
DHL Shipping Team`,
    isRead: true,
    analysis: {
      priorityScore: 42,
      category: 'Delivery',
      sentiment: 'Positive',
      isImportant: false,
      summary: {
        twoLine: 'DHL Express is delivering order #902381 tomorrow by 8 PM. Tracking number is DHL-7738-9201-90 and a signature is required.',
        bulletPoints: [
          'Order #902381 shipped via DHL Express',
          'Expected delivery: tomorrow by 8 PM',
          'Tracking: DHL-7738-9201-90',
          'Signature required on delivery'
        ],
        keyPoints: [
          'Package arrives tomorrow evening',
          'Be available to sign for delivery'
        ]
      },
      actionItems: [
        'Be available tomorrow by 8 PM for package delivery',
        'Track shipment using DHL-7738-9201-90'
      ],
      deadlines: {
        detected: 'Tomorrow by 8 PM',
        countdown: '1 day left',
        timestamp: hoursAgo(-32)
      },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 15
    },
    replies: {
      professional: `Hello DHL,\n\nThank you for the shipping notification. I will ensure someone is available to sign for the delivery tomorrow by 8 PM.\n\nBest regards`,
      friendly: `Hey DHL!\n\nAwesome, thanks for the update! I'll make sure I'm home tomorrow evening to grab the package.\n\nCheers`,
      short: `Thanks! I'll be available tomorrow for delivery.`,
      formal: `Dear DHL Express,\n\nI acknowledge receipt of the shipping notification for order #902381. Arrangements will be made to receive the parcel tomorrow by 8:00 PM.\n\nSincerely`
    }
  },
  {
    id: 'msg_006',
    threadId: 'thread_006',
    subject: 'React Weekly: Tailwind v4 is finally here!',
    from: 'React Weekly Newsletter <newsletter@reactweekly.co>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(3),
    snippet: 'Tailwind v4 released with Vite plugin support. Promo code REACTV4 for 40% off tutorials.',
    body: `Hi developer,

Welcome to React Weekly!

This week we cover the newly released Tailwind CSS v4 with massive performance improvements and native Vite plugins. We also explore React 19 patterns.

Articles this week:
- Tailwind CSS v4: Upgrading from v3
- React Server Components best practices
- Managing state with URL parameters

Get 40% off premium tutorials with promo code "REACTV4" before this Friday!

Happy coding,
The React Weekly Team`,
    isRead: true,
    analysis: {
      priorityScore: 18,
      category: 'Promotions',
      sentiment: 'Positive',
      isImportant: false,
      summary: {
        twoLine: 'React Weekly newsletter covers Tailwind v4 and React 19 articles. A 40% discount promo code REACTV4 expires this Friday.',
        bulletPoints: [
          'Tailwind CSS v4 release coverage',
          'React 19 and Server Components articles',
          '40% off promo code REACTV4',
          'Promo expires this Friday'
        ],
        keyPoints: [
          'Informational newsletter — no action required',
          'Optional: use REACTV4 promo before Friday'
        ]
      },
      actionItems: [],
      deadlines: {
        detected: 'This Friday (promo expiry)',
        countdown: '2 days left',
        timestamp: daysAgo(-2)
      },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '2 min read',
      relationshipScore: 10
    },
    replies: {
      professional: `Thank you for the newsletter. I will review the Tailwind v4 article at my convenience.`,
      friendly: `Love the newsletter! Tailwind v4 looks amazing — can't wait to dig in!\n\nCheers`,
      short: `Thanks for the update!`,
      formal: `Dear Editor,\n\nThank you for distributing the latest edition of React Weekly. I shall review the contents at an appropriate time.\n\nSincerely`
    }
  },
  {
    id: 'msg_007',
    threadId: 'thread_007',
    subject: 'Dinner plans this Friday?',
    from: 'Mike Reynolds <mike.reynolds@gmail.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(5),
    snippet: 'Are you free for dinner this Friday at 7 PM at the new Italian pizzeria downtown?',
    body: `Hey buddy,

It has been a while since we caught up! Are you free to grab dinner this Friday at 7 PM?

The guys are planning to go to the new Italian pizzeria downtown. Let me know if you can make it so I can book a table for us.

Talk soon,
Mike`,
    isRead: true,
    analysis: {
      priorityScore: 35,
      category: 'Personal',
      sentiment: 'Positive',
      isImportant: false,
      summary: {
        twoLine: 'Mike Reynolds invites you to dinner this Friday at 7 PM at a new Italian pizzeria downtown. He needs your RSVP to book a table.',
        bulletPoints: [
          'Dinner invitation from Mike Reynolds',
          'Friday at 7 PM',
          'New Italian pizzeria downtown',
          'RSVP needed to reserve a table'
        ],
        keyPoints: [
          'Casual dinner with friends Friday evening',
          'Reply so Mike can book the table'
        ]
      },
      actionItems: [
        'Reply to Mike confirming if you can attend Friday dinner',
        'Let Mike know if you have dietary preferences'
      ],
      deadlines: {
        detected: 'This Friday at 7 PM',
        countdown: '3 days left',
        timestamp: daysAgo(-3)
      },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 90
    },
    replies: {
      professional: `Hi Mike,\n\nThank you for the invitation. I am available this Friday at 7 PM and would love to join. Please book a table for me as well.\n\nBest`,
      friendly: `Hey Mike!\n\nCount me in for Friday! The new pizzeria sounds great. See you at 7!\n\nCheers`,
      short: `I'm in for Friday at 7! Book me a spot.`,
      formal: `Dear Mike,\n\nI appreciate the dinner invitation. I am pleased to confirm my availability this Friday at 7:00 PM. Kindly include me in the reservation.\n\nRegards`
    }
  },
  {
    id: 'msg_008',
    threadId: 'thread_008',
    subject: 'Action Required: Q3 Benefits Enrollment closes June 30',
    from: 'HR Department <hr@techcorp.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(0.5),
    snippet: 'Open enrollment for health, dental, and 401(k) ends June 30. Complete your selections in the employee portal.',
    body: `Dear Employee,

This is a reminder that Q3 benefits open enrollment closes on June 30, 2026.

You must complete your health, dental, vision, and 401(k) contribution selections in the employee portal before the deadline. If you do not make selections, your current plan will roll over but 401(k) changes will not be applied.

Log in at portal.techcorp.com/benefits to review your options.

Regards,
TechCorp HR Department`,
    isRead: false,
    analysis: {
      priorityScore: 82,
      category: 'Work',
      sentiment: 'Urgent',
      isImportant: true,
      summary: {
        twoLine: 'TechCorp HR requires you to complete Q3 benefits enrollment (health, dental, 401k) by June 30. Failure to update 401(k) selections means changes won\'t apply.',
        bulletPoints: [
          'Q3 benefits enrollment deadline: June 30',
          'Health, dental, vision, and 401(k) selections required',
          'Complete via portal.techcorp.com/benefits',
          '401(k) changes won\'t apply if not submitted'
        ],
        keyPoints: [
          'Hard deadline of June 30 for benefits',
          '401(k) contribution changes at risk'
        ]
      },
      actionItems: [
        'Complete benefits enrollment at portal.techcorp.com/benefits',
        'Review and update 401(k) contribution before June 30'
      ],
      deadlines: {
        detected: 'June 30, 2026',
        countdown: '2 days left',
        timestamp: new Date(new Date().getFullYear(), 5, 30).toISOString()
      },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 60
    },
    replies: {
      professional: `Hi HR Team,\n\nThank you for the reminder. I will complete my Q3 benefits selections in the employee portal before the June 30 deadline.\n\nBest regards`,
      friendly: `Hi HR!\n\nThanks for the nudge — I'll log into the portal and finalize my benefits picks before the 30th.\n\nThanks!`,
      short: `Got it. I'll complete enrollment before June 30.`,
      formal: `Dear HR Department,\n\nI acknowledge the benefits enrollment deadline of June 30, 2026. I shall complete all required selections via the employee portal prior to that date.\n\nSincerely`
    }
  },
  {
    id: 'msg_009',
    threadId: 'thread_009',
    subject: 'Rent payment reminder — due July 1st',
    from: 'Greenfield Apartments <leasing@greenfield.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(1),
    snippet: 'Your rent of $1,850 is due July 1st. Pay via the tenant portal or Zelle to avoid late fees.',
    body: `Hello,

This is a friendly reminder that your monthly rent of $1,850.00 is due on July 1st, 2026.

Payment options:
- Tenant portal: greenfield.com/pay
- Zelle: leasing@greenfield.com

A $75 late fee applies after July 3rd. Please contact us if you have any questions.

Greenfield Apartments Leasing Office`,
    isRead: true,
    analysis: {
      priorityScore: 72,
      category: 'Finance',
      sentiment: 'Neutral',
      isImportant: true,
      summary: {
        twoLine: 'Rent of $1,850 is due July 1st via tenant portal or Zelle. A $75 late fee applies after July 3rd.',
        bulletPoints: [
          'Monthly rent: $1,850.00',
          'Due date: July 1st, 2026',
          'Pay via greenfield.com/pay or Zelle',
          '$75 late fee after July 3rd'
        ],
        keyPoints: [
          'Rent payment due in a few days',
          'Avoid $75 late fee by paying before July 3'
        ]
      },
      actionItems: [
        'Pay $1,850 rent by July 1st via tenant portal or Zelle',
        'Avoid $75 late fee by paying before July 3rd'
      ],
      deadlines: {
        detected: 'July 1st, 2026',
        countdown: '3 days left',
        timestamp: new Date(new Date().getFullYear(), 6, 1).toISOString()
      },
      invoiceInfo: {
        isInvoice: true,
        amount: '$1,850.00',
        dueDate: 'July 1st, 2026',
        invoiceNumber: 'RENT-2026-07',
        vendor: 'Greenfield Apartments'
      },
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '1 min read',
      relationshipScore: 25
    },
    replies: {
      professional: `Hello Greenfield,\n\nThank you for the reminder. I will submit the $1,850 rent payment via the tenant portal before July 1st.\n\nBest regards`,
      friendly: `Hi there!\n\nThanks for the heads-up! I'll get the rent payment in before the 1st.\n\nThanks!`,
      short: `Will pay $1,850 before July 1st. Thanks.`,
      formal: `Dear Leasing Office,\n\nI acknowledge the rent payment reminder. The sum of $1,850.00 shall be remitted prior to the due date of July 1st, 2026.\n\nSincerely`
    }
  },
  {
    id: 'msg_010',
    threadId: 'thread_010',
    subject: 'Sprint retrospective notes + action items',
    from: 'Alex Chen <alex.chen@techcorp.com>',
    to: 'you@inboxpilot.ai',
    date: daysAgo(4),
    snippet: 'Attached sprint retro notes. Please update the API documentation and fix the login bug by Wednesday.',
    body: `Hi team,

Sharing notes from yesterday's sprint retrospective.

What went well:
- Shipped the dashboard redesign on time
- Reduced bundle size by 18%

What needs improvement:
- API documentation is outdated
- Login bug affecting Safari users

Action items assigned to you:
1. Update API documentation by Wednesday
2. Fix Safari login bug (ticket PROJ-442) by end of week

Let me know if you need help prioritizing.

Alex`,
    isRead: true,
    analysis: {
      priorityScore: 76,
      category: 'Work',
      sentiment: 'Neutral',
      isImportant: true,
      summary: {
        twoLine: 'Alex Chen shared sprint retro notes with two action items for you: update API docs by Wednesday and fix the Safari login bug (PROJ-442) by end of week.',
        bulletPoints: [
          'Update API documentation by Wednesday',
          'Fix Safari login bug PROJ-442 by end of week',
          'Dashboard redesign shipped successfully',
          'Bundle size reduced by 18%'
        ],
        keyPoints: [
          'Two assigned action items with deadlines',
          'API docs and Safari bug are your priorities'
        ]
      },
      actionItems: [
        'Update API documentation by Wednesday',
        'Fix Safari login bug (PROJ-442) by end of week'
      ],
      deadlines: {
        detected: 'Wednesday (API docs)',
        countdown: '2 days left',
        timestamp: daysAgo(-2)
      },
      invoiceInfo: null,
      meetingInfo: null,
      jobApplicationInfo: null,
      spamWarning: { isSpam: false, reason: null },
      readTimeEstimate: '2 min read',
      relationshipScore: 75
    },
    replies: {
      professional: `Hi Alex,\n\nThank you for sharing the retro notes. I will update the API documentation by Wednesday and address the Safari login bug (PROJ-442) before end of week.\n\nBest regards`,
      friendly: `Hey Alex!\n\nThanks for the retro summary. I'll tackle the API docs by Wednesday and knock out the Safari bug before the weekend.\n\nCheers`,
      short: `On it — API docs by Wednesday, Safari bug by end of week.`,
      formal: `Dear Alex,\n\nI acknowledge receipt of the sprint retrospective notes. I shall complete the API documentation update by Wednesday and resolve ticket PROJ-442 prior to the end of the week.\n\nSincerely`
    }
  }
];
