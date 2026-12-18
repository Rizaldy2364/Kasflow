export function matchesEmail(input: string, email: string) {
  return !!email.trim() && input.trim().toLowerCase() === email.trim().toLowerCase();
}
