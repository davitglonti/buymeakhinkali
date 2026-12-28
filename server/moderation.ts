// Built-in Georgian, English & Russian profanity / abuse / spam roots (matched case-insensitively)
const DEFAULT_BLOCKED_WORDS = [
  // Georgian common slurs / profanity roots
  'ყლე', 'ყლი', 'მუტელ', 'მუტლ', 'ბოზ', 'შეჩემა', 'დედაშენ', 'დედამოტყ',
  'მოტყ', 'მტყნ', 'ტყნ', 'გააჯვ', 'დააჯვ', 'აჯვ', 'ნაბოზვ', 'ნაბიჭვ',
  'პროჭ', 'სირ', 'ჩმო', 'დედამიწ', 'დედის',
  // English profanity / hate
  'fuck', 'shit', 'bitch', 'asshole', 'nigger', 'nigga', 'faggot', 'retard',
  'cunt', 'dick', 'pussy', 'whore', 'slut', 'kys', 'kill yourself',
  // Russian profanity
  'бляд', 'блять', 'сука', 'хуй', 'хуя', 'пизд', 'ебать', 'ебан', 'мудак',
  'долбоеб', 'гандон', 'пидор', 'шлюх',
];

const ALLOWED_EXTERNAL_GIF_HOSTS = new Set([
  'media.giphy.com',
  'i.giphy.com',
  'media0.giphy.com',
  'media1.giphy.com',
  'media2.giphy.com',
  'media3.giphy.com',
  'media4.giphy.com',
  'media.tenor.com',
  'c.tenor.com',
  'media1.tenor.com',
  'i.imgur.com',
]);

const LINK_RE =
  /\b(?:https?:\/\/|www\.|t\.me\/|discord\.gg\/|bit\.ly\/|tinyurl\.com\/|shorturl\.at\/)\S+/gi;

const REPEATED_CHAR_RE = /(.)\1{4,}/gu;

export function parseBlockedWords(raw?: string | null): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(/[\n,;]+/)
        .map((w) => w.trim().toLowerCase())
        .filter((w) => w.length >= 2 && w.length <= 40)
    )
  ).slice(0, 200);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface SanitizeResult {
  text: string;
  flagged: boolean;
  matchedReasons: string[];
}

export function sanitizeDonationText(
  raw: string,
  options: {
    profanityFilterEnabled?: boolean;
    customBlockedWords?: string[];
    blockLinks?: boolean;
    collapseSpam?: boolean;
  }
): SanitizeResult {
  let text = (raw || '').trim();
  if (!text) return { text: '', flagged: false, matchedReasons: [] };

  let flagged = false;
  const matchedReasons: string[] = [];

  // 1. Block links (anti-phishing / anti-spam / anti-copyright promo)
  if (options.blockLinks !== false) {
    if (LINK_RE.test(text)) {
      flagged = true;
      matchedReasons.push('link');
      text = text.replace(LINK_RE, '[ბმული დაბლოკილია]');
    }
  }

  // 2. Profanity + custom creator blocklist
  if (options.profanityFilterEnabled !== false) {
    const words = Array.from(
      new Set([...DEFAULT_BLOCKED_WORDS, ...(options.customBlockedWords || [])])
    ).sort((a, b) => b.length - a.length);

    let lower = text.toLowerCase();
    for (const word of words) {
      if (!word || word.length < 2) continue;
      if (lower.includes(word)) {
        flagged = true;
        if (!matchedReasons.includes('profanity')) {
          matchedReasons.push('profanity');
        }
        const re = new RegExp(escapeRegExp(word), 'giu');
        text = text.replace(re, '***');
        lower = text.toLowerCase();
      }
    }
  }

  // 3. Collapse extreme repeated-character spam (e.g. "აააააააააა" -> "ააა")
  if (options.collapseSpam !== false) {
    text = text.replace(REPEATED_CHAR_RE, '$1$1$1');
  }

  return { text, flagged, matchedReasons };
}

export function isAllowedGifUrl(
  raw: string | undefined | null,
  allowExternalGifs: boolean
): { ok: boolean; error?: string } {
  const val = (raw || '').trim();
  if (!val) return { ok: true };

  if (/^preset:[a-z0-9_-]{2,24}$/i.test(val)) {
    return { ok: true };
  }

  if (!allowExternalGifs) {
    return {
      ok: false,
      error: 'ამ ავტორს დაშვებული აქვს მხოლოდ ჩაშენებული უსაფრთხო სტიკერები',
    };
  }

  let url: URL;
  try {
    url = new URL(val);
  } catch {
    return { ok: false, error: 'არასწორი GIF ბმული' };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'GIF ბმული უნდა იწყებოდეს https://-ით' };
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_EXTERNAL_GIF_HOSTS.has(host)) {
    return {
      ok: false,
      error: 'უსაფრთხოებისთვის დაშვებულია მხოლოდ Giphy და Tenor GIF ბმულები (ან ჩაშენებული სტიკერები)',
    };
  }

  return { ok: true };
}
