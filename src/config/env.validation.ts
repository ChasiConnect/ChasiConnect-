export function validateEnv(config: Record<string, unknown>) {
  const required = [
    'DB_HOST',
    'DB_PORT',
    'DB_USERNAME',
    'DB_PASSWORD',
    'DB_DATABASE',
    'JWT_SECRET',
  ];

  const missing = required.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }

  const port = Number(config.DB_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535');
  }
  const appPort = Number(config.PORT ?? 3000);
  if (!Number.isInteger(appPort) || appPort < 1 || appPort > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  if (config.DB_SSL !== undefined &&
      !['true', 'false'].includes(String(config.DB_SSL).toLowerCase())) {
    throw new Error('DB_SSL must be true or false');
  }

  const nodeEnv = String(config.NODE_ENV ?? 'development');
  const jwtSecret = String(config.JWT_SECRET);
  if (nodeEnv === 'production' &&
      (jwtSecret.length < 32 || /change-this|your-secret|placeholder|example/i.test(jwtSecret))) {
    throw new Error('Set a unique random JWT_SECRET with at least 32 characters in production');
  }
  if (nodeEnv === 'production' && !config.FRONTEND_URL) {
    throw new Error('Set FRONTEND_URL to the deployed frontend origin in production');
  }
  if (nodeEnv === 'production' && String(config.CORS_ORIGINS ?? '').split(',').some((origin) => origin.trim() === '*')) {
    throw new Error('CORS_ORIGINS cannot contain * in production');
  }
  if (nodeEnv === 'production') {
    const mailRequired = ['MAIL_HOST', 'MAIL_PORT', 'MAIL_USER', 'MAIL_PASSWORD', 'MAIL_FROM'];
    const missingMail = mailRequired.filter((key) => !config[key]);
    if (missingMail.length > 0) {
      throw new Error(`Missing production mail variables: ${missingMail.join(', ')}`);
    }
    const mailPort = Number(config.MAIL_PORT);
    if (!Number.isInteger(mailPort) || mailPort < 1 || mailPort > 65535) {
      throw new Error('MAIL_PORT must be an integer between 1 and 65535 in production');
    }
    if (/your-|placeholder|example/i.test(String(config.MAIL_PASSWORD)) ||
        /your-|placeholder|example/i.test(String(config.DB_PASSWORD))) {
      throw new Error('Replace example database and mail passwords before production');
    }
  }
  if (config.EMAIL_VERIFICATION_REQUIRED !== undefined &&
      !['true', 'false'].includes(String(config.EMAIL_VERIFICATION_REQUIRED).toLowerCase())) {
    throw new Error('EMAIL_VERIFICATION_REQUIRED must be true or false');
  }
  const jwtExpiresIn = String(config.JWT_EXPIRES_IN ?? '15m');
  if (!/^\d+(ms|s|m|h|d|w|y)$/.test(jwtExpiresIn)) {
    throw new Error('JWT_EXPIRES_IN must be a duration such as 15m or 1h');
  }

  return {
    ...config,
    DB_PORT: port,
    DB_SSL: String(config.DB_SSL ?? 'false').toLowerCase() === 'true',
    PORT: appPort,
    JWT_EXPIRES_IN: jwtExpiresIn,
    IMAGE_UPLOAD_DIR: config.IMAGE_UPLOAD_DIR || './images',
    IMAGE_PUBLIC_BASE_URL: config.IMAGE_PUBLIC_BASE_URL || 'http://localhost:3000/uploads',
  };
}
