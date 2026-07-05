import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

/** Resolve backend/ and project root regardless of process.cwd() */
function resolveEnvRoots(): { backendRoot: string; projectRoot: string } {
  const cwd = process.cwd();

  if (path.basename(cwd) === 'backend' && fs.existsSync(path.join(cwd, 'src'))) {
    return { backendRoot: cwd, projectRoot: path.resolve(cwd, '..') };
  }
  if (fs.existsSync(path.join(cwd, 'backend', 'src'))) {
    return { backendRoot: path.join(cwd, 'backend'), projectRoot: cwd };
  }
  return { backendRoot: path.join(cwd, 'backend'), projectRoot: cwd };
}

const { backendRoot, projectRoot } = resolveEnvRoots();

/** Load env files in priority order — later files override earlier ones */
const envFiles = [
  path.join(backendRoot, '.env'),
  path.join(projectRoot, '.env'),
];

const loadedEnvFiles: string[] = [];
for (const envPath of envFiles) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
    loadedEnvFiles.push(path.resolve(envPath));
  }
}

function maskSecret(value: string, showStart = 6, showEnd = 4): string {
  if (!value) return '(empty)';
  if (value.length <= showStart + showEnd) return '****';
  return `${value.slice(0, showStart)}...${value.slice(-showEnd)}`;
}

export const CONFIG = {
  PORT: process.env.PORT || 3001,
  // Google OAuth Credentials
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/api/auth/callback',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  
  // AI Keys
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  DEFAULT_AI_PROVIDER: (process.env.DEFAULT_AI_PROVIDER || 'gemini') as 'gemini' | 'openai' | 'mock',
  
  // Supabase (can be empty, fallback used)
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_KEY: process.env.SUPABASE_KEY || '',

  // Database Path for file-based DB fallback
  DB_FILE_PATH: path.join(process.cwd(), 'inboxpilot_db.json'),

  // Flag to force demo mode
  FORCE_DEMO_MODE: process.env.FORCE_DEMO_MODE === 'true'
};

// Check if credentials exist
export const hasGoogleCredentials = () => {
  return !!(CONFIG.GOOGLE_CLIENT_ID && CONFIG.GOOGLE_CLIENT_SECRET);
};

export const hasAICredentials = () => {
  if (CONFIG.DEFAULT_AI_PROVIDER === 'openai') {
    return !!CONFIG.OPENAI_API_KEY;
  }
  if (CONFIG.DEFAULT_AI_PROVIDER === 'gemini') {
    return !!CONFIG.GEMINI_API_KEY;
  }
  return false;
};

export const isDemoMode = () => {
  return CONFIG.FORCE_DEMO_MODE || !hasGoogleCredentials();
};

console.log('InboxPilot Backend Configuration Loaded.');
console.log(`- process.cwd(): ${process.cwd()}`);
console.log(`- Env files loaded (last wins): ${loadedEnvFiles.length ? loadedEnvFiles.join(' → ') : '(none found)'}`);
console.log(`- Primary env: ${loadedEnvFiles.at(-1) ?? '(none)'}`);
console.log(`- Running Port: ${CONFIG.PORT}`);
console.log(`- AI Provider: ${CONFIG.DEFAULT_AI_PROVIDER}`);
console.log(`- GOOGLE_CLIENT_ID: ${maskSecret(CONFIG.GOOGLE_CLIENT_ID)}`);
console.log(`- GOOGLE_CLIENT_SECRET: ${maskSecret(CONFIG.GOOGLE_CLIENT_SECRET)}`);
console.log(`- GOOGLE_REDIRECT_URI: ${CONFIG.GOOGLE_REDIRECT_URI}`);
console.log(`- FRONTEND_URL: ${CONFIG.FRONTEND_URL}`);
console.log(`- FORCE_DEMO_MODE: ${CONFIG.FORCE_DEMO_MODE}`);
console.log(`- OAuth Configured: ${hasGoogleCredentials()}`);
console.log(`- AI Key Configured: ${hasAICredentials()}`);
console.log(`- DEMO MODE ACTIVE: ${isDemoMode()}`);
