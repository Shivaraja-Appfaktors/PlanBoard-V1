const DEFAULT_ORIGIN = 'http://localhost:6428';

export function getCorsAllowedOrigins(): string[] {
  const raw = process.env.CORS_ALLOWED_ORIGINS;
  if (!raw || raw.trim() === '') {
    return [DEFAULT_ORIGIN];
  }
  return raw.split(',').map((o) => o.trim()).filter(Boolean);
}
