import { z } from 'zod';

// Access code format: ENT-XXXXX-YYYY (where YYYY is typically a year like 2026)
export const ACCESS_CODE_REGEX = /^ENT-[A-Z0-9]{5}-[A-Z0-9]{4}$/;

/**
 * Validate access code format
 */
export function isValidAccessCode(code: string): boolean {
  return ACCESS_CODE_REGEX.test(code.toUpperCase().trim());
}

/**
 * Format access code - handles both user typing and QR scan results
 * Accepts input like "ENTABC122026" or "ENT-ABC12-2026" or raw "ABC122026"
 */
export function formatAccessCode(input: string): string {
  // First, check if it's already a valid code
  const trimmed = input.trim().toUpperCase();
  if (ACCESS_CODE_REGEX.test(trimmed)) {
    return trimmed;
  }

  // Remove all non-alphanumeric characters and uppercase
  const cleaned = input.replace(/[^A-Za-z0-9]/g, '').toUpperCase();

  // If it starts with "ENT", extract the parts after it
  let codeBody = cleaned;
  if (cleaned.startsWith('ENT')) {
    codeBody = cleaned.slice(3);
  }

  // Build the formatted string: ENT-XXXXX-YYYY
  // codeBody should be XXXXXYYY (9 chars total for 5+4)
  let result = 'ENT-';

  if (codeBody.length <= 5) {
    result += codeBody;
  } else {
    result += codeBody.slice(0, 5);
    result += '-';
    result += codeBody.slice(5, 9);
  }

  return result;
}

/**
 * Phone number validation (international format)
 */
export const phoneSchema = z
  .string()
  .min(7, 'Phone number too short')
  .max(20, 'Phone number too long')
  .regex(/^[+]?[\d\s\-()]+$/, 'Invalid phone number format');

export function isValidPhone(phone: string): boolean {
  return phoneSchema.safeParse(phone).success;
}

/**
 * Email validation
 */
export const emailSchema = z.string().email('Invalid email address');

export function isValidEmail(email: string): boolean {
  return emailSchema.safeParse(email).success;
}

/**
 * Visitor form validation schema
 */
export const visitorFormSchema = z.object({
  visitorName: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters'),
  phone: phoneSchema,
  purpose: z.string().min(1, 'Purpose is required'),
  floor: z.number().min(-2).max(100).optional(),
  personVisited: z.string().max(100).optional(),
  company: z.string().max(100).optional(),
  customData: z.record(z.unknown()).optional(),
});

export type VisitorFormInput = z.infer<typeof visitorFormSchema>;

/**
 * Validate visitor form data
 */
export function validateVisitorForm(data: unknown): {
  success: boolean;
  data?: VisitorFormInput;
  errors?: Record<string, string>;
} {
  const result = visitorFormSchema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: Record<string, string> = {};
  result.error.errors.forEach((err) => {
    if (err.path[0]) {
      errors[err.path[0] as string] = err.message;
    }
  });

  return { success: false, errors };
}

/**
 * Device name validation
 */
export function isValidDeviceName(name: string): boolean {
  return name.length >= 1 && name.length <= 50;
}

/**
 * Floor number validation
 */
export function isValidFloor(floor: number): boolean {
  return floor >= -2 && floor <= 100;
}
