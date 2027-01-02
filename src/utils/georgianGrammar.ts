/**
 * Appends the Georgian dative suffix ("ს") cleanly to a personal or creator name.
 *
 * Rules:
 * - Names ending in a Georgian letter (ა-ჰ): appends "ს" directly (ნიკა -> ნიკას, დავით -> დავითს).
 *   If already ending in "ს" with a preceding consonant (e.g. "გიორგის"), keeps it as-is? No,
 *   common Georgian nominative names rarely end in "ს" (except foreign/handle names like "Max" or "Lukas"),
 *   so Latin/numeric/non-Georgian endings always get a hyphen ("Gegdav-ს", "Nika99-ს").
 * - Empty input returns empty string.
 */
export function toDativeName(rawName: string): string {
  const name = rawName.trim();
  if (!name) return '';

  const lastChar = name[name.length - 1];
  const isGeorgianLetter = lastChar >= 'ა' && lastChar <= 'ჰ';

  if (isGeorgianLetter) {
    return `${name}ს`;
  }

  return `${name}-ს`;
}
