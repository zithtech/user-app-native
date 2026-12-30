export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getEditDistance = (a: string, b: string): number => {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
};

const POPULAR_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
const POPULAR_EXT = ['com', 'in', 'org', 'net', 'edu', 'gov', 'co.in'];

/** Spots likely slips such as gmial.com. Null when the address looks fine. */
export const getEmailTypoError = (email: string) => {
  if (!email || !email.includes('@')) return null;
  const parts = email.split('@');
  if (parts.length !== 2) return null;
  const domainFull = parts[1].toLowerCase();

  // If exact match with a popular domain, it's valid
  if (POPULAR_DOMAINS.includes(domainFull)) return null;

  // Check if it's a typo of a popular domain (distance 1 or 2)
  for (const popular of POPULAR_DOMAINS) {
    const distance = getEditDistance(domainFull, popular);
    if (distance > 0 && distance <= 2) {
      return `Did you mean '${popular}'?`;
    }
  }

  // Check extensions
  const domainParts = domainFull.split('.');
  if (domainParts.length >= 2) {
    const ext = domainParts[domainParts.length - 1];
    if (!POPULAR_EXT.includes(ext)) {
      if (getEditDistance(ext, 'com') <= 1) {
        return "Did you mean '.com'?";
      }
    }
  }

  return null;
};
