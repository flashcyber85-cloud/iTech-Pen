// Job-ad matching: lists the keywords of a pasted job ad that the resume does not contain.
// Plain rules (tokenising, stop-word lists, light stemming), no AI and no network.
import type { CV } from './model';

const STOP = new Set(`
في من علي الي الى عن مع هذا هذه ذلك تلك التي الذي الذين اللذين ان او ثم كل بعد قبل عند لدي حتي كما لا ما هو هي هم نحن انت انتم اي اذا كان كانت يكون تكون يجب يمكن قد لقد بين حول خلال ضمن عبر دون غير بعض اخري اخر مثل منذ حيث ايضا فقط جدا ولا ولم لم لن
اتقان معرفه العمل يعمل يعد قدره مهارات مهاره جيده جيد قوي شركه مؤسسه وظيفه توظيف مطلوب مطلوبه نبحث نبحث عن تعلن اعلان مهام مهمه شروط شرط الشروط خبره سنوات سنه سنوات يرجي ارسال السيره الذاتيه الراغبين الراغب للتقديم التقديم تقديم مترشح مترشحين المترشحين ملف
le la les de du des un une et ou en au aux pour par sur avec dans que qui quoi dont est sont etre avoir ete etait sera nous vous votre vos notre nos ils elles ce cet cette ces son sa ses leur leurs plus moins tres aussi comme mais donc car si ne pas se sa y a ont fait faire afin lors entre vers chez sans sous
poste profil mission missions candidat candidate candidats entreprise societe recherche recherchons offre emploi annee annees minimum merci cv lettre motivation postuler rejoindre
need needs good strong ability knowledge skills excellent working work the and for with you your our are will have has had this that from they their them his her its was were been being not but all any can may must should would could who whom what which when where how than then also more most such into over under about between within across per via etc job role position candidate candidates company looking seeking apply join years year experience required requirements responsibilities
`.split(/\s+/).filter(Boolean));

/** Lower case, no accents / Arabic diacritics, Arabic letter variants merged. */
export const norm = (s: string) => s.toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const tokens = (text: string) => Array.from(text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu), m => m[0]);

/** Light stem so that plurals and the Arabic article do not hide a match. */
function stem(w: string): string {
  let s = norm(w);
  if (/[\u0600-\u06FF]/.test(s)) {
    s = s.replace(/^(وال|بال|كال|فال|لل|ال)(?=.{3})/, '');
    s = s.replace(/(ات|ون|ين|ان|ها|يه)$/, m => (s.length - m.length >= 3 ? '' : m));
    return s;
  }
  if (/[+#]/.test(s) || s.length <= 3) return s;
  s = s.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s|x)$/, m => (s.length - m.length >= 3 ? '' : m));
  return s;
}

export type AdResult = { found: string[]; missing: string[]; total: number };

export function keywordsOf(ad: string): { word: string; st: string }[] {
  const seen = new Map<string, { word: string; n: number; first: number }>();
  tokens(ad).forEach((raw, i) => {
    const n = norm(raw);
    const acronym = /^[A-Z][A-Z0-9+#]{1,}$/.test(raw) || /[+#]/.test(raw);
    if ((n.length < 3 && !acronym) || /^\d+$/.test(n) || STOP.has(n)) return;
    const st = stem(raw), cur = seen.get(st);
    if (cur) cur.n++;
    else seen.set(st, { word: acronym ? raw : raw.toLowerCase(), n: 1, first: i });
  });
  return [...seen.entries()].sort((a, b) => b[1].n - a[1].n || a[1].first - b[1].first).slice(0, 40).map(([st, v]) => ({ word: v.word, st }));
}

export function cvText(cv: CV): string {
  const p = cv.personal;
  const parts = Object.entries(p).filter(([k]) => k !== 'photo').map(([, v]) => v);
  for (const s of cv.sections) {
    parts.push(s.title, s.text);
    for (const i of s.items) parts.push(i.title, i.org, i.desc);
  }
  return parts.filter(Boolean).join('\n');
}

export function matchAd(ad: string, cv: CV): AdResult {
  const kws = keywordsOf(ad);
  const have = new Set(tokens(cvText(cv)).map(stem));
  const found: string[] = [], missing: string[] = [];
  for (const k of kws) {
    const hit = have.has(k.st) || (k.st.length >= 4 && [...have].some(h => h.length >= 4 && (h.startsWith(k.st) || k.st.startsWith(h))));
    (hit ? found : missing).push(k.word);
  }
  return { found, missing, total: kws.length };
}
