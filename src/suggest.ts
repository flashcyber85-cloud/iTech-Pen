import { CITIES, LISTS, PROFS, Prof } from './data';
import { TOWNS } from './data-more';
import { t } from './i18n';
import { HINTS, isArabic, isJobType, parseCerts, talabSubject, typeOf } from './talab';
import { honorClosings, honorLines, honorValues } from './honor';
import { genderText, isFemale } from './gender';
import { SALE_GOODS } from './sale';
import { cnrcAll, cnrcSearch } from './cnrc';
import { ADMIN_LINE, ADMIN_MULTI, adminHints, adminLang, defaultDocType } from './admin';
import { ATTACH_L, LINES_L, RECIPIENT_L, REASON_L, docLang } from './doclang';
import { CV, Item, KINDS, Lang, Resume, Section, fullName, normalize } from './model';

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
/** A value belongs to a CV language by its script (French and English share one, so history is also split by CV language). */
const fits = (s: string, l: Lang) => (l === 'ar' ? isArabic(s) : !isArabic(s));
const only = (a: string[], l: Lang) => a.filter(x => x && fits(x, l));
const split = (s: string) => s.split('|');
const list = (key: string, l: Lang) => split(LISTS[key][l]);
const uniq = (a: string[]) => { const seen = new Set<string>(); return a.filter(x => { const k = norm(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };

/** Best matching profession: earliest keyword (at a word start) wins, then the longest one. */
export function findProf(...texts: string[]): Prof | undefined {
  for (const text of texts) {
    const t = ' ' + norm(text).replace(/[^\p{L}\p{N}]+/gu, ' ');
    let best: Prof | undefined, at = Infinity, len = 0;
    for (const prof of PROFS) for (const key of split(prof.k)) {
      const k = norm(key);
      const hits = [t.indexOf(' ' + k), t.indexOf(' ال' + k)].filter(n => n >= 0);
      const pos = hits.length ? Math.min(...hits) : Infinity;
      if (pos < at || (pos === at && pos < Infinity && k.length > len)) { best = prof; at = pos; len = k.length; }
    }
    if (best) return best;
  }
}
const profFor = (cv: CV, hint = '') => findProf(hint, cv.personal.job, ...cv.sections.filter(s => s.type === 'experience').flatMap(s => s.items.map(i => i.title)));

/** Values the user already typed in other CVs. */
function history(resumes: Resume[], pickValues: (cv: CV) => string[]): string[] {
  return uniq(resumes.flatMap(r => pickValues(normalize(r.content)))).slice(0, 150);
}
const itemValues = (types: string[], key: 'title' | 'org' | 'city') => (cv: CV) => cv.sections.filter(s => types.includes(s.type)).flatMap(s => s.items.map(i => i[key]));
const cities = (l: Lang) => [...TOWNS, ...CITIES].map(c => (l === 'ar' ? c[1] : c[0]));

export function years(cv: CV, now = new Date()): number {
  const spans = cv.sections.filter(s => s.type === 'experience').flatMap(s => s.items).filter(i => i.fy).map(i => {
    const a = +i.fy * 12 + (+i.fm || 1) - 1;
    const b = i.current ? now.getFullYear() * 12 + now.getMonth() : i.ty ? +i.ty * 12 + (+i.tm || 1) - 1 : a;
    return [a, Math.max(a, b)];
  }).sort((x, y) => x[0] - y[0]);
  let total = 0, end = -Infinity;
  for (const [a, b] of spans) { total += Math.max(0, b - Math.max(a, end)); end = Math.max(end, b); }
  return Math.floor(total / 12);
}
const titles = (cv: CV, type: string, l?: Lang) => cv.sections.filter(s => s.type === type).flatMap(s => s.items.map(i => i.title)).filter(x => x && (!l || fits(x, l)));

export function profileTexts(cv: CV, l: Lang): string[] {
  const prof = profFor(cv);
  const job = only([cv.personal.job.trim()], l)[0] || prof?.t[l] || '';
  const y = years(cv);
  const skills = (titles(cv, 'skills', l).length ? titles(cv, 'skills', l) : prof ? split(prof.s[l]) : []).slice(0, 3);
  const sk = skills.join(l === 'ar' ? '، ' : ', ');
  const dip = titles(cv, 'education', l)[0];
  if (l === 'ar') {
    const exp = y > 2 ? `بخبرة ${y <= 10 ? `${y} سنوات` : `${y} سنة`}` : y === 2 ? 'بخبرة سنتين' : y === 1 ? 'بخبرة سنة' : '';
    const who = [job || 'باحث عن عمل', exp].filter(Boolean).join(' ');
    return [`${who}. أتميز بالجدية والانضباط والعمل بروح الفريق.${sk ? ` من أبرز مهاراتي: ${sk}.` : ''}`,
      `أبحث عن منصب${job ? ` «${job}»` : ''} أوظف فيه ${y ? 'خبرتي' : 'تكويني'}${sk ? ` في ${sk}` : ''} وأساهم في تطوير مؤسستكم.`,
      `${who}.${dip ? ` متحصل على ${dip}.` : ''} حريص على جودة العمل واحترام الآجال، ومستعد للالتحاق فورا.`];
  }
  if (l === 'fr') {
    const who = [job || 'Candidat', y ? `avec ${y} an${y > 1 ? 's' : ''} d’expérience` : ''].filter(Boolean).join(' ');
    return [`${who}. Sens du sérieux, ponctualité et esprit d’équipe.${sk ? ` Compétences principales : ${sk}.` : ''}`,
      `À la recherche d’un poste${job ? ` de ${job}` : ''} où mettre à profit ${y ? 'mon expérience' : 'ma formation'}${sk ? ` (${sk})` : ''} et contribuer au développement de votre entreprise.`,
      `${who}.${dip ? ` Diplôme : ${dip}.` : ''} Souci du travail bien fait, respect des délais et disponibilité immédiate.`];
  }
  const who = [job || 'Candidate', y ? `with ${y} year${y > 1 ? 's' : ''} of experience` : ''].filter(Boolean).join(' ');
  return [`${who}. Reliable, punctual and a good team player.${sk ? ` Key skills: ${sk}.` : ''}`,
    `Looking for a${job ? ` ${job}` : ''} position where I can apply my ${y ? 'experience' : 'training'}${sk ? ` (${sk})` : ''} and help your company grow.`,
    `${who}.${dip ? ` Qualification: ${dip}.` : ''} Committed to quality and deadlines, available immediately.`];
}

export function letterTexts(cv: CV, l: Lang): { label: string; text: string }[] {
  const job = only([cv.letter.position, cv.personal.job], l)[0] || profFor(cv)?.t[l] || '…';
  const co = cv.letter.company || (l === 'ar' ? 'مؤسستكم' : l === 'fr' ? 'votre entreprise' : 'your company');
  const y = years(cv);
  const sk = titles(cv, 'skills', l).slice(0, 3).join(l === 'ar' ? '، ' : ', ');
  const name = fullName(cv);
  const dip = titles(cv, 'education', l)[0];
  if (l === 'ar') {
    const end = `\n\nأرجو منكم منحي فرصة مقابلة لأعرض عليكم مؤهلاتي.\n\nتقبلوا مني فائق الاحترام والتقدير.\n${name}`;
    return [
      { label: 'صاحب خبرة', text: `سيدي، سيدتي،\n\nيشرفني أن أتقدم إليكم بطلب توظيف في منصب ${job} لدى ${co}. ${y ? `اكتسبت خلال ${y} سنة/سنوات من العمل خبرة ميدانية` : 'اكتسبت خبرة ميدانية'}${sk ? ` خاصة في: ${sk}` : ''}، وأنا مستعد لوضعها في خدمتكم.${end}` },
      { label: 'مبتدئ', text: `سيدي، سيدتي،\n\nيشرفني أن أترشح لمنصب ${job} لدى ${co}. رغم أنني في بداية مساري المهني، فإنني أتحلى بالجدية والرغبة في التعلم${sk ? `، ولدي مهارات في: ${sk}` : ''}.${end}` },
      { label: 'طلب تربص', text: `سيدي، سيدتي،\n\nيشرفني أن ألتمس منكم إجراء تربص تطبيقي في مجال ${job} لدى ${co}، قصد تطبيق ما تلقيته من تكوين واكتساب خبرة مهنية.${end}` },
      { label: 'حديث التخرج', text: `سيدي، سيدتي،\n\nتخرجت حديثاً${dip ? ` وتحصلت على ${dip}` : ''}، ويشرفني أن أتقدم بطلب توظيف في منصب ${job} لدى ${co}. أتميز بالجدية وسرعة التعلم${sk ? `، وأتقن: ${sk}` : ''}، وأتطلع إلى بدء مساري المهني في مؤسستكم.${end}` },
      { label: 'رداً على إعلان', text: `سيدي، سيدتي،\n\nرداً على إعلان التوظيف الصادر عن ${co}، يشرفني أن أترشح لمنصب ${job}. أرى أن مؤهلاتي${dip ? ` (${dip})` : ''}${y ? ` وخبرتي التي تبلغ ${y} سنة/سنوات` : ''}${sk ? `، وخاصة في: ${sk}` : ''}، تتوافق مع متطلبات هذا المنصب.${end}` },
      { label: 'ترشح عفوي', text: `سيدي، سيدتي،\n\nأتقدم إليكم بترشح عفوي للعمل بصفة ${job} لدى ${co}، تحسباً لأي منصب شاغر مناسب. ${y ? `خبرتي (${y} سنة/سنوات)` : 'تكويني'}${sk ? ` ومهاراتي في: ${sk}` : ''} تسمحان لي بالمساهمة بفعالية في عمل مؤسستكم.${end}` },
      { label: 'تغيير المسار', text: `سيدي، سيدتي،\n\nأرغب في توجيه مساري المهني نحو منصب ${job} لدى ${co}. ${y ? `أكسبتني خبرتي السابقة (${y} سنة/سنوات)` : 'أكسبني مساري السابق'} الانضباط والقدرة على التكيف والعمل ضمن فريق${sk ? `، كما أمتلك مهارات في: ${sk}` : ''}، وأنا متحمس لتعلم ما يلزم لإنجاح هذه المرحلة.${end}` },
      { label: 'مسابقة توظيف', text: `سيدي، سيدتي،\n\nيشرفني أن أطلب المشاركة في مسابقة التوظيف لمنصب ${job} لدى ${co}${dip ? `، وأنا متحصل على ${dip}` : ''}. أرفق بهذا الطلب الملف المطلوب، وأتعهد بصحة المعلومات الواردة فيه.${end}` },
      { label: 'دوام جزئي / موسمي', text: `سيدي، سيدتي،\n\nيشرفني أن أتقدم بطلب عمل بنظام الدوام الجزئي أو الموسمي في منصب ${job} لدى ${co}. أنا مستعد للعمل في الفترات التي تحتاجونها${sk ? `، ولدي مهارات في: ${sk}` : ''}، مع الالتزام بالمواعيد وجودة العمل.${end}` },
      { label: 'مختصر', text: `سيدي، سيدتي،\n\nأتقدم إليكم بطلب توظيف في منصب ${job} لدى ${co}${y ? `، ولدي خبرة ${y} سنة/سنوات` : ''}${sk ? ` في: ${sk}` : ''}. تجدون سيرتي الذاتية مرفقة، وأبقى رهن إشارتكم.\n\nتقبلوا مني فائق الاحترام والتقدير.\n${name}` },
    ];
  }
  if (l === 'fr') {
    const end = `\n\nJ’espère vous rencontrer lors d’un entretien afin de vous présenter ma candidature plus en détail.\n\nVeuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.\n${name}`;
    return [
      { label: 'Avec expérience', text: `Madame, Monsieur,\n\nJe vous présente ma candidature au poste de ${job} au sein de ${co}. ${y ? `Mes ${y} année(s) d’activité m’ont apporté une solide expérience de terrain` : 'Mon parcours m’a apporté une expérience de terrain'}${sk ? `, notamment en ${sk}` : ''}, que je souhaite mettre à votre service.${end}` },
      { label: 'Débutant', text: `Madame, Monsieur,\n\nJe souhaite rejoindre ${co} en tant que ${job}. En début de carrière, je fais preuve de sérieux et d’une réelle envie d’apprendre${sk ? ` ; je dispose de compétences en ${sk}` : ''}.${end}` },
      { label: 'Demande de stage', text: `Madame, Monsieur,\n\nJe sollicite un stage pratique dans le domaine « ${job} » au sein de ${co}, afin d’appliquer ma formation et d’acquérir une expérience professionnelle.${end}` },
      { label: 'Jeune diplômé', text: `Madame, Monsieur,\n\nJeune diplômé${dip ? ` (${dip})` : ''}, je vous adresse ma candidature au poste de ${job} au sein de ${co}. Rigoureux et rapide à apprendre${sk ? `, je maîtrise : ${sk}` : ''}, je souhaite débuter ma carrière dans votre entreprise.${end}` },
      { label: 'Réponse à une annonce', text: `Madame, Monsieur,\n\nEn réponse à l’annonce publiée par ${co}, j’ai l’honneur de poser ma candidature au poste de ${job}. Ma formation${dip ? ` (${dip})` : ''}${y ? ` et mes ${y} année(s) d’expérience` : ''}${sk ? `, notamment en ${sk}` : ''}, correspondent aux exigences du poste.${end}` },
      { label: 'Candidature spontanée', text: `Madame, Monsieur,\n\nJe me permets de vous adresser ma candidature spontanée pour un poste de ${job} au sein de ${co}, en prévision d’un éventuel besoin. ${y ? `Mes ${y} année(s) d’expérience` : 'Ma formation'}${sk ? ` et mes compétences en ${sk}` : ''} me permettraient de contribuer efficacement à votre activité.${end}` },
      { label: 'Reconversion', text: `Madame, Monsieur,\n\nSouhaitant orienter ma carrière vers le métier de ${job}, je vous propose ma candidature au sein de ${co}. ${y ? `Mes ${y} année(s) d’expérience` : 'Mon parcours'} m’ont apporté rigueur, capacité d’adaptation et sens du travail en équipe${sk ? `, et je dispose de compétences en ${sk}` : ''}. Je suis motivé(e) pour acquérir ce qu’il faut afin de réussir cette transition.${end}` },
      { label: 'Concours de recrutement', text: `Madame, Monsieur,\n\nJ’ai l’honneur de solliciter ma participation au concours de recrutement pour le poste de ${job} au sein de ${co}${dip ? `, étant titulaire de ${dip}` : ''}. Je joins à la présente le dossier requis et certifie l’exactitude des informations qu’il contient.${end}` },
      { label: 'Temps partiel / saisonnier', text: `Madame, Monsieur,\n\nJe vous propose ma candidature pour un poste de ${job} à temps partiel ou saisonnier au sein de ${co}. Je suis disponible sur les périodes dont vous avez besoin${sk ? `, avec des compétences en ${sk}` : ''}, et attaché(e) à la ponctualité et à la qualité du travail.${end}` },
      { label: 'Version courte', text: `Madame, Monsieur,\n\nJe vous adresse ma candidature au poste de ${job} au sein de ${co}${y ? `, avec ${y} année(s) d’expérience` : ''}${sk ? ` en ${sk}` : ''}. Vous trouverez mon CV en pièce jointe et je reste à votre disposition.\n\nVeuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.\n${name}` },
    ];
  }
  const end = `\n\nI would welcome the opportunity to discuss my application in an interview.\n\nYours faithfully,\n${name}`;
  return [
    { label: 'Experienced', text: `Dear Sir or Madam,\n\nI am applying for the ${job} position at ${co}. ${y ? `My ${y} year(s) of work` : 'My background'} gave me hands-on experience${sk ? `, particularly in ${sk}` : ''}, which I would like to put to work for you.${end}` },
    { label: 'Entry level', text: `Dear Sir or Madam,\n\nI would like to join ${co} as a ${job}. I am at the start of my career, reliable and eager to learn${sk ? `, with skills in ${sk}` : ''}.${end}` },
    { label: 'Internship', text: `Dear Sir or Madam,\n\nI am requesting a practical internship in the field of ${job} at ${co} to apply my training and gain experience.${end}` },
    { label: 'Recent graduate', text: `Dear Sir or Madam,\n\nAs a recent graduate${dip ? ` (${dip})` : ''}, I am applying for the ${job} position at ${co}. I am diligent and a quick learner${sk ? `, with solid skills in ${sk}` : ''}, and I would like to start my career with your company.${end}` },
    { label: 'Answering an ad', text: `Dear Sir or Madam,\n\nIn response to the job advertisement published by ${co}, I would like to apply for the ${job} position. My training${dip ? ` (${dip})` : ''}${y ? ` and ${y} year(s) of experience` : ''}${sk ? `, especially in ${sk}` : ''}, match the requirements of the role.${end}` },
    { label: 'Speculative', text: `Dear Sir or Madam,\n\nI am writing to submit a speculative application for a ${job} position at ${co}, in case a suitable vacancy arises. ${y ? `My ${y} year(s) of experience` : 'My training'}${sk ? ` and my skills in ${sk}` : ''} would let me contribute effectively to your work.${end}` },
    { label: 'Career change', text: `Dear Sir or Madam,\n\nI would like to move my career towards ${job} work at ${co}. ${y ? `My ${y} year(s) of experience` : 'My previous path'} gave me discipline, adaptability and teamwork${sk ? `, and I have skills in ${sk}` : ''}. I am eager to learn whatever is needed to make this transition a success.${end}` },
    { label: 'Recruitment competition', text: `Dear Sir or Madam,\n\nI would like to take part in the recruitment competition for the ${job} position at ${co}${dip ? `, as a holder of ${dip}` : ''}. I enclose the required file and confirm that the information in it is accurate.${end}` },
    { label: 'Part-time / seasonal', text: `Dear Sir or Madam,\n\nI would like to apply for a part-time or seasonal ${job} position at ${co}. I am available for the periods you need${sk ? `, with skills in ${sk}` : ''}, and I take punctuality and quality of work seriously.${end}` },
    { label: 'Short version', text: `Dear Sir or Madam,\n\nI am applying for the ${job} position at ${co}${y ? `, with ${y} year(s) of experience` : ''}${sk ? ` in ${sk}` : ''}. My resume is attached and I remain at your disposal.\n\nYours faithfully,\n${name}` },
  ];
}

export type Ctx = { cv: CV; lang: Lang; resumes: Resume[]; section?: Section; item?: Item };
/** Fields that hold exactly one value: a tapped suggestion replaces instead of adding. */
export const SINGLE = ['s.Name', 's.Father', 's.Mother', 's.BirthPlace', 's.DocType', 's.DocNo', 's.DocPlace', 's.Address', 's.wilaya', 's.daira', 's.commune', 's.number', 's.declare', 's.certify', 's.make', 's.category', 's.chassis', 's.engine', 's.power', 's.extra', 's.city', 'h.name', 'h.birthPlace', 'h.city', 'h.idNo', 'h.idPlace', 'h.closing', 'k.name', 'k.birthPlace', 'k.address', 'k.city', 'k.org', 'k.position', 'k.subject', 'k.reference', 'k.diploma', 'k.specialty', 'k.issuer', 'k.experience', 'k.phone', 'k.year', 'k.reason', 'k.target', 'k.acct', 'p.email', 'p.phone', 'p.postal', 'p.sex', 'p.marital', 'p.military', 'title', 'l.subject', 'cvTitle'];
/** A single-value field: a tapped suggestion replaces what is there. Multi-line boxes of the other documents are the exception. */
export const isSingle = (key: string) => SINGLE.includes(key) || (key.startsWith('x.') && !ADMIN_LINE.has(key) && !ADMIN_MULTI.has(key));
export const lastPart = (v: string) => v.split(/[,،\n]/).pop()!.trim();

/** Returns suggestions for a field. `key` is e.g. "p.city", "i.desc", "text", "l.body". */
export function suggest(key: string, value: string, ctx: Ctx): string[] {
  const { cv, lang: l, section, item } = ctx;
  // Only resumes written in the same language feed the suggestions (a written request is always Arabic).
  const resumes = /^[khsx]\./.test(key) ? ctx.resumes : ctx.resumes.filter(r => r.language === l);
  // Written requests and declarations have their own language (ar / fr / en), independent of the CV language.
  const dl: Lang = key.startsWith('k.') ? docLang(cv.talab) : key.startsWith('h.') ? docLang(cv.honor) : key.startsWith('s.') ? docLang(cv.sale) : key.startsWith('x.') ? adminLang(cv.admin) : 'ar';
  const lat = dl === 'ar' ? undefined : dl;
  const job = only([cv.personal.job], l);
  const CERT_KEY: Record<string, 'd' | 's' | 'i' | 'y'> = { diploma: 'd', specialty: 's', issuer: 'i' };
  const talabPast = (k: string) => only(history(resumes, c => [c.talab[k] ?? '', ...(CERT_KEY[k] ? parseCerts(c.talab.certs).map(x => x[CERT_KEY[k]]) : [])]), dl);
  const honorPast = (k: string, alt = k) => only(history(resumes, c => [c.honor[k] ?? '', c.talab[alt] ?? '']), dl);
  const tid = typeOf(cv.talab.type).id, hint = (f: 'position' | 'reason' | 'recipient' | 'target') => (lat ? [] : HINTS[tid]?.[f] ?? []);
  const type = section?.type ?? '';
  const prof = profFor(cv, item?.title);
  const profTitles = PROFS.map(x => x.t[l]);
  const past = (types: string[], k: 'title' | 'org' | 'city') => history(resumes, itemValues(types, k));
  let all: string[] = [];
  // Earlier sale declarations; both parties share the personal lists. Identity numbers are never proposed again.
  const salePast = (...keys: string[]) => only(history(resumes, c => keys.map(k => c.sale[k] ?? '')), dl);
  const party = (f: string) => salePast('a' + f, 'b' + f);
  // Other administrative documents: earlier ones feed the lists, each type brings its own ready sentences.
  const adminPast = (...keys: string[]) => only(history(resumes, c => keys.map(k => c.admin[k] ?? '')), dl);
  const adminParty = (f: string) => adminPast('a' + f, 'b' + f, 'c' + f, 'd' + f);
  switch (key) {
    case 'x.Name': case 'x.Father': case 'x.Mother': return uniq(adminParty(key.slice(2)));
    case 'x.DocNo': case 'x.itemNo': case 'x.amount': case 'x.wage': case 'x.rent': case 'x.deposit': return [];
    case 'x.BirthPlace': case 'x.DocPlace': case 'x.where': case 'x.itemPlace': case 'x.city': all = [...adminParty(key.slice(2)), ...adminPast(key.slice(2)), ...cities(dl)]; break;
    case 'x.Address': case 'x.location': all = [...adminParty('Address'), ...adminPast('location'), ...list('address', dl)]; break;
    case 'x.DocType': all = [defaultDocType(dl), ...SALE_GOODS[dl].docType]; break;
    case 'x.to': case 'x.usedFor': case 'x.trade': case 'x.item': case 'x.validity': case 'x.goal': case 'x.purpose': case 'x.subject': case 'x.requests': case 'x.reason': case 'x.mode': case 'x.signerTitle': case 'x.contract': case 'x.property': case 'x.usage': case 'x.duration': case 'x.period': case 'x.payDay': case 'x.repay': case 'x.settle': case 'x.workPlace': case 'x.hours': case 'x.deadline': case 'x.consequence': case 'x.obligation':
      all = [...adminHints(cv, key.slice(2), dl), ...adminPast(key.slice(2))]; break;
    case 'x.docRole': case 'x.proAddr': case 'x.workplace': case 'x.duties':
    case 'x.org': case 'x.position': case 'x.ownerRole': case 'x.shop': case 'x.reg': case 'x.social': case 'x.note': all = [...adminHints(cv, key.slice(2), dl), ...adminPast(key.slice(2))]; break;
    case 'x.against': all = adminPast(key.slice(2)); break;
    case 's.Name': case 's.Father': case 's.Mother': return uniq(party(key.slice(2)));
    case 's.DocNo': case 's.number': case 's.chassis': case 's.engine': return [];
    case 's.BirthPlace': case 's.DocPlace': all = [...party(key.slice(2)), ...cities(dl)]; break;
    case 's.Address': all = [...party('Address'), ...list('address', dl)]; break;
    case 's.DocType': all = [...SALE_GOODS[dl].docType]; break;
    case 's.wilaya': case 's.daira': case 's.commune': case 's.city': all = [...salePast(key.slice(2)), ...cities(dl)]; break;
    case 's.declare': all = [...SALE_GOODS[dl].declare, ...salePast('declare')]; break;
    case 's.certify': all = [...SALE_GOODS[dl].certify, ...salePast('certify')]; break;
    case 's.make': all = [...salePast('make'), ...SALE_GOODS[dl].make]; break;
    case 's.category': all = [...salePast('category'), ...SALE_GOODS[dl].category]; break;
    case 's.power': all = [...salePast('power'), '49 cm³', '110 cm³', '125 cm³', '150 cm³']; break;
    case 's.extra': all = salePast('extra'); break;
    case 'p.job': case 'l.position': case 'a.position':
      all = [...job, ...titles(cv, 'experience', l), ...history(resumes, c => [c.personal.job]), ...profTitles]; break;
    case 'p.city': case 'p.birthPlace': case 'i.city': case 'l.city':
      all = [...(key === 'i.city' || key === 'l.city' ? only([cv.personal.city], l) : []), ...history(resumes, c => [c.personal.city, c.personal.birthPlace, ...itemValues(['experience', 'education'], 'city')(c)]), ...cities(l)]; break;
    case 'p.postal': {
      const city = norm(cv.personal.city);
      const hit = CITIES.filter(c => city && (city === norm(c[0]) || city === norm(c[1])));
      // Only offer a code we can tie to the typed city: from the table or from an earlier CV of the same city.
      return uniq([...history(resumes, c => (city && norm(c.personal.city) === city ? [c.personal.postal] : [])), ...hit.map(c => c[2])]);
    }
    case 'p.address': all = [...history(resumes, c => [c.personal.address]), ...list('address', l)]; break;
    case 'p.email': {
      const [user, domain = ''] = value.split('@');
      return user ? ['gmail.com', 'yahoo.fr', 'hotmail.com', 'outlook.com', 'outlook.fr', 'yahoo.com'].filter(d => d.startsWith(domain) && d !== domain).map(d => `${user}@${d}`) : [];
    }
    case 'p.phone': {
      const digits = value.replace(/\D/g, '').replace(/^(00)?213/, '').replace(/^0/, '');
      if (!/^[567]\d{8}$/.test(digits)) return [];
      const g = digits.slice(1).match(/../g)!.join(' ');
      return [`0${digits[0]}${g.slice(0, 2)} ${g.slice(3)}`, `+213 ${digits[0]}${g.slice(0, 2)} ${g.slice(3)}`].filter(x => x !== value);
    }
    case 'p.license': case 'p.sex': case 'p.nationality': case 'p.marital': case 'p.military':
      return list(key.slice(2), l);
    case 'p.website': case 'p.linkedin': return history(resumes, c => [c.personal[key.slice(2)]]);
    case 'title': return [t(type, l)];
    case 'cvTitle': return list('docTitle', l);
    case 'a.note': return list('note', l);
    case 'text': return uniq([...profileTexts(cv, l), ...list('profileLines', l)]);
    case 'l.body': return list('letterLines', l);
    case 'i.title':
      if (type === 'education') all = [...list('diplomas', l), ...past(['education'], 'title'), ...list('specialties', l)];
      else if (type === 'courses' || type === 'certificates' || type === 'volunteering') all = [...past([type], 'title'), ...list(type, l)];
      else if (type === 'references') all = list('references', l);
      else if (type === 'experience' || type === 'internships') all = [...job, ...(prof ? [prof.t[l]] : []), ...past(['experience', 'internships'], 'title'), ...profTitles];
      else all = past([type], 'title');
      break;
    case 'i.org':
      if (type === 'education' || type === 'courses') all = [...past(['education', 'courses'], 'org'), ...list('schools', l)];
      else all = [...past([type], 'org'), ...list('employers', l)];
      break;
    case 'i.desc': {
      const own = findProf(item?.title ?? '') ?? (type === 'education' ? findProf(cv.personal.job) : prof);
      let pool: string[] = [];
      if (type === 'experience' || type === 'internships') pool = [...(own ? split(own.d[l]) : []), ...list('genericTasks', l)];
      else if (type === 'education' || type === 'courses') pool = [...(own ? split(own.s[l]) : []), ...list('specialties', l)];
      else if (type === 'volunteering') pool = list('volunteering', l);
      else pool = list('achievements', l);
      return uniq(pool);
    }
    case 'add': {
      const have = (section?.items ?? []).map(i => norm(i.title));
      if (type === 'skills') all = [...history(resumes, itemValues(['skills'], 'title')), ...(prof ? split(prof.s[l]) : []), ...list('skills', l)];
      else if (type in LISTS) all = [...history(resumes, itemValues([type], 'title')), ...list(type, l)];
      return uniq(all).filter(x => !have.includes(norm(x))).filter(x => !value || norm(x).includes(norm(value))).slice(0, 150);
    }
    case 'k.recipient': all = [...hint('recipient'), ...talabPast('recipient'), ...(lat ? RECIPIENT_L[lat as 'fr' | 'en'] : list('talabRecipient', 'ar'))]; break;
    case 'k.org': all = [...talabPast('org'), ...list('employers', dl)]; break;
    case 'k.position': all = isJobType(tid) ? [...talabPast('position'), ...list('talabPosition', dl), ...PROFS.map(x => x.t[dl])] : [...hint('position'), ...talabPast('position')]; break;
    case 'k.reason': all = [...hint('reason'), ...talabPast('reason'), ...(lat ? REASON_L[lat as 'fr' | 'en'] : [])]; break;
    case 'k.target': all = [...hint('target'), ...talabPast('target')]; break;
    case 'k.acct': all = []; break;
    case 'k.subject': if (lat) { all = [talabSubject(cv), ...talabPast('subject')]; break; } { const pos = cv.talab.position || '....'; all = [talabSubject(cv), `طلب توظيف في منصب ${pos}`, `طلب عمل بصفة ${pos}`, 'طلب المشاركة في مسابقة توظيف', 'طلب إجراء تربص', 'طلب تجديد عقد العمل', ...talabPast('subject')]; break; }
    case 'k.reference': all = [...talabPast('reference'), ...(lat ? [lat === 'fr' ? 'Annonce du ..../..../....' : 'Announcement dated ..../..../....'] : ['إعلان التوظيف المؤرخ في ..../..../....', 'الإعلان رقم .... المؤرخ في ..../..../....'])]; break;
    case 'k.diploma': all = [...talabPast('diploma'), ...list('diplomas', dl)]; break;
    case 'k.specialty': all = [...talabPast('specialty'), ...list('specialties', dl)]; break;
    case 'k.issuer': all = [...talabPast('issuer'), ...list('schools', dl)]; break;
    case 'k.experience': all = [...talabPast('experience'), ...(lat ? [] : list('talabExperience', 'ar'))]; break;
    case 'k.attach': return uniq(lat ? ATTACH_L[lat as 'fr' | 'en'] : list('talabAttach', 'ar'));
    case 'k.body': return (lat ? LINES_L[lat as 'fr' | 'en'] : list('talabLines', 'ar')).map(x => genderText(x, isFemale(cv, cv.talab.gender), dl));
    case 'k.city': case 'k.birthPlace': all = [...talabPast(key.slice(2)), ...cities(dl)]; break;
    case 'k.address': all = [...talabPast('address'), ...list('address', dl)]; break;
    case 'k.name': case 'k.phone': case 'k.year': all = []; break;
    case 'h.body': return uniq(honorLines(dl).map(x => genderText(x, honorValues(cv).female, dl)));
    case 'h.closing': all = [...honorPast('closing'), ...honorClosings(dl)]; break;
    case 'h.name': all = honorPast('name'); break;
    case 'h.idNo': all = []; break;
    case 'h.idPlace': all = [...honorPast('idPlace'), ...honorPast('birthPlace'), ...cities(dl)]; break;
    case 'h.city': case 'h.birthPlace': all = [...honorPast(key.slice(2)), ...cities(dl)]; break;
    case 'l.company': case 'a.company': all = [...history(resumes, c => [c.letter.company, ...c.apps.map(a => a.company)]), ...list('employers', l)]; break;
    case 'l.recipient': all = l === 'ar' ? ['السيد المدير', 'السيد مدير الموارد البشرية', 'السيد رئيس المصلحة', 'السيد رئيس المجلس الشعبي البلدي'] : l === 'fr' ? ['Monsieur le Directeur', 'Madame la Directrice', 'Service des ressources humaines', 'Monsieur le Président de l’APC'] : ['The Manager', 'Human Resources Department', 'The Director']; break;
    case 'l.subject': {
      const job = only([cv.letter.position, cv.personal.job], l)[0];
      return l === 'ar' ? [`طلب توظيف${job ? ` – منصب ${job}` : ''}`, 'طلب إجراء تربص', 'طلب عمل'] : l === 'fr' ? [`Candidature au poste${job ? ` de ${job}` : ''}`, 'Demande d’emploi', 'Demande de stage', 'Candidature spontanée'] : [`Application for the position${job ? ` of ${job}` : ''}`, 'Internship request', 'Speculative application'];
    }
  }
  const out = uniq(all);
  // Filter on the part being typed; once it is a complete suggestion, show the whole list again.
  const q = ['s.declare', 's.certify', 's.DocType', 's.wilaya', 's.daira', 's.commune', 'x.DocType'].includes(key) || ADMIN_LINE.has(key) ? '' : norm(key === 'k.recipient' ? value.split('\n').pop()! : isSingle(key) ? value : lastPart(value));
  // Activity of the work certificate: the whole trade register nomenclature, searched by code or by name (the code is never inserted).
  if (key === 'x.shop') {
    const typed = lastPart(value), mine = out.filter(x => !typed || norm(x).includes(norm(typed))), reg = typed ? cnrcSearch(typed, dl === 'fr' ? 'fr' : 'ar') : cnrcAll(dl === 'fr' ? 'fr' : 'ar');
    const all = uniq([...(/^[\d٠-٩۰-۹\s]+$/.test(typed) ? reg : mine), ...(/^[\d٠-٩۰-۹\s]+$/.test(typed) ? mine : reg)]);
    return all.slice(0, 400);
  }
  if (!q || out.some(x => norm(x) === q)) return out.slice(0, 500);
  return out.filter(x => norm(x).includes(q)).slice(0, 500);
}

/** Written request: a tapped suggestion always goes on its own line right after the certificates / qualifications
 *  (the line that introduces them and the "- ..." lines under it), never at the end of the text. */
const CERT_LINE = /الشهادات التالية|متحصل|titulaire|I hold the following/;
function insertAfterCerts(value: string, pick: string): string {
  const lines = value.split('\n').filter(x => x.trim());
  if (!lines.length) return pick;
  let at = lines.findIndex(x => CERT_LINE.test(x));
  if (at < 0) at = 0; // no qualifications line: after the opening paragraph
  let end = at + 1;
  while (end < lines.length && /^\s*[-•]\s+/.test(lines[end])) end++;
  lines.splice(end, 0, pick);
  return lines.join('\n');
}

/** Adds the suggestion to the field, or removes it if it is already there. */
export function applySuggestion(key: string, value: string, pick: string, l: Lang, cursor?: number): string {
  const comma = l === 'ar' ? '، ' : ', ';
  if (key === 'k.attach' || key === 'h.body' || ADMIN_LINE.has(key)) {
    const lines = value.split('\n').filter(Boolean);
    return (lines.includes(pick) ? lines.filter(x => x !== pick) : [...lines, pick]).join('\n');
  }
  if (key === 'i.desc') {
    const lines = value.split('\n');
    const kept = lines.filter(x => x.replace(/^[•\-]\s*/, '').trim() !== pick);
    return kept.length < lines.length ? kept.join('\n') : [value.trimEnd(), `• ${pick}`].filter(Boolean).join('\n');
  }
  if (key === 'text' || key === 'l.body' || key === 'k.body') {
    if (value.includes(pick)) return value.replace(pick, '').replace(/ {2,}/g, ' ').replace(key === 'k.body' ? /\n\s*\n+/g : /\n{3,}/g, key === 'k.body' ? '\n' : '\n\n').trim();
    if (key === 'text') return [value.trim(), pick].filter(Boolean).join(' ');
    if (key === 'k.body') return insertAfterCerts(value, pick);
    const at = cursor ?? value.length;
    const head = value.slice(0, at), tail = value.slice(at);
    return head + (head && !/\s$/.test(head) ? ' ' : '') + pick + (tail && !/^\s/.test(tail) ? ' ' : '') + tail;
  }
  if (key === 'k.recipient') {
    // Several lines: tapping again removes it, a half-typed last line is completed, otherwise a new line is added.
    const rows = value.split('\n');
    if (rows.includes(pick)) return rows.filter(x => x !== pick).join('\n');
    const last = rows[rows.length - 1];
    if (!last.trim() || (norm(pick).includes(norm(last)) && norm(pick) !== norm(last))) rows[rows.length - 1] = pick; else rows.push(pick);
    return rows.join('\n');
  }
  if (isSingle(key)) return value === pick ? '' : pick;
  const parts = value.split(/\s*[,،]\s*/).filter(Boolean);
  if (value === pick) return '';
  if (parts.includes(pick)) return parts.filter(x => x !== pick).join(comma);
  if (pick.includes(', ') && value.includes(pick)) return value.replace(pick, '').replace(/^\s*[,،]\s*|\s*[,،]\s*$/g, '');
  if (key === 'p.address') return value && pick.startsWith(value) ? pick : [value.trim().replace(/[,،]$/, ''), pick].filter(Boolean).join(comma);
  // A half-typed word is completed rather than kept next to the suggestion.
  const tail = parts[parts.length - 1];
  if (tail && norm(pick).includes(norm(tail)) && norm(pick) !== norm(tail)) parts.pop();
  return [...parts, pick].join(comma);
}
export const isChosen = (key: string, value: string, pick: string) => !!value && (key === 'text' || key === 'l.body' || key === 'k.body' ? value.includes(pick)
  : key === 'k.attach' || key === 'k.recipient' || key === 'h.body' || ADMIN_LINE.has(key) ? value.split('\n').includes(pick)
  : key === 'i.desc' ? value.split('\n').some(x => x.replace(/^[•\-]\s*/, '').trim() === pick)
  : value === pick || value.split(/\s*[,،]\s*/).includes(pick));
