import dotenv from "dotenv";
import z from "zod";
dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  FACILITATOR_PRIVATE_KEY: z.string().startsWith("0x"),
  PKR_TOKEN_ADDRESS: z.string().startsWith("0x"),
});

export const ENV = envSchema.parse(process.env);
