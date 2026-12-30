export const SITE_NAME = "TripCraft";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://tripcraft-new.vercel.app");
export const GITHUB_PROFILE_URL = "https://github.com/imran2522";
export const LINKEDIN_PROFILE_URL =
  "https://www.linkedin.com/in/imran-ahmed-khan-11b26730";
export const GITHUB_ISSUES_URL = "https://github.com/imran2522/tripcraft/issues";
export const contactEmail =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || GITHUB_ISSUES_URL;
export const contactHref =
  contactEmail === GITHUB_ISSUES_URL
    ? GITHUB_ISSUES_URL
    : `mailto:${contactEmail}`;
export const LEGAL_LAST_UPDATED = "December 30, 2026";
