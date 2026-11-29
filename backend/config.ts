import { accessKey } from './accessCode.js';
import { mongodbUri } from './db.js';

function required(name: string, value: string | undefined, minLength = 1): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`${name} is not set. Add it to the environment or .env.`);
  }
  if (trimmed.length < minLength) {
    throw new Error(`${name} must be at least ${minLength} characters long.`);
  }
  return trimmed;
}

function readPort(value: string | undefined): number {
  const raw = value?.trim();
  if (!raw) return 8787;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  return parsed;
}

function readOrigins(value: string | undefined, isProduction: boolean): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.includes('*')) {
    throw new Error('CLIENT_ORIGIN must list explicit origins, not "*".');
  }
  if (isProduction && origins.length === 0) {
    throw new Error('CLIENT_ORIGIN is required in production.');
  }
  return origins;
}

export function loadConfig() {
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const isProduction = nodeEnv === 'production';

  mongodbUri();
  accessKey();

  return {
    port: readPort(process.env.PORT),
    host: process.env.HOST?.trim() || '0.0.0.0',
    clientOrigins: readOrigins(process.env.CLIENT_ORIGIN, isProduction),
    apiToken: required('API_TOKEN', process.env.API_TOKEN, 16),
    dbName: process.env.MONGODB_DB?.trim() || 'ncc_cadets',
    nodeEnv,
    isProduction,
  };
}

export type Config = ReturnType<typeof loadConfig>;
