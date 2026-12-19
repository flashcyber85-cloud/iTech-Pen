/** Special-characters window (like Word's Insert ▸ Symbol): categories of characters built from code-point ranges. */
export interface SymCat { id: string; ar: string; fr: string; en: string; chars: string[] }

/** "20A0-20C0" ranges and single "00A9" code points → characters (unassigned / control ones are skipped). */
const R = (spec: string): string[] => {
  const out: string[] = [];
  for (const part of spec.split(/\s+/).filter(Boolean)) {
    const [a, b] = part.split('-').map(x => parseInt(x, 16));
    for (let c = a; c <= (b ?? a); c++) {
      if (c < 0x20 || (c >= 0x7f && c < 0xa0) || c === 0xad) continue;
      out.push(String.fromCodePoint(c));
    }
  }
  return out;
};

export const SYM_CATS: SymCat[] = [
  { id: 'common', ar: 'شائعة', fr: 'Courants', en: 'Common', chars: R('20AC 00A3 00A5 00A2 00A9 00AE 2122 00B1 2260 2264 2265 00F7 00D7 221E 00B5 03B1 03B2 03C0 03A9 2211 00B0 2116 2713 2714 2605 2606 260E 2709 263A 2639 2022 2026 00A7 00B6 2020 2021 2190 2192 2191 2193 2194 2195') },
  { id: 'cur', ar: 'عملات', fr: 'Monnaies', en: 'Currency', chars: R('0024 00A2-00A5 058F 060B 09F2-09F3 0E3F 17DB 20A0-20C0') },
  { id: 'math', ar: 'رياضيات', fr: 'Mathématiques', en: 'Math', chars: R('00B1 00D7 00F7 00AC 2200-22FF 2A00-2A0F 27C0-27EF') },
  { id: 'arrows', ar: 'أسهم', fr: 'Flèches', en: 'Arrows', chars: R('2190-21FF 27F0-27FF 2900-297F 2B00-2B11 2B60-2B6F') },
  { id: 'greek', ar: 'يونانية', fr: 'Grec', en: 'Greek', chars: R('0391-03A1 03A3-03A9 03B1-03C9 03D0-03D6') },
  { id: 'latin', ar: 'لاتينية بعلامات', fr: 'Latin accentué', en: 'Accented Latin', chars: R('00C0-00FF 0100-017F 0180-024F') },
  { id: 'punct', ar: 'علامات ترقيم', fr: 'Ponctuation', en: 'Punctuation', chars: R('00A1 00BF 00AB 00BB 2010-2015 2018-201F 2020-2027 2030-203E 2047-2049 2E2E 00B7 2022 2023') },
  { id: 'sup', ar: 'أُسّ وكسور', fr: 'Exposants et fractions', en: 'Super/subscripts & fractions', chars: R('00B2 00B3 00B9 2070 2071 2074-208E 2090-209C 00BC-00BE 2150-218B') },
  { id: 'shapes', ar: 'أشكال ورموز', fr: 'Formes et symboles', en: 'Shapes & symbols', chars: R('2500-257F 2580-259F 25A0-25FF 2600-26FF 2700-27BF 2B1A-2B55') },
  { id: 'arabic', ar: 'عربية', fr: 'Arabe', en: 'Arabic', chars: R('060C 061B 061F 0621-063A 0640-0652 066A-066D 0660-0669 06F0-06F9 FDFA FDFD 06DD 06DE 06E9') },
  { id: 'letter', ar: 'رموز حرفية', fr: 'Symboles lettrés', en: 'Letterlike', chars: R('2100-214F 2460-2473 2776-2793') },
  { id: 'tech', ar: 'تقنية ووحدات', fr: 'Technique et unités', en: 'Technical & units', chars: R('2300-23FF 3371-33DF 2102 2103 2109 2126 212B') },
];

export const symCode = (ch: string) => 'U+' + (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');
