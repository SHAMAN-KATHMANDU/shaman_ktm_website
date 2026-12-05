// Field checks shared by the storefront forms. They only decide what to say
// next to a field; the server still validates every request.

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** Count of digits in a phone number typed with spaces, dashes or a +977 prefix. */
export function phoneDigitCount(value: string): number {
  return value.replace(/\D/g, "").length;
}

export function isPhone(value: string): boolean {
  return phoneDigitCount(value) >= 10;
}
