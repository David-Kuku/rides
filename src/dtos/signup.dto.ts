import { z } from "zod";

export const signupSchema = z.object({
  tenantSlug: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
});

export type SignupInput = z.infer<typeof signupSchema>;
