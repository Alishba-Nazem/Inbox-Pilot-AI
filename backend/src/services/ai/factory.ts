import { CONFIG, hasAICredentials } from '../../config.js';
import { AIProvider } from './provider.js';
import { GeminiProvider } from './gemini.js';
import { OpenAIProvider } from './openai.js';
import { MockAIProvider } from './mock.js';

class AIServiceFactory {
  private providerInstance: AIProvider | null = null;

  public getProvider(): AIProvider {
    if (this.providerInstance) {
      return this.providerInstance;
    }

    const providerType = CONFIG.DEFAULT_AI_PROVIDER;

    if (CONFIG.FORCE_DEMO_MODE) {
      console.log('AIServiceFactory: Forced Demo Mode. Using MockAIProvider.');
      this.providerInstance = new MockAIProvider();
      return this.providerInstance;
    }

    if (!hasAICredentials()) {
      console.warn('AIServiceFactory: No API keys found in environment variables. Falling back to MockAIProvider (Demo Mode).');
      this.providerInstance = new MockAIProvider();
      return this.providerInstance;
    }

    try {
      if (providerType === 'gemini') {
        console.log('AIServiceFactory: Initializing Google Gemini AI Provider.');
        this.providerInstance = new GeminiProvider();
      } else if (providerType === 'openai') {
        console.log('AIServiceFactory: Initializing OpenAI Provider.');
        this.providerInstance = new OpenAIProvider();
      } else {
        console.log('AIServiceFactory: Unknown provider type. Using MockAIProvider.');
        this.providerInstance = new MockAIProvider();
      }
    } catch (err) {
      console.error('AIServiceFactory: Failed to initialize selected provider, falling back to Mock:', err);
      this.providerInstance = new MockAIProvider();
    }

    return this.providerInstance!;
  }
}

export const aiServiceFactory = new AIServiceFactory();
export default aiServiceFactory;
