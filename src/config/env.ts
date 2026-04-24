import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
  .object({
    PORT: z.coerce.number().default(4000),
    DATABASE_URL: z.string().min(1),
    USE_MOCK_AUTH: z.coerce.boolean().default(false),
    SUPABASE_URL: z.string().optional(),
    SUPABASE_ANON_KEY: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.USE_MOCK_AUTH) {
      return;
    }

    const urlResult = z.string().url().safeParse(values.SUPABASE_URL);
    if (!urlResult.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SUPABASE_URL'],
        message: 'SUPABASE_URL must be a valid URL when USE_MOCK_AUTH is false',
      });
    }

    if (!values.SUPABASE_ANON_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['SUPABASE_ANON_KEY'],
        message: 'SUPABASE_ANON_KEY is required when USE_MOCK_AUTH is false',
      });
    }
  });

const parsedEnv = envSchema.parse(process.env);

export const env = {
  ...parsedEnv,
  SUPABASE_URL: parsedEnv.SUPABASE_URL ?? '',
  SUPABASE_ANON_KEY: parsedEnv.SUPABASE_ANON_KEY ?? '',
};

