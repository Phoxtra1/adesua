export const OPPORTUNITY_CATEGORIES = [
  "Internship",
  "Apprenticeship",
  "Fellowship",
  "Volunteering",
  "Event",
  "Training Programme",
  "Bootcamp",
  "Competition",
  "Innovation Challenge",
  "Entrepreneurship",
  "Startup Programme",
  "Incubator / Accelerator",
  "Graduate Programme",
  "Entry-level",
  "Research",
  "Exchange Programme",
  "Professional Development",
  "General Opportunity",
] as const;

export type OpportunityCategoryType = typeof OPPORTUNITY_CATEGORIES[number];

export const LOCATION_MODES = ["Remote", "Hybrid", "In-person"] as const;

export const COUNTRY_OPTIONS = [
  "Ghana",
  "Nigeria",
  "Kenya",
  "South Africa",
  "Rwanda",
  "Uganda",
  "West Africa (Regional)",
  "Africa (Continental)",
  "Global / Remote",
] as const;
