import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .min(7, "Please enter a valid phone number.")
  .max(20, "Phone number is too long.")
  .refine(
    (val) => {
      const digits = val.replace(/\D/g, "");
      return /^[0-9+\-\s()]+$/.test(val) && digits.length >= 7 && digits.length <= 15;
    },
    { message: "Please enter a valid phone number (7–15 digits)." }
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(150),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  college: z.string().trim().max(200).optional(),
  academic_year: z.string().trim().max(50).optional(),
  branch: z.string().trim().max(120).optional(),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || phoneSchema.safeParse(v).success, {
      message: "Please enter a valid phone number.",
    }),
});

export const teamMemberSchema = z.object({
  full_name: z.string().trim().min(2, "Member name is required.").max(150),
  email: z.string().trim().email("Valid member email is required."),
  phone: phoneSchema,
  college: z.string().trim().min(2, "College name is required.").max(200),
  academic_year: z.string().trim().min(1, "Academic year is required.").max(50),
  branch: z.string().trim().min(1, "Branch is required.").max(120),
});

export const registrationSchema = z.object({
  event_id: z.string().min(1, "Please select an event."),
  participant_name: z.string().trim().min(2, "Full name is required.").max(150),
  participant_email: z.string().trim().email("Please enter a valid email address."),
  participant_phone: phoneSchema,
  college: z.string().trim().min(2, "College name is required.").max(200),
  academic_year: z.string().trim().min(1, "Academic year is required.").max(50),
  branch: z.string().trim().min(1, "Branch is required.").max(120),
  team_name: z.string().trim().max(120).optional(),
  team_members: z.array(teamMemberSchema).max(30),
  notes: z.string().trim().max(500).optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;
export type RegistrationFormValues = z.infer<typeof registrationSchema>;
