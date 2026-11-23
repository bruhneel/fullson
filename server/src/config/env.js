import 'dotenv/config';

const REQUIRED = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];

const missing = REQUIRED.filter((k) => !process.env[k] || !process.env[k].trim());
if (missing.length) {
  console.error(`Missing required env var(s): ${missing.join(', ')} — see server/.env.example`);
  process.exit(1);
}

// A short signing secret can be brute-forced offline from any one token.
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.trim().length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production — see server/.env.example');
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL,
  // Reverse proxies in front of the API. Rate limits key on the client IP, which is only right
  // when this matches the host: 0 = none (direct), 1 = one proxy (Render, Railway, nginx…).
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
  // Password-reset email (Resend HTTP API). Unset = reset links are only printed in development.
  resendApiKey: process.env.RESEND_API_KEY || '',
  mailFrom: process.env.MAIL_FROM || '',
  groqApiKey: process.env.GROQ_API_KEY?.trim() || '',
  groqModel: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
};
