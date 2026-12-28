// "وثائق أخرى" (other administrative documents): one tab, seven types, Arabic or French (admin.lang).
// Same building blocks as the sale declaration: official header, framed title, identity paragraphs of the parties,
// a statement that can be rewritten, closing sentence, place and date, signature boxes, municipal legalisation.
import { isFemale } from './gender';
import { CV, fontStack, fullName } from './model';
import { DLang, docLang, fmtDate } from './doclang';
import { dinarsInWords, groupDigits } from './numwords';
import { FmtDef, fmtOf, headerAlign, headerLines, isArabic } from './talab';
import { ACTIVITY_AR, ACTIVITY_FR } from './activities';

export type AL = 'ar' | 'fr';
type L3 = [string, string, string]; // labels of the screen: ar, fr, en
export type AType = 'proxy' | 'undertaking' | 'lost' | 'complaint' | 'workcert' | 'receipt' | 'lease' | 'nowork' | 'daywork' | 'tradecert' | 'doctorcert' | 'debt' | 'clearance' | 'workcontract' | 'notice' | 'guarantee';
export const ATYPES: AType[] = ['proxy', 'undertaking', 'lost', 'complaint', 'workcert', 'receipt', 'lease', 'nowork', 'daywork', 'tradecert', 'doctorcert', 'debt', 'clearance', 'workcontract', 'notice', 'guarantee'];
/** a, b: the main parties; c, d: the two witnesses of the certificates "with witnesses". */
type Side = 'a' | 'b' | 'c' | 'd';
/** Blocks of identity a party can show: name + gender, parents, birth, identity document, address. */
export type Group = 'Name' | 'Parents' | 'Birth' | 'Doc' | 'Address';
export type Field = { key: string; label: L3; kind?: 'text' | 'area' | 'date' | 'amount'; rows?: number; sec?: L3; hint?: Record<AL, string[]> };
type Block = { t: 'lead' | 'p' | 'text' | 'gap'; html?: string; plain?: string };

export const ADMIN_FMT: FmtDef = { b: ['state', 'title', 'lead', 'sign', 'legal', 'f_aName', 'f_bName', 'f_cName', 'f_dName'], u: ['state', 'legal'] };
/** Marks around a field's value inside the generated text, so each field can carry its own bold / underline / size. */
const MK = (key: string, html: string) => `\uE000${key}\uE001${html}\uE002`;
const stripMk = (x: string) => x.replace(/\uE000[^\uE001]*\uE001/g, '').replace(/\uE002/g, '');
export const ADMIN_PARTS = ['state', 'title', 'lead', 'intro', 'text', 'closing', 'date', 'sign', 'legal'] as const;
export const ADMIN_DEFAULTS = { size: 18, line: 1.7, margin: 22 };
/** Designs of the page: how the title, the header rule, the signature boxes and the page border look. They only change the
 *  frame around the text, so every type of document (all of ATYPES) works with every design, on screen, in the PDF and in Word. */
export type ADesign = 'classic' | 'rule' | 'ornament' | 'frame' | 'frame2' | 'plain'
  | 'letterhead' | 'form' | 'certificate' | 'twocol' | 'tabbed' | 'numbered' | 'ruled' | 'tags' | 'split';
/** How the whole page is laid out: 'std' only changes the title frame; the others move the date, change the paragraphs and the signatures. */
export type ALayout = 'std' | 'letterhead' | 'form' | 'certificate' | 'twocol' | 'tabbed' | 'numbered' | 'ruled' | 'tags' | 'split';
export const ADMIN_DESIGNS: Record<ADesign, { name: L3; /** uses the accent colour */ accent: boolean; /** border around the page */ page: '' | 'single' | 'double' | 'ornate'; layout?: ALayout }> = {
  classic: { name: ['كلاسيكي (إطار العنوان)', 'Classique (titre encadré)', 'Classic (framed title)'], accent: false, page: '' },
  rule: { name: ['عنوان بين خطين', 'Titre entre deux filets', 'Title between rules'], accent: true, page: '' },
  ornament: { name: ['عنوان مع زخرفة', 'Titre avec ornement', 'Title with ornament'], accent: true, page: '' },
  plain: { name: ['بسيط بدون إطار', 'Simple, sans cadre', 'Plain, no frame'], accent: false, page: '' },
  frame: { name: ['إطار الصفحة', 'Cadre de page', 'Page border'], accent: false, page: 'single' },
  frame2: { name: ['إطار صفحة مزدوج', 'Cadre de page double', 'Double page border'], accent: true, page: 'double' },
  // Whole-page layouts (not a variation of the title frame).
  letterhead: { name: ['ترويسة ملوّنة (التاريخ في الأعلى)', 'En-tête de lettre (date en haut)', 'Letterhead (date on top)'], accent: true, page: '', layout: 'letterhead' },
  form: { name: ['استمارة بخانات', 'Formulaire à cases', 'Form with boxes'], accent: true, page: '', layout: 'form' },
  certificate: { name: ['شهادة مزخرفة', 'Certificat orné', 'Ornate certificate'], accent: true, page: 'ornate', layout: 'certificate' },
  twocol: { name: ['عمودان (عناوين جانبية)', 'Deux colonnes (intitulés en marge)', 'Two columns (side labels)'], accent: true, page: '', layout: 'twocol' },
  tabbed: { name: ['عنوان على لسان والنص في إطار', 'Onglet de titre, texte encadré', 'Title tab, boxed text'], accent: true, page: '', layout: 'tabbed' },
  numbered: { name: ['فقرات مرقّمة (مراحل)', 'Paragraphes numérotés', 'Numbered steps'], accent: true, page: '', layout: 'numbered' },
  ruled: { name: ['ورق مسطّر (كراس)', 'Papier ligné (cahier)', 'Lined paper'], accent: true, page: '', layout: 'ruled' },
  tags: { name: ['بطاقات ملوّنة للعناوين', 'Étiquettes de couleur', 'Colour tags'], accent: true, page: '', layout: 'tags' },
  split: { name: ['ترويسة مقسومة (العنوان في مربع)', 'En-tête partagé (titre en bloc)', 'Split header (title block)'], accent: true, page: '', layout: 'split' },
};
/** The title can be rewritten per type and language: x.ttl_<type>_<lang>. */
export const adminTitleKey = (k: Record<string, string>) => `ttl_${adminType(k)}_${adminLang(k)}`;
export const adminTitleDefault = (k: Record<string, string>) => ADMIN[adminType(k)].title[adminLang(k)];
export const adminTitle = (k: Record<string, string>) => k[adminTitleKey(k)]?.trim() || adminTitleDefault(k);
/** Empty lines after the title (0–10). */
export const adminTitleGap = (k: Record<string, string>) => Math.max(0, Math.min(10, Math.round(Number(k.tgap) || 0)));
export const ADMIN_DESIGN_IDS = Object.keys(ADMIN_DESIGNS) as ADesign[];
export const adminDesign = (k: Record<string, string>): ADesign => (k.design && k.design in ADMIN_DESIGNS ? (k.design as ADesign) : 'classic');
export const ADMIN_ACCENT = '#1f3a5f';
export const adminAccent = (k: Record<string, string>) => (/^#[0-9a-f]{6}$/i.test(k.accent ?? '') ? k.accent : ADMIN_ACCENT);
/** Black or white text for a coloured background. */
const onColor = (hex: string) => { const n = parseInt(hex.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.6 ? '#000' : '#fff'; };

/** Multi-line boxes: a tapped suggestion adds / removes a whole line. */
export const ADMIN_LINE = new Set(['x.purpose', 'x.subject', 'x.facts', 'x.requests', 'x.text', 'x.note']);
/** Single-line boxes where several suggestions can be picked one after the other (separated by a comma). */
export const ADMIN_MULTI = new Set(['x.shop', 'x.duties']);

type Ctx = {
  dl: AL; v: Record<string, string>; fa: boolean; fb: boolean; fc: boolean; fd: boolean;
  person: (side: Side) => string; /** value of an optional field inside its own mark ('' when empty); html = escaped for a paragraph block */ m: (key: string, html?: boolean) => string; s: (key: string) => string; d: (key: string) => string; amount: (key: string, wordsKey: string) => [string, string];
};
type Spec = {
  name: L3; note: L3; title: Record<AL, string>;
  a: { card: L3; groups: Group[] }; b?: { card: L3; groups: Group[] }; c?: { card: L3; groups: Group[] }; d?: { card: L3; groups: Group[] };
  fields: Field[]; header: boolean; legal: boolean;
  /** Default text size and line height when the type needs to be tighter to stay on one page. */
  look?: { size: number; line: number };
  sign: { who: Side; role: (c: Ctx) => string }[];
  closing: Record<AL, string>;
  build: (c: Ctx) => Block[];
};
/** "ل" + a word: لشركة, but للشركة before the definite article. */
const lam = (w: string) => (w.startsWith('ال') ? `لل${w.slice(2)}` : `ل${w}`);
const fem = (c: Ctx, side: Side) => ({ a: c.fa, b: c.fb, c: c.fc, d: c.fd })[side];
const gen = (c: Ctx, side: Side, m: string, f: string) => (fem(c, side) ? f : m);
const lead = (c: Ctx, ar: [string, string], fr: [string, string], side: Side = 'a'): Block => ({ t: 'lead', html: (c.dl === 'ar' ? ar : fr)[fem(c, side) ? 1 : 0] });
const role = (who: Side, ar: [string, string], fr: [string, string]) => ({ who, role: (c: Ctx) => (c.dl === 'ar' ? ar : fr)[fem(c, who) ? 1 : 0] });
const NAT = { ar: 'بطاقة التعريف الوطنية', fr: 'Carte nationale d’identité' };

/** Certificates "with witnesses": the two witnesses speak first (« نحن »), then the person concerned and the statement. */
function witnessBlocks(c: Ctx, statement: string): Block[] {
  const fr = c.dl === 'fr', wit = (side: 'c' | 'd', n: 1 | 2) => (fr ? (n === 1 ? 'Premier témoin' : 'Deuxième témoin') : n === 1 ? gen(c, side, 'الشاهد الأول', 'الشاهدة الأولى') : gen(c, side, 'الشاهد الثاني', 'الشاهدة الثانية'));
  return [
    { t: 'lead', html: fr ? 'Nous soussignés :' : 'نحن:' },
    { t: 'p', html: `<b>${wit('c', 1)}${fr ? ' :' : ':'}</b> ${c.person('c')}` }, ...(c.v.witgap === '1' ? [{ t: 'gap' } as Block] : []), { t: 'p', html: `<b>${wit('d', 2)}${fr ? ' :' : ':'}</b> ${c.person('d')}` }, ...(c.v.witgap2 !== '0' ? [{ t: 'gap' } as Block] : []),
    lead(c, ['نشهد أن السيد:', 'نشهد أن السيدة:'], ['Attestons que Monsieur :', 'Attestons que Madame :']), { t: 'p', html: c.person('a') },
    { t: 'text', plain: statement },
  ];
}

export const ADMIN: Record<AType, Spec> = {
  proxy: {
    name: ['تفويض', 'Procuration', 'Power of attorney'],
    note: ['تفويض بسيط لإنجاز إجراءات إدارية. للتصرفات الكبرى (بيع عقار، تمثيل أمام القضاء) يلزم توكيل موثّق لدى الموثق.', 'Pouvoir simple pour des démarches administratives. Pour les actes importants (vente d’un bien, représentation en justice) un acte notarié est nécessaire.', 'A simple authorisation for administrative errands. Major acts (selling property, court representation) need a notarised proxy.'],
    title: { ar: 'تفويض', fr: 'PROCURATION' },
    a: { card: ['الموكِّل (صاحب التفويض)', 'Le mandant', 'Principal'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['الوكيل (المفوَّض)', 'Le mandataire', 'Agent'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'purpose', label: ['المهمة المفوَّض بها', 'Démarche confiée', 'Task entrusted'], kind: 'area', rows: 3, hint: {
        ar: ['استلام وثائقي الإدارية', 'إيداع ملف نيابة عني', 'سحب شهادة الميلاد', 'استلام بطاقة التعريف الوطنية', 'استلام رخصة السياقة', 'استلام مبلغ مالي مستحق لي', 'سحب طرد بريدي'],
        fr: ['retirer mes documents administratifs', 'déposer un dossier en mon nom', 'retirer mon extrait de naissance', 'retirer ma carte nationale d’identité', 'retirer mon permis de conduire', 'percevoir une somme qui m’est due', 'retirer un colis postal'] } },
      { key: 'validity', label: ['مدة سريان التفويض', 'Durée de validité', 'Validity'], hint: { ar: ['لمرة واحدة فقط', 'لمدة ثلاثة أشهر ابتداءً من تاريخ تحريره', 'لمدة سنة واحدة ابتداءً من تاريخ تحريره'], fr: ['pour une seule fois', 'pour une durée de trois mois à compter de ce jour', 'pour une durée d’un an à compter de ce jour'] } },
    ],
    header: true, legal: true,
    sign: [role('a', ['الموكِّل', 'الموكِّلة'], ['Le mandant', 'La mandante']), role('b', ['الوكيل', 'الوكيلة'], ['Le mandataire', 'La mandataire'])],
    closing: { ar: 'وقد حررت هذا التفويض ليُستعمل في حدود ما يسمح به القانون.', fr: 'Fait pour servir et valoir ce que de droit.' },
    build: c => {
      const validity = c.m('validity');
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
        { t: 'p', html: `<b>Donne pouvoir, par la présente, à ${gen(c, 'b', 'Monsieur', 'Madame')} :</b>` }, { t: 'p', html: c.person('b') },
        { t: 'text', plain: `Afin d’accomplir en mon nom la démarche suivante : ${c.s('purpose')}.${validity ? `\nLe présent pouvoir est valable ${validity}.` : ''}` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
        { t: 'p', html: `<b>أفوّض بموجب هذا التفويض ${gen(c, 'b', 'السيد', 'السيدة')}:</b>` }, { t: 'p', html: c.person('b') },
        { t: 'text', plain: `للقيام نيابةً عني بالمهمة التالية: ${c.s('purpose')}.${validity ? `\nويسري هذا التفويض ${validity}.` : ''}` },
      ];
    },
  },

  undertaking: {
    name: ['تعهد', 'Engagement', 'Undertaking'],
    note: ['تعهد كتابي يوقّعه صاحبه. اكتب الالتزام في الخانة أو اختر عبارة جاهزة.', 'Engagement écrit signé par son auteur. Écrivez l’obligation ou choisissez une phrase prête.', 'A written undertaking signed by its author. Write the commitment or pick a ready sentence.'],
    title: { ar: 'تعهد', fr: 'ENGAGEMENT' },
    a: { card: ['المتعهِّد', 'L’auteur de l’engagement', 'Author'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'to', label: ['موجّه إلى (اختياري)', 'Destiné à (facultatif)', 'Addressed to (optional)'], hint: { ar: ['السيد مدير المؤسسة', 'السيد رئيس المجلس الشعبي البلدي', 'السيد رئيس المصلحة'], fr: ['Monsieur le Directeur', 'Monsieur le Président de l’APC', 'Monsieur le Chef de service'] } },
      { key: 'subject', label: ['موضوع التعهد', 'Objet de l’engagement', 'Commitment'], kind: 'area', rows: 4, hint: {
        ar: ['تسديد المبلغ المستحق عليّ في أجل أقصاه ....', 'احترام النظام الداخلي للمؤسسة والالتزام بشروطها', 'إرجاع الوثائق والعتاد المسلَّم إليّ عند أول طلب', 'تقديم الوثائق الناقصة في ملفي في الآجال المحددة', 'إخلاء المحل في التاريخ المتفق عليه', 'عدم التنازل عن الحق الممنوح لي لفائدة الغير'],
        fr: ['régler la somme due au plus tard le ....', 'respecter le règlement intérieur de l’établissement', 'restituer les documents et le matériel remis à la première demande', 'fournir les pièces manquantes de mon dossier dans les délais', 'libérer les lieux à la date convenue', 'ne pas céder à un tiers le droit qui m’est accordé'] } },
    ],
    header: true, legal: false,
    sign: [role('a', ['المتعهِّد', 'المتعهِّدة'], ['L’intéressé', 'L’intéressée'])],
    closing: { ar: 'وقد حررت هذا التعهد للإدلاء به عند الحاجة.', fr: 'Le présent engagement est établi pour servir et valoir ce que de droit.' },
    build: c => [
      c.dl === 'fr' ? lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']) : lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']),
      { t: 'p', html: c.person('a') },
      ...(c.v.to?.trim() ? [{ t: 'p', html: c.dl === 'fr' ? `<b>Destiné à :</b> ${c.s('to')}` : `<b>موجّه إلى:</b> ${c.s('to')}` } as Block] : []),
      { t: 'text', plain: c.dl === 'fr'
        ? `Je m’engage de mon plein gré et en pleine possession de mes facultés à : ${c.s('subject')}.\nJ’assume l’entière responsabilité juridique en cas de manquement au présent engagement.`
        : `أتعهد بكامل إرادتي وبكامل قواي العقلية بما يلي: ${c.s('subject')}.\nوأتحمل كامل المسؤولية القانونية في حال الإخلال بهذا التعهد.` },
    ],
  },

  lost: {
    name: ['تصريح بفقدان وثيقة', 'Déclaration de perte', 'Declaration of loss'],
    note: ['يُستعمل لاستخراج نسخة جديدة من وثيقة مفقودة. اكتب نوع الوثيقة وبياناتها وظروف الفقدان.', 'Sert à obtenir un duplicata d’un document perdu. Indiquez le document, ses références et les circonstances.', 'Used to get a duplicate of a lost document. Give the document, its details and the circumstances.'],
    title: { ar: 'تصريح بفقدان وثيقة', fr: 'DÉCLARATION DE PERTE' },
    a: { card: ['المصرِّح', 'Le déclarant', 'Declarant'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'item', label: ['الوثيقة المفقودة', 'Document perdu', 'Lost document'], hint: {
        ar: ['بطاقة التعريف الوطنية', 'رخصة السياقة', 'البطاقة الرمادية للمركبة', 'جواز السفر', 'بطاقة الشفاء', 'شهادة الميلاد', 'الشهادة الجامعية', 'كشف النقاط', 'بطاقة الناخب'],
        fr: ['Carte nationale d’identité', 'Permis de conduire', 'Carte grise du véhicule', 'Passeport', 'Carte Chifa', 'Extrait de naissance', 'Diplôme universitaire', 'Relevé de notes', 'Carte d’électeur'] } },
      { key: 'itemNo', label: ['رقمها', 'Son numéro', 'Its number'] },
      { key: 'itemDate', label: ['تاريخ إصدارها', 'Date de délivrance', 'Issue date'], kind: 'date' },
      { key: 'itemPlace', label: ['الجهة التي أصدرتها', 'Délivré par', 'Issued by'] },
      { key: 'when', label: ['تاريخ الفقدان (تقريبي)', 'Date de la perte (approx.)', 'Date lost (approx.)'], kind: 'date' },
      { key: 'where', label: ['مكان الفقدان', 'Lieu de la perte', 'Place lost'] },
      { key: 'goal', label: ['الغرض من التصريح', 'But de la déclaration', 'Purpose'], hint: { ar: ['استخراج نسخة جديدة منها', 'تقديمه إلى المصالح المعنية', 'تجديدها'], fr: ['obtenir un duplicata', 'la présenter aux services concernés', 'son renouvellement'] } },
    ],
    header: true, legal: false,
    sign: [role('a', ['المصرِّح', 'المصرِّحة'], ['Le déclarant', 'La déclarante'])],
    closing: { ar: 'وأمضي هذا التصريح للإدلاء به عند الحاجة القانونية.', fr: 'Je signe la présente déclaration pour servir et valoir ce que de droit.' },
    build: c => c.dl === 'fr' ? [
      lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
      { t: 'text', plain: `Je déclare sur l’honneur avoir perdu le document suivant : ${c.s('item')}, n° ${c.s('itemNo')}, délivré le ${c.d('itemDate')} par ${c.s('itemPlace')}, le ${c.d('when')} à ${c.s('where')}.\nMalgré mes recherches, je ne l’ai pas retrouvé. La présente déclaration est établie en vue de ${c.m('goal') || 'obtenir un duplicata'}.` },
    ] : [
      lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
      { t: 'text', plain: `أصرح بشرفي أنني فقدت الوثيقة التالية: ${c.s('item')} رقم ${c.s('itemNo')}، الصادرة بتاريخ ${c.d('itemDate')} عن ${c.s('itemPlace')}، وذلك بتاريخ ${c.d('when')} ب${c.s('where')}.\nولم أعثر عليها رغم البحث عنها، وقد حررت هذا التصريح من أجل ${c.m('goal') || 'استخراج نسخة جديدة منها'}.` },
    ],
  },

  complaint: {
    name: ['شكوى', 'Plainte', 'Complaint'],
    note: ['شكوى مكتوبة موجّهة إلى الجهة المختصة. اذكر الوقائع بالتسلسل وما تطلبه.', 'Plainte écrite adressée à l’autorité compétente. Exposez les faits dans l’ordre et ce que vous demandez.', 'A written complaint to the competent authority. State the facts in order and what you ask for.'],
    title: { ar: 'شكوى', fr: 'PLAINTE' },
    a: { card: ['صاحب الشكوى', 'Le plaignant', 'Complainant'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'to', label: ['الجهة الموجّهة إليها', 'Destinataire', 'Addressed to'], hint: { ar: ['السيد وكيل الجمهورية لدى محكمة ....', 'السيد مدير المؤسسة', 'السيد رئيس المجلس الشعبي البلدي', 'السيد والي ولاية ....'], fr: ['Monsieur le Procureur de la République près le tribunal de ....', 'Monsieur le Directeur', 'Monsieur le Président de l’APC', 'Monsieur le Wali de ....'] } },
      { key: 'against', label: ['المشتكى منه', 'Contre', 'Against'] },
      { key: 'facts', label: ['الوقائع (سطر لكل واقعة)', 'Faits (une ligne par fait)', 'Facts (one line each)'], kind: 'area', rows: 5 },
      { key: 'requests', label: ['ما أطلبه', 'Ce que je demande', 'What I ask for'], kind: 'area', rows: 3, hint: { ar: ['فتح تحقيق في الموضوع', 'اتخاذ الإجراءات القانونية اللازمة', 'إنصافي ورد حقي', 'التعويض عن الضرر الذي لحقني'], fr: ['l’ouverture d’une enquête', 'l’application des mesures légales nécessaires', 'le rétablissement de mes droits', 'la réparation du préjudice subi'] } },
    ],
    header: false, legal: false,
    sign: [role('a', ['صاحب الشكوى', 'صاحبة الشكوى'], ['Le plaignant', 'La plaignante'])],
    closing: { ar: 'وتفضلوا بقبول فائق التقدير والاحترام.', fr: 'Veuillez agréer, Monsieur, l’expression de ma haute considération.' },
    build: c => c.dl === 'fr' ? [
      lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
      { t: 'p', html: `<b>À :</b> ${c.s('to')}` }, { t: 'p', html: `<b>Objet :</b> Plainte contre ${c.s('against')}` },
      { t: 'text', plain: `Je viens par la présente porter plainte contre ${c.s('against')}, pour les faits suivants :\n${c.m('facts') || c.s('facts')}\nEn conséquence, je sollicite de votre haute bienveillance : ${c.s('requests')}.` },
    ] : [
      lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
      { t: 'p', html: `<b>إلى:</b> ${c.s('to')}` }, { t: 'p', html: `<b>الموضوع:</b> شكوى ضد ${c.s('against')}` },
      { t: 'text', plain: `أتقدم إليكم بهذه الشكوى ضد ${c.s('against')}، للأسباب والوقائع التالية:\n${c.m('facts') || c.s('facts')}\nلذلك ألتمس من سيادتكم: ${c.s('requests')}.` },
    ],
  },

  workcert: {
    name: ['شهادة عمل', 'Attestation de travail', 'Work certificate'],
    note: ['يحررها صاحب العمل لعامل لديه. الطرف الأول هو العامل، والموقِّع هو ممثل المؤسسة.', 'Établie par l’employeur pour un salarié. La première personne est le salarié, le signataire représente l’établissement.', 'Issued by the employer for an employee. The first person is the employee, the signer represents the employer.'],
    title: { ar: 'شهادة عمل', fr: 'ATTESTATION DE TRAVAIL' },
    a: { card: ['العامل (صاحب الشهادة)', 'Le salarié', 'Employee'], groups: ['Name', 'Parents', 'Birth'] },
    b: { card: ['الموقِّع (ممثل المؤسسة)', 'Le signataire (employeur)', 'Signer (employer)'], groups: ['Name'] },
    fields: [
      { sec: ['صاحب العمل / المؤسسة','L’employeur / l’établissement','Employer'], key: 'org', label: ['المؤسسة / صاحب العمل', 'Établissement / employeur', 'Employer'], hint: { ar: ['شركة ذات مسؤولية محدودة', 'شركة ذات أسهم', 'مؤسسة عمومية', 'مؤسسة خاصة', 'مؤسسة فردية', 'مديرية', 'مصلحة', 'جمعية', 'مدرسة خاصة', 'عيادة', 'صيدلية'], fr: ['SARL', 'SPA', 'Entreprise publique', 'Entreprise privée', 'Entreprise individuelle', 'Direction', 'Service', 'Association', 'École privée', 'Clinique', 'Pharmacie'] } },
      { sec: ['صاحب العمل / المؤسسة','L’employeur / l’établissement','Employer'], key: 'signerTitle', label: ['صفة الموقِّع', 'Qualité du signataire', 'Signer’s position'], hint: { ar: ['المدير', 'المديرة', 'المدير العام', 'المسير', 'المسيرة', 'نائب المدير', 'رئيس المصلحة', 'مسؤول الموارد البشرية', 'مسؤول الإدارة', 'رئيس المؤسسة', 'صاحب المؤسسة', 'صاحب المحل'], fr: ['Directeur', 'Directrice', 'Directeur général', 'Gérant', 'Gérante', 'Directeur adjoint', 'Chef de service', 'Responsable des ressources humaines', 'Responsable administratif', 'Président', 'Propriétaire'] } },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'position', label: ['منصب العامل', 'Poste du salarié', 'Employee’s job'], hint: { ar: ['عون إدارة', 'عون أمن', 'عون نظافة', 'عون استقبال', 'عامل بسيط', 'عامل مؤهل', 'عامل مهني', 'سائق', 'محاسب', 'أمين صندوق', 'سكرتير(ة)', 'مساعد إداري', 'بائع', 'تقني', 'مهندس', 'مراقب', 'مشرف'], fr: ['Agent administratif', 'Agent de sécurité', 'Agent d’entretien', 'Agent d’accueil', 'Ouvrier', 'Ouvrier qualifié', 'Chauffeur', 'Comptable', 'Caissier(ère)', 'Secrétaire', 'Assistant administratif', 'Vendeur', 'Technicien', 'Ingénieur', 'Contrôleur', 'Superviseur'] } },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'contract', label: ['نوع العقد (اختياري)', 'Type de contrat (facultatif)', 'Contract (optional)'], hint: { ar: ['عقد غير محدد المدة', 'عقد محدد المدة', 'عقد ما قبل التشغيل', 'عقد إدماج مهني', 'عقد عمل مؤقت', 'عقد عمل موسمي', 'عقد بدوام جزئي', 'عقد تمهين', 'متربص'], fr: ['CDI', 'CDD', 'contrat de pré-emploi', 'contrat d’insertion professionnelle', 'contrat temporaire', 'contrat saisonnier', 'temps partiel', 'contrat d’apprentissage', 'stagiaire'] } },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'startDate', label: ['تاريخ بداية العمل', 'Date de début', 'Start date'], kind: 'date' },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'endDate', label: ['تاريخ نهايته (اتركه فارغاً إن كان مستمراً)', 'Date de fin (vide s’il travaille encore)', 'End date (empty if still working)'], kind: 'date' },
    ],
    header: false, legal: false,
    sign: [{ who: 'b', role: c => c.v.signerTitle?.trim() || (c.dl === 'ar' ? (c.fb ? 'المديرة' : 'المدير') : c.fb ? 'La Directrice' : 'Le Directeur') }],
    closing: { ar: '', fr: '' },
    build: c => {
      const end = c.v.endDate ? c.d('endDate') : '', pos = c.s('position'), con = c.m('contract'), org = c.s('org'), ttl = c.m('signerTitle', true) || DOTS;
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :'], 'b'),
        { t: 'p', html: `${c.person('b').replace(/\.$/, '')}, en qualité de ${ttl} de ${org}, atteste que :` }, { t: 'p', html: c.person('a') },
        { t: 'text', plain: `L’intéressé${c.fa ? 'e' : ''} travaille au sein de notre établissement en qualité de ${pos}${con ? ` (${con})` : ''} depuis le ${c.d('startDate')}${end ? ` jusqu’au ${end}` : ' et y travaille toujours à ce jour'}.\nLa présente attestation est délivrée à l’intéressé${c.fa ? 'e' : ''}, sur sa demande, pour servir et valoir ce que de droit.` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', ''], 'b'),
        { t: 'p', html: `${c.person('b').replace(/\.$/, '')}، بصفتي ${ttl} ${lam(org)}، أشهد بأن:` }, { t: 'p', html: c.person('a') },
        { t: 'text', plain: `${gen(c, 'a', 'المعني', 'المعنية')} بالأمر ${gen(c, 'a', 'يعمل', 'تعمل')} لدينا بصفة ${pos}${con ? ` (${con})` : ''} منذ ${c.d('startDate')}${end ? ` إلى غاية ${end}` : ` ولا ${gen(c, 'a', 'يزال يعمل', 'تزال تعمل')} إلى يومنا هذا`}.\nسُلّمت هذه الشهادة ${gen(c, 'a', 'للمعني', 'للمعنية')} بالأمر بطلب ${gen(c, 'a', 'منه', 'منها')} لاستعمالها في حدود ما يسمح به القانون.` },
      ];
    },
  },

  receipt: {
    name: ['وصل استلام مبلغ', 'Reçu de somme', 'Receipt'],
    note: ['اكتب المبلغ بالأرقام (دج) فيُكتب بالحروف تلقائياً، ويمكنك تعديل ما كُتب.', 'Écrivez le montant en chiffres (DA), il s’écrit en lettres automatiquement et vous pouvez le corriger.', 'Type the amount in figures (DZD); the words are written for you and can be edited.'],
    title: { ar: 'وصل استلام مبلغ', fr: 'REÇU' },
    a: { card: ['المستلِم', 'Le bénéficiaire', 'Receiver'], groups: ['Name', 'Doc'] },
    b: { card: ['الدافع', 'Le payeur', 'Payer'], groups: ['Name'] },
    fields: [
      { key: 'amount', label: ['المبلغ بالأرقام (دج)', 'Montant en chiffres (DA)', 'Amount in figures (DZD)'], kind: 'amount' },
      { key: 'amountWords', label: ['المبلغ بالحروف', 'Montant en lettres', 'Amount in words'] },
      { key: 'reason', label: ['مقابل / سبب الدفع', 'En règlement de', 'For'], hint: { ar: ['ثمن سيارة', 'ثمن دراجة نارية', 'كراء شهر ....', 'دفعة من ثمن الشراء', 'أتعاب خدمة', 'تسبيق (عربون)', 'تسديد دين'], fr: ['prix d’un véhicule', 'prix d’une motocyclette', 'loyer du mois de ....', 'acompte sur le prix d’achat', 'honoraires d’un service', 'avance (arrhes)', 'remboursement d’une dette'] } },
      { key: 'mode', label: ['طريقة الدفع', 'Mode de paiement', 'Payment method'], hint: { ar: ['نقداً', 'بشيك رقم ....', 'عن طريق تحويل بنكي', 'عن طريق تحويل بريدي'], fr: ['en espèces', 'par chèque n° ....', 'par virement bancaire', 'par virement postal'] } },
    ],
    header: false, legal: false,
    sign: [role('a', ['المستلِم', 'المستلِمة'], ['Le bénéficiaire', 'La bénéficiaire']), role('b', ['الدافع', 'الدافعة'], ['Le payeur', 'La payeuse'])],
    closing: { ar: 'وقد حررت هذا الوصل إثباتاً لذلك.', fr: 'Le présent reçu est établi pour servir et valoir ce que de droit.' },
    build: c => {
      const [fig, words] = c.amount('amount', 'amountWords'), mode = c.m('mode');
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `Reconnais avoir reçu de ${gen(c, 'b', 'Monsieur', 'Madame')} ${c.s('bName')} la somme de ${fig} DA (${words}) ${mode || 'en espèces'}, en règlement de : ${c.s('reason')}.` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `أقر باستلامي من ${gen(c, 'b', 'السيد', 'السيدة')}: ${c.s('bName')} مبلغاً قدره: ${fig} دج (${words}) ${mode || 'نقداً'}، وذلك مقابل: ${c.s('reason')}.` },
      ];
    },
  },

  lease: {
    name: ['عقد إيجار', 'Contrat de location', 'Lease'],
    note: ['عقد إيجار عرفي بسيط بين شخصين. لتسجيله أو الاحتجاج به أمام الغير يُستحسن توثيقه لدى الجهة المختصة.', 'Contrat de location sous seing privé entre deux personnes. Pour l’enregistrer ou l’opposer aux tiers, faites-le authentifier auprès de l’autorité compétente.', 'A simple private lease between two people. To register it or rely on it against third parties, have it authenticated.'],
    title: { ar: 'عقد إيجار', fr: 'CONTRAT DE LOCATION' },
    a: { card: ['المؤجِّر (الطرف الأول)', 'Le bailleur', 'Landlord'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['المستأجِر (الطرف الثاني)', 'Le locataire', 'Tenant'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'property', label: ['العين المؤجَّرة (وصفها)', 'Bien loué (description)', 'Property (description)'], hint: { ar: ['شقة من ثلاث غرف', 'شقة من غرفتين', 'منزل فردي', 'محل تجاري', 'مستودع', 'مكتب', 'غرفة'], fr: ['appartement de trois pièces', 'appartement de deux pièces', 'maison individuelle', 'local commercial', 'dépôt', 'bureau', 'chambre'] } },
      { key: 'location', label: ['عنوانها', 'Adresse du bien', 'Address of the property'] },
      { key: 'usage', label: ['الاستعمال', 'Usage', 'Use'], hint: { ar: ['السكن', 'التجارة', 'النشاط المهني', 'التخزين'], fr: ['d’habitation', 'commercial', 'professionnel', 'de stockage'] } },
      { key: 'startDate', label: ['تاريخ بداية الإيجار', 'Début de la location', 'Start date'], kind: 'date' },
      { key: 'duration', label: ['المدة', 'Durée', 'Duration'], hint: { ar: ['سنة واحدة', 'ستة أشهر', 'سنتين', 'ثلاث سنوات'], fr: ['un an', 'six mois', 'deux ans', 'trois ans'] } },
      { key: 'rent', label: ['بدل الإيجار بالأرقام (دج)', 'Loyer en chiffres (DA)', 'Rent in figures (DZD)'], kind: 'amount' },
      { key: 'rentWords', label: ['بدل الإيجار بالحروف', 'Loyer en lettres', 'Rent in words'] },
      { key: 'period', label: ['دورية الدفع', 'Périodicité', 'Per'], hint: { ar: ['شهرياً', 'كل ثلاثة أشهر', 'سنوياً'], fr: ['par mois', 'par trimestre', 'par an'] } },
      { key: 'payDay', label: ['موعد الدفع', 'Échéance', 'Due'], hint: { ar: ['قبل اليوم الخامس من كل شهر', 'في آخر كل شهر', 'مقدماً عند بداية كل فترة'], fr: ['avant le 5 de chaque mois', 'à la fin de chaque mois', 'd’avance au début de chaque période'] } },
      { key: 'deposit', label: ['مبلغ الضمان بالأرقام (اختياري)', 'Dépôt de garantie (facultatif)', 'Deposit (optional)'], kind: 'amount' },
    ],
    header: false, legal: true, look: { size: 16, line: 1.45 },
    sign: [role('a', ['المؤجِّر', 'المؤجِّرة'], ['Le bailleur', 'La bailleresse']), role('b', ['المستأجِر', 'المستأجِرة'], ['Le locataire', 'La locataire'])],
    closing: { ar: 'حُرر هذا العقد في نسختين، بيد كل طرف نسخة، بعد قراءته والموافقة على جميع بنوده.', fr: 'Fait en deux exemplaires originaux, un pour chaque partie, après lecture et approbation de toutes les clauses.' },
    build: c => {
      const [rent, words] = c.amount('rent', 'rentWords'), depN = groupDigits(c.v.deposit ?? ''), dep = depN ? MK('deposit', depN) : '';
      return c.dl === 'fr' ? [
        { t: 'p', html: '<b>Entre les soussignés :</b>' },
        { t: 'p', html: `<b>Le bailleur :</b> ${c.person('a')}` }, { t: 'p', html: `<b>Le locataire :</b> ${c.person('b')}` },
        { t: 'p', html: '<b>Il a été convenu ce qui suit :</b>' },
        { t: 'text', plain: [
          `Article 1 : Le bailleur donne en location au locataire le bien suivant : ${c.s('property')} (adresse : ${c.s('location')}), à usage exclusivement ${c.s('usage')}.`,
          `Article 2 : La location est consentie pour une durée de ${c.s('duration')} à compter du ${c.d('startDate')} ; elle peut être renouvelée par accord écrit des parties.`,
          `Article 3 : Le loyer est fixé à ${rent} DA (${words}) ${c.m('period') || 'par mois'}, payable ${c.m('payDay') || 'avant le 5 de chaque mois'}.`,
          `Article 4 : ${dep ? `Le locataire verse à la signature un dépôt de garantie de ${dep} DA, restitué à la fin du contrat après constat de l’état des lieux.` : 'Aucun dépôt de garantie n’est versé à la signature du présent contrat.'}`,
          'Article 5 : Le locataire s’engage à entretenir le bien loué et à l’utiliser conformément à sa destination ; la sous-location et la cession du bail sont interdites sans l’accord écrit du bailleur.',
          'Article 6 : Les charges d’eau, d’électricité et de gaz sont à la charge du locataire pendant toute la durée de la location.',
          'Article 7 : À la fin du contrat, le locataire restitue le bien dans l’état où il l’a reçu, sauf usure normale.',
          'Article 8 : Tout litige sera réglé à l’amiable, à défaut par la juridiction compétente.',
        ].join('\n') },
      ] : [
        { t: 'p', html: '<b>بين الممضيين أسفله:</b>' },
        { t: 'p', html: `<b>الطرف الأول (المؤجِّر):</b> ${c.person('a')}` }, { t: 'p', html: `<b>الطرف الثاني (المستأجِر):</b> ${c.person('b')}` },
        { t: 'p', html: '<b>تم الاتفاق على ما يلي:</b>' },
        { t: 'text', plain: [
          `المادة 1: يؤجّر الطرف الأول للطرف الثاني: ${c.s('property')} (العنوان: ${c.s('location')})، لاستعماله في ${c.s('usage')} فقط.`,
          `المادة 2: مدة الإيجار ${c.s('duration')}، تبدأ من ${c.d('startDate')}، وتُجدَّد باتفاق كتابي بين الطرفين.`,
          `المادة 3: بدل الإيجار ${rent} دج (${words}) ${c.m('period') || 'شهرياً'}، يدفعه المستأجر ${c.m('payDay') || 'قبل اليوم الخامس من كل شهر'}.`,
          `المادة 4: ${dep ? `دفع المستأجر عند التوقيع مبلغ ${dep} دج ضماناً، يُسترجع عند نهاية العقد بعد معاينة العين المؤجَّرة.` : 'لم يُدفع أي ضمان عند توقيع هذا العقد.'}`,
          'المادة 5: يلتزم المستأجر بالمحافظة على العين المؤجَّرة واستعمالها فيما خُصصت له، ولا يجوز له التأجير من الباطن أو التنازل عن الإيجار إلا بموافقة كتابية من المؤجر.',
          'المادة 6: يتحمل المستأجر فواتير الماء والكهرباء والغاز طوال مدة الإيجار.',
          'المادة 7: عند انتهاء العقد يسلّم المستأجر العين المؤجَّرة بالحالة التي تسلّمها بها، باستثناء ما نتج عن الاستعمال العادي.',
          'المادة 8: يُسوّى كل نزاع بين الطرفين ودياً، وإلا عُرض على الجهة القضائية المختصة.',
        ].join('\n') },
      ];
    },
  },

  tradecert: {
    name: ['شهادة عمل (حرفي / تاجر)', 'Attestation de travail (artisan / commerçant)', 'Work certificate (craftsman / trader)'],
    note: ['يحررها الحرفي أو التاجر (محل بالجملة أو بالتجزئة) بنفسه لمن يعمل لديه. الطرف الأول هو العامل، والموقِّع هو صاحب المحل.', 'Établie par l’artisan ou le commerçant (commerce de gros ou de détail) pour la personne qui travaille chez lui. La première personne est le salarié, le signataire est le propriétaire.', 'Issued by the craftsman or trader (wholesale or retail shop) himself for the person working for him. The first person is the employee, the signer is the owner.'],
    title: { ar: 'شهادة عمل', fr: 'ATTESTATION DE TRAVAIL' },
    a: { card: ['العامل (صاحب الشهادة)', 'Le salarié', 'Employee'], groups: ['Name', 'Parents', 'Birth'] },
    b: { card: ['صاحب المحل (الحرفي / التاجر)', 'Le propriétaire (artisan / commerçant)', 'Owner (craftsman / trader)'], groups: ['Name', 'Doc'] },
    fields: [
      { sec: ['صاحب المحل','Le propriétaire du local','Shop owner'], key: 'ownerRole', label: ['صفة صاحب العمل', 'Qualité de l’employeur', 'Employer’s status'], hint: { ar: ['تاجر بالتجزئة', 'تاجر بالجملة', 'تاجر بالجملة والتجزئة', 'تاجر', 'حرفي', 'حرفي مؤهل', 'حرفي في الصناعات التقليدية', 'صاحب محل', 'صاحب محل تجاري', 'صاحب ورشة', 'صاحب مستودع', 'صاحب مؤسسة فردية', 'صاحب مخبزة', 'صاحب مقهى', 'صاحب مطعم', 'صاحب مصنع صغير', 'صاحب مكتب', 'صاحب مستثمرة فلاحية', 'مقاول', 'مسير محل'], fr: ['commerçant détaillant', 'commerçant grossiste', 'commerçant en gros et en détail', 'commerçant', 'artisan', 'artisan qualifié', 'artisan d’art', 'propriétaire d’un commerce', 'propriétaire d’un local commercial', 'propriétaire d’un atelier', 'propriétaire d’un dépôt', 'chef d’une entreprise individuelle', 'propriétaire d’une boulangerie', 'propriétaire d’un café', 'propriétaire d’un restaurant', 'propriétaire d’une petite usine', 'propriétaire d’un bureau', 'exploitant agricole', 'entrepreneur', 'gérant d’un commerce'] } },
      { sec: ['صاحب المحل','Le propriétaire du local','Shop owner'], key: 'shop', label: ['نوع النشاط (يمكن اختيار أكثر من نشاط)', 'Type d’activité (plusieurs possibles)', 'Type of activity (several allowed)'], hint: { ar: ACTIVITY_AR, fr: ACTIVITY_FR } },
      { sec: ['صاحب المحل','Le propriétaire du local','Shop owner'], key: 'shopAddr', label: ['عنوان المحل', 'Adresse du local', 'Shop address'] },
      { sec: ['صاحب المحل','Le propriétaire du local','Shop owner'], key: 'reg', label: ['السجل التجاري أو بطاقة الحرفي (رقم)', 'Registre du commerce ou carte d’artisan (n°)', 'Trade register or craftsman card (no.)'], hint: { ar: ['السجل التجاري رقم: ', 'بطاقة الحرفي رقم: ', 'سجل الصناعات التقليدية والحرف رقم: ', 'بطاقة التاجر رقم: '], fr: ['Registre du commerce n° : ', 'Carte d’artisan n° : ', 'Carte de commerçant n° : '] } },
      { sec: ['صاحب المحل','Le propriétaire du local','Shop owner'], key: 'nif', label: ['رقم التعريف الجبائي (اختياري)', 'N° d’identification fiscale (facultatif)', 'Tax ID (optional)'] },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'position', label: ['منصب العامل', 'Poste du salarié', 'Employee’s job'], hint: { ar: ['بائع', 'بائعة', 'بائع مساعد', 'أمين صندوق', 'عامل مخزن', 'مسؤول مخزن', 'حمّال', 'سائق', 'سائق توصيل', 'سائق شاحنة', 'عون نظافة', 'عامل في الورشة', 'عامل مؤهل', 'عامل بسيط', 'مساعد حرفي', 'متربص', 'نجار', 'حداد', 'لحّام', 'خياط', 'خياطة', 'ميكانيكي', 'كهربائي', 'سباك', 'بنّاء', 'مبلّط', 'دهّان', 'طباخ', 'نادل', 'عامل مطبخ', 'حلاق', 'خبّاز', 'حلواني', 'جزّار', 'مسير', 'محاسب', 'سكرتير(ة)', 'مراقب', 'مشرف على العمال', 'عامل بالتوصيل'], fr: ['vendeur', 'vendeuse', 'aide-vendeur', 'caissier', 'magasinier', 'responsable de magasin', 'manutentionnaire', 'chauffeur', 'livreur', 'chauffeur de camion', 'agent d’entretien', 'ouvrier d’atelier', 'ouvrier qualifié', 'ouvrier', 'aide-artisan', 'stagiaire', 'menuisier', 'forgeron', 'soudeur', 'tailleur', 'couturière', 'mécanicien', 'électricien', 'plombier', 'maçon', 'carreleur', 'peintre', 'cuisinier', 'serveur', 'aide-cuisinier', 'coiffeur', 'boulanger', 'pâtissier', 'boucher', 'gérant', 'comptable', 'secrétaire', 'contrôleur', 'chef d’équipe', 'livreur à domicile'] } },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'contract', label: ['نوع العمل (اختياري)', 'Nature du travail (facultatif)', 'Work type (optional)'], hint: { ar: ['دائم', 'بدوام كامل', 'بدوام جزئي', 'موسمي', 'مؤقت', 'بالأجر اليومي', 'بالأسبوع', 'متربص'], fr: ['permanent', 'temps plein', 'temps partiel', 'saisonnier', 'temporaire', 'journalier', 'à la semaine', 'stagiaire'] } },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'startDate', label: ['تاريخ بداية العمل', 'Date de début', 'Start date'], kind: 'date' },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'endDate', label: ['تاريخ نهايته (اتركه فارغاً إن كان مستمراً)', 'Date de fin (vide s’il travaille encore)', 'End date (empty if still working)'], kind: 'date' },
      { sec: ['بيانات العمل (العامل)','Travail du salarié','Employee’s work'], key: 'social', label: ['التصريح بالضمان الاجتماعي (اختياري)', 'Déclaration à la sécurité sociale (facultatif)', 'Social security declaration (optional)'], hint: { ar: ['مصرَّح به لدى الصندوق الوطني للتأمينات الاجتماعية (CNAS)', 'مصرَّح به لدى صندوق غير الأجراء (CASNOS)'], fr: ['déclaré(e) à la CNAS', 'déclaré(e) à la CASNOS'] } },
      { key: 'note', label: ['عبارات إضافية (اختياري، يمكن اختيار أكثر من عبارة)', 'Phrases supplémentaires (facultatif, plusieurs possibles)', 'Extra sentences (optional, several allowed)'], kind: 'area', rows: 3, hint: { ar: ['وقد كان حسن السيرة والسلوك طيلة فترة عمله.', 'وأدى مهامه بكل كفاءة وأمانة.', 'وكان ملتزماً بمواعيد العمل وبالنظام داخل المحل.', 'ولم يصدر منه ما يخل بواجباته أو يسيء إلى سمعة المحل.', 'ويتقاضى أجره مني مباشرة.', 'ولا توجد بيننا أي مستحقات أو نزاعات.', 'ويعمل لدي بدوام كامل.', 'ويعمل لدي بدوام جزئي.', 'وهو يعمل لدي بصفة مستمرة.', 'وأوصي به لأي جهة ترغب في تشغيله.', 'وأنا مستعد لتقديم أي توضيح إضافي عند الحاجة.', 'وقد ترك العمل بمحض إرادته.', 'وانتهت علاقة العمل بيننا باتفاق الطرفين.'], fr: ['Il/elle a fait preuve d’une bonne conduite pendant toute la durée de son travail.', 'Il/elle a accompli ses tâches avec compétence et honnêteté.', 'Il/elle a respecté les horaires et le règlement du local.', 'Rien ne lui est reproché dans l’exercice de ses fonctions.', 'Il/elle est rémunéré(e) directement par moi.', 'Il n’existe entre nous aucun litige ni aucune créance.', 'Il/elle travaille chez moi à temps plein.', 'Il/elle travaille chez moi à temps partiel.', 'Il/elle travaille chez moi de façon continue.', 'Je le/la recommande à tout employeur intéressé.', 'Je reste disponible pour tout renseignement complémentaire.', 'Il/elle a quitté son poste de son plein gré.', 'Notre relation de travail a pris fin d’un commun accord.'] } },
    ],
    header: false, legal: false,
    sign: [{ who: 'b', role: c => c.v.ownerRole?.trim() || (c.dl === 'ar' ? 'صاحب المحل' : 'Le propriétaire') }],
    closing: { ar: '', fr: '' },
    build: c => {
      const end = c.v.endDate ? c.d('endDate') : '', pos = c.s('position'), con = c.m('contract'), role = c.m('ownerRole', true), shop = c.m('shop', true), addr = c.m('shopAddr', true), reg = c.m('reg', true), nif = c.m('nif', true), soc = c.m('social'), note = c.m('note');
      const regTxt = [reg, nif ? (c.dl === 'fr' ? `NIF : ${nif}` : `رقم التعريف الجبائي: ${nif}`) : ''].filter(Boolean).join(c.dl === 'fr' ? ', ' : '، ');
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :'], 'b'),
        { t: 'p', html: `${c.person('b').replace(/\.$/, '')}, en qualité de ${role || 'propriétaire'}${shop ? ` (${shop})` : ''}${addr ? `, situé à ${addr}` : ''}${regTxt ? ` (${regTxt})` : ''}, atteste que :` }, { t: 'p', html: c.person('a') },
        { t: 'text', plain: `L’intéressé${c.fa ? 'e' : ''} travaille chez moi en qualité de ${pos}${con ? ` (${con})` : ''} depuis le ${c.d('startDate')}${end ? ` jusqu’au ${end}` : ' et y travaille toujours à ce jour'}${soc ? `, ${soc}` : ''}.${note ? `\n${note}` : ''}\nLa présente attestation est délivrée à l’intéressé${c.fa ? 'e' : ''}, sur sa demande, pour servir et valoir ce que de droit.` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', ''], 'b'),
        { t: 'p', html: `${c.person('b').replace(/\.$/, '')}، بصفتي ${role || 'صاحب محل'}${shop ? ` (${shop})` : ''}${addr ? ` الكائن بـ ${addr}` : ''}${regTxt ? ` (${regTxt})` : ''}، أشهد بأن:` }, { t: 'p', html: c.person('a') },
        { t: 'text', plain: `${gen(c, 'a', 'المعني', 'المعنية')} بالأمر ${gen(c, 'a', 'يعمل', 'تعمل')} لدي بصفة ${pos}${con ? ` (${con})` : ''} منذ ${c.d('startDate')}${end ? ` إلى غاية ${end}` : ` ولا ${gen(c, 'a', 'يزال يعمل', 'تزال تعمل')} إلى يومنا هذا`}${soc ? `، و${gen(c, 'a', 'هو', 'هي')} ${soc}` : ''}.${note ? `\n${note}` : ''}\nسُلّمت هذه الشهادة ${gen(c, 'a', 'للمعني', 'للمعنية')} بالأمر بطلب ${gen(c, 'a', 'منه', 'منها')} لاستعمالها في حدود ما يسمح به القانون.` },
      ];
    },
  },

  doctorcert: {
    name: ['شهادة عمل (طبيب / دكتور)', 'Attestation de travail (médecin / docteur)', 'Work certificate (doctor / physician)'],
    note: ['يحررها الطبيب أو الدكتور (طبيب أسنان، طبيب عام أو مختص، صيدلي، بيطري…) لمن يعمل لديه في العيادة. الطرف الأول هو العامل، والموقِّع هو الطبيب.', 'Établie par le médecin ou le docteur (chirurgien-dentiste, généraliste ou spécialiste, pharmacien, vétérinaire…) pour la personne qui travaille à son cabinet. La première personne est le salarié, le signataire est le médecin.', 'Issued by the doctor (dentist, GP or specialist, pharmacist, vet…) for the person working in the practice. The first person is the employee, the signer is the doctor.'],
    title: { ar: 'شهادة عمل', fr: 'ATTESTATION DE TRAVAIL' },
    a: { card: ['العامل (صاحب الشهادة)', 'Le salarié', 'Employee'], groups: ['Name', 'Birth', 'Address'] },
    b: { card: ['الطبيب (الدكتور)', 'Le médecin (le docteur)', 'Doctor'], groups: ['Name'] },
    fields: [
      { sec: ['الطبيب / العيادة', 'Le médecin / le cabinet', 'Doctor / practice'], key: 'docRole', label: ['صفة الطبيب وتخصصه', 'Qualité et spécialité du médecin', 'Doctor’s title and speciality'], hint: { ar: ['طبيب جراح مختص في طب وجراحة الأسنان', 'طبيب جراح أسنان', 'طبيب عام', 'طبيب مختص في الطب الداخلي', 'طبيب مختص في طب الأطفال', 'طبيب مختص في أمراض النساء والتوليد', 'طبيب مختص في أمراض القلب والشرايين', 'طبيب مختص في جراحة العظام', 'طبيب مختص في طب العيون', 'طبيب مختص في الأنف والأذن والحنجرة', 'طبيب مختص في الأمراض الجلدية', 'طبيب مختص في الأشعة', 'طبيب مختص في الأعصاب', 'طبيب مختص في الأمراض الصدرية', 'طبيب مختص في الطب النفسي', 'طبيب مختص في التخدير والإنعاش', 'طبيب مختص في المسالك البولية', 'طبيب بيطري', 'صيدلي', 'بيولوجي (مخبر التحاليل الطبية)'], fr: ['chirurgien-dentiste', 'chirurgien-dentiste spécialiste en orthodontie', 'médecin généraliste', 'médecin spécialiste en médecine interne', 'médecin spécialiste en pédiatrie', 'médecin spécialiste en gynécologie-obstétrique', 'médecin spécialiste en cardiologie', 'médecin spécialiste en orthopédie', 'médecin spécialiste en ophtalmologie', 'médecin spécialiste en ORL', 'médecin spécialiste en dermatologie', 'médecin spécialiste en radiologie', 'médecin spécialiste en neurologie', 'médecin spécialiste en pneumologie', 'médecin spécialiste en psychiatrie', 'médecin spécialiste en anesthésie-réanimation', 'médecin spécialiste en urologie', 'médecin vétérinaire', 'pharmacien', 'biologiste'] } },
      { sec: ['الطبيب / العيادة', 'Le médecin / le cabinet', 'Doctor / practice'], key: 'proAddr', label: ['العنوان المهني (العيادة)', 'Adresse professionnelle (cabinet)', 'Professional address (practice)'] },
      { sec: ['الطبيب / العيادة', 'Le médecin / le cabinet', 'Doctor / practice'], key: 'reg', label: ['رقم التسجيل المهني (اختياري)', 'Numéro d’inscription professionnelle (facultatif)', 'Professional registration (optional)'], hint: { ar: ['مسجل لدى المجلس الجهوي لأخلاقيات الطب رقم: ', 'مسجل بالمجلس الوطني لأخلاقيات الطب رقم: ', 'مسجل بالمجلس الجهوي لأخلاقيات طب الأسنان رقم: ', 'مسجل لدى عمادة الصيادلة رقم: ', 'رخصة فتح العيادة رقم: '], fr: ['inscrit au Conseil régional de l’Ordre des médecins sous le n° : ', 'inscrit à l’Ordre national des médecins sous le n° : ', 'inscrit à l’Ordre des chirurgiens-dentistes sous le n° : ', 'inscrit à l’Ordre des pharmaciens sous le n° : ', 'autorisation d’ouverture du cabinet n° : '] } },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'position', label: ['منصب العامل', 'Poste du salarié', 'Employee’s job'], hint: { ar: ['مساعد طبيب أسنان', 'مساعدة طبيب أسنان', 'مساعد(ة) طبيب أسنان', 'ممرض', 'ممرضة', 'ممرض(ة) مؤهل(ة)', 'مساعد طبيب', 'مساعدة طبيب', 'سكرتير طبي', 'سكرتيرة طبية', 'موظف استقبال', 'موظفة استقبال', 'عون تعقيم', 'عونة تعقيم', 'تقني مخبر', 'تقنية مخبر', 'تقني أشعة', 'تقنية أشعة', 'تقني أسنان (مخبر أسنان)', 'عون نظافة', 'عاملة نظافة', 'قابلة', 'محاسب', 'محاسبة', 'سائق', 'عون أمن'], fr: ['assistant dentaire', 'assistante dentaire', 'infirmier', 'infirmière', 'infirmier(ère) diplômé(e)', 'aide-soignant(e)', 'secrétaire médicale', 'agent d’accueil', 'agent de stérilisation', 'technicien(ne) de laboratoire', 'technicien(ne) en radiologie', 'prothésiste dentaire', 'agent d’entretien', 'sage-femme', 'comptable', 'chauffeur', 'agent de sécurité'] } },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'workplace', label: ['مكان العمل', 'Lieu de travail', 'Workplace'], hint: { ar: ['بعيادة طب وجراحة الأسنان', 'بعيادتي الخاصة', 'بالعيادة الطبية الخاصة بي', 'بعيادة طبية متعددة التخصصات', 'بمخبري للتحاليل الطبية', 'بمركز الأشعة الخاص بي', 'بصيدليتي', 'بالعيادة البيطرية الخاصة بي', 'بمكتبي الطبي'], fr: ['à mon cabinet de médecine et chirurgie dentaires', 'à mon cabinet dentaire', 'à mon cabinet médical', 'à mon cabinet privé', 'à ma clinique', 'à mon laboratoire d’analyses médicales', 'à mon centre de radiologie', 'à ma pharmacie', 'à ma clinique vétérinaire'] } },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'contract', label: ['نوع العمل (اختياري)', 'Nature du travail (facultatif)', 'Work type (optional)'], hint: { ar: ['دائم', 'بدوام كامل', 'بدوام جزئي', 'موسمي', 'مؤقت', 'بعقد محدد المدة', 'بعقد غير محدد المدة', 'متربص', 'في إطار عقد ما قبل التشغيل', 'في إطار جهاز المساعدة على الإدماج المهني'], fr: ['permanent', 'temps plein', 'temps partiel', 'saisonnier', 'temporaire', 'CDD', 'CDI', 'stagiaire', 'contrat de pré-emploi', 'dispositif d’aide à l’insertion professionnelle'] } },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'startDate', label: ['تاريخ بداية العمل', 'Date de début', 'Start date'], kind: 'date' },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'endDate', label: ['تاريخ نهايته (اتركه فارغاً إن كان مستمراً)', 'Date de fin (vide s’il travaille encore)', 'End date (empty if still working)'], kind: 'date' },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'duties', label: ['المهام (اختر عدة مهام أو اكتبها، واتركها فارغة لحذف الفقرة)', 'Missions (plusieurs possibles ; vide = paragraphe omis)', 'Duties (several allowed; empty = paragraph omitted)'], kind: 'area', rows: 3, hint: { ar: ['مساعدة الطبيب أثناء الفحوصات والعلاجات', 'تحضير الأدوات والمعدات الطبية', 'تعقيم الأدوات والمحافظة على نظافة قاعة العلاج', 'استقبال المرضى وتوجيههم', 'تنظيم المواعيد والرد على المكالمات الهاتفية', 'مسك ملفات المرضى وأرشفتها', 'تسيير الصندوق وتحرير الفواتير', 'المساهمة في تنظيم العمل داخل العيادة', 'إعطاء الحقن والأدوية حسب وصفات الطبيب', 'قياس الضغط والحرارة والوزن وتسجيل النتائج', 'أخذ العينات وتحضيرها للتحليل', 'تحضير المواد الخاصة بالحشوات والتقويم', 'تحضير المريض للعلاج وتهيئة قاعة العلاج', 'تنظيف وتطهير قاعات العلاج والمعدات', 'متابعة المخزون وطلب المستلزمات الطبية', 'إنجاز الأجهزة التعويضية السنية'], fr: ['assister le médecin lors des consultations et des soins', 'préparer les instruments et le matériel médical', 'stériliser les instruments et maintenir la propreté de la salle de soins', 'accueillir et orienter les patients', 'gérer les rendez-vous et répondre aux appels téléphoniques', 'tenir et classer les dossiers des patients', 'tenir la caisse et établir les factures', 'contribuer à l’organisation du travail au sein du cabinet', 'administrer les injections et les médicaments selon les prescriptions du médecin', 'prendre la tension, la température et le poids et noter les résultats', 'effectuer et préparer les prélèvements pour analyse', 'préparer les produits nécessaires aux obturations et à l’orthodontie', 'installer le patient et préparer la salle de soins', 'nettoyer et désinfecter les salles de soins et le matériel', 'suivre le stock et commander les fournitures médicales', 'réaliser des prothèses dentaires'] } },
      { sec: ['بيانات العمل (العامل)', 'Travail du salarié', 'Employee’s work'], key: 'social', label: ['التصريح بالضمان الاجتماعي (اختياري)', 'Déclaration à la sécurité sociale (facultatif)', 'Social security declaration (optional)'], hint: { ar: ['مصرَّح به لدى الصندوق الوطني للتأمينات الاجتماعية (CNAS)', 'مصرَّحة بها لدى الصندوق الوطني للتأمينات الاجتماعية (CNAS)'], fr: ['déclaré(e) à la CNAS'] } },
      { key: 'note', label: ['عبارات إضافية (اختياري، يمكن اختيار أكثر من عبارة)', 'Phrases supplémentaires (facultatif, plusieurs possibles)', 'Extra sentences (optional, several allowed)'], kind: 'area', rows: 3, hint: { ar: ['وقد كان حسن السيرة والسلوك طيلة فترة عمله.', 'وأدى مهامه بكل كفاءة وأمانة.', 'وهو ملتزم بمواعيد العمل وبقواعد النظافة والتعقيم.', 'ويحافظ على السر المهني.', 'ويتقاضى أجره مني مباشرة.', 'ولا توجد بيننا أي مستحقات أو نزاعات.', 'ويعمل لدي بدوام كامل.', 'ويعمل لدي بدوام جزئي.', 'وأوصي به لأي جهة ترغب في تشغيله.', 'وأنا مستعد لتقديم أي توضيح إضافي عند الحاجة.', 'وقد ترك العمل بمحض إرادته.', 'وانتهت علاقة العمل بيننا باتفاق الطرفين.'], fr: ['Il/elle a fait preuve d’une bonne conduite pendant toute la durée de son travail.', 'Il/elle a accompli ses tâches avec compétence et honnêteté.', 'Il/elle respecte les horaires de travail ainsi que les règles d’hygiène et de stérilisation.', 'Il/elle respecte le secret professionnel.', 'Il/elle est rémunéré(e) directement par mes soins.', 'Aucun différend ni créance n’existe entre nous.', 'Il/elle travaille à temps plein.', 'Il/elle travaille à temps partiel.', 'Je le/la recommande à toute entité désireuse de l’employer.', 'Je reste à votre disposition pour tout renseignement complémentaire.', 'Il/elle a quitté son poste de son plein gré.', 'La relation de travail a pris fin d’un commun accord.'] } },
    ],
    header: false, legal: false,
    sign: [{ who: 'b', role: c => (c.dl === 'ar' ? ['الطبيب', 'الطبيبة'] : ['Le docteur', 'La doctoresse'])[c.fb ? 1 : 0] }],
    closing: { ar: '', fr: '' },
    build: c => {
      // Every value is in its field mark (c.m), so the B / U / size bar of each field in «Document details» works.
      const end = c.v.endDate ? c.d('endDate') : '', pos = c.s('position'), con = c.m('contract'), role = c.m('docRole', true), addr = c.m('proAddr', true), reg = c.m('reg', true), place = c.m('workplace'), soc = c.m('social'), note = c.m('note');
      const duties = (c.v.duties ?? '').split(/\n/).map(x => x.trim()).filter(Boolean).map(x => MK('duties', x)).join(c.dl === 'fr' ? ', ' : '، ');
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Docteur :', 'Je soussignée, Docteur :'], 'b'),
        { t: 'p', html: `${c.person('b').replace(/\.$/, '')}${role ? `, ${role}` : ''}${addr ? `, adresse professionnelle : ${addr}` : ''}${reg ? ` (${reg})` : ''}, atteste que :` }, { t: 'p', html: c.person('a') },
        { t: 'text', plain: `L’intéressé${c.fa ? 'e' : ''} travaille pour moi en qualité de ${pos}${place ? ` ${place}` : ''}${con ? ` (${con})` : ''} depuis le ${c.d('startDate')}${end ? ` jusqu’au ${end}` : ' et y travaille toujours à ce jour'}${soc ? `, ${soc}` : ''}.${duties ? `\nSes missions consistent à : ${duties}.` : ''}${note ? `\n${note}` : ''}\nLa présente attestation est délivrée à l’intéressé${c.fa ? 'e' : ''}, sur sa demande, pour servir et valoir ce que de droit.` },
      ] : [
        lead(c, ['أنا الممضي أسفله، الدكتور:', 'أنا الممضية أسفله، الدكتورة:'], ['', ''], 'b'),
        { t: 'p', html: `${c.person('b').replace(/\.$/, '')}${role ? `، ${role}` : ''}${addr ? `، العنوان المهني: ${addr}` : ''}${reg ? ` (${reg})` : ''}، أشهد بموجب هذه الوثيقة أن:` }, { t: 'p', html: c.person('a') },
        { t: 'text', plain: `${gen(c, 'a', 'يعمل', 'تعمل')} لدي بصفة ${pos}${place ? ` ${place}` : ''}${con ? ` (${con})` : ''}، وذلك ابتداءً من تاريخ ${c.d('startDate')}${end ? ` إلى غاية ${end}` : ' إلى غاية يومنا هذا'}${soc ? `، و${gen(c, 'a', 'هو', 'هي')} ${soc}` : ''}.${duties ? `\nوتتمثل ${gen(c, 'a', 'مهامه', 'مهامها')} في ${duties}.` : ''}${note ? `\n${note}` : ''}\nسُلّمت ${gen(c, 'a', 'له', 'لها')} هذه الشهادة بناءً على طلب${gen(c, 'a', 'ه', 'ها')}، لاستعمالها فيما يسمح به القانون.` },
      ];
    },
  },


  debt: {
    name: ['إقرار بدين', 'Reconnaissance de dette', 'Acknowledgment of debt'],
    note: ['يحرره المدين ويقرّ فيه بمبلغ في ذمته لفائدة الدائن. اكتب المبلغ بالأرقام فيُكتب بالحروف تلقائياً.', 'Établie par le débiteur qui reconnaît devoir une somme au créancier. Écrivez le montant en chiffres, il s’écrit en lettres automatiquement.', 'Written by the debtor who acknowledges owing a sum to the creditor. Type the amount in figures; the words are written for you.'],
    title: { ar: 'إقرار بدين', fr: 'RECONNAISSANCE DE DETTE' },
    a: { card: ['المدين (المقِرّ)', 'Le débiteur', 'Debtor'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['الدائن', 'Le créancier', 'Creditor'], groups: ['Name', 'Address'] },
    fields: [
      { key: 'amount', label: ['المبلغ بالأرقام (دج)', 'Montant en chiffres (DA)', 'Amount in figures (DZD)'], kind: 'amount' },
      { key: 'amountWords', label: ['المبلغ بالحروف', 'Montant en lettres', 'Amount in words'] },
      { key: 'reason', label: ['سبب الدين', 'Origine de la dette', 'Reason'], hint: { ar: ['قرض نقدي', 'ثمن بضاعة', 'ثمن سيارة', 'ثمن دراجة نارية', 'بدل إيجار متأخر', 'أتعاب خدمة', 'تسبيق على عمل لم يُنجز', 'مبلغ استلفته منه', 'نفقات علاج'], fr: ['prêt d’argent', 'prix de marchandises', 'prix d’un véhicule', 'prix d’une motocyclette', 'loyers impayés', 'honoraires d’un service', 'avance sur un travail non réalisé', 'somme empruntée', 'frais de soins'] } },
      { key: 'repay', label: ['طريقة وأجل التسديد', 'Modalités et délai de remboursement', 'Repayment terms'], hint: { ar: ['دفعة واحدة في أجل أقصاه ....', 'على أقساط شهرية قدرها .... دج', 'على أقساط كل ثلاثة أشهر', 'عند أول طلب من الدائن', 'قبل نهاية الشهر الجاري', 'قبل نهاية السنة'], fr: ['en une seule fois au plus tard le ....', 'par mensualités de .... DA', 'par trimestrialités', 'à la première demande du créancier', 'avant la fin du mois en cours', 'avant la fin de l’année'] } },
    ],
    header: false, legal: false,
    sign: [role('a', ['المقِرّ (المدين)', 'المقِرّة (المدينة)'], ['Le débiteur', 'La débitrice']), role('b', ['الدائن', 'الدائنة'], ['Le créancier', 'La créancière'])],
    closing: { ar: 'حُرر هذا الإقرار بكامل الإرادة والأهلية القانونية، ليكون حجة عليّ عند الاقتضاء.', fr: 'La présente reconnaissance est établie librement pour servir et valoir ce que de droit.' },
    build: c => {
      const [fig, words] = c.amount('amount', 'amountWords');
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `Reconnais devoir à ${gen(c, 'b', 'Monsieur', 'Madame')} ${c.s('bName')} la somme de ${fig} DA (${words}), au titre de : ${c.s('reason')}.\nJe m’engage à la rembourser ${c.m('repay') || 'à la première demande du créancier'}.` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `أقر وأعترف بأنني ${gen(c, 'a', 'مدين', 'مدينة')} ${gen(c, 'b', 'للسيد', 'للسيدة')}: ${c.s('bName')} بمبلغ قدره: ${fig} دج (${words})، وذلك بسبب: ${c.s('reason')}.\nوألتزم بتسديده ${c.m('repay') || 'عند أول طلب من الدائن'}.` },
      ];
    },
  },

  clearance: {
    name: ['إبراء ذمة (مخالصة)', 'Quitus (décharge)', 'Discharge of debt'],
    note: ['يحرره الدائن بعد استلام حقه ليبرئ ذمة المدين. اكتب المبلغ بالأرقام (اختياري).', 'Établi par le créancier après paiement pour décharger le débiteur. Le montant en chiffres est facultatif.', 'Written by the creditor after being paid, to discharge the debtor. The amount in figures is optional.'],
    title: { ar: 'إبراء ذمة', fr: 'QUITUS' },
    a: { card: ['الدائن (المُبرِئ)', 'Le créancier', 'Creditor'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['المدين (المُبرَأ)', 'Le débiteur', 'Debtor'], groups: ['Name'] },
    fields: [
      { key: 'amount', label: ['المبلغ بالأرقام (دج) (اختياري)', 'Montant en chiffres (DA) (facultatif)', 'Amount in figures (DZD) (optional)'], kind: 'amount' },
      { key: 'amountWords', label: ['المبلغ بالحروف', 'Montant en lettres', 'Amount in words'] },
      { key: 'reason', label: ['سبب الدين', 'Origine de la dette', 'Reason'], hint: { ar: ['قرض نقدي', 'ثمن بضاعة', 'ثمن سيارة', 'بدل إيجار', 'أتعاب خدمة', 'مستحقات عمل', 'تعويض عن ضرر', 'كل ما كان بيننا من معاملات مالية'], fr: ['prêt d’argent', 'prix de marchandises', 'prix d’un véhicule', 'loyers', 'honoraires d’un service', 'salaires dus', 'indemnisation d’un préjudice', 'toutes les opérations financières entre nous'] } },
      { key: 'settle', label: ['كيفية استلام الحق', 'Comment j’ai été payé', 'How it was paid'], hint: { ar: ['نقداً', 'بشيك رقم ....', 'عن طريق تحويل بنكي', 'عن طريق تحويل بريدي', 'على أقساط وقد سُددت كلها', 'بعد تسوية ودية بيننا'], fr: ['en espèces', 'par chèque n° ....', 'par virement bancaire', 'par virement postal', 'par mensualités toutes réglées', 'après un règlement amiable entre nous'] } },
    ],
    header: false, legal: false,
    sign: [role('a', ['الدائن (المُبرِئ)', 'الدائنة (المُبرِئة)'], ['Le créancier', 'La créancière']), role('b', ['المدين (المُبرَأ)', 'المدينة (المُبرَأة)'], ['Le débiteur', 'La débitrice'])],
    closing: { ar: 'وقد حررت هذه المخالصة إثباتاً لذلك.', fr: 'La présente décharge est établie pour servir et valoir ce que de droit.' },
    build: c => {
      const has = !!c.v.amount?.trim(), [fig, words] = has ? c.amount('amount', 'amountWords') : ['', ''], how = c.m('settle');
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `Déclare avoir reçu de ${gen(c, 'b', 'Monsieur', 'Madame')} ${c.s('bName')} ${has ? `la somme de ${fig} DA (${words})` : 'la totalité de ce qui m’était dû'}${how ? ` ${how}` : ''}, au titre de : ${c.s('reason')}.\nEn conséquence, je le/la décharge entièrement et définitivement de toute dette envers moi, et je renonce à toute réclamation à ce sujet.` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `أصرح بأنني استلمت من ${gen(c, 'b', 'السيد', 'السيدة')}: ${c.s('bName')} ${has ? `مبلغ ${fig} دج (${words})` : 'كامل ما كان مستحقاً لي'}${how ? ` ${how}` : ''}، وذلك بسبب: ${c.s('reason')}.\nوعليه أبرئ ذمة ${gen(c, 'b', 'المذكور', 'المذكورة')} إبراءً تاماً ونهائياً من كل ما كان في ذمته${gen(c, 'b', '', 'ا')} تجاهي، ولا يحق لي مطالبته${gen(c, 'b', '', 'ا')} بأي حق في هذا الشأن.` },
      ];
    },
  },

  workcontract: {
    name: ['عقد عمل', 'Contrat de travail', 'Employment contract'],
    note: ['عقد عمل بسيط بين صاحب العمل والعامل. للأجر اكتب الرقم بالأرقام فيُكتب بالحروف تلقائياً.', 'Contrat de travail simple entre l’employeur et le salarié. Écrivez le salaire en chiffres, il s’écrit en lettres automatiquement.', 'A simple employment contract between employer and employee. Type the wage in figures; the words are written for you.'],
    title: { ar: 'عقد عمل', fr: 'CONTRAT DE TRAVAIL' },
    a: { card: ['صاحب العمل (الطرف الأول)', 'L’employeur', 'Employer'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['العامل (الطرف الثاني)', 'Le salarié', 'Employee'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'position', label: ['منصب العامل', 'Poste du salarié', 'Employee’s job'], hint: { ar: ['بائع', 'أمين صندوق', 'عامل مخزن', 'سائق', 'عون أمن', 'عون نظافة', 'عون إدارة', 'عامل في الورشة', 'مساعد حرفي', 'طباخ', 'نادل', 'محاسب', 'سكرتير(ة)'], fr: ['vendeur', 'caissier', 'magasinier', 'chauffeur', 'agent de sécurité', 'agent d’entretien', 'agent administratif', 'ouvrier d’atelier', 'aide-artisan', 'cuisinier', 'serveur', 'comptable', 'secrétaire'] } },
      { key: 'workPlace', label: ['مكان العمل', 'Lieu de travail', 'Workplace'], hint: { ar: ['المحل التجاري الكائن بـ ....', 'الورشة الكائنة بـ ....', 'مقر المؤسسة', 'المخزن'], fr: ['le local commercial situé à ....', 'l’atelier situé à ....', 'le siège de l’établissement', 'le dépôt'] } },
      { key: 'startDate', label: ['تاريخ بداية العمل', 'Date de début', 'Start date'], kind: 'date' },
      { key: 'duration', label: ['مدة العقد', 'Durée du contrat', 'Contract length'], hint: { ar: ['غير محددة', 'سنة واحدة قابلة للتجديد', 'ستة أشهر', 'ثلاثة أشهر (فترة تجريبية)', 'موسم واحد'], fr: ['indéterminée', 'un an renouvelable', 'six mois', 'trois mois (période d’essai)', 'une saison'] } },
      { key: 'hours', label: ['ساعات العمل', 'Horaires de travail', 'Working hours'], hint: { ar: ['ثمان (08) ساعات يومياً', 'من الثامنة صباحاً إلى الخامسة مساءً', 'أربعون (40) ساعة أسبوعياً', 'نصف يوم'], fr: ['huit (08) heures par jour', 'de 8h à 17h', 'quarante (40) heures par semaine', 'à mi-temps'] } },
      { key: 'wage', label: ['الأجر بالأرقام (دج)', 'Salaire en chiffres (DA)', 'Wage in figures (DZD)'], kind: 'amount' },
      { key: 'wageWords', label: ['الأجر بالحروف', 'Salaire en lettres', 'Wage in words'] },
      { key: 'payDay', label: ['موعد الدفع', 'Échéance', 'Pay day'], hint: { ar: ['شهرياً في آخر كل شهر', 'أسبوعياً', 'يومياً', 'قبل اليوم العاشر من كل شهر'], fr: ['mensuellement, à la fin de chaque mois', 'chaque semaine', 'chaque jour', 'avant le 10 de chaque mois'] } },
    ],
    header: false, legal: false, look: { size: 16, line: 1.5 },
    sign: [role('a', ['صاحب العمل', 'صاحبة العمل'], ['L’employeur', 'L’employeuse']), role('b', ['العامل', 'العاملة'], ['Le salarié', 'La salariée'])],
    closing: { ar: '', fr: '' },
    build: c => {
      const [fig, words] = c.amount('wage', 'wageWords'), pd = c.m('payDay');
      return c.dl === 'fr' ? [
        { t: 'p', html: '<b>Entre les soussignés :</b>' },
        { t: 'p', html: `<b>L’employeur :</b> ${c.person('a')}` }, { t: 'p', html: `<b>Le salarié :</b> ${c.person('b')}` },
        { t: 'p', html: '<b>Il a été convenu ce qui suit :</b>' },
        { t: 'text', plain: [
          `Article 1 : Le salarié est engagé en qualité de ${c.s('position')}, à ${c.s('workPlace')}, à compter du ${c.d('startDate')}.`,
          `Article 2 : Durée du contrat : ${c.s('duration')}.`,
          `Article 3 : Horaires de travail : ${c.s('hours')}, avec un jour de repos hebdomadaire.`,
          `Article 4 : Le salarié perçoit un salaire de ${fig} DA (${words}) ${pd || 'à la fin de chaque mois'}.`,
          'Article 5 : Le salarié s’engage à accomplir ses tâches avec honnêteté et à respecter le règlement du lieu de travail ; l’employeur s’engage à le déclarer à la sécurité sociale conformément à la loi.',
          'Article 6 : Chaque partie peut mettre fin au contrat moyennant un préavis, et tout ce qui n’y figure pas est régi par la législation algérienne en vigueur.',
        ].join('\n') },
      ] : [
        { t: 'p', html: '<b>بين الممضيين أسفله:</b>' },
        { t: 'p', html: `<b>الطرف الأول (صاحب العمل):</b> ${c.person('a')}` }, { t: 'p', html: `<b>الطرف الثاني (العامل):</b> ${c.person('b')}` },
        { t: 'p', html: '<b>تم الاتفاق على ما يلي:</b>' },
        { t: 'text', plain: [
          `المادة 1: يلتزم الطرف الثاني بالعمل لدى الطرف الأول بصفة ${c.s('position')} في ${c.s('workPlace')}، ابتداءً من ${c.d('startDate')}.`,
          `المادة 2: مدة هذا العقد: ${c.s('duration')}.`,
          `المادة 3: ساعات العمل: ${c.s('hours')}، مع يوم راحة أسبوعي.`,
          `المادة 4: يتقاضى الطرف الثاني أجراً قدره ${fig} دج (${words}) ${pd || 'شهرياً في آخر كل شهر'}.`,
          'المادة 5: يلتزم الطرف الثاني بأداء مهامه بأمانة واحترام نظام مكان العمل، ويلتزم الطرف الأول بالتصريح به لدى الضمان الاجتماعي وفق القانون.',
          'المادة 6: لكل طرف إنهاء العقد بإشعار مسبق للطرف الآخر، ويخضع ما لم يرد فيه للتشريع الجزائري الساري المفعول.',
        ].join('\n') },
      ];
    },
  },

  notice: {
    name: ['إعذار (إنذار رسمي)', 'Mise en demeure', 'Formal notice'],
    note: ['رسالة إعذار تُوجَّه إلى شخص أو جهة لإلزامه بحق في أجل محدد قبل اللجوء إلى القضاء. يُستحسن إرسالها برسالة موصى عليها مع إشعار بالاستلام.', 'Lettre de mise en demeure adressée à une personne pour l’obliger à respecter un droit dans un délai précis avant tout recours en justice. Envoyez-la de préférence en recommandé avec accusé de réception.', 'A formal notice requiring a person to meet an obligation within a set time before going to court. Best sent by registered mail with acknowledgment of receipt.'],
    title: { ar: 'إعذار', fr: 'MISE EN DEMEURE' },
    a: { card: ['المُعذِر (صاحب الحق)', 'L’expéditeur', 'Sender'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['المُعذَر (الموجَّه إليه)', 'Le destinataire', 'Recipient'], groups: ['Name', 'Address'] },
    fields: [
      { key: 'subject', label: ['موضوع الإعذار', 'Objet de la mise en demeure', 'Subject'], hint: { ar: ['تسديد المبلغ المستحق لي', 'إخلاء المحل أو المسكن', 'تسليم البضاعة المتفق عليها', 'إنجاز الأشغال المتفق عليها', 'إصلاح الضرر الذي لحقني', 'احترام الالتزامات الواردة في العقد', 'التوقف عن الإزعاج'], fr: ['le paiement de la somme qui m’est due', 'la libération des lieux', 'la livraison de la marchandise convenue', 'l’exécution des travaux convenus', 'la réparation du préjudice subi', 'le respect des engagements du contrat', 'l’arrêt des nuisances'] } },
      { key: 'facts', label: ['الوقائع (سطر لكل واقعة)', 'Faits (une ligne par fait)', 'Facts (one line each)'], kind: 'area', rows: 4 },
      { key: 'deadline', label: ['المهلة الممنوحة', 'Délai accordé', 'Deadline'], hint: { ar: ['ثمان وأربعين (48) ساعة', 'ثمانية (08) أيام', 'خمسة عشر (15) يوماً', 'ثلاثين (30) يوماً'], fr: ['quarante-huit (48) heures', 'huit (08) jours', 'quinze (15) jours', 'trente (30) jours'] } },
      { key: 'consequence', label: ['ما يترتب عند عدم الاستجابة', 'Suite en cas de défaut', 'If no response'], hint: { ar: ['سألجأ إلى القضاء لاسترداد حقوقي مع المطالبة بالتعويض', 'سأتخذ ضدكم الإجراءات القانونية اللازمة', 'سأقدم شكوى لدى الجهة المختصة'], fr: ['je saisirai la justice pour recouvrer mes droits avec dommages et intérêts', 'j’engagerai contre vous les procédures légales nécessaires', 'je déposerai plainte auprès de l’autorité compétente'] } },
    ],
    header: false, legal: false,
    sign: [role('a', ['المُعذِر', 'المُعذِرة'], ['L’expéditeur', 'L’expéditrice'])],
    closing: { ar: 'وتفضلوا بقبول فائق الاحترام.', fr: 'Veuillez agréer, Monsieur, l’expression de mes salutations distinguées.' },
    build: c => c.dl === 'fr' ? [
      lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
      { t: 'p', html: `<b>À :</b> ${c.person('b')}` }, { t: 'p', html: `<b>Objet :</b> Mise en demeure` },
      { t: 'text', plain: `Par la présente, je vous mets en demeure d’assurer : ${c.s('subject')}.\nLes faits sont les suivants :\n${c.m('facts') || c.s('facts')}\nJe vous accorde un délai de ${c.s('deadline')} à compter de la réception de cette lettre. Passé ce délai, ${c.s('consequence')}.` },
    ] : [
      lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
      { t: 'p', html: `<b>إلى:</b> ${c.person('b')}` }, { t: 'p', html: '<b>الموضوع:</b> إعذار' },
      { t: 'text', plain: `أعذركم بموجب هذه الرسالة من أجل: ${c.s('subject')}.\nوذلك للوقائع التالية:\n${c.m('facts') || c.s('facts')}\nوأمهلكم أجلاً قدره ${c.s('deadline')} من تاريخ استلام هذا الإعذار، وإلا ${c.s('consequence')}.` },
    ],
  },

  guarantee: {
    name: ['كفالة', 'Cautionnement', 'Guarantee'],
    note: ['يلتزم فيها الكفيل بالوفاء بالتزام شخص آخر إن تخلف عنه. المبلغ اختياري.', 'Par laquelle la caution s’engage à exécuter l’obligation d’une autre personne si elle est défaillante. Le montant est facultatif.', 'The guarantor undertakes to fulfil another person’s obligation if they fail. The amount is optional.'],
    title: { ar: 'كفالة', fr: 'CAUTIONNEMENT' },
    a: { card: ['الكفيل', 'La caution', 'Guarantor'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    b: { card: ['المكفول', 'Le cautionné', 'Person guaranteed'], groups: ['Name', 'Address'] },
    fields: [
      { key: 'to', label: ['المستفيد من الكفالة', 'Bénéficiaire de la caution', 'Beneficiary'], hint: { ar: ['السيد صاحب المحل', 'السيد المؤجِّر', 'السيد المدير', 'البنك', 'السيد ....'], fr: ['Monsieur le propriétaire du commerce', 'Monsieur le bailleur', 'Monsieur le Directeur', 'la banque', 'Monsieur ....'] } },
      { key: 'obligation', label: ['الالتزام المكفول', 'Obligation garantie', 'Guaranteed obligation'], hint: { ar: ['تسديد دين', 'تسديد بدل الإيجار', 'تسديد ثمن بضاعة', 'تنفيذ الأشغال المتفق عليها', 'الحضور أمام الجهة المختصة عند الاستدعاء', 'إرجاع العتاد أو الأمانة المسلَّمة له', 'حسن سلوكه وأمانته في العمل'], fr: ['le remboursement d’une dette', 'le paiement des loyers', 'le paiement du prix de marchandises', 'l’exécution des travaux convenus', 'sa comparution devant l’autorité compétente sur convocation', 'la restitution du matériel qui lui est confié', 'sa bonne conduite et son honnêteté au travail'] } },
      { key: 'amount', label: ['حدود الكفالة بالأرقام (دج) (اختياري)', 'Plafond en chiffres (DA) (facultatif)', 'Limit in figures (DZD) (optional)'], kind: 'amount' },
      { key: 'amountWords', label: ['المبلغ بالحروف', 'Montant en lettres', 'Amount in words'] },
      { key: 'duration', label: ['مدة الكفالة', 'Durée', 'Duration'], hint: { ar: ['إلى غاية انقضاء الالتزام', 'إلى غاية التسديد الكامل', 'لمدة سنة', 'لمدة ستة أشهر'], fr: ['jusqu’à l’extinction de l’obligation', 'jusqu’au paiement intégral', 'pour une durée d’un an', 'pour une durée de six mois'] } },
    ],
    header: false, legal: false,
    sign: [role('a', ['الكفيل', 'الكفيلة'], ['La caution', 'La caution']), role('b', ['المكفول', 'المكفولة'], ['Le cautionné', 'La cautionnée'])],
    closing: { ar: 'وقد حررت هذه الكفالة بكامل إرادتي ليُعمل بها عند الاقتضاء.', fr: 'Le présent cautionnement est établi librement pour servir et valoir ce que de droit.' },
    build: c => {
      const has = !!c.v.amount?.trim(), [fig, words] = has ? c.amount('amount', 'amountWords') : ['', ''];
      return c.dl === 'fr' ? [
        lead(c, ['', ''], ['Je soussigné, Monsieur :', 'Je soussignée, Madame :']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `Me porte caution de ${gen(c, 'b', 'Monsieur', 'Madame')} ${c.s('bName')}${c.v.to?.trim() ? ` envers ${c.s('to')}` : ''}, pour : ${c.s('obligation')}${has ? `, dans la limite de ${fig} DA (${words})` : ''}.\nJe m’engage à exécuter cette obligation en cas de défaillance du cautionné ; ma caution reste valable ${c.m('duration') || 'jusqu’à l’extinction de l’obligation'}.` },
      ] : [
        lead(c, ['أنا الممضي أسفله السيد:', 'أنا الممضية أسفله السيدة:'], ['', '']), { t: 'p', html: c.person('a') },
        { t: 'text', plain: `أتعهد بكفالة ${gen(c, 'b', 'السيد', 'السيدة')}: ${c.s('bName')}${c.v.to?.trim() ? ` لفائدة ${c.s('to')}` : ''}، في: ${c.s('obligation')}${has ? `، في حدود مبلغ ${fig} دج (${words})` : ''}.\nوألتزم بالوفاء بهذا الالتزام في حال تخلف المكفول عنه، وتبقى كفالتي سارية ${c.m('duration') || 'إلى غاية انقضاء الالتزام'}.` },
      ];
    },
  },

  nowork: {
    name: ['شهادة عدم العمل بالشهود', 'Attestation de non-emploi (témoins)', 'Non-employment certificate (witnesses)'],
    note: ['يشهد شاهدان بأن المعني لا يعمل. تُستعمل في ملفات المنح والضمان الاجتماعي وغيرها، ويُستحسن المصادقة على الإمضاءات لدى البلدية.', 'L’intéressé déclare sur l’honneur qu’il ne travaille pas, deux témoins le confirment. Utile pour les dossiers d’aide, de sécurité sociale, etc. ; faites légaliser les signatures à la commune.', 'The person declares on honour that he or she does not work and two witnesses confirm it. Sign before the municipality for legalisation.'],
    title: { ar: 'شهادة عدم العمل', fr: 'ATTESTATION DE NON-EMPLOI' },
    a: { card: ['صاحب الشهادة (المعني بالأمر)', 'Le bénéficiaire (l’intéressé)', 'Person concerned'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    c: { card: ['الشاهد الأول', 'Premier témoin', 'First witness'], groups: ['Name', 'Birth', 'Doc', 'Address'] },
    d: { card: ['الشاهد الثاني', 'Deuxième témoin', 'Second witness'], groups: ['Name', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'since', label: ['بدون عمل منذ (اختياري)', 'Sans emploi depuis (facultatif)', 'Without work since (optional)'], kind: 'date' },
      { key: 'usedFor', label: ['الغرض من الشهادة', 'Objet de l’attestation', 'Purpose'], hint: { ar: ['ملف منحة البطالة', 'ملف الضمان الاجتماعي', 'ملف الإعانة الاجتماعية', 'ملف طلب سكن', 'ملف التسجيل في وكالة التشغيل', 'ملف التقاعد'], fr: ['un dossier d’allocation chômage', 'un dossier de sécurité sociale', 'un dossier d’aide sociale', 'une demande de logement', 'une inscription à l’agence de l’emploi', 'un dossier de retraite'] } },
    ],
    header: false, legal: true, look: { size: 15, line: 1.4 },
    sign: [role('c', ['الشاهد الأول', 'الشاهدة الأولى'], ['Premier témoin', 'Premier témoin']), role('d', ['الشاهد الثاني', 'الشاهدة الثانية'], ['Deuxième témoin', 'Deuxième témoin']), role('a', ['المعني بالأمر', 'المعنية بالأمر'], ['L’intéressé', 'L’intéressée'])],
    closing: { ar: 'حُررت هذه الشهادة وسُلّمت للمعني بالأمر للإدلاء بها عند الحاجة، وهذا ما شهدنا به.', fr: 'La présente attestation est établie et remise à l’intéressé(e) pour servir et valoir ce que de droit.' },
    build: c => witnessBlocks(c, c.dl === 'fr'
      ? `${c.fa ? 'Elle' : 'Il'} n’exerce aucune activité professionnelle, ne perçoit aucun salaire ni revenu régulier et ne travaille pour aucun employeur public ou privé${c.v.since ? ` depuis le ${c.d('since')}` : ''}.\nLa présente attestation est établie pour être utilisée dans le cadre de : ${c.s('usedFor')}.`
      : `${gen(c, 'a', 'لا يمارس', 'لا تمارس')} أي نشاط مهني، ولا ${gen(c, 'a', 'يتقاضى', 'تتقاضى')} أي أجر أو دخل قار، ولا ${gen(c, 'a', 'يشتغل', 'تشتغل')} لدى أي مؤسسة عمومية أو خاصة${c.v.since ? `، وذلك منذ ${c.d('since')}` : ''}.\nوقد حررنا هذه الشهادة لاستعمالها في: ${c.s('usedFor')}.`),
  },

  daywork: {
    name: ['شهادة عامل يومي بالشهود', 'Attestation de journalier (témoins)', 'Daily-worker certificate (witnesses)'],
    note: ['يشهد شاهدان بأن المعني يعمل بصفة يومية غير دائمة. يُستحسن المصادقة على الإمضاءات لدى البلدية.', 'L’intéressé déclare sur l’honneur qu’il travaille à la journée, de façon non permanente, deux témoins le confirment. Faites légaliser les signatures à la commune.', 'The person declares on honour that he or she works as a daily worker and two witnesses confirm it. Sign before the municipality for legalisation.'],
    title: { ar: 'شهادة عامل يومي', fr: 'ATTESTATION DE TRAVAILLEUR JOURNALIER' },
    a: { card: ['صاحب الشهادة (العامل)', 'Le bénéficiaire (le travailleur)', 'Person concerned (worker)'], groups: ['Name', 'Parents', 'Birth', 'Doc', 'Address'] },
    c: { card: ['الشاهد الأول', 'Premier témoin', 'First witness'], groups: ['Name', 'Birth', 'Doc', 'Address'] },
    d: { card: ['الشاهد الثاني', 'Deuxième témoin', 'Second witness'], groups: ['Name', 'Birth', 'Doc', 'Address'] },
    fields: [
      { key: 'trade', label: ['مجال العمل', 'Domaine d’activité', 'Field of work'], hint: { ar: ['البناء', 'الفلاحة', 'الطلاء', 'النجارة', 'الحدادة', 'الحراسة', 'التنظيف', 'نقل السلع', 'الأشغال العمومية'], fr: ['le bâtiment', 'l’agriculture', 'la peinture', 'la menuiserie', 'la ferronnerie', 'le gardiennage', 'le nettoyage', 'le transport de marchandises', 'les travaux publics'] } },
      { key: 'startDate', label: ['يعمل بهذه الصفة منذ (اختياري)', 'Travaille ainsi depuis (facultatif)', 'Working like this since (optional)'], kind: 'date' },
      { key: 'wage', label: ['الأجر اليومي التقريبي بالأرقام (دج) (اختياري)', 'Salaire journalier approximatif en chiffres (DA) (facultatif)', 'Approximate daily wage in figures (DZD) (optional)'], kind: 'amount' },
      { key: 'usedFor', label: ['الغرض من الشهادة', 'Objet de l’attestation', 'Purpose'], hint: { ar: ['ملف الضمان الاجتماعي', 'ملف الإعانة الاجتماعية', 'ملف طلب سكن', 'ملف قرض', 'ملف منحة', 'ملف التقاعد'], fr: ['un dossier de sécurité sociale', 'un dossier d’aide sociale', 'une demande de logement', 'un dossier de crédit', 'un dossier d’allocation', 'un dossier de retraite'] } },
    ],
    header: false, legal: true, look: { size: 15, line: 1.4 },
    sign: [role('c', ['الشاهد الأول', 'الشاهدة الأولى'], ['Premier témoin', 'Premier témoin']), role('d', ['الشاهد الثاني', 'الشاهدة الثانية'], ['Deuxième témoin', 'Deuxième témoin']), role('a', ['المعني بالأمر', 'المعنية بالأمر'], ['L’intéressé', 'L’intéressée'])],
    closing: { ar: 'حُررت هذه الشهادة وسُلّمت للمعني بالأمر للإدلاء بها عند الحاجة، وهذا ما شهدنا به.', fr: 'La présente attestation est établie et remise à l’intéressé(e) pour servir et valoir ce que de droit.' },
    build: c => {
      const wageN = groupDigits(c.v.wage ?? ''), wage = wageN ? MK('wage', wageN) : '', has = !!c.v.startDate;
      return witnessBlocks(c, c.dl === 'fr'
        ? `${c.fa ? 'Elle' : 'Il'} travaille à la journée, à titre occasionnel, en tant que ${c.fa ? 'journalière' : 'journalier'} dans le domaine de : ${c.s('trade')}, chez différents employeurs et sans contrat de travail permanent${has ? `, depuis le ${c.d('startDate')}` : ''}${wage ? `, pour une rémunération journalière approximative de ${wage} DA` : ''}.\nLa présente attestation est établie pour être utilisée dans le cadre de : ${c.s('usedFor')}.`
        : `${gen(c, 'a', 'يعمل', 'تعمل')} ${gen(c, 'a', 'عاملاً يومياً', 'عاملة يومية')} في مجال: ${c.s('trade')}، بصفة غير دائمة ولدى أصحاب عمل مختلفين، ولا ${gen(c, 'a', 'يتوفر', 'تتوفر')} على عقد عمل دائم${has ? `، وذلك منذ ${c.d('startDate')}` : ''}${wage ? `، بأجر يومي تقريبي قدره ${wage} دج` : ''}.\nوقد حررنا هذه الشهادة لاستعمالها في: ${c.s('usedFor')}.`);
    },
  },
};

const WORDS = {
  ar: { state: 'الجمهورية الجزائرية الديمقراطية الشعبية', at: (c: string, d: string) => `حرر ب${c} يوم ${d}`, legal: 'مصادقة الـبـلديــة على الإمضاء', mark: '( الإمضاء )', stamp: '( الختم + الإمضاء )' },
  fr: { state: 'République Algérienne Démocratique et Populaire', at: (c: string, d: string) => `Fait à ${c}, le ${d}`, legal: 'Légalisation de la signature par la commune', mark: '(signature)', stamp: '(cachet + signature)' },
};
export const adminLang = (k: Record<string, string> | undefined): AL => (k?.lang === 'fr' ? 'fr' : 'ar');
export const adminType = (k: Record<string, string>): AType => (ATYPES.includes(k.type as AType) ? (k.type as AType) : 'proxy');
export const adminLook = (k: Record<string, string>) => ADMIN[adminType(k)].look ?? ADMIN_DEFAULTS;
export const adminHeaderOn = (k: Record<string, string>) => (k.header === '1' ? true : k.header === '0' ? false : ADMIN[adminType(k)].header);
export const adminLegalOn = (k: Record<string, string>) => (k.legal === '1' ? true : k.legal === '0' ? false : ADMIN[adminType(k)].legal);
const DOTS = '....................';
const NODATE = '..../../....';
const or = (v: string | undefined, d = DOTS) => v?.trim() || d;
export const defaultDocType = (l: string) => NAT[l === 'fr' ? 'fr' : 'ar'];
export const adminHints = (cv: CV, key: string, l: string): string[] => ADMIN[adminType(cv.admin)].fields.find(f => f.key === key)?.hint?.[l === 'fr' ? 'fr' : 'ar'] ?? [];

/** First party falls back to the same document's declaration / request / CV when written in the right script. */
export function adminValues(cv: CV) {
  const k = cv.admin, p = cv.personal, h = cv.honor, t = cv.talab, dl = adminLang(k);
  const fits = (x: string | undefined) => (x && (dl === 'ar') === isArabic(x) ? x : '');
  return {
    ...k,
    aName: k.aName || fits(h.name) || fits(t.name) || fits(fullName(cv)),
    aBirthDate: k.aBirthDate || h.birthDate || t.birthDate || p.birthDate || '',
    aBirthPlace: k.aBirthPlace || fits(h.birthPlace) || fits(t.birthPlace) || fits(p.birthPlace),
    aAddress: k.aAddress || fits(t.address) || fits(p.address),
    aFemale: k.aGender ? k.aGender === 'f' : isFemale(cv, h.gender, t.gender),
    bFemale: k.bGender === 'f',
    cFemale: k.cGender === 'f',
    dFemale: k.dGender === 'f',
  } as unknown as Record<string, string> & { aFemale: boolean; bFemale: boolean; cFemale: boolean; dFemale: boolean };
}

const esc = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const clamp = (n: number, min: number, max: number, def: number) => (Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : def);

/** Context handed to a type's `build`: plain values (dots when empty), dates, amounts and the identity paragraphs. */
function context(cv: CV): Ctx {
  const v = adminValues(cv), dl = adminLang(cv.admin), k = cv.admin;
  const date = (iso: string | undefined) => or(fmtDate(iso, dl as DLang), NODATE);
  const person = (side: Side) => {
    const groups = ADMIN[adminType(k)][side]?.groups ?? [], f = ({ a: v.aFemale, b: v.bFemale, c: v.cFemale, d: v.dFemale })[side], g = (key: string) => v[side + key];
    const b = (x: string) => MK(side + 'Name', esc(x)), val = (key: string) => MK(side + key, esc(or(g(key)))), dt = (key: string) => MK(side + key, `<span dir="ltr">${esc(date(g(key)))}</span>`);
    const docType = or(g('DocType') ?? NAT[dl]);
    const out: string[] = [];
    if (dl === 'fr') {
      out.push(b(or(g('Name'))) + (groups.includes('Parents') ? `, ${f ? 'fille' : 'fils'} de ${val('Father')} et de ${val('Mother')}` : ''));
      if (groups.includes('Birth')) out.push(`${f ? 'née' : 'né'} le ${dt('BirthDate')} à ${val('BirthPlace')}`);
      if (groups.includes('Doc')) out.push(`titulaire de la pièce d’identité : ${MK(side + 'DocType', esc(docType))} n° ${MK(side + 'DocNo', `<span dir="ltr">${esc(or(g('DocNo')))}</span>`)}, délivrée le ${dt('DocDate')} à ${val('DocPlace')}`);
      if (groups.includes('Address')) out.push(`demeurant à ${val('Address')}`);
    } else {
      out.push(b(or(g('Name'))) + (groups.includes('Parents') ? ` ${f ? 'ابنة' : 'ابن'} ${val('Father')} و ${val('Mother')}` : ''));
      if (groups.includes('Birth')) out.push(`${f ? 'المولودة' : 'المولود'} بتاريخ ${dt('BirthDate')} ب${val('BirthPlace')}`);
      if (groups.includes('Doc')) out.push(`${f ? 'الحاملة' : 'الحامل'} ${MK(side + 'DocType', esc(lam(docType)))} رقم ${MK(side + 'DocNo', `<span dir="ltr">${esc(or(g('DocNo')))}</span>`)} ${docType.startsWith('جواز') ? 'الصادر' : 'الصادرة'} بتاريخ ${dt('DocDate')} عن ${val('DocPlace')}`);
      if (groups.includes('Address')) out.push(`${f ? 'الساكنة' : 'الساكن'} ب${val('Address')}`);
    }
    return `${out.join(dl === 'fr' ? ', ' : '، ')}.`;
  };
  return {
    dl, v, fa: v.aFemale, fb: v.bFemale, fc: v.cFemale, fd: v.dFemale, person,
    // Optional value: '' when empty, else the text in its field mark. One mark per line, because the text is split into lines
    // before the marks are read (a mark must never span a line break).
    m: (key, html = false) => { const x = v[key]?.trim(); return x ? x.split(/\n/).map(l => l.trim()).filter(Boolean).map(l => MK(key, html ? esc(l) : l)).join(html ? ' ' : '\n') : ''; },
    // Several lines (area fields): one mark per line, never a mark across a line break.
    s: key => or(v[key]).split(/\n/).map(l => l.trim()).filter(Boolean).map(l => MK(key, l)).join('\n') || MK(key, DOTS), d: key => MK(key, date(v[key])),
    amount: (key, wordsKey) => { const n = v[key]; return [MK(key, groupDigits(n ?? '') || DOTS), MK(wordsKey, v[wordsKey]?.trim() || dinarsInWords(n ?? '', dl) || DOTS)]; },
  };
}

/** The statement the type writes from its fields (what the text box shows until the user rewrites it). */
export const adminDefaultText = (cv: CV): string => stripMk(ADMIN[adminType(cv.admin)].build(context(cv)).find(b => b.t === 'text')?.plain ?? '');
/** What the receipt / lease shows in the amount-in-words box when it is left empty. */
export const autoWords = (cv: CV, key: string) => dinarsInWords(cv.admin[key] ?? '', adminLang(cv.admin)) || '';

export function renderAdmin(cv: CV, word = false): string {
  const k = cv.admin, type = adminType(k), spec = ADMIN[type], dl = adminLang(k), W = WORDS[dl], ltr = dl === 'fr', c = context(cv);
  const dir = ltr ? 'ltr' : 'rtl', start = ltr ? 'left' : 'right', end = ltr ? 'right' : 'left';
  const look = adminLook(k), size = clamp(Number(k.size), 12, 24, look.size), line = clamp(Number(k.line), 1.2, 2.4, look.line) * (word ? 0.7 : 1), margin = clamp(Number(k.margin), 8, 30, ADMIN_DEFAULTS.margin);
  const stack = fontStack(k.font || (ltr ? 'times' : 'arial')).replace(/"/g, "'");
  const px = (n: number) => `${Math.round(n * size * 10) / 10}px`;
  const F = (key: string, html: string) => {
    const x = fmtOf(k, key, ADMIN_FMT);
    let out = html;
    if (x.b) out = `<b>${out}</b>`;
    if (x.u) out = `<u>${out}</u>`;
    return x.size ? `<span style="font-size:${x.size}px">${out}</span>` : out;
  };
  /** Turns the field marks of generated text into each field's own bold / underline / size. */
  const R = (html: string) => html.replace(/\uE000([^\uE001]*)\uE001([\s\S]*?)\uE002/g, (_m, key: string, inner: string) => F('f_' + key, inner));
  const P = (style: string, html: string, align = start) => `<p align="${align}" style="margin:0;line-height:${line};${style}">${html}</p>`;
  const leadRow = (text: string) => (Array.from(text).length > 34 ? P(`margin-top:${px(.5)}`, F('lead', esc(stripMk(text))))
    : `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;margin-top:${px(.5)}"><tr><td width="${word ? '36%' : '1%'}" style="white-space:nowrap;padding:0;padding-inline-end:8px;line-height:${line}">${F('lead', esc(stripMk(text)))}</td><td style="padding:0;vertical-align:middle"><div style="border-top:1px solid #000;height:0;font-size:1px">&nbsp;</div></td></tr></table>`);
  const design = adminDesign(k), D = ADMIN_DESIGNS[design], layout: ALayout = D.layout ?? 'std', accent = adminAccent(k), ink = onColor(accent), solid = D.accent || design === 'frame2';
  const tint = mix(accent, .88), tint2 = mix(accent, .7);
  const T = (css: string, rows: string, extra = '') => `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;${css}" ${extra}>${rows}</table>`;
  /** The title: own text (several lines allowed), own font, own colour and alignment on top of the design. */
  const tColor = /^#[0-9a-f]{6}$/i.test(k.titleColor ?? '') ? k.titleColor : '';
  const tAlign = (def: string) => (k.talign === 'start' ? start : k.talign === 'end' ? end : k.talign === 'center' ? 'center' : def);
  const tFont = k.titleFont ? `font-family:${fontStack(k.titleFont).replace(/"/g, "'")}` : '';
  const tText = esc(adminTitle(k)).replace(/\n/g, '<br>');
  const t = F('title', tFont ? `<span style="${tFont}">${tText}</span>` : tText);
  const col = (def: string) => `color:${tColor || def}`;
  const blanks = (n: number) => Array.from({ length: n }, () => P('', '&nbsp;')).join('');
  const gap = blanks(adminTitleGap(k));
  const framed = (style: string, html: string) => T(`margin:${px(.6)} 0`, `<tr><td align="${tAlign('center')}" style="border:1px solid #000;padding:2px 6px;text-align:${tAlign('center')};line-height:1.35;${col('#000')};${style}">${html}</td></tr>`);
  /** The title block of the classic designs (layout 'std'). */
  const titleBlock = (): string => {
    const fs = `font-size:${px(1.8)}`, a = tAlign('center');
    const cell = (css: string, html = t) => T(`margin:${px(.6)} 0`, `<tr><td align="${a}" style="text-align:${a};line-height:1.35;${fs};${css}">${html}</td></tr>`);
    switch (design) {
      case 'frame2': return framed(`${fs};border:4px double ${accent}`, t);
      case 'rule': return cell(`${col(accent)};border-top:1px solid ${accent};border-bottom:3px solid ${accent};padding:3px 6px`);
      case 'ornament': return T(`margin:${px(.6)} 0 ${px(.1)}`, `<tr><td align="${a}" style="text-align:${a};line-height:1.35;${col(accent)};${fs};padding-bottom:2px">${t}</td></tr>`)
        + T(`margin:0 0 ${px(.6)}`, `<tr><td width="42%" style="border-bottom:1px solid ${accent};font-size:1px;line-height:1px">&nbsp;</td><td width="16%" align="center" style="text-align:center;color:${accent};font-size:${px(.9)};line-height:1">&#9670; &#9670; &#9670;</td><td width="42%" style="border-bottom:1px solid ${accent};font-size:1px;line-height:1px">&nbsp;</td></tr>`);
      case 'plain': return cell(col('#000'));
      default: return framed(fs, t);
    }
  };
  const roleOf = (s: Spec['sign'][number]) => s.role(c), markOf = type === 'workcert' || type === 'tradecert' || type === 'doctorcert' ? W.stamp : W.mark;
  const signW = spec.sign.length > 2 ? '28%' : spec.sign.length > 1 ? '40%' : '50%';
  const boxH = word ? 60 : 85;
  const box = (border: string, round = false) => `<table width="${round ? 120 : 150}" cellpadding="0" cellspacing="0" align="center" style="border-collapse:collapse;margin:4px auto 0"><tr><td height="${round ? (word ? 70 : 110) : boxH}" style="border:${border};width:${round ? 120 : 150}px;height:${round ? (word ? 70 : 110) : boxH}px;${round && !word ? 'border-radius:50%' : ''}">&nbsp;</td></tr></table>`;
  const pill = (html: string, css = '') => `<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;display:inline-table;${css}"><tr><td bgcolor="${accent}" style="background-color:${accent};color:${ink};padding:2px 12px;line-height:1.5;${word ? '' : 'border-radius:999px'}">${html}</td></tr></table>`;
  /** One signature cell: the role, then a box (or a line) to sign in, depending on the layout. */
  const signer = (s: Spec['sign'][number]) => {
    const head = F('sign', `${esc(roleOf(s))}<br>${esc(markOf)}`);
    const td = (inner: string) => `<td width="${signW}" valign="top" align="center" style="text-align:center;padding:0;line-height:1.4">${inner}</td>`;
    switch (layout) {
      case 'letterhead': case 'ruled':
        return td(`<div style="height:${word ? 50 : 70}px;font-size:1px">&nbsp;</div>${T(`border-top:1px solid ${layout === 'letterhead' ? accent : '#000'}`, `<tr><td align="center" style="text-align:center;padding-top:4px;line-height:1.4">${head}</td></tr>`)}`);
      case 'certificate': return td(`${head}${box(`2px dashed ${accent}`, true)}`);
      case 'split': return td(`<table width="170" cellpadding="0" cellspacing="0" align="center" style="border-collapse:collapse;margin:0 auto"><tr><td bgcolor="${accent}" align="center" style="background-color:${accent};color:${ink};text-align:center;padding:3px 4px;line-height:1.4">${F('sign', `${esc(roleOf(s))} ${esc(markOf)}`)}</td></tr><tr><td height="${boxH}" style="border:1px solid ${accent};border-top:0;height:${boxH}px">&nbsp;</td></tr></table>`);
      case 'tags': return td(`${pill(F('sign', esc(roleOf(s))))}<br><span style="font-size:${px(.8)}">${esc(markOf)}</span>${box(`1px solid ${tint2}`)}`);
      case 'twocol': case 'tabbed': case 'numbered': return td(`${head}${box(`1px solid ${accent}`)}`);
      default: return td(`${head}${box(`1px ${solid ? `solid ${design === 'frame2' ? '#000' : accent}` : 'dotted #000'}`)}`);
    }
  };
  /** Signatures as a grid with a shaded heading row (form layout). */
  const signGrid = () => {
    const n = spec.sign.length, w = `${Math.floor(100 / n)}%`, bd = `1px solid ${tint2}`;
    return `<tr>${spec.sign.map(s => `<td width="${w}" align="center" bgcolor="${tint}" style="background-color:${tint};border:${bd};text-align:center;padding:3px 4px;line-height:1.4;color:#000">${F('sign', `${esc(roleOf(s))} ${esc(markOf)}`)}</td>`).join('')}</tr>`
      + `<tr>${spec.sign.map(() => `<td height="${boxH + 10}" style="border:${bd};height:${boxH + 10}px">&nbsp;</td>`).join('')}</tr>`;
  };
  const atHtml = () => W.at(F('f_city', esc(or(k.city, '....................'))), F('f_date', `<span dir="ltr">${esc(or(fmtDate(k.date, dl as DLang), NODATE))}</span>`));
  const dateAtEnd = layout !== 'letterhead';
  const headerOn = adminHeaderOn(k), hBlank = blanks(headerLines(k));
  const stateP = (css = '', align = 'center') => P(`font-size:${px(1.13)};margin-bottom:${px(k.hgap === '0' ? .4 : line)};${css}`, F('state', esc(W.state)), headerAlign(k, align)) + hBlank;

  const out: string[] = [];
  // ---- optional logo (company / doctor): left, centre or right, at the chosen height ----
  if (k.logo?.startsWith('data:image/')) {
    const lp = k.logoPos === 'left' || k.logoPos === 'right' ? k.logoPos : 'center', lh = clamp(Number(k.logoH), 20, 220, 80);
    out.push(T(`margin:0 0 ${px(.5)}`, `<tr><td align="${lp}" style="text-align:${lp};padding:0"><img src="${k.logo}" alt="" style="height:${lh}px;max-width:100%"></td></tr>`));
  }
  // ---- top of the page: header + title ----
  if (layout === 'letterhead') {
    out.push(T('', `<tr><td bgcolor="${accent}" align="${headerAlign(k)}" style="background-color:${accent};color:${ink};text-align:${headerAlign(k)};padding:${headerOn ? '6px 10px' : '0'};line-height:1.4;font-size:${px(1.05)}">${headerOn ? F('state', esc(W.state)) : `<div style="height:${word ? 8 : 10}px;font-size:1px">&nbsp;</div>`}</td></tr>`));
    if (headerOn) out.push(hBlank);
    out.push(T(`margin:${px(.8)} 0 ${px(.3)}`, `<tr><td width="64%" valign="middle" align="${tAlign(start)}" style="text-align:${tAlign(start)};font-size:${px(1.9)};line-height:1.3;${col(accent)};padding:0">${t}</td>`
      + `<td width="36%" valign="middle" align="${end}" style="text-align:${end};border-inline-start:3px solid ${accent};padding:2px 8px;line-height:1.5;font-size:${px(.9)}">${F('date', atHtml())}</td></tr>`));
    out.push(T(`margin:0 0 ${px(.6)}`, `<tr><td style="border-top:1px solid ${accent};font-size:1px;line-height:1px">&nbsp;</td></tr>`));
  } else if (layout === 'form') {
    if (headerOn) out.push(stateP());
    out.push(T(`margin:${px(.4)} 0 ${px(.6)}`, `<tr><td bgcolor="${accent}" align="${tAlign('center')}" style="background-color:${accent};${col(ink)};text-align:${tAlign('center')};font-size:${px(1.7)};line-height:1.35;padding:6px 10px">${t}</td></tr>`));
  } else if (layout === 'certificate') {
    if (headerOn) out.push(P(`font-size:${px(1.05)};letter-spacing:${ltr ? '1px' : '0'};color:${accent};margin-bottom:${px(k.hgap === '0' ? .3 : .8)}`, F('state', esc(W.state)), headerAlign(k)) + hBlank);
    out.push(T(`margin:${px(.5)} 0 0`, `<tr><td align="${tAlign('center')}" style="text-align:${tAlign('center')};font-size:${px(2.3)};line-height:1.3;${col(accent)}">${t}</td></tr>`));
    out.push(T(`margin:${px(.2)} 0 ${px(.8)}`, `<tr><td width="30%">&nbsp;</td><td width="14%" style="border-bottom:2px solid ${accent};font-size:1px;line-height:1px">&nbsp;</td><td width="12%" align="center" style="text-align:center;color:${accent};font-size:${px(1.1)};line-height:1">&#10070;</td><td width="14%" style="border-bottom:2px solid ${accent};font-size:1px;line-height:1px">&nbsp;</td><td width="30%">&nbsp;</td></tr>`));
  } else if (layout === 'twocol') {
    if (headerOn) out.push(stateP(`color:${accent}`));
    out.push(T(`margin:${px(.4)} 0 ${px(.7)}`, `<tr><td align="${tAlign(start)}" style="text-align:${tAlign(start)};font-size:${px(1.9)};line-height:1.3;${col(accent)};padding-bottom:4px;border-bottom:2px solid ${accent}">${t}</td></tr>`));
  } else if (layout === 'tabbed') {
    if (headerOn) out.push(stateP());
    const a = tAlign('center');
    out.push(`<table cellpadding="0" cellspacing="0" align="${a === 'center' ? 'center' : a}" dir="${dir}" style="border-collapse:collapse;margin:${px(.5)} ${a === 'center' ? 'auto' : '0'} 0"><tr><td bgcolor="${accent}" align="center" style="background-color:${accent};${col(ink)};text-align:center;font-size:${px(1.6)};line-height:1.35;padding:5px 26px;${word ? '' : 'border-radius:10px 10px 0 0'}">${t}</td></tr></table>`);
  } else if (layout === 'numbered') {
    if (headerOn) out.push(stateP());
    out.push(T(`margin:${px(.5)} 0 ${px(.7)}`, `<tr><td align="${tAlign('center')}" style="text-align:${tAlign('center')};font-size:${px(1.8)};line-height:1.35;${col(accent)};padding-bottom:5px;border-bottom:1px dashed ${accent}">${t}</td></tr>`));
  } else if (layout === 'ruled') {
    if (headerOn) out.push(stateP());
    const a = tAlign('center');
    out.push(`<table cellpadding="0" cellspacing="0" align="${a === 'center' ? 'center' : a}" dir="${dir}" style="border-collapse:collapse;margin:${px(.5)} ${a === 'center' ? 'auto' : '0'} ${px(.8)}"><tr><td align="center" style="text-align:center;font-size:${px(1.9)};line-height:1.3;${col('#000')};letter-spacing:${ltr ? '2px' : '0'};border-bottom:4px double ${accent};padding:0 10px 2px">${t}</td></tr></table>`);
  } else if (layout === 'tags') {
    if (headerOn) out.push(stateP('', start));
    out.push(T(`margin:${px(.5)} 0 ${px(.8)}`, `<tr><td width="16" bgcolor="${accent}" style="background-color:${accent};width:16px;font-size:1px">&nbsp;</td><td width="12">&nbsp;</td><td align="${tAlign(start)}" style="text-align:${tAlign(start)};font-size:${px(2)};line-height:1.25;${col('#111')}">${t}</td></tr>`));
  } else if (layout === 'split') {
    const st = headerOn ? `<td width="48%" valign="middle" align="${start}" style="text-align:${start};border-inline-start:4px solid ${accent};padding:4px 10px;line-height:1.5;color:${accent};font-size:${px(1)}">${F('state', esc(W.state))}</td>` : '<td width="48%">&nbsp;</td>';
    out.push(T(`margin:${px(.2)} 0 0`, `<tr>${st}<td width="4%">&nbsp;</td><td width="48%" bgcolor="${accent}" valign="middle" align="${tAlign('center')}" style="background-color:${accent};${col(ink)};text-align:${tAlign('center')};font-size:${px(1.6)};line-height:1.3;padding:8px 10px">${t}</td></tr>`));
    out.push(T(`margin:${px(.35)} 0 ${px(.8)}`, `<tr><td style="border-top:3px solid ${accent};font-size:1px;line-height:2px;height:2px">&nbsp;</td></tr><tr><td style="border-top:1px solid ${accent};font-size:1px;line-height:1px">&nbsp;</td></tr>`));
    if (headerOn) out.push(hBlank);
  } else {
    if (headerOn) out.push(stateP());
    out.push(titleBlock());
  }
  if (gap) out.push(gap);

  // ---- body ----
  const textLines = (b: Block) => { const own = !!k.text?.trim(), lines = (own ? k.text : b.plain ?? '').split('\n').filter(l => l.trim()); return lines.map(l => F('text', own ? esc(l) : R(esc(l)))); };
  const closing = k.closing !== undefined && k.closing.trim() ? k.closing.trim() : k.closing === undefined ? spec.closing[dl] : '';
  const blocks = spec.build(c);
  if (layout === 'twocol') {
    // Side labels: each lead goes in the narrow column next to the paragraphs that follow it.
    const rows: string[] = []; let label = '';
    const row = (body: string, align = 'justify') => { rows.push(`<tr><td width="27%" valign="top" style="padding:${px(.3)} 0 0;padding-inline-end:8px;border-inline-end:2px solid ${accent};color:${accent};line-height:${line};font-size:${px(.9)}">${label ? F('lead', esc(stripMk(label))) : '&nbsp;'}</td><td valign="top" style="padding:${px(.3)} 0 0;padding-inline-start:12px;line-height:${line};text-align:${align}">${body}</td></tr>`); label = ''; };
    for (const b of blocks) {
      if (b.t === 'lead') label = b.html ?? '';
      else if (b.t === 'gap') row('&nbsp;');
      else if (b.t === 'p') row(F('intro', R(b.html ?? '')));
      else for (const l of textLines(b)) row(l);
    }
    if (closing) row(F('closing', esc(closing)));
    row(F('date', atHtml()), end);
    out.push(T('', rows.join('')));
  } else if (layout === 'numbered') {
    // Each lead gets a numbered disc; the paragraphs that follow hang under it, along a thin rule.
    const rows: string[] = []; let n = 0;
    const disc = (x: number) => `<table cellpadding="0" cellspacing="0" align="center" style="border-collapse:collapse;margin:0 auto"><tr><td width="26" height="26" align="center" bgcolor="${accent}" style="background-color:${accent};color:${ink};width:26px;height:26px;text-align:center;font-weight:bold;font-size:${px(.85)};line-height:26px;${word ? '' : 'border-radius:50%'}">${x}</td></tr></table>`;
    const row = (left: string, body: string, align = 'justify', lead = false) => rows.push(`<tr><td width="40" valign="top" align="center" style="width:40px;padding:${px(lead ? .5 : .15)} 0 0;${lead ? '' : `border-inline-end:2px solid ${tint2}`}">${left}</td><td valign="top" style="padding:${px(lead ? .5 : .15)} 0 0;padding-inline-start:${lead ? 6 : 14}px;line-height:${line};text-align:${align}${lead ? `;color:${accent}` : ''}">${body}</td></tr>`);
    for (const b of blocks) {
      if (b.t === 'lead') { if (b.html) row(disc(++n), F('lead', esc(stripMk(b.html))), start, true); }
      else if (b.t === 'gap') row('&nbsp;', '&nbsp;');
      else if (b.t === 'p' && /^<b>[^<]*:<\/b>$/.test(b.html ?? '')) row(disc(++n), F('intro', R(b.html ?? '')), start, true);
      else if (b.t === 'p') row('&nbsp;', F('intro', R(b.html ?? '')));
      else { const l = textLines(b); if (l.length && !n) row(disc(++n), l.shift()!, 'justify', true); for (const x of l) row('&nbsp;', x); }
    }
    out.push(T('', rows.join('')));
    if (closing) out.push(P(`margin-top:${px(.7)}`, F('closing', esc(closing)), 'justify'));
    out.push(P(`margin-top:${px(.9)}`, F('date', atHtml()), end));
  } else if (layout === 'form') {
    // Leads become shaded strips; paragraphs sit in boxes.
    const bd = `1px solid ${tint2}`;
    const boxRows = (items: string[]) => T(`margin:0 0 ${px(.4)}`, items.map((x, i) => `<tr><td style="border-inline-start:${bd};border-inline-end:${bd};${i === 0 ? `border-top:${bd};` : ''}${i === items.length - 1 ? `border-bottom:${bd};` : ''}padding:${i === 0 ? 5 : 1}px 10px ${i === items.length - 1 ? 5 : 1}px;line-height:${line};text-align:justify">${x}</td></tr>`).join(''));
    for (const b of blocks) {
      if (b.t === 'lead') { if (b.html) out.push(T(`margin:${px(.45)} 0 0`, `<tr><td bgcolor="${tint}" style="background-color:${tint};border-inline-start:5px solid ${accent};color:#000;padding:3px 8px;line-height:1.5">${F('lead', esc(stripMk(b.html)))}</td></tr>`)); }
      else if (b.t === 'gap') out.push(P('', '&nbsp;'));
      else if (b.t === 'p') out.push(boxRows([F('intro', R(b.html ?? ''))]));
      else { const l = textLines(b); if (l.length) out.push(boxRows(l)); }
    }
    if (closing) out.push(P(`margin-top:${px(.5)}`, F('closing', esc(closing)), 'justify'));
    out.push(`<table cellpadding="0" cellspacing="0" align="${end}" style="border-collapse:collapse;margin-top:${px(.6)};margin-inline-start:auto"><tr><td style="border:${bd};padding:3px 10px;line-height:1.5">${F('date', atHtml())}</td></tr></table>`);
  } else {
    const centred = layout === 'certificate', ruled = layout === 'ruled', tags = layout === 'tags';
    // Lined paper: one faint line under every line of text (screen / PDF); Word gets a dotted rule under each paragraph.
    const rl = ruled ? (word ? ';border-bottom:1px dotted #9aa3b2' : `;background-image:linear-gradient(to bottom,transparent calc(100% - 1px),#c3c9d2 calc(100% - 1px));background-size:100% ${line}em;border-inline-start:2px solid #e2a3a3;padding-inline-start:10px`) : '';
    const body: string[] = [];
    for (const b of blocks) {
      if (b.t === 'lead') {
        if (!b.html) continue;
        if (centred) body.push(P(`margin-top:${px(.5)};color:${accent}`, F('lead', esc(stripMk(b.html))), 'center'));
        else if (tags) body.push(`<div style="margin:${px(.7)} 0 ${px(.25)}">${pill(F('lead', esc(stripMk(b.html))))}</div>`);
        else if (ruled) body.push(P(`margin-top:${px(.5)};color:${accent}`, F('lead', esc(stripMk(b.html)))));
        else body.push(leadRow(b.html));
      }
      else if (b.t === 'gap') body.push(P('', '&nbsp;'));
      else if (b.t === 'p') body.push(P(`margin-top:${px(.15)}${rl}`, F('intro', R(b.html ?? '')), 'justify'));
      else body.push(textLines(b).map(l => P(`margin-top:${px(.3)}${rl}`, l, 'justify')).join(''));
    }
    if (closing) body.push(P(`margin-top:${px(.7)}${rl}`, F('closing', esc(closing)), centred ? 'center' : 'justify'));
    if (dateAtEnd) body.push(tags ? `<div align="${end}" style="text-align:${end};margin-top:${px(.9)}">${pill(F('date', atHtml()), `margin-inline-start:auto`)}</div>` : P(`margin-top:${px(.9)}`, F('date', atHtml()), centred ? 'center' : end));
    // Tabbed: the whole text sits in a box hanging from the title tab.
    out.push(layout === 'tabbed' ? T('', `<tr><td valign="top" style="border:2px solid ${accent};padding:${px(.6)} 12px ${px(.8)}">${body.join('')}</td></tr>`) : body.join(''));
  }

  // ---- signatures and the legalisation line stay together on one page ----
  const cells = spec.sign.map(signer);
  const n = layout === 'form' ? spec.sign.length : cells.length > 2 ? 5 : cells.length > 1 ? 3 : 1;
  const legalRow = adminLegalOn(k) ? `<tr><td colspan="${n}" align="center" style="padding-top:${px(.6)};text-align:center;line-height:${line}">${F('legal', esc(W.legal))}</td></tr>` : '';
  const signRow = layout === 'form' ? signGrid() : `<tr>${cells.length > 2 ? `${cells[0]}<td width="8%">&nbsp;</td>${cells[1]}<td width="8%">&nbsp;</td>${cells[2]}` : cells.length > 1 ? `${cells[0]}<td width="20%">&nbsp;</td>${cells[1]}` : cells[0]}</tr>`;
  out.push(T(`margin-top:${px(layout === 'form' ? .8 : .5)};page-break-inside:avoid;break-inside:avoid`, signRow + legalRow));

  // Page border: on screen / PDF it is drawn on each page by the stylesheet (data-frame); in Word it is a one-cell table.
  const body = out.join(''), bc = design === 'frame2' || D.page === 'ornate' ? accent : '#000';
  const wrap = (border: string, html: string, pad = '5mm 0') => T(`border:${border}`, `<tr><td valign="top" style="padding:${pad};border:${border}">${html}</td></tr>`);
  let inner = body;
  if (word && D.page === 'single') inner = wrap('1px solid #000', body);
  else if (word && D.page === 'double') inner = wrap(`4px double ${bc}`, body);
  else if (word && D.page === 'ornate') inner = wrap(`4px solid ${accent}`, wrap(`1px solid ${accent}`, body, '4mm 5mm'), '1.5mm');
  const pad = word ? '0' : D.page ? `4mm ${margin}mm 0` : `12mm ${margin}mm 0`;
  const frameAttr = D.page && !word ? `data-frame="${D.page}" style="--fc:${bc};` : 'style="';
  return `<div class="cvpage admin" ${frameAttr}--mg:${margin}mm;--fs:${size}px;--lh:${line};--ff:${stack};color:#000;font-family:${stack};font-size:${size}px;padding:${pad}" dir="${dir}" lang="${dl}">${inner}</div>`;
}

/** A colour mixed with white (t = share of white). */
export function mix(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16), m = (x: number) => Math.round(x + (255 - x) * t).toString(16).padStart(2, '0');
  return `#${m(n >> 16)}${m((n >> 8) & 255)}${m(n & 255)}`;
}
