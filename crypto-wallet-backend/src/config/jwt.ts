/** Read lazily; required in production so a missing secret can't fall back to a public default. */
export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET is not set');
  return 'dev-only-secret-change-me';
}
