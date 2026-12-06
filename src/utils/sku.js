// src/utils/sku.js
// Same SKU cleaning as the backend (Backend/src/services/azureSqlService.js →
// normalizeSKU). InternalProducts stores SKUs in this form, so an uploaded SKU
// must be cleaned the same way to be found. KEEP THE TWO COPIES IDENTICAL —
// Backend/tests/sku.test.js checks that they give the same results.
//   - invisible characters (direction marks, zero-width, BOM...) → removed
//   - special spaces (no-break, narrow no-break, ...)            → " "
//   - special hyphens (U+2010, U+2011)                            → "-"
//   - Greek / Cyrillic letters that look like Latin               → Latin
//   - anything else (e.g. ™) is KEPT; spaces at both ends trimmed

// eslint-disable-next-line no-control-regex -- removing control characters is the point
const SKU_INVISIBLE_RE = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g;
const SKU_SPACE_RE = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;
const SKU_HYPHEN_RE = /[\u2010\u2011]/g;
const SKU_LOOKALIKES = {
  // Greek capitals
  '\u0391': 'A', '\u0392': 'B', '\u0395': 'E', '\u0396': 'Z', '\u0397': 'H',
  '\u0399': 'I', '\u039A': 'K', '\u039C': 'M', '\u039D': 'N', '\u039F': 'O',
  '\u03A1': 'P', '\u03A4': 'T', '\u03A5': 'Y', '\u03A7': 'X',
  // Greek lowercase omicron
  '\u03BF': 'o',
  // Cyrillic capitals
  '\u0410': 'A', '\u0412': 'B', '\u0415': 'E', '\u041A': 'K', '\u041C': 'M',
  '\u041D': 'H', '\u041E': 'O', '\u0420': 'P', '\u0421': 'C', '\u0422': 'T',
  '\u0423': 'Y', '\u0425': 'X',
  // Cyrillic lowercase
  '\u0430': 'a', '\u0435': 'e', '\u043E': 'o', '\u0440': 'p', '\u0441': 'c',
  '\u0443': 'y', '\u0445': 'x',
};
const SKU_LOOKALIKE_RE = new RegExp('[' + Object.keys(SKU_LOOKALIKES).join('') + ']', 'g');

// Returns the cleaned SKU, or '' when nothing is left.
export function normalizeSKU(sku) {
  if (sku === null || sku === undefined) return '';
  return String(sku)
    .replace(SKU_INVISIBLE_RE, '')
    .replace(SKU_SPACE_RE, ' ')
    .replace(SKU_HYPHEN_RE, '-')
    .replace(SKU_LOOKALIKE_RE, ch => SKU_LOOKALIKES[ch])
    .trim();
}
