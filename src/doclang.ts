// French and English wording of the written request ("طلب خطي") and of the honour declaration ("تصريح شرفي").
// The Arabic wording stays in talab.ts / honor.ts; this file only holds the other two languages.
export type DLang = 'ar' | 'fr' | 'en';
/** Language of a written request / declaration: stored in its own `lang` field, Arabic when empty. */
export const docLang = (k: Record<string, string> | undefined): DLang => (k?.lang === 'fr' || k?.lang === 'en' ? k.lang : 'ar');
export const isLtr = (l: DLang) => l !== 'ar';

const DOTS = '..............................';
const or = (v: string | undefined, d = DOTS) => v?.trim() || d;
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** One date, written the way each language writes it: 1998/07/17 (ar), 17/07/1998 (fr), 17 July 1998 (en). */
export function fmtDate(iso: string | undefined, l: DLang): string {
  const m = (iso ?? '').match(/^(\d{4})-(\d\d)-(\d\d)$/);
  if (!m) return iso ?? '';
  return l === 'ar' ? `${m[1]}/${m[2]}/${m[3]}` : l === 'fr' ? `${m[3]}/${m[2]}/${m[1]}` : `${+m[3]} ${EN_MONTHS[+m[2] - 1]} ${m[1]}`;
}

/* ---------- layout words ---------- */
export type Words = {
  state: string; name: string; born: string; address: string; phone: string; email: string; to: string; subject: string; reference: string; attach: string;
  sign: (female: boolean) => string; hello: (madam: boolean) => string; at: (city: string, date: string) => string; defaultTo: string; madam: RegExp;
  attachIntro: string;
};
export const WORDS: Record<'fr' | 'en', Words> = {
  fr: {
    state: 'République Algérienne Démocratique et Populaire', name: 'Nom et prénom : ', born: 'Date et lieu de naissance : ', address: 'Adresse : ', phone: 'Téléphone : ', email: 'E-mail : ', to: 'À ',
    subject: 'Objet', reference: 'Référence', attach: 'Pièces jointes', sign: () => 'Signature', hello: m => (m ? 'Madame,' : 'Monsieur,'),
    at: (c, d) => `${c}, le ${d}`, defaultTo: 'Monsieur le Directeur', madam: /\b(Madame|Mme)\b/i, attachIntro: 'Vous trouverez ci-joint les pièces énumérées ci-dessous.',
  },
  en: {
    state: 'People’s Democratic Republic of Algeria', name: 'Full name: ', born: 'Date and place of birth: ', address: 'Address: ', phone: 'Phone: ', email: 'Email: ', to: 'To: ',
    subject: 'Subject', reference: 'Reference', attach: 'Enclosures', sign: () => 'Signature', hello: m => (m ? 'Dear Madam,' : 'Dear Sir or Madam,'),
    at: (c, d) => `${c}, ${d}`, defaultTo: 'The Director', madam: /\b(Madam|Mrs\.?|Ms\.?|Miss)\b/i, attachIntro: 'Please find the enclosed documents listed below.',
  },
};
export const MILITARY_L: Record<'fr' | 'en', [string, string][]> = {
  fr: [['', 'Ne pas mentionner'], ['done', 'Service national accompli'], ['exempt', 'Dispensé du service national'], ['deferred', 'Sursitaire']],
  en: [['', 'Do not mention'], ['done', 'National service completed'], ['exempt', 'Exempt from national service'], ['deferred', 'Deferred']],
};

/* ---------- request types ---------- */
type TypeTxt = { name: string; to?: string; labels?: Record<string, string> };
const WHY = { fr: 'Motif (facultatif)', en: 'Reason (optional)' };
export const TYPE_TXT: Record<'fr' | 'en', Record<string, TypeTxt>> = {
  fr: {
    job: { name: 'Demande d’emploi' }, contest: { name: 'Concours de recrutement' }, substitute: { name: 'Enseignant(e) remplaçant(e)' }, worker: { name: 'Agent / ouvrier professionnel' },
    internship: { name: 'Demande de stage' }, renew: { name: 'Renouvellement de contrat de travail' },
    resign: { name: 'Démission', labels: { org: 'Établissement', position: 'Poste actuel', eff: 'Date d’effet de la démission (facultatif)', reason: 'Motif de la démission (facultatif)' } },
    transfer: { name: 'Demande de mutation', labels: { org: 'Établissement actuel', position: 'Poste actuel', target: 'Destination souhaitée', reason: 'Motif de la mutation (facultatif)' } },
    leave: { name: 'Demande de congé', labels: { org: 'Employeur', position: 'Type de congé (annuel, maladie, sans solde…)', eff: 'Du', eff2: 'Au', reason: WHY.fr } },
    booklet: { name: 'Demande d’un carnet', labels: { org: 'Organisme émetteur (poste, banque, mairie…)', position: 'Nom du carnet', reason: WHY.fr } },
    closepost: { name: 'Clôture du compte CCP', to: 'Monsieur le Receveur du bureau de poste', labels: { org: 'Bureau de poste (où le compte est ouvert)', acct: 'N° du compte CCP', reason: WHY.fr } },
    closebank: { name: 'Clôture du compte bancaire', to: 'Monsieur le Directeur de l’agence bancaire', labels: { org: 'Banque / agence', acct: 'N° du compte bancaire', reason: WHY.fr } },
    reinstate: { name: 'Réintégration universitaire', to: 'Monsieur le Doyen', labels: { org: 'Université / faculté', position: 'Niveau et spécialité', reason: 'Motif de l’interruption des études' } },
    enroll: { name: 'Demande d’inscription', labels: { org: 'Établissement', position: 'Inscription ou formation demandée', reason: WHY.fr } },
    unsub: { name: 'Résiliation d’un abonnement', labels: { org: 'Fournisseur du service', position: 'Service', acct: 'N° d’abonnement ou de contrat', eff: 'Date d’effet de la résiliation (facultatif)', reason: WHY.fr } },
    prosecutor: { name: 'Audience chez le procureur', to: 'Monsieur le Procureur de la République près le tribunal de', labels: { position: 'Objet de l’audience', reference: 'Affaire ou plainte (n° et date, le cas échéant)' } },
    approval: { name: 'Demande d’autorisation', labels: { org: 'Organisme', position: 'Ce qui est à approuver', reason: 'Motif ou justification (facultatif)' } },
    renewdoc: { name: 'Demande de renouvellement', labels: { org: 'Organisme concerné', position: 'Ce qui est à renouveler (carte, permis, abonnement…)', acct: 'Son numéro (le cas échéant)', eff: 'Date d’expiration', reason: WHY.fr } },
    document: { name: 'Délivrance d’un document', labels: { org: 'Organisme', position: 'Document demandé (attestation de travail, fiche de paie…)', reason: 'Usage prévu (facultatif)' } },
    reconsider: { name: 'Recours / réexamen', labels: { org: 'Organisme', position: 'Décision ou situation concernée', reference: 'Référence de la décision (n° et date)', reason: 'Motifs de la demande' } },
  },
  en: {
    job: { name: 'Job application' }, contest: { name: 'Recruitment competition' }, substitute: { name: 'Substitute teacher' }, worker: { name: 'Worker / vocational staff' },
    internship: { name: 'Internship request' }, renew: { name: 'Employment contract renewal' },
    resign: { name: 'Resignation', labels: { org: 'Organisation', position: 'Current position', eff: 'Effective date of resignation (optional)', reason: 'Reason for resigning (optional)' } },
    transfer: { name: 'Transfer request', labels: { org: 'Current organisation', position: 'Current position', target: 'Requested destination', reason: 'Reason for the transfer (optional)' } },
    leave: { name: 'Leave request', labels: { org: 'Employer', position: 'Type of leave (annual, sick, unpaid…)', eff: 'From', eff2: 'To', reason: WHY.en } },
    booklet: { name: 'Booklet request', labels: { org: 'Issuing body (post office, bank, town hall…)', position: 'Name of the booklet', reason: WHY.en } },
    closepost: { name: 'Close postal account', to: 'The Postmaster', labels: { org: 'Post office (where the account is held)', acct: 'Postal account number', reason: WHY.en } },
    closebank: { name: 'Close bank account', to: 'The Branch Manager', labels: { org: 'Bank / branch', acct: 'Bank account number', reason: WHY.en } },
    reinstate: { name: 'University reinstatement', to: 'The Dean', labels: { org: 'University / faculty', position: 'Level and field of study', reason: 'Reason for the break in studies' } },
    enroll: { name: 'Enrolment request', labels: { org: 'Institution', position: 'Enrolment or training requested', reason: WHY.en } },
    unsub: { name: 'Cancel a subscription', labels: { org: 'Service provider', position: 'Service', acct: 'Subscription or contract number', eff: 'Effective date of cancellation (optional)', reason: WHY.en } },
    prosecutor: { name: 'Meeting with the prosecutor', to: 'The Public Prosecutor at the Court of', labels: { position: 'Subject of the meeting', reference: 'Case or complaint (number and date, if any)' } },
    approval: { name: 'Request for approval', labels: { org: 'Body', position: 'What needs approval', reason: 'Reason or justification (optional)' } },
    renewdoc: { name: 'Renewal request', labels: { org: 'Body concerned', position: 'What is to be renewed (card, licence, subscription…)', acct: 'Its number (if any)', eff: 'Expiry date', reason: WHY.en } },
    document: { name: 'Request for a document', labels: { org: 'Body', position: 'Document requested (work certificate, payslip…)', reason: 'Purpose (optional)' } },
    reconsider: { name: 'Appeal / reconsideration', labels: { org: 'Body', position: 'Decision or situation concerned', reference: 'Decision reference (number and date)', reason: 'Grounds of the request' } },
  },
};

/* ---------- subjects ---------- */
type V = Record<string, string> & { female: boolean };
export const SUBJECTS_L: Record<'fr' | 'en', Record<string, (v: V) => string>> = {
  fr: {
    job: v => `Demande d’emploi au poste de ${or(v.position)}`,
    contest: v => `Candidature au concours de recrutement au grade de ${or(v.position)}`,
    substitute: v => `Demande d’emploi en qualité d’enseignant${v.female ? 'e remplaçante' : ' remplaçant'} en ${or(v.position)}`,
    worker: v => `Demande d’emploi en qualité de ${or(v.position)}`,
    internship: v => `Demande de stage dans le domaine de ${or(v.position)}`,
    renew: () => 'Demande de renouvellement de contrat de travail',
    resign: () => 'Démission',
    transfer: v => `Demande de mutation${v.target ? ` vers ${v.target}` : ''}`,
    leave: v => `Demande de congé ${or(v.position)}`,
    booklet: v => `Demande d’obtention de ${or(v.position, 'carnet ...............')}`,
    closepost: () => 'Demande de clôture de mon compte CCP',
    closebank: () => 'Demande de clôture de mon compte bancaire',
    reinstate: () => 'Demande de réintégration universitaire',
    enroll: v => `Demande d’inscription en ${or(v.position)}`,
    unsub: v => `Résiliation de l’abonnement au service ${or(v.position)}`,
    prosecutor: () => 'Demande d’audience auprès de Monsieur le Procureur de la République',
    approval: v => `Demande d’autorisation pour ${or(v.position)}`,
    renewdoc: v => `Demande de renouvellement de ${or(v.position)}`,
    document: v => `Demande de délivrance de ${or(v.position)}`,
    reconsider: v => `Demande de réexamen : ${or(v.position)}`,
  },
  en: {
    job: v => `Application for the position of ${or(v.position)}`,
    contest: v => `Application to the recruitment competition for the grade of ${or(v.position)}`,
    substitute: v => `Application for a substitute teaching post in ${or(v.position)}`,
    worker: v => `Application for employment as ${or(v.position)}`,
    internship: v => `Request for an internship in ${or(v.position)}`,
    renew: () => 'Request to renew my employment contract',
    resign: () => 'Resignation',
    transfer: v => `Request for transfer${v.target ? ` to ${v.target}` : ''}`,
    leave: v => `Request for ${or(v.position)} leave`,
    booklet: v => `Request for ${or(v.position, '...............')}`,
    closepost: () => 'Request to close my postal current account',
    closebank: () => 'Request to close my bank account',
    reinstate: () => 'Request for reinstatement at university',
    enroll: v => `Request for enrolment in ${or(v.position)}`,
    unsub: v => `Cancellation of my ${or(v.position)} subscription`,
    prosecutor: () => 'Request for a meeting with the Public Prosecutor',
    approval: v => `Request for approval of ${or(v.position)}`,
    renewdoc: v => `Request to renew ${or(v.position)}`,
    document: v => `Request for ${or(v.position)}`,
    reconsider: v => `Request for reconsideration of ${or(v.position)}`,
  },
};

/* ---------- body ---------- */
/* ---------- wording models of a written request: the same facts, a different tone ---------- */
/** Ids starting with w are the user's own wordings (wording-user.ts). */
export type Model = '' | 'short' | 'formal' | 'plea' | 'direct' | 'salam' | 'urgent' | 'thanks' | 'pledge' | 'complete' | `w${string}`;
export const MODELS: { id: Model; ar: string; fr: string; en: string }[] = [
  { id: '', ar: 'عادي', fr: 'Standard', en: 'Standard' },
  { id: 'short', ar: 'موجز', fr: 'Court', en: 'Short' },
  { id: 'formal', ar: 'رسمي مطوّل', fr: 'Très formel', en: 'Very formal' },
  { id: 'plea', ar: 'إنساني (مراعاة الظروف)', fr: 'Humain (situation personnelle)', en: 'Personal (circumstances)' },
  { id: 'direct', ar: 'مباشر', fr: 'Direct', en: 'Direct' },
  { id: 'salam', ar: 'ببدء السلام والتحية', fr: 'Avec formule de salutation', en: 'With a greeting' },
  { id: 'urgent', ar: 'مستعجل', fr: 'Urgent', en: 'Urgent' },
  { id: 'thanks', ar: 'شكر مسبق', fr: 'Remerciement anticipé', en: 'Thanks in advance' },
  { id: 'pledge', ar: 'مع تعهد بالالتزام', fr: 'Avec engagement', en: 'With a commitment' },
  { id: 'complete', ar: 'نموذج شامل', fr: 'Modèle complet', en: 'Complete model' },
];
export const modelOf = (k: Record<string, string> | undefined): Model => (MODELS.some(m => m.id && m.id === k?.model) ? (k!.model as Model) : '');
/** open: first sentence (gets what is asked); closing: last lines; extra: replaces the usual closing remark ('' removes it). */
export type ModelTxt = { open: (ask: string) => string; closing: (madam: boolean, female: boolean) => string; extra: string };
export const MODEL_TXT: Record<DLang, Record<Exclude<Model, ''>, ModelTxt>> = {
  ar: {
    short: { open: ask => `أتقدم إلى سيادتكم بطلبي هذا، والمتمثل في ${ask}.`, closing: m => `وتقبلوا ${m ? 'سيدتي' : 'سيدي'} فائق الاحترام.`, extra: '' },
    formal: { open: ask => `يشرفني أن أرفع إلى سيادتكم الكريمة طلبي هذا، والمتمثل في ${ask}، آملا أن يحظى باهتمامكم الكريم.`, closing: m => `وفي الختام، تفضلوا ${m ? 'سيدتي' : 'سيدي'} بقبول فائق عبارات التقدير والاحترام.`, extra: 'وإني على أتم الاستعداد لتقديم كل ما يلزم من وثائق ومعلومات إضافية تدعم طلبي.' },
    plea: { open: ask => `أتقدم إلى سيادتكم بطلبي هذا، والمتمثل في ${ask}، وأنا على ثقة بحسن تفهمكم.`, closing: (m, f) => `${f ? 'شاكرة' : 'شاكرا'} لكم حسن تفهمكم وتعاونكم، تقبلوا ${m ? 'سيدتي' : 'سيدي'} فائق التقدير والاحترام.`, extra: 'وأرجو من سيادتكم مراعاة ظروفي الشخصية والاجتماعية عند دراسة طلبي، ولكم مني جزيل الشكر والامتنان.' },
    direct: { open: ask => `أطلب من سيادتكم ${ask}.`, closing: () => 'تفضلوا بقبول فائق الاحترام والتقدير.', extra: '' },
    salam: { open: ask => `السلام عليكم ورحمة الله وبركاته، أما بعد، فأتقدم إلى سيادتكم بطلبي هذا، والمتمثل في ${ask}.`, closing: m => `وتفضلوا ${m ? 'سيدتي' : 'سيدي'} بقبول فائق الاحترام والتقدير، والسلام عليكم ورحمة الله وبركاته.`, extra: '' },
    urgent: { open: ask => `أتقدم إلى سيادتكم بطلبي هذا، والمتمثل في ${ask}، وأرجو التكرم بالنظر فيه في أقرب الآجال نظرا لاستعجال الأمر.`, closing: (m, f) => `${f ? 'شاكرة' : 'شاكرا'} لكم سرعة استجابتكم، تقبلوا ${m ? 'سيدتي' : 'سيدي'} فائق التقدير والاحترام.`, extra: 'وأرجو أن يحظى طلبي بالأولوية لما للأمر من استعجال.' },
    thanks: { open: ask => `أتقدم إلى سيادتكم بطلبي هذا، والمتمثل في ${ask}، مع جزيل الشكر سلفا على حسن اهتمامكم.`, closing: m => `ولكم مني ${m ? 'سيدتي' : 'سيدي'} خالص الشكر والتقدير مسبقا على تعاونكم.`, extra: '' },
    pledge: { open: ask => `أتقدم إلى سيادتكم بطلبي هذا، والمتمثل في ${ask}.`, closing: m => `وتفضلوا ${m ? 'سيدتي' : 'سيدي'} بقبول فائق الاحترام والتقدير.`, extra: 'وأتعهد بالالتزام بكل الشروط والإجراءات المعمول بها، وبتقديم كل ما يُطلب مني من وثائق.' },
    complete: { open: ask => `لي عظيم الشرف أن أتقدم إلى سيادتكم المحترمة بهذا الطلب، قصد ${ask}.`, closing: m => `وفي انتظار ردكم، تقبلوا مني، ${m ? 'سيدتي' : 'سيدي'}، فائق عبارات الاحترام والتقدير.`, extra: 'وأرجو من سيادتكم الموقرة قبول طلبي ودراسته وفقا للشروط والإجراءات المعمول بها.' },
  },
  fr: {
    short: { open: ask => `Je vous demande ${ask}.`, closing: m => `Veuillez agréer, ${m ? 'Madame' : 'Monsieur'}, mes salutations distinguées.`, extra: '' },
    formal: { open: ask => `J’ai l’honneur de solliciter de votre haute bienveillance ${ask}.`, closing: m => `Dans l’attente de votre décision, je vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, l’expression de ma très haute considération.`, extra: 'Je me tiens à votre entière disposition pour vous fournir toute pièce ou information complémentaire.' },
    plea: { open: ask => `Je me permets de vous demander ${ask}, et je compte sur votre compréhension.`, closing: m => `En vous remerciant de votre compréhension, je vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, mes salutations respectueuses.`, extra: 'Je vous prie de bien vouloir tenir compte de ma situation personnelle et familiale lors de l’examen de ma demande, et vous en remercie vivement.' },
    direct: { open: ask => `Par la présente, je vous demande ${ask}.`, closing: m => `Je vous remercie par avance et vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, mes salutations distinguées.`, extra: '' },
    salam: { open: ask => `Je vous présente mes respectueuses salutations et me permets de vous demander ${ask}.`, closing: m => `Avec mes respectueuses salutations, je vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, l’expression de ma considération distinguée.`, extra: '' },
    urgent: { open: ask => `Je vous demande ${ask}, et vous prie de bien vouloir examiner ma demande dans les meilleurs délais, la situation étant urgente.`, closing: m => `En vous remerciant de votre diligence, je vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, mes salutations distinguées.`, extra: 'Je vous serais reconnaissant de bien vouloir traiter ma demande en priorité, compte tenu de son caractère urgent.' },
    thanks: { open: ask => `Je me permets de vous demander ${ask}, et vous remercie par avance de l’attention que vous porterez à ma demande.`, closing: m => `Avec mes remerciements anticipés, je vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, mes salutations distinguées.`, extra: '' },
    pledge: { open: ask => `Je vous demande ${ask}.`, closing: m => `Veuillez agréer, ${m ? 'Madame' : 'Monsieur'}, mes salutations distinguées.`, extra: 'Je m’engage à respecter les conditions et procédures en vigueur et à fournir toute pièce qui me sera demandée.' },
    complete: { open: ask => `J’ai le grand honneur de vous adresser la présente demande afin d’obtenir ${ask}.`, closing: m => `Dans l’attente de votre réponse, je vous prie d’agréer, ${m ? 'Madame' : 'Monsieur'}, l’expression de mon profond respect et de ma haute considération.`, extra: 'Je vous prie de bien vouloir accepter ma demande et l’examiner conformément aux conditions et procédures en vigueur.' },
  },
  en: {
    short: { open: ask => `I ask you ${ask}.`, closing: () => 'Yours faithfully,', extra: '' },
    formal: { open: ask => `I respectfully write to ask you ${ask}, and I would be most grateful for your kind consideration.`, closing: () => 'I thank you for your kind attention and remain,\nYours faithfully,', extra: 'I remain at your disposal to provide any further documents or information.' },
    plea: { open: ask => `I am writing to ask you ${ask}, and I trust in your understanding.`, closing: () => 'Thank you for your understanding and kind consideration.\nYours faithfully,', extra: 'I kindly ask you to take my personal and family circumstances into account when reviewing my request, and I thank you sincerely.' },
    direct: { open: ask => `I hereby ask you ${ask}.`, closing: () => 'Thank you.\nYours faithfully,', extra: '' },
    salam: { open: ask => `With my respectful greetings, I write to ask you ${ask}.`, closing: () => 'With my kind regards and respect,\nYours faithfully,', extra: '' },
    urgent: { open: ask => `I am writing to ask you ${ask}, and I kindly ask you to consider it as soon as possible, as the matter is urgent.`, closing: () => 'Thank you for your prompt attention.\nYours faithfully,', extra: 'I would be grateful if my request could be given priority because of its urgency.' },
    thanks: { open: ask => `I am writing to ask you ${ask}, and I thank you in advance for your kind attention.`, closing: () => 'With my sincere thanks in advance,\nYours faithfully,', extra: '' },
    pledge: { open: ask => `I am writing to ask you ${ask}.`, closing: () => 'Thank you.\nYours faithfully,', extra: 'I undertake to comply with the applicable conditions and procedures and to provide any document that may be requested.' },
    complete: { open: ask => `I have the great honour to submit this request to you in order to ask you ${ask}.`, closing: () => 'I look forward to your reply and thank you for your kind attention.\nYours faithfully,', extra: 'I kindly ask you to accept my request and review it in accordance with the applicable conditions and procedures.' },
  },
};
export const CLOSING_L = {
  fr: (madam: boolean) => `Dans l’attente de votre réponse favorable, je vous prie d’agréer, ${madam ? 'Madame' : 'Monsieur'}, l’expression de mes salutations distinguées.`,
  en: (_madam: boolean) => `Thank you for your time and consideration. I look forward to your reply.\nYours faithfully,`,
};
/** Non-job types: what is asked (starting right after "I have the honour to ask you" / "I am writing to ask you"), why, and a closing remark. */
export function otherAskL(l: 'fr' | 'en', v: V, eff: string, eff2: string): { ask: string; why?: string; more?: string } {
  const pos = or(v.position), reason = v.reason?.trim(), acct = v.acct?.trim(), org = v.org?.trim();
  const fr = l === 'fr', at = org ? (fr ? ` au sein de ${org}` : ` at ${org}`) : '';
  const e = v.female ? 'e' : '';
  const because = reason ? (fr ? `Motif : ${reason}.` : `Reason: ${reason}.`) : undefined;
  const t = (a: string, b: string) => (fr ? a : b);
  switch (v.type) {
    case 'resign': return { ask: t(`d’accepter ma démission de mon poste de ${pos}${at}${eff ? ` à compter du ${eff}` : ''}`, `to accept my resignation from my position as ${pos}${at}${eff ? ` with effect from ${eff}` : ''}`), why: reason ? because : t('Cette décision est motivée par des raisons personnelles.', 'This decision is for personal reasons.'), more: t(`Je reste disposé${e} à transmettre les dossiers et missions en cours selon les procédures en vigueur, et je vous remercie de l’opportunité qui m’a été offerte de travailler à vos côtés.`, 'I am ready to hand over my current duties and files according to the applicable procedures, and I thank you for the opportunity to work with you.') };
    case 'transfer': return { ask: t(`de bien vouloir me muter de mon poste de ${pos}${at} vers ${or(v.target)}`, `to transfer me from my position as ${pos}${at} to ${or(v.target)}`), why: reason ? because : t('Cette demande est motivée par des raisons personnelles et familiales.', 'This request is for personal and family reasons.'), more: t(`Je vous prie de bien vouloir accueillir favorablement ma demande ; je me tiens prêt${e} à fournir tout justificatif nécessaire.`, 'I would be grateful for your favourable consideration, and I am ready to provide any supporting documents.') };
    case 'leave': return { ask: t(`de m’accorder un congé ${pos}${eff && eff2 ? ` du ${eff} au ${eff2}` : eff ? ` à compter du ${eff}` : eff2 ? ` jusqu’au ${eff2}` : ''}`, `to grant me ${pos} leave${eff && eff2 ? ` from ${eff} to ${eff2}` : eff ? ` starting on ${eff}` : eff2 ? ` until ${eff2}` : ''}`), why: because, more: t('Je m’engage à reprendre mes fonctions dès la fin de ce congé.', 'I undertake to resume my duties as soon as the leave ends.') };
    case 'booklet': return { ask: t(`de me délivrer ${or(v.position, 'le carnet ...............')}${at}`, `to issue me ${or(v.position, 'the booklet ...............')}${at}`), why: reason ? because : t('J’en ai besoin.', 'I need it.') };
    case 'closepost': return { ask: t(`de clôturer mon compte CCP n° ${or(acct)}${org ? ` ouvert auprès de ${org}` : ''}`, `to close my postal current account no. ${or(acct)}${org ? ` held at ${org}` : ''}`), why: reason ? because : t('Cette demande répond à ma volonté personnelle.', 'This is my personal wish.'), more: t('Je vous prie de me remettre le solde éventuel du compte et de régler les formalités selon la procédure en vigueur.', 'Please pay out any remaining balance and complete the formalities according to the applicable procedure.') };
    case 'closebank': return { ask: t(`de clôturer mon compte bancaire n° ${or(acct)}${org ? ` ouvert auprès de ${org}` : ''}`, `to close my bank account no. ${or(acct)}${org ? ` held at ${org}` : ''}`), why: reason ? because : t('Cette demande répond à ma volonté personnelle.', 'This is my personal wish.'), more: t('Je m’engage à restituer le chéquier et la carte bancaire liés au compte, et vous prie de me remettre le solde éventuel ainsi qu’une attestation de clôture.', 'I undertake to return the chequebook and bank card linked to the account, and ask you to pay out any remaining balance and provide a closure certificate.') };
    case 'reinstate': return { ask: t(`de bien vouloir me réintégrer à l’université afin de poursuivre mes études en ${or(v.position, 'niveau et spécialité ..........')}${at}`, `to reinstate me at the university so that I can continue my studies in ${or(v.position, 'level and field ..........')}${at}`), why: t(`J’ai interrompu mes études ${reason ? `en raison de ${reason}` : 'pour des raisons particulières'}.`, `I interrupted my studies ${reason ? `because of ${reason}` : 'for personal reasons'}.`), more: t('Je souhaite reprendre mon parcours et achever ma formation universitaire, dans le respect du règlement intérieur de l’établissement.', 'I wish to resume my course and complete my university education, in compliance with the institution’s internal rules.') };
    case 'enroll': return { ask: t(`de bien vouloir m’inscrire en ${pos}${at}`, `to enrol me in ${pos}${at}`), why: because };
    case 'unsub': return { ask: t(`de résilier mon abonnement au service ${pos}${org ? ` auprès de ${org}` : ''}${acct ? ` (n° d’abonnement : ${acct})` : ''}${eff ? ` à compter du ${eff}` : ''}`, `to cancel my subscription to the ${pos} service${org ? ` with ${org}` : ''}${acct ? ` (subscription no. ${acct})` : ''}${eff ? ` with effect from ${eff}` : ''}`), why: reason ? because : t('Cette demande répond à ma volonté personnelle.', 'This is my personal wish.'), more: t('Je vous prie de suspendre le service ainsi que toute facturation ou prélèvement correspondant, et de me le confirmer par écrit.', 'Please stop the service and any related billing or deductions, and confirm this to me in writing.') };
    case 'prosecutor': return { ask: t(`de m’accorder une audience afin de vous exposer l’objet suivant : ${pos}`, `to grant me a meeting so that I can present the following matter: ${pos}`), why: v.reference ? t('Cette demande concerne l’affaire ou la plainte citée en référence.', 'This concerns the case or complaint cited in the reference.') : undefined, more: t('Je me tiens à votre disposition à la date qu’il vous plaira de fixer, et vous remercie de votre compréhension.', 'I am available at whatever time you set, and I thank you for your understanding.') };
    case 'approval': return { ask: t(`de bien vouloir approuver ${pos}${at}`, `to approve ${pos}${at}`), why: because, more: t('Je vous remercie de bien vouloir examiner ma demande avec bienveillance.', 'I would be grateful if you would give my request your kind consideration.') };
    case 'renewdoc': return { ask: t(`de renouveler ${pos}${acct ? ` n° ${acct}` : ''}${eff ? `, qui expire le ${eff}` : ''}${at}`, `to renew my ${pos}${acct ? ` no. ${acct}` : ''}${eff ? `, which expires on ${eff}` : ''}${at}`), why: because };
    case 'document': return { ask: t(`de me délivrer ${pos}${at}`, `to provide me with ${pos}${at}`), why: reason ? t(`J’en ai besoin pour ${reason}.`, `I need it for ${reason}.`) : t('J’en ai besoin pour mes démarches.', 'I need it for my own purposes.') };
    default: return { ask: t(`de réexaminer ${pos}${at}${v.reference ? ', objet de la décision citée en référence' : ''}`, `to reconsider ${pos}${at}${v.reference ? ', the subject of the decision cited in the reference' : ''}`), why: because, more: t('Je vous prie d’étudier ma demande attentivement et de bien vouloir me rendre justice.', 'I ask you to study my request carefully and to treat it fairly.') };
  }
}

/** Job types: what is asked + the closing paragraph. */
export function jobAskL(l: 'fr' | 'en', v: V): string {
  const fr = l === 'fr', f = v.female, pos = or(v.position), org = or(v.org, fr ? 'votre établissement' : 'your organisation');
  const sub = fr ? `enseignant${f ? 'e remplaçante' : ' remplaçant'}` : 'substitute teacher';
  const a: Record<string, [string, string]> = {
    job: [`de bien vouloir m’engager au poste de ${pos} au sein de ${org}`, `to consider me for the position of ${pos} at ${org}`],
    contest: [`de bien vouloir accepter mon dossier de candidature au concours de recrutement au grade de ${pos}${v.reference ? ', objet de l’annonce citée en référence' : ''}`, `to accept my application to the recruitment competition for the grade of ${pos}${v.reference ? ', as per the announcement cited in the reference' : ''}`],
    substitute: [`de bien vouloir me recruter en qualité d’${sub} en ${pos} au sein de ${org}`, `to hire me as a ${sub} of ${pos} at ${org}`],
    worker: [`de bien vouloir m’employer en qualité de ${pos} au sein de ${org}`, `to employ me as ${pos} at ${org}`],
    internship: [`de bien vouloir m’accepter pour un stage pratique dans le domaine de ${pos} au sein de ${org}`, `to accept me for a practical internship in ${pos} at ${org}`],
    renew: [`de bien vouloir renouveler mon contrat de travail au poste de ${pos} au sein de ${org}`, `to renew my employment contract as ${pos} at ${org}`],
  };
  return a[v.type][fr ? 0 : 1];
}
export function jobBodyL(l: 'fr' | 'en', v: V, certs: string[], needCert: boolean, madam: boolean, model: Model = ''): string[] {
  const fr = l === 'fr', f = v.female, mt = model ? MODEL_TXT[l][model] : undefined;
  const p: string[] = [mt ? mt.open(jobAskL(l, v)) : fr ? `J’ai l’honneur de vous demander ${jobAskL(l, v)}.` : `I am writing to ask you ${jobAskL(l, v)}.`];
  if (certs.length === 1 || (!certs.length && needCert)) p.push(fr ? `Je suis titulaire du diplôme suivant : ${certs[0] ?? DOTS}.` : `I hold the following qualification: ${certs[0] ?? DOTS}.`);
  else if (certs.length > 1) { p.push(fr ? 'Je suis titulaire des diplômes suivants :' : 'I hold the following qualifications:'); certs.forEach(c => p.push(`- ${c}`)); }
  if (v.experience) { const x = v.experience.replace(/\.+$/, ''); p.push(fr ? `Expérience professionnelle : ${x}.` : `Professional experience: ${x}.`); }
  if (!f && v.military === 'done') p.push(fr ? 'J’ai accompli mes obligations envers le service national.' : 'I have completed my national service.');
  if (!f && v.military === 'exempt') p.push(fr ? 'Je suis dispensé des obligations du service national.' : 'I am exempt from national service.');
  if (!f && v.military === 'deferred') p.push(fr ? 'Ma situation vis-à-vis du service national : sursitaire.' : 'My national service status: deferred.');
  const ready = v.type === 'renew' ? (fr ? 'J’ai toujours accompli mes missions avec sérieux et assiduité et souhaite poursuivre mon travail à vos côtés.' : 'I have always carried out my duties seriously and diligently, and I wish to continue working with you.')
    : v.type === 'internship' ? (fr ? 'Je souhaite ainsi mettre en pratique mes connaissances théoriques et acquérir une expérience de terrain, dans le respect du règlement intérieur.' : 'I wish to apply my theoretical knowledge and gain practical experience, while respecting the internal rules.')
    : (fr ? `Je suis tout à fait disposé${f ? 'e' : ''} à accomplir les missions qui me seront confiées avec sérieux et rigueur.` : 'I am fully prepared to carry out the duties entrusted to me with seriousness and discipline.');
  const last = mt ? mt.extra : ready; if (last) p.push(last);
  p.push(mt ? mt.closing(madam, !!f) : CLOSING_L[l](madam));
  return p;
}
export const certTextL = (l: 'fr' | 'en', c: { d: string; s: string; i: string; y: string }) => l === 'fr'
  ? `${or(c.d)}${c.s ? `, spécialité ${c.s}` : ''}${c.i ? `, délivré par ${c.i}` : ''}${c.y ? ` en ${c.y}` : ''}`
  : `${or(c.d)}${c.s ? ` in ${c.s}` : ''}${c.i ? ` from ${c.i}` : ''}${c.y ? ` (${c.y})` : ''}`;
/** Opening sentence for the non-job types. */
export const OPEN_L = {
  fr: (ask: string) => `J’ai l’honneur de vous demander ${ask}.`,
  en: (ask: string) => `I am writing to ask you ${ask}.`,
};

/* ---------- honour declaration ---------- */
export type HonorWords = {
  state: string; title: string; lead: string; decl: string; closing: string; sign: string; mr: string; mrs: string; born: (f: boolean) => string; place: string;
  holder: (f: boolean) => string; issued: string; commune: string; at: (city: string, date: string) => string;
};
export const HONOR_WORDS: Record<'fr' | 'en', HonorWords> = {
  fr: { state: 'République Algérienne Démocratique et Populaire', title: 'Déclaration sur l’honneur', lead: 'Je soussigné(e) :', decl: 'Je déclare sur l’honneur et sous ma pleine responsabilité que :', closing: 'Cette déclaration est établie pour servir et valoir ce que de droit.', sign: 'Signature :', mr: 'Monsieur', mrs: 'Madame', born: f => (f ? 'née' : 'né'), place: 'à', holder: f => (f ? 'titulaire' : 'titulaire'), issued: 'délivrée le', commune: 'par la commune', at: (c, d) => `Fait à ${c}, le ${d}` },
  en: { state: 'People’s Democratic Republic of Algeria', title: 'Declaration on Honour', lead: 'I, the undersigned:', decl: 'I solemnly declare on my honour and under my full responsibility that:', closing: 'I make this declaration to be used wherever legally required.', sign: 'Signature:', mr: 'Mr', mrs: 'Mrs', born: () => 'born', place: 'in', holder: () => 'holder', issued: 'issued on', commune: 'by the municipality of', at: (c, d) => `Done at ${c} on ${d}` },
};
export const HONOR_CLOSINGS_L: Record<'fr' | 'en', string[]> = {
  fr: ['Cette déclaration est établie pour servir et valoir ce que de droit.', 'J’assume l’entière responsabilité légale de l’exactitude de la présente déclaration.', 'La présente déclaration est établie pour être utilisée dans les limites permises par la loi.'],
  en: ['I make this declaration to be used wherever legally required.', 'I accept full legal responsibility for the accuracy of this declaration.', 'This declaration is made for use as permitted by law.'],
};
export const HONOR_LINES_L: Record<'fr' | 'en', string[]> = {
  fr: [
    'Je ne suis employé(e) dans aucune institution ou administration, publique ou privée.', 'Je n’exerce aucune activité professionnelle et ne perçois aucun salaire ni bourse.', 'Je suis sans emploi et sans revenu stable.',
    'Je ne bénéficie ni d’allocation chômage ni d’aucune autre aide sociale.', 'Je n’ai jamais fait l’objet d’une condamnation judiciaire incompatible avec le poste demandé.', 'Je jouis de tous mes droits civils.',
    'Je réside à l’adresse mentionnée dans mon dossier.', 'Toutes les informations et pièces de mon dossier sont exactes et conformes aux originaux.', 'Je ne me suis pas porté(e) candidat(e) au même poste dans un autre établissement.',
    'Je ne suis pas retraité(e) et ne perçois aucune pension de retraite.', 'Je ne suis pas marié(e).', 'Je ne bénéficie ni d’un logement social ni d’aucune aide publique au logement.', 'J’ai perdu le document mentionné et ne l’ai pas retrouvé.',
  ],
  en: [
    'I am not employed by any public or private institution or administration.', 'I do not carry out any professional activity and receive no salary or grant.', 'I am unemployed and have no stable income.',
    'I receive neither unemployment benefit nor any other social assistance.', 'I have never been subject to a court ruling incompatible with the position applied for.', 'I enjoy all my civil rights.',
    'I live at the address stated in my file.', 'All the information and documents in my file are accurate and true to the originals.', 'I have not applied for the same position in any other institution.',
    'I am not retired and receive no retirement pension.', 'I am not married.', 'I do not benefit from social housing or any public housing support.', 'I have lost the document in question and have not found it.',
  ],
};

/* ---------- suggestions for the other languages ---------- */
export const ATTACH_L: Record<'fr' | 'en', string[]> = {
  fr: ['Curriculum vitae', 'Copie de la carte d’identité nationale', 'Copie du diplôme', 'Relevé de notes', 'Extrait de naissance', 'Certificat de résidence', 'Attestation de travail', 'Copie du permis de conduire', 'Situation vis-à-vis du service national', 'Photos d’identité', 'Certificat médical', 'Extrait du casier judiciaire n° 3', 'Copie de l’annonce'],
  en: ['Curriculum vitae', 'Copy of national ID card', 'Copy of diploma', 'Transcript of grades', 'Birth certificate', 'Certificate of residence', 'Work certificate', 'Copy of driving licence', 'National service status certificate', 'Passport photos', 'Medical certificate', 'Criminal record extract no. 3', 'Copy of the announcement'],
};
export const RECIPIENT_L: Record<'fr' | 'en', string[]> = {
  fr: ['Monsieur le Directeur', 'Madame la Directrice', 'Monsieur le Directeur des ressources humaines', 'Monsieur le Directeur général', 'Monsieur le Président de l’APC', 'Monsieur le Chef de daïra', 'Monsieur le Wali de la wilaya de ....', 'Monsieur le Directeur de l’éducation de la wilaya de ....', 'Monsieur le Doyen de la faculté de ....'],
  en: ['The Director', 'The Human Resources Director', 'The General Manager', 'The Mayor', 'The Head of the District', 'The Governor of the Province of ....', 'The Director of Education of the Province of ....', 'The Dean of the Faculty of ....'],
};
export const REASON_L: Record<'fr' | 'en', string[]> = {
  fr: ['Raisons personnelles', 'Raisons familiales', 'Raisons de santé', 'Poursuite des études', 'Changement de lieu de résidence', 'Perte du document', 'Fin de validité'],
  en: ['Personal reasons', 'Family reasons', 'Health reasons', 'Continuing my studies', 'Moving to another place', 'Loss of the document', 'Expiry of validity'],
};
export const LINES_L: Record<'fr' | 'en', string[]> = {
  fr: ['Je réside dans la même commune.', 'Je maîtrise l’outil informatique.', 'Je suis titulaire du permis de conduire.', 'Je suis disposé(e) à travailler en horaires alternés.', 'Je suis actuellement sans emploi et à la recherche d’un poste.', 'Je m’engage à respecter le règlement intérieur de l’établissement.'],
  en: ['I live in the same municipality.', 'I am comfortable with computers.', 'I hold a driving licence.', 'I am willing to work shifts.', 'I am currently unemployed and looking for a job.', 'I undertake to respect the internal rules of the organisation.'],
};
