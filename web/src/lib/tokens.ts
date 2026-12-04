export const DOMAIN_COLOR_HEX: Record<string, string> = {
  research: "#2563EB",
  education: "#0D9488",
  outcomes: "#4F46E5",
  sustainability: "#D97706",
  international: "#0284C7",
  value: "#059669",
};

export const GROUP_COLOR_HEX: Record<string, string> = {
  research: "#2563EB",
  education: "#0D9488",
  employability: "#4F46E5",
  outcomes: "#4F46E5",
  international: "#0284C7",
  industry: "#EA580C",
  sustainability: "#D97706",
  size: "#64748B",
  reputation: "#E11D48",
  faculty: "#9333EA",
  awards: "#9333EA",
};

export const GROUP_ORDER = [
  "research",
  "education",
  "employability",
  "international",
  "industry",
  "sustainability",
  "size",
  "reputation",
  "faculty",
] as const;

export const METHOD_DOMAIN_ORDER = [
  "research",
  "education",
  "outcomes",
  "sustainability",
  "international",
  "industry",
  "size",
  "reputation",
  "awards",
] as const;

export const MAP_RAMP = ["#DBEAFE", "#93C5FD", "#60A5FA", "#3B82F6", "#1D4ED8", "#1E3A8A"] as const;
