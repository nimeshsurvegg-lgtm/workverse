import { z } from 'zod';

export const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  mobile: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{8,20}$/, 'Please enter a valid mobile number')
    .optional()
    .or(z.literal('')),
  category: z.enum(['GENERAL', 'EMPLOYER', 'WORKSPACE_PROVIDER', 'PARTNERSHIP', 'SUPPORT']).default('GENERAL'),
  message: z.string().trim().min(10, 'Please share at least 10 characters').max(2000),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm consent so we can respond to your enquiry.' }),
  }),
  website: z.string().max(0).optional(), // Honeypot spam trap
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(180),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Please confirm consent to subscribe.' }),
  }),
});

export const analyticsEventSchema = z.object({
  eventType: z.string().trim().min(2).max(60),
  pagePath: z.string().trim().min(1).max(200),
  sessionIdentifier: z.string().trim().max(120).optional(),
  metadata: z.record(z.unknown()).optional(),
});
