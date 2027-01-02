import { z } from 'zod';

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(400, 'URL is too long')
  .refine(
    (val) => val === '' || /^https:\/\/[^\s]+$/i.test(val),
    'Please enter a valid https:// link'
  );

export const submissionSchema = z.object({
  nameEn: z
    .string()
    .trim()
    .min(2, 'Please enter your full name in English')
    .max(100, 'Name must be 100 characters or fewer'),
  nameBn: z.string().trim().max(120, 'Bangla name must be 120 characters or fewer').optional().default(''),
  hscBatch: z
    .string()
    .trim()
    .regex(/^[0-9]{4}(-[0-9]{2,4})?$/, 'Enter a valid HSC batch year (e.g. 2024)'),
  admissionYear: z
    .number()
    .int()
    .min(2000, 'Enter a valid year')
    .max(2040, 'Enter a valid year'),
  college: z
    .string()
    .trim()
    .optional()
    .default('Government Science College'),
  category: z.enum([
    'Medical',
    'University',
    'Abroad University',
    'Private University',
    'Engineering',
    'Other',
  ]),
  institution: z
    .string()
    .trim()
    .min(2, 'Please select or enter the admitted institution')
    .max(140, 'Institution name is too long'),
  unit: z.string().trim().max(80, 'Unit name is too long').optional().default(''),
  subject: z.string().trim().max(140, 'Subject name is too long').optional().default(''),
  meritPosition: z
    .union([
      z.number().int().min(1, 'Merit must be at least 1').max(200000, 'Enter a valid merit position'),
      z.nan(),
      z.null(),
    ])
    .optional()
    .transform((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : null)),
  story: z.string().trim().max(6000, 'Story must be 6000 characters or fewer').optional().default(''),
  advice: z.string().trim().max(2500, 'Advice must be 2500 characters or fewer').optional().default(''),
  whatsappNumber: z
    .string()
    .trim()
    .max(30, 'WhatsApp number is too long')
    .refine(
      (val) =>
        val === '' ||
        (/^[+()\d\s-]+$/.test(val) &&
          val.replace(/\D/g, '').length >= 6 &&
          val.replace(/\D/g, '').length <= 15),
      'Please enter a valid WhatsApp number'
    )
    .optional()
    .default(''),
  facebookUrl: optionalHttpsUrl.optional().default(''),
  publicEmail: z
    .string()
    .trim()
    .max(160, 'Email is too long')
    .refine(
      (val) => val === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val),
      'Please enter a valid email address'
    )
    .optional()
    .default(''),
  phone: z.string().trim().max(30, 'Phone number is too long').optional().default(''),
  email: z
    .string()
    .trim()
    .max(160, 'Email is too long')
    .refine(
      (val) => val === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val),
      'Please enter a valid email address'
    )
    .optional()
    .default(''),
  submittedByName: z
    .string()
    .trim()
    .max(100, 'Name must be 100 characters or fewer')
    .optional()
    .default(''),
  selfSubmitted: z.boolean().optional().default(false),
  isGscStudent: z.boolean().refine((v) => v === true, {
    message: 'Please confirm you are a student or former student of Government Science College',
  }),
  consent: z.boolean().refine((v) => v === true, {
    message: 'You must give publishing consent to submit your entry',
  }),
  website: z.string().optional().default(''), // honeypot field
});

export type SubmissionFormInput = z.input<typeof submissionSchema>;
export type SubmissionFormValues = z.output<typeof submissionSchema>;

export const reportSchema = z.object({
  storyId: z.string().trim().max(128).optional().default(''),
  storyTitle: z.string().trim().max(200).optional().default(''),
  reporterName: z
    .string()
    .trim()
    .min(2, 'Please enter your name')
    .max(100, 'Name is too long'),
  reporterEmail: z
    .string()
    .trim()
    .min(5, 'Please enter a valid email')
    .max(160, 'Email is too long')
    .email('Please enter a valid email address'),
  type: z.enum(['mistake', 'removal', 'other']),
  message: z
    .string()
    .trim()
    .min(10, 'Please explain the issue (at least 10 characters)')
    .max(2000, 'Message is too long'),
  website: z.string().optional().default(''), // honeypot
});

export type ReportFormInput = z.input<typeof reportSchema>;
export type ReportFormValues = z.output<typeof reportSchema>;
