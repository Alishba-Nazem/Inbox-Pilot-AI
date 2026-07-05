import { EmailAnalysisResult, ChatMessage, ChatResponse, ChatContext } from './types.js';

export interface AIProvider {
  /**
   * Analyzes an email message body and headers to return structural priority details, summaries, deadlines, etc.
   */
  analyzeEmail(email: {
    subject: string;
    from: string;
    body: string;
    date: string;
  }): Promise<EmailAnalysisResult>;

  /**
   * Generates multiple contextual reply drafts in different tones.
   */
  generateReplySuggestions(email: {
    subject: string;
    from: string;
    body: string;
  }): Promise<{
    professional: string;
    friendly: string;
    short: string;
    formal: string;
  }>;

  /**
   * Communicates with the user regarding their inbox content, allowing natural language queries.
   */
  chatWithInbox(
    history: ChatMessage[],
    currentQuery: string,
    emails: any[],
    context?: ChatContext
  ): Promise<ChatResponse>;
}
export default AIProvider;
