import { Section, SectionMapping } from '../types';

export const DEFAULT_SECTION_MAPPING: SectionMapping = {
  prePrimary: ['Pre-Nursery', 'Nursery', 'LKG', 'UKG'],
  primary: ['1', '2', '3', '4', '5', '6', '7', '8'],
  secondary: ['9', '10', '11', '12']
};

/**
 * Normalizes class strings to help check mappings (e.g. "Class 1" -> "1", "Class 9" -> "9")
 */
export function normalizeClassName(className: string): string {
  let clean = className.trim().toLowerCase();
  // Remove prefix words like "class", "grade", "std", "standard" to get clean identifiers e.g. "class 1" -> "1"
  clean = clean.replace(/^(class|grade|std|standard)\.?\s+/gi, '');

  // Don't strip trailing letters from known pre-primary abbreviations
  const prePrimaryNames = ['lkg', 'ukg', 'nursery', 'prep', 'nurs', 'jr', 'sr'];
  if (prePrimaryNames.includes(clean)) return clean;

  // Strip trailing letter section suffix (e.g., "7a", "7-a")
  clean = clean.replace(/[\s-]*[a-z]$/i, '');

  return clean;
}

/**
 * Detects sections based on assigned classes and section mapping configurations
 */
export function detectSectionsForClasses(
  classesString: string,
  mappings: SectionMapping
): Section[] {
  if (!classesString || !classesString.trim()) {
    return [];
  }

  // Split classes by comma, semicolon or slash
  const classes = classesString
    .split(/[,;/]+/)
    .map(c => c.trim())
    .filter(Boolean);

  const detected = new Set<Section>();

  classes.forEach(cls => {
    const norm = normalizeClassName(cls);

    // 1. Check Pre-Primary mapping
    const matchesPrePrimary = mappings.prePrimary.some(p => {
      const normP = p.trim().toLowerCase();
      if (!normP) return false;
      return norm === normP || norm.includes(normP) || normP.includes(norm);
    });

    if (matchesPrePrimary) {
      detected.add('Pre-Primary');
      return;
    }

    // 2. Check Secondary mapping (check secondary first to avoid "10" matching "1" primary rule)
    const matchesSecondary = mappings.secondary.some(s => {
      const normS = s.trim().toLowerCase();
      if (!normS) return false;
      // If it is a clean number, require exact word/number boundary or match
      if (!isNaN(Number(normS))) {
        return norm === normS || norm.split(/\s+/).includes(normS);
      }
      return norm === normS || norm.includes(normS) || normS.includes(norm);
    });

    if (matchesSecondary) {
      detected.add('Secondary');
      return;
    }

    // 3. Check Primary mapping
    const matchesPrimary = mappings.primary.some(p => {
      const normP = p.trim().toLowerCase();
      if (!normP) return false;
      if (!isNaN(Number(normP))) {
        return norm === normP || norm.split(/\s+/).includes(normP);
      }
      return norm === normP || norm.includes(normP) || normP.includes(norm);
    });

    if (matchesPrimary) {
      detected.add('Primary');
    }
  });

  return Array.from(detected);
}
