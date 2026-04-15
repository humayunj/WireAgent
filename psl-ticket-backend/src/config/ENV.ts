import z from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  FACILITATOR_URL: z.string().url(),
  PAY_TO_ADDRESS: z.string().startsWith('0x'),
  PKR_TOKEN_ADDRESS: z.string().startsWith('0x'),
  OPENROUTER_API_KEY: z.string().min(1),
  OPENROUTER_MODEL: z.string().default('openai/gpt-4o-mini'),
  X402_BYPASS: z
    .enum(['true', 'false', '1', '0'])
    .default('false')
    .transform((v) => v === 'true' || v === '1'),
});

export const ENV = envSchema.parse(process.env);
