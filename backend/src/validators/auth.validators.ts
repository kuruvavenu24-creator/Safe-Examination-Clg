import { z } from 'zod';

const strongPasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[a-z]/, 'Password must include a lowercase letter')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/\d/, 'Password must include a number')
  .regex(/[^A-Za-z0-9]/, 'Password must include a special character');

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(191).toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Enter a valid email address').max(191).toLowerCase(),
  password: strongPasswordSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(191).toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'Reset token is invalid').max(256),
  newPassword: strongPasswordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(128),
  newPassword: strongPasswordSchema,
});

export const mfaVerifySchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code'),
});
