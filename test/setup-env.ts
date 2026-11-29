process.env.JWT_ACCESS_SECRET ??= 'a'.repeat(48);
process.env.JWT_REFRESH_SECRET ??= 'b'.repeat(48);
process.env.JWT_ACCESS_EXPIRES_IN ??= '15m';
process.env.JWT_REFRESH_EXPIRES_IN ??= '7d';
process.env.JWT_ISSUER ??= 'sifumiga';
process.env.JWT_AUDIENCE ??= 'sifumiga-api';
process.env.NODE_ENV ??= 'test';
process.env.FRONTEND_BASE_URL ??= 'http://localhost:4200';
