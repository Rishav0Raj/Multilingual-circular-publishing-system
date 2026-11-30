export const ROLES = { SUPER_ADMIN: "super_admin", OFFICIAL: "official", REVIEWER: "reviewer", CITIZEN: "citizen" };

export const LANGUAGES = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "as", name: "Assamese", native: "অসমীয়া" },
  { code: "ur", name: "Urdu", native: "اردو" },
];
export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
export const langName = (c) => LANGUAGES.find((l) => l.code === c)?.name || c;
export const LOW_RESOURCE_LANGUAGES = ["or", "as"];

export const DOC_CATEGORIES = ["government_circular", "official_order", "public_notification", "policy_update", "recruitment_notice", "important_announcement"];
export const DOC_STATUS = ["draft", "uploaded", "processing", "translation_pending", "under_review", "approved", "scheduled", "published", "archived", "withdrawn"];
export const PRIORITIES = ["low", "normal", "high", "urgent"];
export const TRANSLATION_STATUS = ["pending", "processing", "failed", "ready_for_review", "in_review", "approved", "rejected"];
export const label = (s) => String(s || "").replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
