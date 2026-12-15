import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  DATABASE_URL: Joi.string().required(),
  JWT_ISSUER: Joi.string().required(),
  JWT_AUDIENCE: Joi.string().required(),
  JWT_SECRET: Joi.string().required(),
  JWT_ACCESS_TTL_SECONDS: Joi.number().integer().positive().required(),
  CORS_ALLOWED_ORIGINS: Joi.string()
    .optional()
    .allow('')
    .custom((value, helpers) => {
      if (!value || value.trim() === '') return value;
      const origins = value.split(',').map((o: string) => o.trim()).filter(Boolean);
      for (const origin of origins) {
        try {
          const url = new URL(origin);
          if (!url.host) {
            return helpers.error('any.invalid');
          }
        } catch {
          return helpers.error('any.invalid');
        }
      }
      return value;
    })
    .messages({ 'any.invalid': 'CORS_ALLOWED_ORIGINS must be comma-separated scheme://host:port entries' }),
  PORT: Joi.number().optional().default(7153),
  MOCK_INFRA: Joi.string().optional(),
  NODE_ENV: Joi.string().optional(),
}).options({ allowUnknown: true });
