// Form validation helpers used by the login and signup pages.
// Each function returns an error message, or null when the value is valid.

// Name: letters from any language, plus spaces, dot, apostrophe and hyphen. No digits.
// (Built with new RegExp so it works with every TypeScript target.)
const NAME_PATTERN = new RegExp("^\\p{L}[\\p{L}\\p{M} .'-]*$", "u");

// Email: normal address format. The part after the last dot must be letters only (com, in, org ...).
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export function validateName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return "Name must be at least 2 characters.";
  if (name.length > 50) return "Name must be at most 50 characters.";
  if (/\d/.test(name)) return "Name cannot contain numbers.";
  if (!NAME_PATTERN.test(name)) {
    return "Name can only contain letters, spaces, dots, apostrophes and hyphens.";
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "Email is required.";
  if (email.length > 100) return "Email is too long.";
  if (!EMAIL_PATTERN.test(email)) return "Enter a valid email like name@example.com.";
  if (email.includes("..")) return "Enter a valid email like name@example.com.";
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 6) return "Password must be at least 6 characters.";
  if (value.length > 72) return "Password must be at most 72 characters.";
  return null;
}