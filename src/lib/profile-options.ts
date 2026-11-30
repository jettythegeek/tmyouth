export type GenderValue = "male" | "female" | "prefer_not_to_say";

export type AcademicLevelValue =
  | "secondary_ssce"
  | "undergraduate"
  | "ond_nce"
  | "hnd"
  | "bachelors"
  | "postgraduate"
  | "vocational_trade"
  | "other";

export type ResidencyStatusValue =
  | "resident_tenant"
  | "resident_homeowner_family"
  | "estate_worker"
  | "other";

export type EmploymentStatusValue =
  | ""
  | "employed"
  | "self_employed"
  | "student"
  | "nysc_intern"
  | "seeking_opportunities"
  | "other";

export const GENDER_OPTIONS: Array<{
  value: GenderValue;
  label: string;
}> = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export const ACADEMIC_LEVEL_OPTIONS: Array<{
  value: AcademicLevelValue;
  label: string;
}> = [
  { value: "secondary_ssce", label: "Secondary / SSCE" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "ond_nce", label: "OND / NCE" },
  { value: "hnd", label: "HND" },
  {
    value: "bachelors",
    label: "Bachelor's Degree (B.Sc. / B.A. / B.Eng.)",
  },
  { value: "postgraduate", label: "Postgraduate (PGD / M.Sc. / PhD)" },
  { value: "vocational_trade", label: "Vocational / Technical Trade" },
  { value: "other", label: "Other" },
];

export const RESIDENCY_OPTIONS: Array<{
  value: ResidencyStatusValue;
  label: string;
  hint: string;
}> = [
  {
    value: "resident_tenant",
    label: "Resident (Tenant)",
    hint: "Renting or leasing a home inside Trademore Estate, Ubani",
  },
  {
    value: "resident_homeowner_family",
    label: "Resident (Homeowner / Family)",
    hint: "Living in a family-owned or personally owned residence",
  },
  {
    value: "estate_worker",
    label: "Estate Worker / Business Operator",
    hint: "Working or operating regularly inside Trademore Estate",
  },
  {
    value: "other",
    label: "Other Estate Connection",
    hint: "Connected to Trademore Estate youth activities",
  },
];

export const EMPLOYMENT_OPTIONS: Array<{
  value: EmploymentStatusValue;
  label: string;
}> = [
  { value: "", label: "Select employment status (optional)" },
  { value: "employed", label: "Employed" },
  { value: "self_employed", label: "Self-employed / Business Owner" },
  { value: "student", label: "Student" },
  { value: "nysc_intern", label: "NYSC / Intern" },
  { value: "seeking_opportunities", label: "Seeking Opportunities" },
  { value: "other", label: "Other" },
];

export const INTEREST_OPTIONS = [
  "Career & Mentorship",
  "Entrepreneurship & Business",
  "Technology & Digital Skills",
  "Sports & Recreation",
  "Community Sanitation & Environment",
  "Security & Civic Watch",
  "Welfare & Outreach",
  "Creative Arts & Media",
] as const;

export const COMMITTEE_OPTIONS = [
  "Welfare & Community Care",
  "Education, Skills & Opportunities",
  "Enterprise & Marketplace",
  "Sports, Social & Estate Outreach",
] as const;

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT Abuja",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
  "Diaspora / Outside Nigeria",
] as const;
