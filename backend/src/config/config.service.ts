import { loadEnvFile } from 'node:process';

function required(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(`Falta la variable obligatoria ${name}.`);
  }
  return value;
}

function positiveInteger(name: string, fallback: number, max = Number.MAX_SAFE_INTEGER): number {
  const raw = process.env[name] ?? String(fallback);
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value < 1 || value > max) {
    throw new Error(`${name} debe ser un entero entre 1 y ${max}.`);
  }
  return value;
}

function parseUrl(name: string, value: string): URL {
  try {
    return new URL(value);
  } catch {
    throw new Error(`${name} debe ser una URL válida.`);
  }
}

export class ConfigService {
  readonly databaseUrl: string;
  readonly jwtSecret: string;
  readonly jwtTtlSeconds: number;
  readonly lockTtlSeconds: number;
  readonly maxSeatsPerSelection: number;
  readonly sweepIntervalMs: number;
  readonly corsOrigin: string;

  constructor() {
    try {
      loadEnvFile('.env');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new Error('No se pudo cargar el archivo .env.');
      }
    }

    this.databaseUrl = required('DATABASE_URL');
    const database = parseUrl('DATABASE_URL', this.databaseUrl);
    if (!['postgresql:', 'postgres:'].includes(database.protocol) || !database.hostname) {
      throw new Error('DATABASE_URL debe indicar un servidor PostgreSQL.');
    }
    this.jwtSecret = required('JWT_SECRET');

    const ttl = process.env.JWT_TTL ?? '1h';
    const match = /^(\d+)(s|m|h|d)?$/.exec(ttl);
    const secondsPerUnit = { s: 1, m: 60, h: 3600, d: 86400 } as const;
    const unit = (match?.[2] ?? 's') as keyof typeof secondsPerUnit;
    this.jwtTtlSeconds = Number(match?.[1]) * secondsPerUnit[unit];
    if (!Number.isSafeInteger(this.jwtTtlSeconds) || this.jwtTtlSeconds < 1) {
      throw new Error('JWT_TTL debe ser una duración entera positiva en segundos o llevar el sufijo s, m, h o d.');
    }

    this.lockTtlSeconds = positiveInteger('LOCK_TTL_SECONDS', 300);
    this.maxSeatsPerSelection = positiveInteger('MAX_SEATS_PER_SELECTION', 4);
    this.sweepIntervalMs = positiveInteger('SWEEP_INTERVAL_MS', 1000, 2_147_483_647);

    const cors = parseUrl('CORS_ORIGIN', process.env.CORS_ORIGIN ?? 'http://localhost:4200');
    if (!['http:', 'https:'].includes(cors.protocol) || cors.username || cors.password ||
      cors.pathname !== '/' || cors.search || cors.hash) {
      throw new Error('CORS_ORIGIN debe ser un origen HTTP o HTTPS.');
    }
    this.corsOrigin = cors.origin;
  }
}
