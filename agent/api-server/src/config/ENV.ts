import z from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  OPENROUTER_API_KEY: z.string().min(1),
  AGENT_WALLET_PRIVATE_KEY: z.string().startsWith("0x"),
});

export const ENV = envSchema.parse(process.env);
