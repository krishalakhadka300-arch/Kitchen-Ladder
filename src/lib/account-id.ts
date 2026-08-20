/**
 * Users may type anything as their login name (no email validation).
 * Plain names get mapped to a stable internal address so auth still works.
 */
const INTERNAL_DOMAIN = "kitchenladder.local";

export function toAccountEmail(input: string): string {
  const value = input.trim().toLowerCase();
  if (value.includes("@")) return value;
  const slug = value.replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return `${slug || "user"}@${INTERNAL_DOMAIN}`;
}