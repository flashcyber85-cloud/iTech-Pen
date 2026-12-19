// Payslip suggestions that follow the employer, the employee's status and gender, and the job.
// Only names are offered: no amount, no rate, and nothing is added without a click.
import type { PayLang } from './pay';

export type EType = 'company' | 'public' | 'person' | 'assoc' | 'ship' | 'farm' | 'health' | 'school';
export type Status = '' | 'fonct' | 'contract' | 'worker' | 'appr' | 'sailor';
export const etypeOf = (k: Record<string, string>): EType => (k.etype === 'public' || k.etype === 'person' || k.etype === 'assoc' || k.etype === 'ship' || k.etype === 'farm' || k.etype === 'health' || k.etype === 'school' ? k.etype : 'company');
/** The chosen status; until one is chosen a public employer means "موظف" and a private person means "عامل". */
export function statusOf(k: Record<string, string>): Status {
  if (k.status === 'fonct' || k.status === 'contract' || k.status === 'worker' || k.status === 'appr' || k.status === 'sailor') return k.status;
  if (k.status === 'none') return '';
  return k.etype === 'public' ? 'fonct' : k.etype === 'person' ? 'worker' : k.etype === 'ship' ? 'sailor' : k.etype === 'farm' ? 'worker' : '';
}

type Two = Record<PayLang, string>;
type Lists = Record<PayLang, string[]>;
const two = (fr: string, ar: string): Two => ({ fr, ar });
const lists = (fr: string, ar: string): Lists => ({ fr: fr.split('|'), ar: ar.split('|') });

export const ETYPES: Record<EType, Two> = {
  company: two('Entreprise privée', 'مؤسسة خاصة'), public: two('Administration publique', 'إدارة / مؤسسة عمومية'),
  person: two('Particulier / artisan', 'شخص (تاجر، حرفي، خواص)'), assoc: two('Association', 'جمعية'), ship: two('Armateur (pêche / navigation)', 'مجهّز (صيد / ملاحة بحرية)'),
  farm: two('Exploitation agricole', 'مستثمرة فلاحية'), health: two('Cabinet / pharmacie / clinique', 'عيادة / صيدلية / مصحة'), school: two('École privée / centre de formation', 'مدرسة خاصة / مركز تكوين'),
};
export const STATUSES: Record<Exclude<Status, ''>, Two> = {
  fonct: two('Fonctionnaire', 'موظف'), contract: two('Contractuel', 'متعاقد'), worker: two('Ouvrier / salarié', 'عامل'), appr: two('Apprenti', 'متمهن'), sailor: two('Marin / pêcheur', 'بحار / صياد'),
};

/** Wording printed on the sheet. A private company with no status keeps the words of the supplied model. */
export function payWording(k: Record<string, string>, l: PayLang) {
  const e = etypeOf(k), s = statusOf(k), f = k.sex === 'f', ar = l === 'ar';
  const employer = { company: two('Entreprise', 'المؤسسة'), public: two('Administration', 'الإدارة المستخدمة'), person: two('Employeur', 'صاحب العمل'), assoc: two('Association', 'الجمعية'), ship: two('Employeur', 'صاحب العمل'), farm: two('Exploitant', 'صاحب المستثمرة'), health: two('Employeur', 'صاحب العمل'), school: two('Établissement', 'المؤسسة') }[e][l];
  const boss = {
    company: two('Signature de l’employeur', 'إمضاء المستخدِم'), public: two('Signature de l’ordonnateur', 'إمضاء الآمر بالصرف'),
    person: two('Signature de l’employeur', 'إمضاء صاحب العمل'), assoc: two('Signature du président', 'إمضاء رئيس الجمعية'), ship: two('Signature de l’armateur', 'إمضاء المجهّز'), farm: two('Signature de l’exploitant', 'إمضاء صاحب المستثمرة'), health: two('Signature du responsable', 'إمضاء المسؤول'), school: two('Signature du directeur', 'إمضاء المدير'),
  }[e][l];
  // The short form printed on the sea-trade sheet ("L’ARMATEUR").
  const bossShort = { company: two('L’employeur', 'المستخدِم'), public: two('L’ordonnateur', 'الآمر بالصرف'), person: two('L’employeur', 'صاحب العمل'), assoc: two('Le président', 'رئيس الجمعية'), ship: two('L’armateur', 'المجهّز'), farm: two('L’exploitant', 'صاحب المستثمرة'), health: two('Le responsable', 'المسؤول'), school: two('Le directeur', 'المدير') }[e][l];
  const who = {
    '': ar ? (f ? 'العاملة' : 'العامل') : f ? 'de l’employée' : 'de l’employé',
    fonct: ar ? (f ? 'الموظفة' : 'الموظف') : 'de l’intéressé' + (f ? 'e' : ''),
    contract: ar ? (f ? 'المتعاقدة' : 'المتعاقد') : f ? 'de la contractuelle' : 'du contractuel',
    worker: ar ? (f ? 'العاملة' : 'العامل') : f ? 'de la salariée' : 'du salarié',
    appr: ar ? (f ? 'المتمهنة' : 'المتمهن') : f ? 'de l’apprentie' : 'de l’apprenti',
    sailor: ar ? 'البحار' : 'du marin',
  }[s];
  return {
    employer, boss, bossShort,
    nameLabel: ar ? `الاسم واللقب (${who})` : `Nom et prénom ${who}`,
    job: s === 'sailor' ? (ar ? 'الوظيفة' : 'Fonction') : s === 'fonct' ? (ar ? 'الرتبة / الوظيفة' : 'Grade / fonction') : s === 'appr' ? (ar ? 'تخصص التمهين' : 'Spécialité d’apprentissage') : ar ? 'المنصب المشغول' : 'Poste occupé',
    worker: ar ? `إمضاء ${who}` : `Signature ${who}`,
    copyWorker: ar ? `نسخة ${who}` : `Exemplaire ${who}`,
    copyBoss: ar ? `نسخة ${{ company: 'المستخدِم', public: 'الإدارة', person: 'صاحب العمل', assoc: 'الجمعية', ship: 'المجهّز', farm: 'صاحب المستثمرة', health: 'العيادة', school: 'المؤسسة' }[e]}` : `Exemplaire ${{ company: 'de l’employeur', public: 'de l’administration', person: 'de l’employeur', assoc: 'de l’association', ship: 'de l’armateur', farm: 'de l’exploitant', health: 'du cabinet', school: 'de l’établissement' }[e]}`,
    base: s === 'fonct' || s === 'contract' ? (ar ? 'الراتب الأساسي' : 'Traitement de base') : s === 'appr' ? (ar ? 'منحة التمهين' : 'Présalaire') : ar ? 'الأجر القاعدي' : 'Salaire de base',
    gross: s === 'fonct' || s === 'contract' ? (ar ? 'الراتب الخام' : 'TRAITEMENT BRUT') : ar ? 'الأجر الخام' : 'SALAIRE BRUT',
  };
}

type Job = { id: string; name: Two; match: RegExp; titles: Lists; gains: Lists; deds?: Lists; info?: Lists; /** names of `info` that belong to the employer block */ infoE?: Lists };
/** The first matching family wins, so the narrower ones come first. */
export const JOBS: Job[] = [
  { id: 'sea', name: two('Pêche et navigation maritime', 'الصيد والملاحة البحرية'), match: /بحار|صياد|صيد|ريس|ربان|قبطان|مجهز|ملاحه|سفينه|مركب|marin|pecheur|peche|armateur|navigation|capitaine|patron|mousse|chalutier|sardinier/,
    titles: lists('Marin pêcheur|Patron de pêche|Mécanicien de bord|Mousse|Capitaine|Second capitaine|Cuisinier de bord', 'بحار صياد|ريس (ربان) صيد|ميكانيكي السفينة|مساعد بحار|قبطان|الرجل الثاني|طباخ السفينة'),
    gains: lists('Part de pêche|Prime de navigation|Indemnité de nuit en mer|Prime de panier|Heures supplémentaires', 'حصة الصيد|منحة الإبحار|تعويض العمل الليلي في البحر|منحة الإطعام|الساعات الإضافية'),
    deds: lists('Retenue SS|Retenue FNPOS|Avance sur salaire|Absences', 'اقتطاع الضمان الاجتماعي|اقتطاع الصندوق الوطني للأعمال الاجتماعية (FNPOS)|تسبيق على الأجر|الغيابات'),
    info: lists('Activité|Port|N° employeur|Nom du navire|Immatriculation du navire|Date de naissance|Lieu de naissance|N° SS|N° du livret maritime', 'النشاط|الميناء|رقم المستخدِم|اسم السفينة|رقم تسجيل السفينة|تاريخ الازدياد|مكان الازدياد|رقم الضمان الاجتماعي|رقم الدفتر البحري'),
    infoE: lists('Activité|Port|N° employeur|Nom du navire|Immatriculation du navire', 'النشاط|الميناء|رقم المستخدِم|اسم السفينة|رقم تسجيل السفينة') },
  { id: 'edu', name: two('Enseignement', 'التربية والتعليم'), match: /استاذ|معلم|مربي|مربيه|مدرس|تربوي|مفتش التربيه|enseign|professeur|instituteur|educat/,
    titles: lists('Enseignant du primaire|Professeur d’enseignement moyen|Professeur d’enseignement secondaire|Éducatrice|Surveillant', 'أستاذ التعليم الابتدائي|أستاذ التعليم المتوسط|أستاذ التعليم الثانوي|مربية أطفال|مشرف تربوي'),
    gains: lists('Indemnité d’expérience pédagogique|Prime d’amélioration des performances pédagogiques|Indemnité de documentation pédagogique|Indemnité de qualification|Heures supplémentaires d’enseignement', 'تعويض الخبرة البيداغوجية|علاوة تحسين الأداء التربوي|تعويض التوثيق البيداغوجي|تعويض التأهيل|الساعات الإضافية للتدريس'),
    info: lists('Matière enseignée|Échelon', 'المادة المدرسة|الدرجة') },
  { id: 'health', name: two('Santé', 'الصحة'), match: /طبيب|ممرض|قابله|صيدلي|مخبر|شبه الطبي|اسعاف|صحه|medecin|docteur|infirm|sage.?femme|pharmac|laborantin|aide.?soignant|ambulanc|dentist/,
    titles: lists('Médecin|Infirmier|Aide-soignant|Sage-femme|Préparateur en pharmacie|Laborantin|Ambulancier', 'طبيب|ممرض|مساعد ممرض|قابلة|محضر في الصيدلة|مخبري|سائق سيارة إسعاف'),
    gains: lists('Indemnité de contagion|Indemnité de garde|Prime d’amélioration des performances|Indemnité de qualification|Travail de nuit', 'تعويض العدوى|تعويض المناوبة|علاوة تحسين الأداء|تعويض التأهيل|العمل الليلي'),
    info: lists('Service|Nombre de gardes', 'المصلحة|عدد المناوبات') },
  { id: 'driver', name: two('Conduite et livraison', 'السياقة والتوصيل'), match: /سائق|توصيل|موزع|chauffeur|conducteur|livreur/,
    titles: lists('Chauffeur léger|Chauffeur poids lourd|Chauffeur-livreur|Conducteur d’engins', 'سائق وزن خفيف|سائق وزن ثقيل|سائق موزع|سائق آليات'),
    gains: lists('Indemnité de conduite|Frais de mission|Prime de panier|Prime de livraison|Heures supplémentaires', 'تعويض السياقة|مصاريف المهمة|منحة الإطعام|منحة التوصيل|الساعات الإضافية'),
    deds: lists('Avance sur frais de route|Amendes à rembourser', 'تسبيق مصاريف الطريق|غرامات للتسديد'),
    info: lists('Catégorie du permis|Véhicule (matricule)', 'صنف رخصة السياقة|المركبة (رقم التسجيل)') },
  { id: 'security', name: two('Gardiennage et sécurité', 'الحراسة والأمن'), match: /حارس|حراسه|عون امن|اعوان الامن|وقايه|gardien|agent de securite|veilleur|surveillance/,
    titles: lists('Agent de sécurité|Gardien|Veilleur de nuit|Chef de poste', 'عون أمن ووقاية|حارس|حارس ليلي|رئيس مركز الحراسة'),
    gains: lists('Travail de nuit|Travail posté|Prime de panier|Jours fériés travaillés|Prime de risque', 'العمل الليلي|العمل بالمناوبة|منحة الإطعام|العمل أيام الأعياد|منحة الخطر'),
    info: lists('Site gardé|Nombre de nuits', 'الموقع المحروس|عدد الليالي') },
  { id: 'build', name: two('Bâtiment et travaux publics', 'البناء والأشغال'), match: /بناء|بناي|بناءي|مقاول|اشغال|ورشه|دهان|رصاص|سباك|حداد|نجار|مبلط|macon|chantier|coffreur|ferraill|peintre|plombier|menuisier|carreleur|btp|batiment/,
    titles: lists('Maçon|Manœuvre|Coffreur|Ferrailleur|Peintre|Plombier|Menuisier|Chef de chantier', 'بناء|عامل يدوي|نجار قوالب|حداد تسليح|دهان|رصاص (سباك)|نجار|رئيس ورشة'),
    gains: lists('Prime de chantier|Indemnité de nuisance|Prime de panier|Indemnité de transport|Heures supplémentaires|Prime de salissure', 'منحة الورشة|تعويض الضرر|منحة الإطعام|منحة النقل|الساعات الإضافية|منحة الاتساخ'),
    deds: lists('Absences (intempéries)|Outillage à rembourser', 'غيابات (سوء الأحوال الجوية)|عتاد للتسديد'),
    info: lists('Chantier|Jours travaillés', 'الورشة|أيام العمل') },
  { id: 'trade', name: two('Commerce et vente', 'التجارة والبيع'), match: /بائع|بيع|تجاري|محاسب صندوق|صراف|امين صندوق|vendeu|commercial|caissi|magasinier|امين مخزن/,
    titles: lists('Vendeur|Caissier|Commercial|Magasinier|Gérant de magasin', 'بائع|أمين صندوق|مندوب تجاري|أمين مخزن|مسير محل'),
    gains: lists('Commission sur ventes|Prime d’objectif|Indemnité de caisse|Prime de panier|Indemnité de transport', 'عمولة المبيعات|منحة تحقيق الأهداف|تعويض الصندوق|منحة الإطعام|منحة النقل'),
    deds: lists('Écart de caisse|Achats à crédit au magasin', 'فارق الصندوق|مشتريات بالدين من المحل'),
    info: lists('Point de vente', 'نقطة البيع') },
  { id: 'food', name: two('Restauration et boulangerie', 'الإطعام والمخابز'), match: /طباخ|خباز|حلواني|نادل|مطعم|مقهي|جزار|cuisini|boulanger|patissier|serveur|boucher|restaur/,
    titles: lists('Cuisinier|Boulanger|Pâtissier|Serveur|Aide-cuisinier|Boucher', 'طباخ|خباز|حلواني|نادل|مساعد طباخ|جزار'),
    gains: lists('Travail de nuit|Prime de panier|Jours fériés travaillés|Heures supplémentaires|Prime de rendement', 'العمل الليلي|منحة الإطعام|العمل أيام الأعياد|الساعات الإضافية|منحة المردودية') },
  { id: 'tech', name: two('Informatique', 'الإعلام الآلي'), match: /اعلام الي|مبرمج|مطور|شبكات|حاسوب|informati|developpeur|programmeur|reseau|web/,
    titles: lists('Développeur|Technicien informatique|Administrateur réseau|Opérateur de saisie|Infographe', 'مطور برمجيات|تقني إعلام آلي|مسير شبكات|عون رقن|مصمم غرافيك'),
    gains: lists('Prime de projet|Indemnité d’astreinte|Prime de rendement|Indemnité de téléphone et internet', 'منحة المشروع|تعويض الإلزام|منحة المردودية|تعويض الهاتف والأنترنت') },
  { id: 'industry', name: two('Industrie et maintenance', 'الصناعة والصيانة'), match: /صيانه|ميكانيك|كهربا|لحام|انتاج|مشغل الات|مصنع|mecanicien|electricien|soudeur|maintenance|production|operateur|usine/,
    titles: lists('Électricien|Mécanicien|Soudeur|Opérateur de production|Agent de maintenance', 'كهربائي|ميكانيكي|لحام|عامل إنتاج|عون صيانة'),
    gains: lists('Indemnité de nuisance|Travail posté|Prime de rendement collectif|Prime de panier|Indemnité de transport', 'تعويض الضرر|العمل بالمناوبة|منحة المردودية الجماعية|منحة الإطعام|منحة النقل'),
    info: lists('Atelier', 'الورشة') },
  { id: 'farm', name: two('Agriculture', 'الفلاحة'), match: /فلاح|فلاحي|بستاني|راعي|مربي مواشي|agricol|agriculteur|jardinier|berger|elevage/,
    titles: lists('Ouvrier agricole|Jardinier|Conducteur de tracteur|Berger', 'عامل فلاحي|بستاني|سائق جرار|راعي'),
    gains: lists('Prime de récolte|Avantage en nature|Prime de panier|Heures supplémentaires', 'منحة الجني|امتيازات عينية|منحة الإطعام|الساعات الإضافية') },
  { id: 'service', name: two('Services et entretien', 'الخدمات والنظافة'), match: /حلاق|خياط|منظف|نظافه|طهاره|غسال|مربيه منزليه|coiffeu|couturi|menage|nettoyage|entretien|blanchis/,
    titles: lists('Coiffeur|Couturière|Agent de nettoyage|Femme de ménage', 'حلاق|خياطة|عون نظافة|عاملة منزلية'),
    gains: lists('Pourcentage sur prestations|Prime de salissure|Indemnité de transport|Prime de rendement', 'نسبة من الخدمات|منحة الاتساخ|منحة النقل|منحة المردودية') },
  { id: 'office', name: two('Administration et bureau', 'الإدارة والمكتب'), match: /اداري|متصرف|سكرتير|كاتب|امانه|محاسب|موارد بشريه|مدير|مهندس|وثايقي|secretaire|comptable|administrat|assistant|directeur|ressources humaines|ingenieur|juriste|archiviste/,
    titles: lists('Secrétaire|Comptable|Agent administratif|Responsable des ressources humaines|Ingénieur|Directeur', 'كاتبة|محاسب|عون إدارة|مسؤول الموارد البشرية|مهندس|مدير'),
    gains: lists('Indemnité de responsabilité|Prime de rendement individuel|Indemnité de véhicule|Indemnité de poste supérieur', 'تعويض المسؤولية|منحة المردودية الفردية|تعويض السيارة|تعويض المنصب العالي') },
];

/** Lower case, no accents, Arabic letters unified, so "Maçon" and "أستاذة" match. */
const plain = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0655\u0640]/g, '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ئ/g, 'ي');
export const jobFamily = (job: string | undefined): Job | undefined => { const j = plain(job ?? '').trim(); return j ? JOBS.find(x => new RegExp(plain(x.match.source)).test(j)) : undefined; };

const BY_STATUS: Record<Status, { gains: Lists; deds: Lists; info: Lists }> = {
  '': { gains: lists('Indemnité d’expérience professionnelle|Prime de rendement|Prime de panier|Indemnité de transport|Heures supplémentaires|Allocations familiales|Rappel', 'تعويض الخبرة المهنية|منحة المردودية|منحة الإطعام|منحة النقل|الساعات الإضافية|المنح العائلية|مخلفات'),
    deds: lists('Cotisation sécurité sociale|IRG|Avance sur salaire|Absences', 'اشتراك الضمان الاجتماعي|الضريبة على الدخل الإجمالي|تسبيق على الأجر|الغيابات'),
    info: lists('Matricule|N° de sécurité sociale|Date de recrutement|Situation familiale|Mode de paiement|N° de compte', 'رقم التسجيل|رقم الضمان الاجتماعي|تاريخ التوظيف|الحالة العائلية|طريقة الدفع|رقم الحساب') },
  fonct: { gains: lists('Indemnité d’expérience professionnelle|Prime d’amélioration des performances|Indemnité forfaitaire de service|Allocations familiales|Prime de scolarité|Rappel', 'تعويض الخبرة المهنية|علاوة تحسين الأداء|التعويض الجزافي عن الخدمة|المنح العائلية|منحة التمدرس|مخلفات'),
    deds: lists('Cotisation sécurité sociale|Retraite|IRG|Mutuelle|Œuvres sociales|Absences', 'اشتراك الضمان الاجتماعي|التقاعد|الضريبة على الدخل الإجمالي|التعاضدية|الخدمات الاجتماعية|الغيابات'),
    info: lists('Catégorie|Échelon|N° de sécurité sociale|N° de compte CCP|Situation familiale|Nombre d’enfants', 'الصنف|الدرجة|رقم الضمان الاجتماعي|رقم الحساب البريدي|الحالة العائلية|عدد الأولاد') },
  contract: { gains: lists('Indemnité d’expérience professionnelle|Prime de rendement|Allocations familiales|Rappel', 'تعويض الخبرة المهنية|منحة المردودية|المنح العائلية|مخلفات'),
    deds: lists('Cotisation sécurité sociale|IRG|Absences', 'اشتراك الضمان الاجتماعي|الضريبة على الدخل الإجمالي|الغيابات'),
    info: lists('N° du contrat|Fin du contrat|N° de sécurité sociale|N° de compte CCP', 'رقم العقد|نهاية العقد|رقم الضمان الاجتماعي|رقم الحساب البريدي') },
  worker: { gains: lists('Prime de rendement|Prime de panier|Indemnité de transport|Heures supplémentaires|Indemnité de nuisance|Allocations familiales', 'منحة المردودية|منحة الإطعام|منحة النقل|الساعات الإضافية|تعويض الضرر|المنح العائلية'),
    deds: lists('Cotisation sécurité sociale|IRG|Avance sur salaire|Remboursement de prêt|Absences', 'اشتراك الضمان الاجتماعي|الضريبة على الدخل الإجمالي|تسبيق على الأجر|تسديد قرض|الغيابات'),
    info: lists('N° de sécurité sociale|Date de recrutement|Jours travaillés|Heures travaillées|Mode de paiement', 'رقم الضمان الاجتماعي|تاريخ التوظيف|أيام العمل|ساعات العمل|طريقة الدفع') },
  sailor: { gains: lists('Part de pêche|Prime de navigation|Prime de panier|Heures supplémentaires|Allocations familiales', 'حصة الصيد|منحة الإبحار|منحة الإطعام|الساعات الإضافية|المنح العائلية'),
    deds: lists('Retenue SS|Retenue FNPOS|Avance sur salaire|Absences', 'اقتطاع الضمان الاجتماعي|اقتطاع الصندوق الوطني للأعمال الاجتماعية (FNPOS)|تسبيق على الأجر|الغيابات'),
    info: lists('Date de naissance|Lieu de naissance|N° SS|N° du livret maritime', 'تاريخ الازدياد|مكان الازدياد|رقم الضمان الاجتماعي|رقم الدفتر البحري') },
  appr: { gains: lists('Prime de panier|Indemnité de transport', 'منحة الإطعام|منحة النقل'), deds: lists('Absences', 'الغيابات'),
    info: lists('N° du contrat d’apprentissage|Centre de formation|Maître d’apprentissage|Semestre', 'رقم عقد التمهين|مركز التكوين|معلم التمهين|السداسي') },
};
const BY_EMPLOYER: Record<EType, { names: Lists; info: Lists }> = {
  company: { names: lists('SARL |EURL |SPA |SNC |ETS ', 'ش.ذ.م.م |مؤسسة ذات الشخص الوحيد |ش.ذ.أ |مؤسسة '), info: lists('N° employeur (sécurité sociale)|Registre de commerce|NIF|Adresse de l’entreprise', 'رقم المستخدِم لدى الضمان الاجتماعي|السجل التجاري|رقم التعريف الجبائي|عنوان المؤسسة') },
  public: { names: lists('Direction de l’éducation de la wilaya de |Établissement public hospitalier de |Commune de |Université de |Direction de ', 'مديرية التربية لولاية |المؤسسة العمومية الاستشفائية |بلدية |جامعة |مديرية '), info: lists('Service|Direction|Position', 'المصلحة|المديرية|الوضعية') },
  person: { names: lists('M. |Mme |Magasin |Atelier |Boulangerie |Cabinet ', 'السيد |السيدة |محل |ورشة |مخبزة |مكتب '), info: lists('N° carte artisan|Registre de commerce|Adresse de l’employeur|N° employeur (sécurité sociale)', 'رقم بطاقة الحرفي|السجل التجاري|عنوان صاحب العمل|رقم المستخدِم لدى الضمان الاجتماعي') },
  assoc: { names: lists('Association ', 'جمعية '), info: lists('N° d’agrément|Adresse du siège', 'رقم الاعتماد|عنوان المقر') },
  farm: { names: lists('EARL |EURL |Exploitation agricole |Ferme |M. ', 'مستثمرة فلاحية |مزرعة |السيد |السيدة '), info: lists('Activité|Commune|N° employeur|N° de la carte de fellah|Superficie', 'النشاط|البلدية|رقم المستخدِم|رقم بطاقة الفلاح|المساحة') },
  health: { names: lists('Dr |Pharmacie |Clinique |Cabinet médical |Cabinet dentaire |SARL ', 'الدكتور |صيدلية |عيادة |مصحة |عيادة أسنان |ش.ذ.م.م '), info: lists('Activité|N° d’agrément|N° employeur|Adresse du cabinet', 'النشاط|رقم الاعتماد|رقم المستخدِم|عنوان العيادة') },
  school: { names: lists('École |Centre de formation |Établissement |Crèche |SARL ', 'مدرسة |مركز تكوين |مؤسسة |روضة |ش.ذ.م.م '), info: lists('Activité|N° d’agrément|N° employeur|Niveau d’enseignement', 'النشاط|رقم الاعتماد|رقم المستخدِم|الطور التعليمي') },
  ship: { names: lists('M. |Mme |Armement |SARL ', 'السيد |السيدة |مؤسسة الصيد |ش.ذ.م.م '), info: lists('Activité|Port|N° employeur|Nom du navire|Immatriculation du navire', 'النشاط|الميناء|رقم المستخدِم|اسم السفينة|رقم تسجيل السفينة') },
};
/** Info names that belong to the employer block of the sheet (employer type, or the family of the job). */
export const isEmployerInfo = (k: Record<string, string>, name: string) =>
  [...BY_EMPLOYER[etypeOf(k)].info.fr, ...BY_EMPLOYER[etypeOf(k)].info.ar, ...(jobFamily(k.job)?.infoE?.fr ?? []), ...(jobFamily(k.job)?.infoE?.ar ?? [])].includes(name);

const uniq = (a: string[]) => [...new Set(a)];
/** Job first, then status: what to offer for a list of this payslip. */
export function payIdeas(k: Record<string, string>, list: 'gains' | 'deds' | 'info', l: PayLang): { job: string[]; general: string[] } {
  const f = jobFamily(k.job), s = statusOf(k);
  const job = f?.[list]?.[l] ?? [];
  const general = uniq([...(list === 'info' ? BY_EMPLOYER[etypeOf(k)].info[l] : []), ...BY_STATUS[s][list][l]]).filter(x => !job.includes(x));
  return { job, general };
}
export const employerNames = (k: Record<string, string>, l: PayLang) => BY_EMPLOYER[etypeOf(k)].names[l];
/** Job titles: the matching family, or a few of every family that suits the employer. */
export function jobTitles(k: Record<string, string>, l: PayLang): string[] {
  const f = jobFamily(k.job);
  if (f) return f.titles[l];
  const wanted: Record<EType, string[]> = {
    company: ['office', 'trade', 'industry', 'build', 'driver', 'security', 'tech'], public: ['edu', 'health', 'office', 'security', 'driver'],
    person: ['trade', 'food', 'build', 'service', 'farm', 'driver'], assoc: ['office', 'edu', 'service', 'security'], ship: ['sea', 'food'], farm: ['farm', 'driver', 'service'], health: ['health', 'office', 'service'], school: ['edu', 'office', 'service'],
  };
  return uniq(wanted[etypeOf(k)].flatMap(id => JOBS.find(x => x.id === id)!.titles[l].slice(0, 3)));
}
