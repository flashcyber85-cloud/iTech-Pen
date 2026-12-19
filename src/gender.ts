// Gender of the person a written request / honour declaration speaks for: '' follows the CV, 'm' / 'f' chosen on the document.
import { CV } from './model';

export const isFemale = (cv: CV, ...choices: (string | undefined)[]) => {
  const chosen = choices.find(x => x === 'm' || x === 'f');
  return chosen ? chosen === 'f' : ['أنثى', 'Femme', 'Female'].includes(cv.personal.sex);
};

/** [masculine, feminine] forms of the ready-made Arabic sentences that change with gender. */
const AR_PAIRS: [string, string][] = [
  ['لست موظفا', 'لست موظفة'], ['عاطل عن العمل', 'عاطلة عن العمل'], ['لست متقاعدا', 'لست متقاعدة'], ['لست متزوجا.', 'لست متزوجة.'], ['غير مستفيد من', 'غير مستفيدة من'],
  ['أنا مقيم ', 'أنا مقيمة '], ['أنا حائز ', 'أنا حائزة '], ['أنا مستعد ', 'أنا مستعدة '],
];
/** Puts ready-made wording in the chosen gender. Only the known phrases and the French "(e)" are touched. */
export function genderText(text: string, female: boolean, l: 'ar' | 'fr' | 'en'): string {
  if (l === 'fr') return text.replace(/\(e\)/g, female ? 'e' : '');
  if (l !== 'ar') return text;
  let out = text.replace('لست متزوجا / لست متزوجة.', female ? 'لست متزوجة.' : 'لست متزوجا.');
  for (const [m, f] of AR_PAIRS) out = female ? out.split(m).join(f) : out.split(f).join(m);
  return out;
}
/** After a change of gender: sentences already inserted from the ready-made lists follow; the rest of the text is left as typed. */
export function regender(text: string, ready: string[], female: boolean, l: 'ar' | 'fr' | 'en'): string {
  return ready.reduce((out, s) => out.split(genderText(s, !female, l)).join(genderText(s, female, l)), text);
}
