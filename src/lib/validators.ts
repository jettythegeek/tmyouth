import { z } from "zod";
import {
  isSyntheticPhoneEmail,
  isValidUsernameFormat,
  normalizePhoneNumber,
  normalizeUsername,
} from "./format";

export const phoneFieldSchema = z
  .string()
  .trim()
  .min(7, "Please enter a valid phone number.")
  .max(24, "Phone number is too long.")
  .refine(
    (val) => normalizePhoneNumber(val) !== null,
    "Enter a valid Nigerian (e.g. 0803 123 4567) or international phone number.",
  );

export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(24, "Phone number is too long.")
  .refine(
    (val) => val === "" || normalizePhoneNumber(val) !== null,
    "Enter a valid phone number or leave it blank.",
  )
  .optional()
  .or(z.literal(""));

export const optionalEmailSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" ||
      (z.string().email().safeParse(val).success && !isSyntheticPhoneEmail(val)),
    "Enter a valid email address or leave it blank.",
  )
  .optional()
  .or(z.literal(""));

export const usernameSchema = z
  .string()
  .trim()
  .transform((val) => normalizeUsername(val))
  .refine(
    (val) => isValidUsernameFormat(val),
    "Use 3–30 lowercase letters, numbers, dots, or underscores (no spaces or '..').",
  );

export const optionalUsernameSchema = z
  .string()
  .trim()
  .transform((val) => (val ? normalizeUsername(val) : ""))
  .refine(
    (val) => val === "" || isValidUsernameFormat(val),
    "Use 3–30 lowercase letters, numbers, dots, or underscores (no spaces or '..').",
  )
  .optional()
  .or(z.literal(""));

export const genderSchema = z.enum(["male", "female", "prefer_not_to_say"]);

export const academicLevelSchema = z.enum([
  "secondary_ssce",
  "undergraduate",
  "ond_nce",
  "hnd",
  "bachelors",
  "postgraduate",
  "vocational_trade",
  "other",
]);

export const optionalSocialLinkSchema = z
  .string()
  .trim()
  .max(240, "Link must be 240 characters or shorter.")
  .refine(
    (val) =>
      val === "" ||
      /^https?:\/\/.+/i.test(val) ||
      /^[a-z0-9.-]+\.[a-z]{2,}/i.test(val),
    "Enter a valid profile or website URL.",
  )
  .optional()
  .or(z.literal(""));

function isValidPastDate(raw: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  return parsed < now && parsed.getUTCFullYear() >= 1940;
}

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const loginIdentifierSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your phone number, username, or email.")
    .max(120, "Sign-in identifier is too long."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const magicLinkSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const signupSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name is too long."),
  username: optionalUsernameSchema,
  phone: phoneFieldSchema,
  email: optionalEmailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const multiStepRegistrationSchema = z.object({
  // Step 1: Account & Contact
  full_name: z
    .string()
    .trim()
    .min(2, "Please provide your full name.")
    .max(120, "Full name is too long."),
  username: usernameSchema,
  phone: phoneFieldSchema,
  whatsapp_same_as_phone: z.boolean().default(true),
  whatsapp_number: optionalPhoneSchema,
  email: optionalEmailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  // Step 2: Profile & Identity
  date_of_birth: z
    .string()
    .trim()
    .min(1, "Please provide your date of birth.")
    .refine(isValidPastDate, "Please enter a valid past date of birth."),
  gender: genderSchema,
  bio: z
    .string()
    .trim()
    .max(600, "Profile description must be 600 characters or shorter.")
    .optional()
    .or(z.literal("")),
  state_of_origin: z.string().trim().max(80).optional().or(z.literal("")),
  // Step 3: Trademore Estate Residency
  street_name: z
    .string()
    .trim()
    .min(2, "Please select your Trademore Estate street.")
    .max(120),
  house_number: z
    .string()
    .trim()
    .min(1, "Please enter your house or plot number.")
    .max(40),
  estate_zone: z.string().trim().max(80).optional().or(z.literal("")),
  residency_status: z.enum([
    "resident_tenant",
    "resident_homeowner_family",
    "estate_worker",
    "other",
  ]),
  emergency_contact_name: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  emergency_contact_phone: optionalPhoneSchema,
  // Step 4: Academics, Occupation & Interests
  academic_level: academicLevelSchema,
  education_qualification: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  occupation: z
    .string()
    .trim()
    .min(2, "Please enter your occupation, trade, or course of study.")
    .max(120),
  employment_status: z
    .enum([
      "employed",
      "self_employed",
      "student",
      "nysc_intern",
      "seeking_opportunities",
      "other",
    ])
    .optional()
    .or(z.literal("")),
  industry: z.string().trim().max(100).optional().or(z.literal("")),
  social_link: optionalSocialLinkSchema,
  skills: z.array(z.string()).default([]),
  interests: z.array(z.string()).default([]),
  committee_interests: z.array(z.string()).default([]),
  owns_business: z.boolean().default(false),
  directory_opt_in: z.boolean().default(false),
  ndpa_consent: z.literal(true, {
    error: "You must consent to the NDPA data privacy notice to apply.",
  }),
});

export const membershipApplicationSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Please provide your full name.")
    .max(120),
  username: optionalUsernameSchema,
  phone: phoneFieldSchema,
  whatsapp_number: optionalPhoneSchema,
  email: optionalEmailSchema,
  date_of_birth: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || isValidPastDate(val),
      "Please enter a valid past date of birth.",
    )
    .optional()
    .or(z.literal("")),
  gender: genderSchema.optional().or(z.literal("")),
  state_of_origin: z.string().trim().max(80).optional().or(z.literal("")),
  street_name: z
    .string()
    .trim()
    .min(2, "Please select your Trademore Estate street.")
    .max(120),
  house_number: z
    .string()
    .trim()
    .min(1, "Please enter your house or plot number.")
    .max(40),
  estate_zone: z.string().trim().max(80).optional().or(z.literal("")),
  residency_status: z.enum([
    "resident_tenant",
    "resident_homeowner_family",
    "estate_worker",
    "other",
  ]),
  emergency_contact_name: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  emergency_contact_phone: optionalPhoneSchema,
  academic_level: academicLevelSchema.optional().or(z.literal("")),
  occupation: z.string().trim().max(120).optional().or(z.literal("")),
  employment_status: z
    .enum([
      "employed",
      "self_employed",
      "student",
      "nysc_intern",
      "seeking_opportunities",
      "other",
    ])
    .optional()
    .or(z.literal("")),
  industry: z.string().trim().max(100).optional().or(z.literal("")),
  education_qualification: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  social_link: optionalSocialLinkSchema,
  bio: z.string().trim().max(600).optional().or(z.literal("")),
  skills: z.array(z.string()).default([]),
  interests: z.array(z.string()).default([]),
  committee_interests: z.array(z.string()).default([]),
  owns_business: z.boolean().default(false),
  directory_opt_in: z.boolean().default(false),
  ndpa_consent: z.literal(true, {
    error: "You must consent to the NDPA data privacy notice to apply.",
  }),
});

export const memberProfileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  username: optionalUsernameSchema,
  gender: genderSchema.optional().or(z.literal("")),
  date_of_birth: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || isValidPastDate(val),
      "Please enter a valid past date of birth.",
    )
    .optional()
    .or(z.literal("")),
  academic_level: academicLevelSchema.optional().or(z.literal("")),
  state_of_origin: z.string().trim().max(80).optional().or(z.literal("")),
  social_link: optionalSocialLinkSchema,
  occupation: z.string().trim().max(120).optional().or(z.literal("")),
  employment_status: z.string().trim().max(60).optional().or(z.literal("")),
  industry: z.string().trim().max(100).optional().or(z.literal("")),
  education_qualification: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  bio: z.string().trim().max(600).optional().or(z.literal("")),
  interests: z.array(z.string()).default([]),
  committee_interests: z.array(z.string()).default([]),
  owns_business: z.boolean().default(false),
  email: optionalEmailSchema,
  phone: phoneFieldSchema,
  whatsapp_number: optionalPhoneSchema,
  street_name: z.string().trim().max(120).optional().or(z.literal("")),
  house_number: z.string().trim().max(40).optional().or(z.literal("")),
  estate_zone: z.string().trim().max(80).optional().or(z.literal("")),
  residency_status: z.string().trim().max(60).optional().or(z.literal("")),
  emergency_contact_name: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("")),
  emergency_contact_phone: optionalPhoneSchema,
});

export const opportunitySubmissionSchema = z.object({
  title: z.string().trim().min(4, "Title is required.").max(160),
  organisation: z.string().trim().min(2, "Organisation is required.").max(120),
  category: z.enum([
    "jobs_internships",
    "scholarships",
    "grants_funding",
    "training_skills",
    "entrepreneurship",
    "volunteering",
  ]),
  description: z
    .string()
    .trim()
    .min(20, "Provide clear opportunity details (at least 20 characters).")
    .max(4000),
  eligibility: z.string().trim().max(1000).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  work_mode: z.enum(["onsite", "remote", "hybrid"]).default("onsite"),
  deadline: z.string().trim().optional().or(z.literal("")),
  application_url: z
    .string()
    .trim()
    .url("Enter a valid application URL (https://...).")
    .optional()
    .or(z.literal("")),
  source_name: z.string().trim().min(2, "Provide the source name.").max(120),
  source_url: z
    .string()
    .trim()
    .url("Enter a valid source URL.")
    .optional()
    .or(z.literal("")),
});

export const businessProfileSchema = z.object({
  name: z.string().trim().min(2, "Business name is required.").max(120),
  category: z.enum([
    "fashion",
    "food_catering",
    "technology",
    "professional_services",
    "artisans_home",
    "beauty",
    "retail",
    "other",
  ]),
  description: z
    .string()
    .trim()
    .min(20, "Describe your business (at least 20 characters).")
    .max(2000),
  service_area: z.string().trim().max(120).optional().or(z.literal("")),
  opening_hours: z.string().trim().max(120).optional().or(z.literal("")),
  public_phone: z.string().trim().max(24).optional().or(z.literal("")),
  public_whatsapp: z.string().trim().max(24).optional().or(z.literal("")),
  public_email: z
    .string()
    .trim()
    .email("Enter a valid public business email.")
    .optional()
    .or(z.literal("")),
  website_url: z
    .string()
    .trim()
    .url("Enter a valid website URL.")
    .optional()
    .or(z.literal("")),
  contact_consent_given: z.boolean().default(false),
});

export const businessListingSchema = z
  .object({
    business_id: z.string().uuid("Select a business."),
    listing_type: z.enum(["product", "service"]).default("product"),
    title: z
      .string()
      .trim()
      .min(2, "Product or service name is required.")
      .max(140, "Name must be 140 characters or shorter."),
    description: z
      .string()
      .trim()
      .min(5, "Enter a brief description (at least 5 characters).")
      .max(1200, "Description must be 1200 characters or shorter."),
    category: z.string().trim().min(1, "Select a category.").max(80),
    price_ngn: z.coerce
      .number()
      .nonnegative("Price cannot be negative.")
      .nullable()
      .optional(),
    price_on_request: z.boolean().default(false),
    pricing_unit: z
      .enum([
        "fixed",
        "starting_from",
        "per_hour",
        "per_session",
        "per_day",
        "per_project",
        "per_item",
      ])
      .default("fixed"),
    availability: z
      .enum(["available", "limited", "out_of_stock", "by_order"])
      .default("available"),
    images: z
      .array(
        z
          .string()
          .trim()
          .url("Invalid image URL.")
          .refine(
            (u) => /^https?:\/\//i.test(u),
            "Image URL must use http or https.",
          ),
      )
      .max(4, "Upload up to 4 pictures.")
      .default([]),
    payment_methods: z
      .array(z.enum(["cash", "transfer", "pos"]))
      .min(1, "Select at least one payment method (Cash, Transfer, or POS)."),
    fulfillment_options: z.array(z.enum(["delivery", "pickup"])).default([]),
    delivery_note: z.string().trim().max(240).optional().or(z.literal("")),
    item_condition: z
      .enum(["new", "pre_owned", "handmade", "fresh"])
      .optional()
      .or(z.literal("")),
    duration_estimate: z.string().trim().max(120).optional().or(z.literal("")),
    service_location_mode: z
      .enum(["home_visit", "in_shop", "both", "remote"])
      .optional()
      .or(z.literal("")),
    booking_required: z.boolean().default(false),
    service_schedule: z.string().trim().max(160).optional().or(z.literal("")),
    additional_notes: z.string().trim().max(600).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (
      !data.price_on_request &&
      (data.price_ngn === null ||
        data.price_ngn === undefined ||
        Number.isNaN(data.price_ngn))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price_ngn"],
        message: "Enter a price or tick 'Price on request'.",
      });
    }

    if (data.listing_type === "product" && data.fulfillment_options.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fulfillment_options"],
        message: "Select Delivery, Pickup, or both.",
      });
    }

    if (data.listing_type === "service") {
      if (!data.duration_estimate || data.duration_estimate.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["duration_estimate"],
          message: "Specify how long it takes to deliver this service.",
        });
      }
      if (!data.service_location_mode) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["service_location_mode"],
          message:
            "Select whether you visit the customer's home, they come to you, or online.",
        });
      }
    }
  });

export const businessReviewSchema = z.object({
  business_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(8, "Share a brief review (at least 8 characters).")
    .max(1000),
});

export const listingReportSchema = z.object({
  business_id: z.string().uuid(),
  listing_id: z.string().uuid().optional().nullable(),
  reason: z.string().trim().min(4, "Select or enter a reason.").max(120),
  details: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const marketplaceBuyerMessageSchema = z.object({
  business_id: z.string().uuid("Invalid business selected."),
  listing_id: z.string().uuid().optional().nullable(),
  buyer_name: z.string().trim().max(120).optional().or(z.literal("")),
  buyer_contact: z.string().trim().max(140).optional().or(z.literal("")),
  subject: z.string().trim().max(160).optional().or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(5, "Write a short message about what you'd like to buy or ask (at least 5 characters).")
    .max(2000, "Message must be 2000 characters or shorter."),
});

export const marketplaceReplySchema = z.object({
  conversation_id: z.string().uuid("Invalid conversation ID."),
  body: z
    .string()
    .trim()
    .min(1, "Please type a reply message.")
    .max(2000, "Message must be 2000 characters or shorter."),
});

export const contactEnquirySchema = z.object({
  sender_name: z.string().trim().min(2, "Your name is required.").max(120),
  sender_contact: z
    .string()
    .trim()
    .min(5, "Provide an email address or phone number so we can respond.")
    .max(140),
  category: z.enum([
    "general",
    "membership",
    "welfare",
    "partnership",
    "complaint",
    "suggestion",
  ]),
  subject: z.string().trim().min(3, "Subject is required.").max(160),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(3000),
  consent_given: z.literal(true, {
    error: "Consent is required to process and route your enquiry.",
  }),
  // Honeypot field: must remain empty
  website_hp: z
    .string()
    .max(0, "Invalid submission.")
    .optional()
    .or(z.literal("")),
});

export const guestRsvpSchema = z.object({
  event_id: z.string().uuid(),
  guest_name: z.string().trim().min(2, "Full name is required.").max(120),
  guest_email: z.string().trim().email("Enter a valid email address."),
  guest_phone: z.string().trim().max(24).optional().or(z.literal("")),
});

export const eventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum([
    "meeting",
    "sports",
    "social",
    "sanitation",
    "empowerment",
    "workshop",
    "outreach",
  ]),
  description: z.string().trim().min(10).max(4000),
  venue: z.string().trim().max(180).optional().or(z.literal("")),
  start_at: z.string().trim().min(4),
  end_at: z.string().trim().optional().or(z.literal("")),
  time_tbd: z.boolean().default(false),
  venue_tbd: z.boolean().default(false),
  capacity: z.coerce.number().int().positive().nullable().optional(),
  rsvp_deadline: z.string().trim().optional().or(z.literal("")),
  visibility: z.enum(["public", "members_only"]).default("public"),
  organiser_name: z.string().trim().max(120).optional().or(z.literal("")),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(180),
  excerpt: z.string().trim().max(400).optional().or(z.literal("")),
  body: z.string().trim().min(10).max(8000),
  audience: z.enum(["public", "members", "officers"]).default("public"),
  priority: z.enum(["normal", "important", "urgent"]).default("normal"),
});

export const welfareCaseSchema = z.object({
  subject: z.string().trim().min(3, "Subject is required.").max(160),
  summary: z
    .string()
    .trim()
    .min(15, "Please describe the welfare support needed.")
    .max(4000),
  urgency: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
});

export const constitutionDraftSchema = z.object({
  version_label: z.string().trim().min(2).max(40),
  title: z.string().trim().min(3).max(180),
  preamble: z.string().trim().max(4000).optional().or(z.literal("")),
  effective_date: z.string().trim().optional().or(z.literal("")),
});

export const constitutionArticleSchema = z.object({
  version_id: z.string().uuid(),
  article_number: z.string().trim().min(1).max(40),
  title: z.string().trim().min(2).max(180),
  body: z.string().trim().min(10).max(16000),
  sort_order: z.coerce.number().int().min(0).default(0),
});
