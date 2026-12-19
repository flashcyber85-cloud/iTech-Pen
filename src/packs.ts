/** "حقيبة ملف" (file bag): one procedure = several documents made at once for one client, filled from the clients book,
 *  with the list of papers to bring (ticked as they are collected) and one print: a cover sheet, then every document.
 *  The lists of papers are the usual ones, written as a starting point: the office or agency decides what it asks for. */
import { esc } from './render';
import { T, modal } from './extras';

export type PL = 'ar' | 'fr';
export type L3 = [string, string, string];
/** One document of a bag: its kind, the model it starts from and the fields it starts with, per language. */
export interface PackDoc {
  kind: 'talab' | 'honor' | 'sale' | 'admin' | 'cv';
  /** talab: the request type id; admin: the document type */
  type?: string;
  label: L3;
  /** honour declaration: the sentences after "I declare on my honour that" */
  lines?: Record<PL, string[]>;
  fields?: Partial<Record<PL, Record<string, string>>>;
}
export interface Pack { id: string; icon: string; name: L3; note: L3; docs: PackDoc[]; papers: Record<PL, string[]> }

const TALAB_L: L3 = ['طلب خطي', 'Demande écrite', 'Written request'];
const HONOR_L: L3 = ['تصريح شرفي', 'Déclaration sur l’honneur', 'Honour declaration'];
const CV_L: L3 = ['سيرة ذاتية', 'CV', 'Resume'];
const talab = (type: string, label: L3 = TALAB_L): PackDoc => ({ kind: 'talab', type, label });
const honor = (ar: string[], fr: string[]): PackDoc => ({ kind: 'honor', label: HONOR_L, lines: { ar, fr } });
const admin = (type: string, label: L3): PackDoc => ({ kind: 'admin', type, label });

const ID = { ar: 'نسخة من بطاقة التعريف الوطنية', fr: 'Copie de la carte d’identité nationale' };
const BIRTH = { ar: 'مستخرج من عقد الميلاد', fr: 'Extrait de naissance' };
const RES = { ar: 'شهادة الإقامة', fr: 'Certificat de résidence' };
const PHOTOS = { ar: 'صور شمسية', fr: 'Photos d’identité' };
const FAMILY = { ar: 'مستخرج من سجل الحالة العائلية أو الدفتر العائلي', fr: 'Extrait du livret de famille ou de l’état civil familial' };
const RIB = { ar: 'كشف الهوية البريدية أو البنكية', fr: 'Relevé d’identité postal ou bancaire' };
const mk = (...x: { ar: string; fr: string }[]): Record<PL, string[]> => ({ ar: x.map(i => i.ar), fr: x.map(i => i.fr) });

export const PACKS: Pack[] = [
  {
    id: 'unemp', icon: '💼', name: ['ملف منحة البطالة', 'Dossier allocation chômage', 'Unemployment allowance file'],
    note: ['طلب الاستفادة مع تصريح شرفي بعدم العمل.', 'Demande de bénéfice avec déclaration sur l’honneur de non-emploi.', 'Application with a sworn statement of not working.'],
    docs: [talab('x:طلب الاستفادة من منحة البطالة'), honor(
      ['لست موظفا في أي مؤسسة أو إدارة عمومية أو خاصة.', 'لا أمارس أي نشاط مهني ولا أتقاضى أي أجر أو منحة.', 'لا أستفيد من أي مساعدة اجتماعية أخرى.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Je ne suis employé(e) dans aucune institution ou administration, publique ou privée.', 'Je n’exerce aucune activité professionnelle et ne perçois aucun salaire ni aucune allocation.', 'Je ne bénéficie d’aucune autre aide sociale.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, BIRTH, RES, { ar: 'شهادة التسجيل كطالب عمل لدى الوكالة المحلية للتشغيل', fr: 'Attestation d’inscription comme demandeur d’emploi (ANEM)' }, { ar: 'نسخة من آخر شهادة أو مؤهل', fr: 'Copie du dernier diplôme ou qualification' }, RIB, PHOTOS),
  },
  {
    id: 'housing', icon: '🏠', name: ['ملف سكن اجتماعي', 'Dossier logement social', 'Social housing file'],
    note: ['طلب سكن مع تصريح شرفي بعدم امتلاك سكن.', 'Demande de logement avec déclaration de non-possession d’un logement.', 'Housing application with a statement of not owning a home.'],
    docs: [talab('x:طلب سكن اجتماعي'), honor(
      ['لا أملك سكنا ولا قطعة أرض صالحة للبناء، لا أنا ولا زوجي أو زوجتي.', 'لا أستفيد من سكن اجتماعي ولا من أي دعم عمومي للسكن.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Ni moi ni mon conjoint ne possédons de logement ni de terrain constructible.', 'Je ne bénéficie ni d’un logement social ni d’une aide publique au logement.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, BIRTH, FAMILY, RES, { ar: 'شهادة الدخل أو كشوف الراتب الأخيرة', fr: 'Attestation de revenus ou derniers bulletins de paie' }, { ar: 'شهادة عدم الملكية العقارية', fr: 'Certificat de non-propriété immobilière' }, { ar: 'وثيقة تثبت وضعية السكن الحالية', fr: 'Pièce justifiant la situation de logement actuelle' }, PHOTOS),
  },
  {
    id: 'contest', icon: '🎓', name: ['ملف مسابقة توظيف', 'Dossier concours de recrutement', 'Recruitment competition file'],
    note: ['سيرة ذاتية وطلب مشاركة وتصريح شرفي.', 'CV, demande de participation et déclaration sur l’honneur.', 'Resume, application and sworn statement.'],
    docs: [{ kind: 'cv', label: CV_L }, talab('contest'), honor(
      ['أتمتع بكامل حقوقي المدنية.', 'لم يسبق أن صدر في حقي أي حكم قضائي يتعارض مع الوظيفة المطلوبة.', 'لم أترشح لنفس المنصب في أي مؤسسة أخرى.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة ومطابقة للأصل.'],
      ['Je jouis de tous mes droits civils.', 'Je n’ai jamais fait l’objet d’une condamnation incompatible avec le poste demandé.', 'Je ne me suis pas porté(e) candidat(e) au même poste dans une autre institution.', 'Toutes les informations et pièces de mon dossier sont exactes et conformes aux originaux.'])],
    papers: mk(ID, BIRTH, { ar: 'نسخ من الشهادات والمؤهلات', fr: 'Copies des diplômes et qualifications' }, { ar: 'شهادة الجنسية', fr: 'Certificat de nationalité' }, { ar: 'صحيفة السوابق العدلية رقم 3', fr: 'Extrait du casier judiciaire n° 3' }, { ar: 'شهادة طبية', fr: 'Certificat médical' }, { ar: 'وثيقة وضعية الخدمة الوطنية (للذكور)', fr: 'Situation vis-à-vis du service national (hommes)' }, PHOTOS, { ar: 'نسخة من إعلان المسابقة', fr: 'Copie de l’annonce du concours' }),
  },
  {
    id: 'job', icon: '🧑‍💼', name: ['ملف طلب عمل', 'Dossier de candidature', 'Job application file'],
    note: ['سيرة ذاتية وطلب عمل.', 'CV et demande d’emploi.', 'Resume and application.'],
    docs: [{ kind: 'cv', label: CV_L }, talab('job')],
    papers: mk(ID, { ar: 'نسخ من الشهادات', fr: 'Copies des diplômes' }, { ar: 'شهادات العمل أو الخبرة', fr: 'Attestations de travail ou d’expérience' }, PHOTOS),
  },
  {
    id: 'retire', icon: '🌿', name: ['ملف التقاعد', 'Dossier de retraite', 'Retirement file'],
    note: ['طلب منحة التقاعد مع تصريح شرفي.', 'Demande de pension de retraite avec déclaration sur l’honneur.', 'Pension application with a sworn statement.'],
    docs: [talab('x:طلب منحة التقاعد'), honor(
      ['لا أمارس أي نشاط مهني مأجور.', 'لا أتقاضى أي معاش تقاعد آخر.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Je n’exerce aucune activité professionnelle rémunérée.', 'Je ne perçois aucune autre pension de retraite.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, BIRTH, FAMILY, { ar: 'شهادات العمل وكشف مسار العمل المؤمن', fr: 'Attestations de travail et relevé de carrière' }, RIB, PHOTOS),
  },
  {
    id: 'trade', icon: '🏪', name: ['ملف السجل التجاري', 'Dossier registre du commerce', 'Trade register file'],
    note: ['طلب القيد مع تصريح شرفي.', 'Demande d’immatriculation avec déclaration sur l’honneur.', 'Registration request with a sworn statement.'],
    docs: [talab('x:طلب القيد في السجل التجاري'), honor(
      ['لست ممنوعا من ممارسة النشاط التجاري.', 'لم يسبق أن صدر في حقي حكم يمنعني من ممارسة التجارة.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Je ne suis pas frappé(e) d’une interdiction d’exercer une activité commerciale.', 'Je n’ai jamais fait l’objet d’une condamnation m’interdisant d’exercer le commerce.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, BIRTH, { ar: 'صحيفة السوابق العدلية رقم 3', fr: 'Extrait du casier judiciaire n° 3' }, { ar: 'عقد ملكية أو إيجار المحل', fr: 'Titre de propriété ou bail du local' }, { ar: 'نسخة من الشهادة المهنية إن وجدت', fr: 'Copie du diplôme professionnel, s’il y en a un' }, PHOTOS),
  },
  {
    id: 'build', icon: '🧱', name: ['ملف رخصة البناء', 'Dossier permis de construire', 'Building permit file'],
    note: ['طلب رخصة البناء مع تصريح بالملكية.', 'Demande de permis avec déclaration de propriété.', 'Permit request with an ownership statement.'],
    docs: [talab('x:طلب رخصة البناء'), honor(
      ['أنا مالك القطعة الأرضية المذكورة في الملف.', 'أتعهد باحترام قواعد التعمير والمخططات المصادق عليها.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Je suis propriétaire du terrain mentionné dans le dossier.', 'Je m’engage à respecter les règles d’urbanisme et les plans approuvés.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, { ar: 'عقد ملكية الأرض', fr: 'Acte de propriété du terrain' }, { ar: 'مخطط الموقع ومخططات البناء', fr: 'Plan de situation et plans de construction' }, { ar: 'شهادة التعمير', fr: 'Certificat d’urbanisme' }, PHOTOS),
  },
  {
    id: 'utilities', icon: '🔌', name: ['ربط المسكن بالشبكات', 'Raccordement du logement', 'Home utility connections'],
    note: ['ثلاثة طلبات: الكهرباء والغاز والماء، مع تصريح بالإقامة.', 'Trois demandes : électricité, gaz et eau, avec déclaration de résidence.', 'Three requests: electricity, gas and water, with a residence statement.'],
    docs: [talab('x:طلب ربط مسكن بالكهرباء', ['طلب الكهرباء', 'Demande d’électricité', 'Electricity request']), talab('x:طلب ربط مسكن بالغاز الطبيعي', ['طلب الغاز', 'Demande de gaz', 'Gas request']), talab('x:طلب ربط بشبكة المياه', ['طلب الماء', 'Demande d’eau', 'Water request']), honor(
      ['أقيم بالعنوان المذكور في ملفي.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Je réside à l’adresse mentionnée dans mon dossier.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, { ar: 'وثيقة تثبت الملكية أو الإيجار أو ترخيص صاحب المسكن', fr: 'Titre de propriété, bail ou autorisation du propriétaire' }, { ar: 'رخصة البناء أو شهادة المطابقة', fr: 'Permis de construire ou certificat de conformité' }, { ar: 'مخطط الموقع', fr: 'Plan de situation' }),
  },
  {
    id: 'lost', icon: '🔍', name: ['ملف ضياع وثيقة', 'Dossier perte de document', 'Lost document file'],
    note: ['تصريح لدى الشرطة وتصريح بفقدان وثيقة.', 'Déclaration à la police et déclaration de perte.', 'Police declaration and a declaration of loss.'],
    docs: [talab('x:تصريح بضياع وثائق لدى الشرطة'), admin('lost', ['تصريح بفقدان وثيقة', 'Déclaration de perte', 'Declaration of loss'])],
    papers: mk({ ar: 'أي وثيقة تثبت الهوية', fr: 'Toute pièce prouvant l’identité' }, { ar: 'نسخة من الوثيقة المفقودة إن وُجدت', fr: 'Copie du document perdu, si elle existe' }, { ar: 'إعلان الضياع في جريدة (عند الطلب)', fr: 'Annonce de perte dans un journal (si demandée)' }, PHOTOS),
  },
  {
    id: 'carsale', icon: '🏍️', name: ['ملف بيع مركبة', 'Dossier vente de véhicule', 'Vehicle sale file'],
    note: ['تصريح بالبيع ووصل استلام المبلغ.', 'Déclaration de vente et reçu de la somme.', 'Sale declaration and receipt for the payment.'],
    docs: [{ kind: 'sale', label: ['تصريح بالبيع', 'Déclaration de vente', 'Sale declaration'] }, admin('receipt', ['وصل استلام مبلغ', 'Reçu de somme', 'Payment receipt'])],
    papers: mk({ ar: 'نسخة من بطاقة التعريف للبائع والشاري', fr: 'Copie de la carte d’identité du vendeur et de l’acheteur' }, { ar: 'البطاقة الرمادية للمركبة', fr: 'Carte grise du véhicule' }, { ar: 'شهادة عدم الرهن', fr: 'Certificat de non-gage' }, { ar: 'شهادة التأمين والمراقبة التقنية', fr: 'Assurance et contrôle technique' }, { ar: 'المصادقة على الإمضاءات لدى البلدية', fr: 'Légalisation des signatures à la mairie' }),
  },
  {
    id: 'lease', icon: '🔑', name: ['ملف إيجار', 'Dossier de location', 'Lease file'],
    note: ['عقد الإيجار ووصل استلام مبلغ الضمان أو الكراء.', 'Contrat de location et reçu de la caution ou du loyer.', 'Lease and a receipt for the deposit or rent.'],
    docs: [admin('lease', ['عقد إيجار', 'Contrat de location', 'Lease']), admin('receipt', ['وصل استلام مبلغ', 'Reçu de somme', 'Payment receipt'])],
    papers: mk({ ar: 'نسخة من بطاقة التعريف للمؤجر والمستأجر', fr: 'Copie de la carte d’identité du bailleur et du locataire' }, { ar: 'وثيقة ملكية العقار', fr: 'Titre de propriété du bien' }, { ar: 'المصادقة على الإمضاءات لدى البلدية', fr: 'Légalisation des signatures à la mairie' }),
  },
  {
    id: 'student', icon: '📚', name: ['ملف المنحة والإقامة الجامعية', 'Dossier bourse et résidence universitaire', 'Scholarship and university housing'],
    note: ['طلب المنحة وطلب الإقامة مع تصريح بالدخل.', 'Demande de bourse et de résidence avec déclaration de revenus.', 'Grant and housing requests with an income statement.'],
    docs: [talab('x:طلب منحة دراسية'), talab('x:طلب الإقامة الجامعية', ['طلب الإقامة', 'Demande de résidence', 'Housing request']), honor(
      ['أصرح بأن دخل أسرتي هو الدخل المبين في ملفي.', 'لا أستفيد من أي منحة دراسية أخرى.', 'جميع المعلومات والوثائق الواردة في ملفي صحيحة.'],
      ['Je déclare que les revenus de ma famille sont ceux indiqués dans mon dossier.', 'Je ne bénéficie d’aucune autre bourse d’études.', 'Toutes les informations et pièces de mon dossier sont exactes.'])],
    papers: mk(ID, { ar: 'شهادة التسجيل الجامعي', fr: 'Certificat d’inscription universitaire' }, { ar: 'شهادة البكالوريا', fr: 'Diplôme du baccalauréat' }, { ar: 'شهادة دخل الوالدين', fr: 'Attestation de revenus des parents' }, RES, PHOTOS),
  },
];

/* ---------------- the bags made so far (ticks are kept) ---------------- */
export interface BagDoc { id: string; label: string }
export interface Bag { id: string; pack: string; name: string; lang: PL; at: string; docs: BagDoc[]; papers: string[]; ticks: number[] }
const KEY = 'itech-bags';
export const getBags = (): Bag[] => {
  try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(a) ? a.filter((b): b is Bag => !!b && typeof b.id === 'string' && Array.isArray(b.docs) && Array.isArray(b.papers)).map(b => ({ ...b, ticks: Array.isArray(b.ticks) ? b.ticks : [] })) : []; } catch { return []; }
};
export const putBags = (list: Bag[]) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 40))); return true; } catch { return false; } };

/** The cover sheet printed before the documents: who, what, and the papers with a box each (ticked ones are marked). */
export function coverHtml(b: Bag, packName: string, U: T): string {
  const ar = b.lang === 'ar', dir = ar ? 'rtl' : 'ltr';
  const rows = b.papers.map((p, i) => `<li style="margin:7px 0;list-style:none">${b.ticks.includes(i) ? '☑' : '☐'}&nbsp; ${esc(p)}</li>`).join('');
  const docs = b.docs.map(d => `<li style="margin:3px 0">${esc(d.label)}</li>`).join('');
  return `<div dir="${dir}" lang="${b.lang}" style="padding:18mm;font-size:15px;line-height:1.6;color:#000">`
    + `<h1 style="margin:0 0 4px;font-size:26px;text-align:center">${esc(packName)}</h1>`
    + `<p style="text-align:center;margin:0 0 18px;font-size:17px"><b>${esc(b.name || '..............................')}</b> — ${esc(b.at.slice(0, 10).split('-').reverse().join('/'))}</p>`
    + `<h2 style="font-size:17px;border-bottom:1px solid #000;padding-bottom:3px">${ar ? 'وثائق الملف' : 'Pièces établies'}</h2><ul style="margin:6px 0 16px;padding-inline-start:22px">${docs}</ul>`
    + `<h2 style="font-size:17px;border-bottom:1px solid #000;padding-bottom:3px">${ar ? 'الأوراق المطلوب إرفاقها' : 'Pièces à joindre'}</h2><ul style="margin:6px 0 16px;padding:0">${rows || '<li>—</li>'}</ul>`
    + `<p style="font-size:12px;color:#444;margin-top:24px">${ar ? 'قائمة إرشادية: تأكد من الجهة المعنية من الأوراق التي تطلبها قبل الإيداع.' : 'Liste indicative : vérifiez auprès de l’organisme les pièces exigées avant le dépôt.'}</p></div>`;
}

/* ---------------- window ---------------- */
export interface PackCtx {
  U: T; ui: 'ar' | 'fr' | 'en'; toast: (m: string) => void;
  people: () => { id: string; name: string }[];
  /** Makes one document of the bag for that person (empty id = nobody) and returns its id. */
  make: (d: PackDoc, personId: string, typedName: string, lang: PL, o: { lines: string[]; attach: string[]; bag: string }) => Promise<string>;
  exists: (id: string) => boolean;
  open: (id: string) => void;
  print: (ids: string[], cover: string) => Promise<void>;
}
const nm = (l: L3, ui: 'ar' | 'fr' | 'en') => (ui === 'ar' ? l[0] : ui === 'fr' ? l[1] : l[2]);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function packDialog(c: PackCtx, personId = '') {
  const { U, ui } = c, { box, close } = modal(true);
  let step: 'pick' | 'setup' | 'bag' = 'pick', pack: Pack | undefined, bagId = '';
  let who = personId, typed = '', lang: PL = ui === 'ar' ? 'ar' : 'fr', skip = new Set<number>(), papers = '';
  const people = c.people();
  const packOf = (id: string) => PACKS.find(p => p.id === id);
  const draw = () => {
    if (step === 'pick') {
      const bags = getBags().filter(b => b.docs.some(d => c.exists(d.id))).slice(0, 8);
      box.innerHTML = `<h2>📁 ${U('حقيبة ملف', 'Pochette de dossier', 'File bag')}</h2><p class="muted">${U('اختر الإجراء: تُنشأ كل وثائقه دفعة واحدة وتُعبَّأ من سجل الزبائن، مع قائمة الأوراق المطلوبة.', 'Choisissez la démarche : tous ses documents sont créés d’un coup et remplis depuis le carnet de clients, avec la liste des pièces à fournir.', 'Pick the procedure: all its documents are made at once, filled from the clients book, with the list of papers to bring.')}</p>`
        + `<div class="ex-row">${PACKS.map(p => `<button type="button" class="outline ex-grow" data-pack="${p.id}" style="text-align:start;display:grid;gap:2px;min-width:230px"><b>${p.icon} ${esc(nm(p.name, ui))}</b><small>${esc(nm(p.note, ui))} · ${p.docs.length} ${U('وثائق', 'docs', 'docs')}</small></button>`).join('')}</div>`
        + (bags.length ? `<h3>${U('حقائب سابقة', 'Pochettes récentes', 'Recent bags')}</h3><div class="ex-row">${bags.map(b => `<button type="button" class="outline ex-grow" data-bag="${esc(b.id)}" style="text-align:start"><b>${esc(b.name || '—')}</b> <small>${esc(nm(packOf(b.pack)?.name ?? ['', '', ''], ui))} · ${esc(b.at.slice(0, 10).split('-').reverse().join('/'))}</small></button>`).join('')}</div>` : '')
        + `<div class="ex-row"><button type="button" class="outline" data-x="close">${U('إغلاق', 'Fermer', 'Close')}</button></div>`;
    } else if (step === 'setup' && pack) {
      box.innerHTML = `<h2>${pack.icon} ${esc(nm(pack.name, ui))}</h2><p class="muted">${esc(nm(pack.note, ui))}</p>`
        + `<div class="ex-row"><label class="exf ex-grow">${U('الزبون (من سجل الزبائن)', 'Client (carnet de clients)', 'Client (clients book)')}<select data-who><option value="">— ${U('بدون زبون: وثائق فارغة', 'Sans client : pièces vides', 'No client: empty documents')} —</option>${people.map(p => `<option value="${esc(p.id)}" ${p.id === who ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`
        + `<label class="exf ex-grow">${U('أو اكتب اسما (إن لم يكن في السجل)', 'Ou saisissez un nom (hors carnet)', 'Or type a name (not in the book)')}<input type="text" data-typed value="${esc(typed)}" ${who ? 'disabled' : ''}></label><label class="exf">${U('لغة الوثائق', 'Langue des pièces', 'Document language')}<select data-lang><option value="ar" ${lang === 'ar' ? 'selected' : ''}>العربية</option><option value="fr" ${lang === 'fr' ? 'selected' : ''}>Français</option></select></label></div>`
        + `<h3>${U('الوثائق التي ستُنشأ', 'Pièces qui seront créées', 'Documents to be made')}</h3>${pack.docs.map((d, i) => `<label class="ck"><input type="checkbox" data-doc="${i}" ${skip.has(i) ? '' : 'checked'}> ${esc(nm(d.label, ui))}</label>`).join('')}`
        + `<label class="exf">${U('الأوراق المطلوب إرفاقها (سطر لكل ورقة، عدّلها كما تشاء)', 'Pièces à joindre (une par ligne, modifiables)', 'Papers to bring (one per line, editable)')}<textarea data-papers rows="8" dir="auto" style="width:100%">${esc(papers)}</textarea></label>`
        + `<p class="muted" style="font-size:.82rem">${U('قائمة إرشادية معتادة، تأكد منها لدى الجهة المعنية. تُدرج أيضا في قائمة المرفقات بالطلب.', 'Liste usuelle à titre indicatif : vérifiez-la auprès de l’organisme. Elle est aussi mise dans les pièces jointes de la demande.', 'A usual list, for guidance: check it with the body concerned. It is also put in the request’s attachments.')}</p>`
        + `<div class="ex-row"><button type="button" class="primary" data-x="make">${U('إنشاء الحقيبة', 'Créer la pochette', 'Create the bag')}</button><button type="button" class="outline" data-x="back">${U('رجوع', 'Retour', 'Back')}</button></div>`;
    } else {
      const b = getBags().find(x => x.id === bagId); if (!b) { step = 'pick'; draw(); return; }
      const p = packOf(b.pack);
      box.innerHTML = `<h2>${p?.icon ?? '📁'} ${esc(nm(p?.name ?? ['', '', ''], ui))} — ${esc(b.name || '…')}</h2>`
        + `<h3>${U('الوثائق', 'Pièces', 'Documents')}</h3><div class="ex-row">${b.docs.map(d => c.exists(d.id) ? `<button type="button" class="outline" data-open="${esc(d.id)}">${esc(d.label)} ↗</button>` : `<span class="muted"><s>${esc(d.label)}</s></span>`).join('')}</div>`
        + `<h3>${U('الأوراق المطلوبة', 'Pièces à fournir', 'Papers to bring')} <small class="muted" data-cnt>${b.ticks.length}/${b.papers.length}</small></h3>${b.papers.map((x, i) => `<label class="ck"><input type="checkbox" data-tick="${i}" ${b.ticks.includes(i) ? 'checked' : ''}> <span dir="auto">${esc(x)}</span></label>`).join('') || `<p class="muted">—</p>`}`
        + `<div class="ex-row"><button type="button" class="primary" data-x="print">🖨 ${U('طباعة الحقيبة (غلاف + كل الوثائق)', 'Imprimer la pochette (couverture + pièces)', 'Print the bag (cover + documents)')}</button><button type="button" class="outline" data-x="cover">${U('الغلاف فقط', 'Couverture seule', 'Cover only')}</button><button type="button" class="outline" data-x="back">${U('كل الحقائب', 'Toutes les pochettes', 'All bags')}</button></div>`;
    }
  };
  const save = (b: Bag) => { const all = getBags().filter(x => x.id !== b.id); putBags([b, ...all]); };
  box.addEventListener('change', e => {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    if (el.matches('[data-who]')) { who = el.value; draw(); }
    else if (el.matches('[data-lang]')) { lang = el.value === 'fr' ? 'fr' : 'ar'; if (pack) papers = pack.papers[lang].join('\n'); draw(); }
    else if (el.matches('[data-doc]')) { const i = +(el.dataset.doc ?? -1); if ((el as HTMLInputElement).checked) skip.delete(i); else skip.add(i); }
    else if (el.matches('[data-papers]')) papers = el.value;
    else if (el.matches('[data-tick]')) {
      const b = getBags().find(x => x.id === bagId); if (!b) return;
      const i = +(el.dataset.tick ?? -1); b.ticks = (el as HTMLInputElement).checked ? [...new Set([...b.ticks, i])] : b.ticks.filter(t => t !== i); save(b);
      const n = box.querySelector('[data-cnt]'); if (n) n.textContent = `${b.ticks.length}/${b.papers.length}`;
    }
  });
  box.addEventListener('input', e => { const el = e.target as HTMLTextAreaElement; if (el.matches?.('[data-papers]')) papers = el.value; else if (el.matches?.('[data-typed]')) typed = el.value; });
  box.addEventListener('click', async e => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!el) return;
    if (el.dataset.pack) { pack = packOf(el.dataset.pack); if (!pack) return; step = 'setup'; skip = new Set(); papers = pack.papers[lang].join('\n'); draw(); return; }
    if (el.dataset.bag) { bagId = el.dataset.bag; step = 'bag'; draw(); return; }
    if (el.dataset.open) { close(); c.open(el.dataset.open); return; }
    const x = el.dataset.x;
    if (x === 'close') close();
    else if (x === 'back') { step = 'pick'; draw(); }
    else if (x === 'make' && pack) {
      const chosen = pack.docs.filter((_, i) => !skip.has(i)); if (!chosen.length) { c.toast(U('اختر وثيقة واحدة على الأقل.', 'Choisissez au moins une pièce.', 'Pick at least one document.')); return; }
      if (!who && !typed.trim()) { c.toast(U('اختر زبونا أو اكتب اسما.', 'Choisissez un client ou saisissez un nom.', 'Pick a client or type a name.')); return; }
      const list = papers.split('\n').map(s => s.trim()).filter(Boolean);
      const mate = chosen.filter(d => d.kind !== 'talab').map(d => nm(d.label, lang === 'ar' ? 'ar' : 'fr'));
      const bid = uid(); el.setAttribute('disabled', ''); box.style.opacity = '.6';
      try {
        const made: BagDoc[] = [];
        for (const d of chosen) made.push({ id: await c.make(d, who, typed, lang, { lines: d.lines?.[lang] ?? [], attach: [...mate, ...list], bag: bid }), label: nm(d.label, ui) });
        const person = people.find(p => p.id === who);
        save({ id: bid, pack: pack.id, name: person?.name ?? typed.trim(), lang, at: new Date().toISOString(), docs: made, papers: list, ticks: [] });
        bagId = bid; step = 'bag'; c.toast(U(`أُنشئت ${made.length} وثائق في الحقيبة`, `${made.length} pièces créées dans la pochette`, `${made.length} documents made in the bag`));
      } catch (err) { c.toast(String(err)); }
      box.style.opacity = ''; draw();
    }
    else if (x === 'print' || x === 'cover') {
      const b = getBags().find(y => y.id === bagId); if (!b) return;
      const cover = coverHtml(b, nm(packOf(b.pack)?.name ?? ['', '', ''], b.lang === 'ar' ? 'ar' : 'fr'), U);
      const ids = x === 'print' ? b.docs.map(d => d.id).filter(i => c.exists(i)) : [];
      close(); await c.print(ids, cover);
    }
  });
  draw();
}
