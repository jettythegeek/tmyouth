import { describe, expect, it } from "vitest";
import {
  getRealEmail,
  isSyntheticPhoneEmail,
  normalizePhoneNumber,
} from "@/lib/format";
import {
  businessListingSchema,
  businessProfileSchema,
  contactEnquirySchema,
  eventSchema,
  loginIdentifierSchema,
  membershipApplicationSchema,
  multiStepRegistrationSchema,
  opportunitySubmissionSchema,
  welfareCaseSchema,
} from "@/lib/validators";

const VALID_UUID = "11111111-2222-4333-8444-555555555555";

describe("membershipApplicationSchema", () => {
  const validMinimalPayload = {
    full_name: "Chinedu Okafor",
    phone: "08031234567",
    street_name: "Phase 2, Jasmine Street",
    house_number: "Plot 14B",
    residency_status: "resident_tenant" as const,
    ndpa_consent: true as const,
  };

  it("accepts a valid application with optional fields omitted", () => {
    const result = membershipApplicationSchema.safeParse(validMinimalPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.skills).toEqual([]);
      expect(result.data.interests).toEqual([]);
      expect(result.data.committee_interests).toEqual([]);
      expect(result.data.owns_business).toBe(false);
    }
  });

  it("accepts empty string values for optional fields like date_of_birth and occupation", () => {
    const result = membershipApplicationSchema.safeParse({
      ...validMinimalPayload,
      date_of_birth: "",
      occupation: "",
      employment_status: "",
      industry: "",
      education_qualification: "",
      bio: "",
    });
    expect(result.success).toBe(true);
  });

  it("requires ndpa_consent to be strictly true", () => {
    const falseConsent = membershipApplicationSchema.safeParse({
      ...validMinimalPayload,
      ndpa_consent: false,
    });
    expect(falseConsent.success).toBe(false);

    const { ndpa_consent: _omitted, ...withoutConsent } = validMinimalPayload;
    const missingConsent =
      membershipApplicationSchema.safeParse(withoutConsent);
    expect(missingConsent.success).toBe(false);
  });

  it("requires street_name, house_number, and valid residency_status", () => {
    expect(
      membershipApplicationSchema.safeParse({
        ...validMinimalPayload,
        street_name: "A",
      }).success,
    ).toBe(false);

    expect(
      membershipApplicationSchema.safeParse({
        ...validMinimalPayload,
        house_number: "",
      }).success,
    ).toBe(false);

    expect(
      membershipApplicationSchema.safeParse({
        ...validMinimalPayload,
        residency_status: "non_resident",
      }).success,
    ).toBe(false);
  });
});

describe("contactEnquirySchema", () => {
  const validEnquiry = {
    sender_name: "Amina Bello",
    sender_contact: "amina@example.com",
    category: "general" as const,
    subject: "Community sanitation schedule",
    message: "When is the next estate sanitation exercise taking place?",
    consent_given: true as const,
    website_hp: "",
  };

  it("accepts all supported enquiry categories", () => {
    const categories = [
      "general",
      "membership",
      "welfare",
      "partnership",
      "complaint",
      "suggestion",
    ] as const;

    for (const category of categories) {
      const res = contactEnquirySchema.safeParse({
        ...validEnquiry,
        category,
      });
      expect(res.success).toBe(true);
    }
  });

  it("rejects invalid categories", () => {
    const res = contactEnquirySchema.safeParse({
      ...validEnquiry,
      category: "spam_category",
    });
    expect(res.success).toBe(false);
  });

  it("rejects non-empty honeypot website_hp values", () => {
    const res = contactEnquirySchema.safeParse({
      ...validEnquiry,
      website_hp: "https://bot-spam.example.com",
    });
    expect(res.success).toBe(false);
  });

  it("accepts omitted honeypot website_hp", () => {
    const { website_hp: _hp, ...withoutHp } = validEnquiry;
    expect(contactEnquirySchema.safeParse(withoutHp).success).toBe(true);
  });

  it("requires consent_given to be true", () => {
    expect(
      contactEnquirySchema.safeParse({
        ...validEnquiry,
        consent_given: false,
      }).success,
    ).toBe(false);
  });
});

describe("opportunitySubmissionSchema", () => {
  const validOpportunity = {
    title: "Frontend Engineering Apprenticeship",
    organisation: "Umuahia Civic Tech Lab",
    category: "jobs_internships" as const,
    description:
      "Paid 6-month apprenticeship for young residents learning TypeScript and Next.js.",
    source_name: "Umuahia Civic Tech Lab",
    application_url: "https://example.org/apply",
    source_url: "",
  };

  it("validates a complete opportunity and applies work_mode default", () => {
    const res = opportunitySubmissionSchema.safeParse(validOpportunity);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.work_mode).toBe("onsite");
    }
  });

  it("rejects invalid URLs or overly short descriptions", () => {
    expect(
      opportunitySubmissionSchema.safeParse({
        ...validOpportunity,
        application_url: "not-a-url",
      }).success,
    ).toBe(false);

    expect(
      opportunitySubmissionSchema.safeParse({
        ...validOpportunity,
        description: "Too short",
      }).success,
    ).toBe(false);
  });
});

describe("businessProfileSchema", () => {
  const validBusiness = {
    name: "Trademore Fresh Kitchen",
    category: "food_catering" as const,
    description:
      "Fresh home-cooked meals and small chops delivered across Trademore Estate.",
    public_whatsapp: "08031234567",
    public_email: "kitchen@example.com",
    website_url: "",
  };

  it("validates a business profile and defaults contact_consent_given to false", () => {
    const res = businessProfileSchema.safeParse(validBusiness);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.contact_consent_given).toBe(false);
    }
  });

  it("rejects invalid email or short description", () => {
    expect(
      businessProfileSchema.safeParse({
        ...validBusiness,
        public_email: "invalid-email",
      }).success,
    ).toBe(false);

    expect(
      businessProfileSchema.safeParse({
        ...validBusiness,
        description: "Short text",
      }).success,
    ).toBe(false);
  });
});

describe("businessListingSchema", () => {
  it("coerces price_ngn and applies availability/price_on_request defaults", () => {
    const res = businessListingSchema.safeParse({
      business_id: VALID_UUID,
      title: "Jollof Party Pack",
      price_ngn: "12500",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.price_ngn).toBe(12500);
      expect(res.data.price_on_request).toBe(false);
      expect(res.data.availability).toBe("available");
    }
  });

  it("rejects non-UUID business_id and negative prices", () => {
    expect(
      businessListingSchema.safeParse({
        business_id: "not-a-uuid",
        title: "Item",
      }).success,
    ).toBe(false);

    expect(
      businessListingSchema.safeParse({
        business_id: VALID_UUID,
        title: "Item",
        price_ngn: -500,
      }).success,
    ).toBe(false);
  });
});

describe("eventSchema", () => {
  it("validates a community event and coerces numeric capacity", () => {
    const res = eventSchema.safeParse({
      title: "Trademore Youth Tech Clinic",
      category: "workshop",
      description:
        "Hands-on career and digital skills clinic for Trademore Estate youth.",
      start_at: "2027-03-14T10:00:00Z",
      capacity: "80",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.capacity).toBe(80);
      expect(res.data.visibility).toBe("public");
      expect(res.data.time_tbd).toBe(false);
      expect(res.data.venue_tbd).toBe(false);
    }
  });

  it("rejects invalid event categories or non-positive capacity", () => {
    expect(
      eventSchema.safeParse({
        title: "Event Title",
        category: "unknown_category",
        description: "Valid event description here.",
        start_at: "2027-03-14T10:00:00Z",
      }).success,
    ).toBe(false);

    expect(
      eventSchema.safeParse({
        title: "Event Title",
        category: "meeting",
        description: "Valid event description here.",
        start_at: "2027-03-14T10:00:00Z",
        capacity: 0,
      }).success,
    ).toBe(false);
  });
});

describe("welfareCaseSchema", () => {
  it("validates welfare support submission with default urgency", () => {
    const res = welfareCaseSchema.safeParse({
      subject: "Medical support assistance",
      summary:
        "Requesting confidential welfare committee guidance for urgent medical bills.",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.urgency).toBe("normal");
    }
  });

  it("rejects overly short summary or invalid urgency", () => {
    expect(
      welfareCaseSchema.safeParse({
        subject: "Help",
        summary: "Too short",
      }).success,
    ).toBe(false);

    expect(
      welfareCaseSchema.safeParse({
        subject: "Urgent request",
        summary: "Sufficiently detailed welfare support request summary.",
        urgency: "critical",
      }).success,
    ).toBe(false);
  });
});

describe("multiStepRegistrationSchema & phone/username onboarding", () => {
  const validRegistration = {
    full_name: "Chidi Okafor",
    username: "@Chidi.Okafor",
    phone: "0803 123 4567",
    whatsapp_same_as_phone: true,
    whatsapp_number: "",
    email: "",
    password: "StrongPassword123",
    date_of_birth: "2001-04-12",
    gender: "male" as const,
    bio: "Frontend builder living in Trademore Estate.",
    state_of_origin: "Abia",
    street_name: "Jasmine Crescent",
    house_number: "Plot 14B",
    estate_zone: "Phase 1",
    residency_status: "resident_tenant" as const,
    emergency_contact_name: "Ngozi Okafor",
    emergency_contact_phone: "08091234567",
    academic_level: "bachelors" as const,
    education_qualification: "B.Sc. Computer Science",
    occupation: "Software Developer",
    employment_status: "employed" as const,
    industry: "Technology",
    social_link: "https://example.org/chidi",
    skills: [],
    interests: ["Technology & Digital Skills"],
    committee_interests: [],
    owns_business: false,
    directory_opt_in: true,
    ndpa_consent: true as const,
  };

  it("allows optional email to be blank while enforcing compulsory phone and normalizes username", () => {
    const res = multiStepRegistrationSchema.safeParse(validRegistration);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.username).toBe("chidi.okafor");
      expect(res.data.email).toBe("");
    }
  });

  it("rejects missing compulsory fields (phone, username, dob, gender, academic_level, street, occupation)", () => {
    expect(
      multiStepRegistrationSchema.safeParse({ ...validRegistration, phone: "" })
        .success,
    ).toBe(false);
    expect(
      multiStepRegistrationSchema.safeParse({
        ...validRegistration,
        username: "ab",
      }).success,
    ).toBe(false);
    expect(
      multiStepRegistrationSchema.safeParse({
        ...validRegistration,
        date_of_birth: "",
      }).success,
    ).toBe(false);
    expect(
      multiStepRegistrationSchema.safeParse({
        ...validRegistration,
        occupation: "",
      }).success,
    ).toBe(false);
    expect(
      multiStepRegistrationSchema.safeParse({
        ...validRegistration,
        email: "phone.234803@users.tpya.internal",
      }).success,
    ).toBe(false);
  });

  it("normalizes Nigerian & international phone numbers and masks synthetic auth emails", () => {
    expect(normalizePhoneNumber("0803 123 4567")).toBe("+2348031234567");
    expect(normalizePhoneNumber("+234 803 123 4567")).toBe("+2348031234567");
    expect(normalizePhoneNumber("123")).toBeNull();

    expect(isSyntheticPhoneEmail("phone.2348031234567@users.tpya.internal")).toBe(
      true,
    );
    expect(getRealEmail("phone.2348031234567@users.tpya.internal")).toBeNull();
    expect(getRealEmail("Chidi@Example.com")).toBe("chidi@example.com");

    expect(
      loginIdentifierSchema.safeParse({
        identifier: "08031234567",
        password: "secret123",
      }).success,
    ).toBe(true);
    expect(
      loginIdentifierSchema.safeParse({
        identifier: "@chidi.okafor",
        password: "secret123",
      }).success,
    ).toBe(true);
  });
});
