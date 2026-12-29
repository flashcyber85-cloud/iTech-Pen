import { hasLock, lockDialog, lockNow, wipeDialog } from './applock';
import { NUM_KINDS, autoAssign, decorate, initDrag, numberDialog, overlays, prepImage, registerDialog, sigDialog, syncNumber, type ExCtx } from './extras';
import { DESIG_CATS } from './desig-ideas';
import { initFrenchDates } from './datefr';
import { SYM_CATS, symCode } from './symbols';
import { addFile, getFiles, listFiles, removeAllFiles, removeFile, type CFile } from './clientfiles';
import { addModelDialog, hidden, hideModel, loadModels, restoreModels } from './talab-user';
import { CLEARABLE, clearFold } from './talab-clear';
import { Part, getWording, loadWordings, removeWording, splitText, wordingDialog } from './wording-user';
import { addLine, isExtra, isMf, lineOrder, moveLine, removeLine, setBlockFields } from './extra-fields';
import { MField, MPlace, addRow, clearValue, colsOf, delRow, fieldsOf, fixPlaces, isCustomized, blockIds, mkey, tkey, newField, placesFor, resetFields, rowsOf, saveFields, setCell, titleOf } from './model-fields';
import { applyPriceColor, priceAct, priceCard } from './prices';
import { GROUPS, GROUPS_FR, OLD_GROUP } from './talab-more';
import './style.css';
import './cv.css';
import './studio.css';
import './styles.css';
import './fonts.css';
import './themes.css';
import './data-more';
import './data-extra';
import { PackDoc, PL, packDialog } from './packs';
import { applyAutoDefaults, autoFont, baseOf, setAutoFont, clearAuto, fmtAutoSaved, hasAuto, saveDesignAuto, saveFmtAuto, switchAutoType, type AutoScope } from './autodef';
import { HONOR_DEFAULTS, HONOR_FMT, HONOR_PARTS, honorBorderOn, honorLines, honorClosings, honorHeaderOn, honorValues, renderHonor } from './honor';
import { LINES_L, DLang, MODELS, docLang, modelOf } from './doclang';
import { regender } from './gender';
import { ADMIN, ADMIN_DEFAULTS, ADMIN_DESIGNS, ADMIN_DESIGN_IDS, adminTitleKey, adminTitleDefault, adminAccent, adminDesign, adminLook, ADMIN_FMT, ADMIN_PARTS, ATYPES, adminDefaultText, adminHeaderOn, adminLang, adminLegalOn, adminType, adminValues, autoWords, defaultDocType, renderAdmin } from './admin';
import { PAY_FOOT, PAY_SIZE, PAY_TEMPLATES, SHEET_ETYPES, cents, dropSheetDefaults, money, payColor, payFoot, payInfo, payLang, payRows, payTemplate, nextPeriod, payTotals, renderPay, rowName, savePayList } from './pay';
import { INV_CLIENT_IDEAS, INV_FIELDS, INV_FMT, INV_SIZE, INV_TEMPLATES, INV_TYPES, invClientSign, invColor, invHidden, invInfo, invLang, invRate, invRows, invTemplate, invTotals, invType, invDateText, refOf, renderInv, saveInvList, setInvHidden } from './inv';
import { chkMoney, getChkBreaks, setChkBreaks, CHK_LABELED, chkLabelBold } from './chk';
import { ChkBc, chkGroups, saveChk, newBc, newBl, newRow, parseChkLines } from './chkdata';
import { ETYPES, STATUSES, employerNames, etypeOf, isEmployerInfo, jobFamily, jobTitles, payIdeas, payWording, statusOf } from './pay-ideas';
import { SALE_DEFAULTS, SALE_FMT, SALE_PARTS, SALE_WORDS, renderSale, saleDef, saleValues } from './sale';
import { ID_TYPES, identityOn, isMadam, recipientGender, genderRecipient, LABEL_KEYS, FMT_SIZES, militaryOptions, typeLabels, typeName, TYPES, emptyCert, fmtOf, headerLines, parseCerts, renderTalab, TALAB_DESIGNS, TALAB_DESIGN_IDS, talabDesign, headerAlign, saveCerts, talabBody, talabRecipient, talabSubject, talabValues, toggleFmt, typeOf, ymd } from './talab';
import * as mine from './mine';
import { CV, DEFAULT_SECTIONS, FONTS, Item, KINDS, Lang, PAPERS, PERSONAL_EXTRA, PERSONAL_MAIN, Resume, Section, fontStack, fullName, newItem, newSection, normalize, paperOf, uid } from './model';
import { t } from './i18n';
import { GOLD, ORDER, TEMPLATES, accent, boldDef, contactRows, docTitle, esc, heading, isBold, levelName, monthName, officialRows, range, renderCv, renderLetter } from './render';
import { matchAd } from './admatch';
import { Ctx, applySuggestion, isChosen, letterTexts, suggest } from './suggest';
import * as store from './store';
import * as cloud from './cloud';
import { Snap, addSnap, listSnaps } from './history';

loadModels();
loadWordings();
const pref = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const setPref = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* preference only */ } };

let ui = (['ar', 'fr', 'en'].includes(pref('ui', '')) ? pref('ui', 'ar') : 'ar') as Lang;
let resumes: Resume[] = [];
let doc: { id: string; lang: Lang; cv: CV } | null = null;
let tab = 'cv', openPersonal = true, openItem = '', mobileView = 'edit', mfEdit = false;
/** Written request / honour declaration: cards whose fields are hidden (arrow ▴ / ▾). Screen state only, never saved. */
let folded = new Set<string>();
/** Home list: type filter (pinned documents come first) and the text in the search box. */
let typeFilter = 'all', searchQ = '';
/** The group of request types shown under the horizontal group buttons (-1: the group of the chosen type). */
let tgActive = -1;
/** Undo for structural changes (delete / move / reset ...): copies of the document taken just before the change. */
const undoStack: CV[] = [];
const UNDOABLE = new Set(['clearfold', 'rolepick', 'profpick', 'wadd', 'wedit', 'wdel', 'wsave', 'nophoto', 'move', 'delsec', 'addsec', 'additem', 'delitem', 'moveitem', 'sort', 'template', 'resetcolor', 'resetcolor2', 'talabtype', 'lfadd', 'lfup', 'lfdn', 'lfdel', 'doclang', 'gender', 'addcert', 'delcert', 'movecert', 'importcert', 'talabregen', 'tmodel', 'resetdesign', 'draft', 'admintype', 'xregen', 'xdesign', 'xaccent', 'payadd', 'paydel', 'paymove', 'paytpl', 'paylang', 'payidea', 'paycolor', 'payset', 'payline', 'paycopy', 'invadd', 'invdel', 'chkadd', 'chkdel', 'chkmove', 'chkdup', 'chkpasteok', 'invmove', 'invtpl', 'invlang', 'invset', 'invtype', 'invcolor', 'invcopy', 'invidea', 'invimgdel', 'profuse', 'profpay', 'cbuse', 'tmodel']);
const DESTRUCTIVE = new Set(['delsec', 'delitem', 'delcert', 'nophoto', 'resetdesign', 'talabtype', 'doclang', 'talabregen']);
function updateUndo() { const b = $<HTMLButtonElement>('#undoBtn'); if (b) b.disabled = !undoStack.length; }
function pushUndo(prev: CV) { undoStack.push(prev); if (undoStack.length > 20) undoStack.shift(); updateUndo(); }
function undo() {
  if (!doc) return;
  const prev = undoStack.pop(); if (!prev) { toast(L('undoNone')); return; }
  doc.cv = prev; openItem = ''; changed(); form(); preview(); updateUndo(); toast(L('undoDone'));
}
let timer: number | undefined, dirty = false, queue: Promise<void> = Promise.resolve();
const app = document.querySelector<HTMLDivElement>('#app')!;
const printRoot = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'printRoot' }));
const L = (k: string) => t(k, ui);
const L2 = (k: string, lang: Lang) => t(k, lang);
const $ = <T extends Element = HTMLElement>(s: string) => app.querySelector<T>(s);

/* ---------- theme (dark mode changes the app only; the paper stays white) ---------- */
type Theme = 'light' | 'dark';
const savedTheme = pref('theme', '');
// The studio look is dark first; a person who chose light once keeps it.
let theme: Theme = savedTheme === 'light' ? 'light' : 'dark';
type UiStyle = 'studio' | 'sidebar' | 'classic' | 'glass' | 'ocean' | 'sunset' | 'forest' | 'ice' | 'prism' | 'ruby' | 'mist' | 'lagoon' | 'onyx' | 'ember' | 'neon' | 'chrome';
const STYLES: UiStyle[] = ['chrome', 'studio', 'sidebar', 'classic', 'glass', 'ocean', 'sunset', 'forest', 'ice', 'prism', 'ruby', 'mist', 'lagoon', 'onyx', 'ember', 'neon'];
let uiStyle: UiStyle = (STYLES as string[]).includes(pref('uiStyle', '')) ? (pref('uiStyle', '') as UiStyle) : 'chrome';
function applyTheme() {
  document.documentElement.dataset.theme = theme; document.documentElement.dataset.ui = uiStyle;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#0b1126' : '#f1f4fa');
  const b = $('#themeBtn'); if (b) b.textContent = theme === 'dark' ? '☀' : '☾';
  applyPriceColor();
}
applyTheme();

/* ---------- trash: a deleted document keeps its row with content.deletedAt and is erased after 10 days ---------- */
const TRASH_DAYS = 10, DAY = 864e5;
let trashed: Resume[] = [], view: 'home' | 'docs' | 'book' | 'files' | 'trash' = 'home';
const deletedAt = (r: Resume): number | undefined => {
  const v = r.content?.deletedAt; if (typeof v !== 'string' || !v) return undefined;
  const n = Date.parse(v); return Number.isFinite(n) ? n : Date.parse(r.updated) || Date.now();
};
const daysLeft = (r: Resume) => Math.max(1, Math.ceil(((deletedAt(r) ?? Date.now()) + TRASH_DAYS * DAY - Date.now()) / DAY));
const daysText = (n: number) => (ui === 'ar' ? (n === 1 ? 'يتبقى يوم واحد' : n === 2 ? 'يتبقى يومان' : `يتبقى ${n} أيام`) : ui === 'fr' ? `${n} j restant${n > 1 ? 's' : ''}` : `${n} day${n > 1 ? 's' : ''} left`);
/** Reads every stored document, keeps the live ones in `resumes` and the trashed ones in `trashed`; erases trash older than 10 days. */
async function loadAll() {
  const all = await store.listResumes(), now = Date.now();
  resumes = []; trashed = [];
  for (const r of all) {
    const d = deletedAt(r);
    if (d === undefined) resumes.push(r);
    else if (now - d >= TRASH_DAYS * DAY) { try { await store.deleteResume(r.id); } catch { trashed.push(r); } }
    else trashed.push(r);
  }
}

function ask(message: string): Promise<boolean> {
  return new Promise(resolve => {
    const box = document.body.appendChild(document.createElement('div'));
    box.className = 'modal';
    box.innerHTML = `<div role="dialog"><p>${esc(message)}</p><button class="primary" data-v="1">${L('yes')}</button> <button class="outline" data-v="">${L('no')}</button></div>`;
    box.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b) { box.remove(); resolve(!!b.dataset.v); } });
  });
}
/** Lets the user tick what goes into the backup: each document, the saved suggestions and each setting. */
function backupDialog(): Promise<{ ids: Set<string>; clients: Set<string>; comps: Set<number>; roles: Set<string>; adlogo: boolean; mine: boolean; prefs: Set<string> } | null> {
  return new Promise(resolve => {
    const groups: [string, Resume[]][] = [['bkCv', []], ['bkTalab', []], ['bkHonor', []], ['bkSale', []], ['bkAdmin', []], ['bkPay', []], ['bkInv', []], ['bkTrash', trashed]];
    for (const r of resumes) groups[{ cv: 0, talab: 1, honor: 2, sale: 3, admin: 4, pay: 5, inv: 6 }[docKind(normalize(r.content))]][1].push(r);
    const clients = getContacts(), comps = getProfiles(), roleRows = allRoleFiles().flatMap(([slot, list]) => list.map((f, i) => ({ key: `${slot}|${i}`, f, card: roleCards().get(slot) ?? ([slot, slot, slot] as [string, string, string]) }))), adLogo = pref('adminLogo', '').startsWith('data:image/');
    const box = document.body.appendChild(document.createElement('div'));
    box.className = 'modal';
    const prefRows: [string, string][] = [['ui', 'bkUi'], ['cvLang', 'bkCvLang'], ['theme', 'bkTheme'], ['zoom', 'bkZoom'], ['companyProfile', 'bkProfile'], ['templates', 'bkTemplates'], ['uiStyle', 'bkUiStyle'], ['sgOff', 'bkSgOff'], ['autoDefaults', 'bkAuto'], ['defaultFont', 'bkDefFont']];
    box.innerHTML = `<div role="dialog" class="bkdlg" style="max-width:520px;width:100%;max-height:85vh;overflow:auto"><p><b>${L('backupTitle')}</b></p>`
      + groups.filter(g => g[1].length).map(([name, list], gi) => `<fieldset class="bkgroup"><legend><label class="check"><input type="checkbox" data-grp="${gi}" checked> <b>${L(name)} (${list.length})</b></label></legend>${list.map(r => `<label class="check"><input type="checkbox" data-doc="${esc(r.id)}" data-g="${gi}" checked> ${esc(r.name || L('untitled'))}${r.role ? ` — ${esc(r.role)}` : ''}</label>`).join('')}</fieldset>`).join('')
      + (clients.length ? `<fieldset class="bkgroup"><legend><label class="check"><input type="checkbox" data-grp="c" checked> <b>📇 ${L('bkContacts')} (${clients.length})</b></label></legend>${clients.map(c => `<label class="check"><input type="checkbox" data-client="${esc(c.id)}" data-g="c" checked> ${esc(c.name || joinName(c.first, c.last) || '—')}</label>`).join('')}</fieldset>` : '')
      + (comps.length || roleRows.length || adLogo ? `<fieldset class="bkgroup"><legend><label class="check"><input type="checkbox" data-grp="f" checked> <b>🏢 ${U('ملفات الشركات والأطراف', 'Fichiers sociétés et parties', 'Company and party files')} (${comps.length + roleRows.length})</b></label></legend>${comps.map((c, i) => `<label class="check"><input type="checkbox" data-comp="${i}" data-g="f" checked> 🏢 ${esc(profName(c))}</label>`).join('')}${roleRows.map(r => `<label class="check"><input type="checkbox" data-rf="${esc(r.key)}" data-g="f" checked> 👤 ${esc(r.f.name)} — ${esc(roleShort(r.card))}</label>`).join('')}${adLogo ? `<label class="check"><input type="checkbox" data-adlogo data-g="f" checked> 🖼 ${U('شعار الوثائق الأخرى', 'Logo des autres documents', 'Logo of other documents')}</label>` : ''}</fieldset>` : '')
      + `<fieldset class="bkgroup"><legend><b>${L('bkOther')}</b></legend><label class="check"><input type="checkbox" data-mine checked> ${L('bkMine')}</label>${prefRows.map(([k, n]) => `<label class="check"><input type="checkbox" data-pref="${k}" checked> ${L(n)}</label>`).join('')}</fieldset>`
      + `<p class="row"><button class="outline" data-v="all">${L('bkAll')}</button><button class="outline" data-v="none">${L('bkNone')}</button></p><p class="row"><button class="primary" data-v="go">${L('bkExport')}</button> <button class="outline" data-v="x">${L('no')}</button></p></div>`;
    const boxes = (q: string) => [...box.querySelectorAll<HTMLInputElement>(q)];
    box.addEventListener('change', e => {
      const el = e.target as HTMLInputElement;
      if (el.dataset.grp !== undefined) boxes(`[data-g="${el.dataset.grp}"]`).forEach(x => { x.checked = el.checked; });
      else if (el.dataset.g !== undefined) { const g = boxes(`[data-g="${el.dataset.g}"]`); const gx = box.querySelector<HTMLInputElement>(`[data-grp="${el.dataset.g}"]`)!; gx.checked = g.some(x => x.checked); }
    });
    box.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      const v = b.dataset.v;
      if (v === 'all' || v === 'none') { boxes('input').forEach(x => { x.checked = v === 'all'; }); return; }
      box.remove();
      if (v !== 'go') { resolve(null); return; }
      resolve({ ids: new Set(boxes('[data-doc]').filter(x => x.checked).map(x => x.dataset.doc!)), clients: new Set(boxes('[data-client]').filter(x => x.checked).map(x => x.dataset.client!)), comps: new Set(boxes('[data-comp]').filter(x => x.checked).map(x => Number(x.dataset.comp))), roles: new Set(boxes('[data-rf]').filter(x => x.checked).map(x => x.dataset.rf!)), adlogo: boxes('[data-adlogo]').some(x => x.checked), mine: boxes('[data-mine]')[0].checked, prefs: new Set(boxes('[data-pref]').filter(x => x.checked).map(x => x.dataset.pref!)) });
    });
  });
}
/* ---------- address book: people / clients saved once, inserted in any field (each person can be written in Arabic, French and English) ---------- */
type BL = 'ar' | 'fr' | 'en';
type BItem = { l: string; v: string };
type Side = { name: string; first?: string; last?: string; items: BItem[] };
type Person = Side & { id: string; pl?: BL; photo?: string; at?: string; tr?: Partial<Record<BL, Side>> };
const joinName = (f?: string, l?: string) => [f, l].map(x => (x ?? '').trim()).filter(Boolean).join(' ');
/** An old record kept the whole name in one box: the first word becomes the first name, the rest the last name. */
const splitName = (n: string) => { const w = n.trim().split(/\s+/).filter(Boolean); return { first: w[0] ?? '', last: w.slice(1).join(' ') }; };
const BLS: BL[] = ['ar', 'fr', 'en'];
const BL_NAME: Record<BL, string> = { ar: 'العربية', fr: 'Français', en: 'English' };
const cleanItems = (a: unknown): BItem[] => (Array.isArray(a) ? a.filter((i: any) => i && typeof i.l === 'string' && typeof i.v === 'string').map((i: any) => ({ l: i.l, v: i.v })) : []);
const getContacts = (): Person[] => {
  try {
    const a = JSON.parse(pref('contacts', '[]'));
    return Array.isArray(a) ? a.filter(x => x && typeof x.id === 'string' && typeof x.name === 'string' && Array.isArray(x.items)).map(x => {
      const tr: NonNullable<Person['tr']> = {};
      for (const l of BLS) { const s = x.tr?.[l]; if (s && typeof s.name === 'string') tr[l] = { name: s.name, ...(typeof s.first === 'string' ? { first: s.first } : {}), ...(typeof s.last === 'string' ? { last: s.last } : {}), items: cleanItems(s.items) }; }
      return { id: x.id, name: x.name, items: cleanItems(x.items), ...(typeof x.first === 'string' ? { first: x.first } : {}), ...(typeof x.last === 'string' ? { last: x.last } : {}), ...(BLS.includes(x.pl) ? { pl: x.pl as BL } : {}), ...(typeof x.photo === 'string' && x.photo.startsWith('data:image/') ? { photo: x.photo } : {}), ...(typeof x.at === 'string' ? { at: x.at } : {}), ...(Object.keys(tr).length ? { tr } : {}) } as Person;
    }) : [];
  } catch { return []; }
};
const setContacts = (list: Person[]) => setPref('contacts', JSON.stringify(list));
const ADDR = /adresse|address|عنوان/i, JOBL = /fonction|poste|job|وظيفة|الوظيفة|المهنة/i;
const BOOK_IDEAS: Record<BL, string[]> = {
  fr: ['Adresse', 'Téléphone', 'E-mail', 'RC', 'NIF', 'NIS', 'ART', 'N° carte d’identité', 'Date de naissance', 'Lieu de naissance', 'N° SS',
    'Date de délivrance de la carte d’identité', 'Lieu de délivrance de la carte d’identité', 'N° passeport', 'Date de délivrance du passeport', 'Lieu de délivrance du passeport',
    'N° permis de conduire', 'Date de délivrance du permis', 'Lieu de délivrance du permis', 'N° carte de résidence', 'Date de délivrance de la carte de résidence', 'Lieu de délivrance de la carte de résidence',
    'Date du registre de commerce', 'Lieu du registre de commerce'],
  ar: ['العنوان', 'الهاتف', 'البريد الإلكتروني', 'رقم السجل التجاري', 'رقم التعريف الجبائي', 'رقم التعريف الإحصائي', 'رقم المادة', 'رقم بطاقة التعريف', 'تاريخ الازدياد', 'مكان الازدياد', 'رقم الضمان الاجتماعي',
    'تاريخ صدور بطاقة التعريف', 'مكان صدور بطاقة التعريف', 'رقم جواز السفر', 'تاريخ صدور جواز السفر', 'مكان صدور جواز السفر',
    'رقم رخصة السياقة', 'تاريخ صدور رخصة السياقة', 'مكان صدور رخصة السياقة', 'رقم بطاقة الإقامة', 'تاريخ صدور بطاقة الإقامة', 'مكان صدور بطاقة الإقامة',
    'تاريخ السجل التجاري', 'مكان السجل التجاري'],
  en: ['Address', 'Phone', 'E-mail', 'Trade register no. (RC)', 'Tax ID (NIF)', 'Statistical ID (NIS)', 'Article no.', 'ID card no.', 'Date of birth', 'Place of birth', 'Social security no.',
    'ID card issue date', 'ID card issue place', 'Passport no.', 'Passport issue date', 'Passport issue place',
    'Driving licence no.', 'Driving licence issue date', 'Driving licence issue place', 'Residence card no.', 'Residence card issue date', 'Residence card issue place',
    'Trade register date', 'Trade register place'],
};
/** A suggestion that adds several linked fields at once (number, issue date, issue place…). Its rows are not offered one by one. */
const BOOK_GROUPS: { n: Record<BL, string>; rows: number[]; solo?: boolean }[] = [
  { n: { ar: 'معلومات بطاقة التعريف', fr: 'Carte d’identité', en: 'ID card details' }, rows: [7, 11, 12] },
  { n: { ar: 'معلومات جواز السفر', fr: 'Passeport', en: 'Passport details' }, rows: [13, 14, 15] },
  { n: { ar: 'معلومات رخصة السياقة', fr: 'Permis de conduire', en: 'Driving licence details' }, rows: [16, 17, 18] },
  { n: { ar: 'معلومات بطاقة الإقامة', fr: 'Carte de résidence', en: 'Residence card details' }, rows: [19, 20, 21] },
  { n: { ar: 'معلومات السجل التجاري', fr: 'Registre de commerce', en: 'Trade register details' }, rows: [3, 22, 23] },
  { n: { ar: 'معلومات الميلاد', fr: 'Naissance', en: 'Birth details' }, rows: [8, 9], solo: true },
];
const GROUPED = new Set(BOOK_GROUPS.filter(g => !g.solo).flatMap(g => g.rows));
const ARB = /[\u0600-\u06FF]/;
/** The language a record was first written in (the other languages are optional translations of the same rows). */
const primLang = (p: Person): BL => p.pl ?? (ARB.test(`${p.name} ${p.items.map(i => i.l + i.v).join(' ')}`) ? 'ar' : 'fr');
const ideaRow = (label: string) => { const t = label.trim().toLowerCase(); for (const l of BLS) { const n = BOOK_IDEAS[l].findIndex(x => x.toLowerCase() === t); if (n >= 0) return n; } return -1; };
const ideaIn = (label: string, l: BL) => { const n = ideaRow(label); return n < 0 ? label : BOOK_IDEAS[l][n]; };
/** What is written in one language: the main one is the record itself, the others are parallel lists with the same rows. */
function sideOf(p: Person, l: BL): Side {
  if (l === primLang(p)) return p;
  const s = p.tr?.[l];
  return { name: s?.name ?? '', first: s?.first, last: s?.last, items: p.items.map((_, n) => s?.items[n] ?? { l: '', v: '' }) };
}
function editSide(p: Person, l: BL): Side {
  if (l === primLang(p)) return p;
  p.tr = p.tr ?? {};
  const s = (p.tr[l] = p.tr[l] ?? { name: '', items: [] });
  while (s.items.length < p.items.length) s.items.push({ l: '', v: '' });
  return s;
}
const sideFilled = (p: Person, l: BL) => { const s = sideOf(p, l); return !!(s.name.trim() || s.first?.trim() || s.last?.trim() || s.items.some(i => i.v.trim())); };
/** The person as it is written in language l: a field left empty in that language falls back to the original (numbers and names need no translation). */
function personIn(p: Person, l: BL) {
  const s = sideOf(p, l), main = primLang(p);
  const own = s.name.trim() || joinName(s.first, s.last), base = own ? s : (p.name.trim() || p.first || p.last ? p : sideOf(p, BLS.find(x => sideOf(p, x).name.trim()) ?? main)), name = (base.name.trim() || joinName(base.first, base.last)), sp = base.first !== undefined || base.last !== undefined ? { first: (base.first ?? '').trim(), last: (base.last ?? '').trim() } : splitName(name);
  return { name, first: sp.first, last: sp.last, items: p.items.map((b, n) => ({ l: s.items[n]?.l.trim() || ideaIn(b.l, l), v: s.items[n]?.v.trim() || b.v })) };
}
const rowOf = (p: Person, re: RegExp) => p.items.findIndex((b, n) => [b.l, ...BLS.map(l => sideOf(p, l).items[n]?.l ?? '')].some(x => re.test(x)));
const curLang = (): BL => {
  if (!doc) return ui === 'ar' ? 'ar' : ui === 'en' ? 'en' : 'fr';
  const cv = doc.cv;
  return tab === 'inv' ? invLang(cv.inv) : tab === 'pay' ? payLang(cv.pay) : tab === 'talab' ? docLang(cv.talab) : tab === 'admin' ? adminLang(cv.admin) : tab === 'honor' ? docLang(cv.honor) : tab === 'sale' ? docLang(cv.sale) : (BLS.includes(doc.lang as BL) ? (doc.lang as BL) : 'fr');
};
let lastEl: HTMLInputElement | HTMLTextAreaElement | null = null, lastBind = '', bookEdit: Person | null = null, bookQuery = '', bookView: 'auto' | BL = 'auto', bookTab: BL = 'ar', bookShow: Person | null = null, bookPrevL: BL = 'ar';
const useLang = (): BL => (bookView === 'auto' ? curLang() : bookView);
document.addEventListener('focusin', e => {
  const el = e.target;
  if (!(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && ['text', 'search', 'tel', 'email', 'url', ''].includes(el.type)))) return;
  if (el.closest('#cbook') || el.classList.contains('dateinp') || el.classList.contains('dateinpy') || !el.closest('#page, #form, .editor')) return;
  lastEl = el; lastBind = el.dataset.bind ?? '';
});
/** Writes a saved value into the field last clicked (at the cursor, or over the selection). */
function insertValue(value: string) {
  let el = lastEl && lastEl.isConnected ? lastEl : lastBind ? document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-bind="${lastBind}"]`) : null;
  if (!el) { toast(U('انقر أولا داخل الخانة المطلوبة', 'Cliquez d’abord dans la case voulue', 'Click the field first')); return; }
  el.focus();
  const s = el.selectionStart, e2 = el.selectionEnd;
  if (s === null || e2 === null) el.value = el.value ? `${el.value} ${value}` : value; else el.setRangeText(value, s, e2, 'end');
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
/* ---------- online account ---------- */
const cloudMsg = (e: unknown): string => {
  const c = e instanceof cloud.CloudError ? e.code : '';
  const m: Record<string, string> = {
    invalid: U('البريد أو كلمة المرور غير صحيحة', 'E-mail ou mot de passe incorrect', 'Wrong e-mail or password'),
    exists: U('هذا البريد مسجّل من قبل: اختر «تسجيل الدخول»', 'Cet e-mail existe déjà : choisissez « Se connecter »', 'This e-mail already has an account: choose “Sign in”'),
    weak: U('كلمة المرور ضعيفة: 6 أحرف على الأقل', 'Mot de passe trop faible : 6 caractères au moins', 'Password too weak: at least 6 characters'),
    badEmail: U('عنوان البريد غير صالح', 'Adresse e-mail invalide', 'Invalid e-mail address'),
    network: U('لا يوجد اتصال بالإنترنت أو عنوان الخادم غير صحيح', 'Pas de connexion Internet ou adresse du serveur incorrecte', 'No Internet connection or wrong server address'),
    rate: U('محاولات كثيرة، انتظر قليلا ثم أعد المحاولة', 'Trop de tentatives, patientez puis réessayez', 'Too many attempts, wait a little and retry'),
    expired: U('انتهت الجلسة، سجّل الدخول من جديد', 'Session expirée, reconnectez-vous', 'Session expired, sign in again'),
    enckey: U('العبارة السرية غير صحيحة أو غير مُدخلة', 'Phrase secrète incorrecte ou absente', 'Passphrase wrong or missing'),
    disabled: U('إنشاء الحسابات معطّل في الخادم', 'La création de comptes est désactivée sur le serveur', 'Sign-ups are disabled on the server'),
  };
  return m[c] ?? (e instanceof Error ? e.message : String(e));
};
/** Sign-in / create-account window. Resolves true once signed in (and the first sync is done), false when skipped. */
function authScreen(allowSkip: boolean): Promise<boolean> {
  return new Promise(resolve => {
    document.getElementById('authBox')?.remove();
    const box = document.body.appendChild(document.createElement('div')); box.className = 'modal'; box.id = 'authBox';
    let mode: 'in' | 'up' = 'in', busy = false;
    box.innerHTML = `<div role="dialog" class="authdlg"><h2>☁ iTech Pen</h2><p class="authsub">${U('سجّل الدخول لتجد ملفاتك على أي جهاز', 'Connectez-vous pour retrouver vos fichiers sur tous vos appareils', 'Sign in to find your files on any device')}</p>`
      + `<div class="authtabs"><button type="button" data-tab="in" class="on">${U('تسجيل الدخول', 'Se connecter', 'Sign in')}</button><button type="button" data-tab="up">${U('إنشاء حساب', 'Créer un compte', 'Create account')}</button></div>`
      + `<input id="auMail" type="email" dir="ltr" autocomplete="email" placeholder="${U('البريد الإلكتروني', 'E-mail', 'E-mail')}">`
      + `<input id="auPw" type="password" dir="ltr" autocomplete="current-password" placeholder="${U('كلمة المرور', 'Mot de passe', 'Password')}">`
      + `<input id="auPw2" type="password" dir="ltr" autocomplete="new-password" hidden placeholder="${U('أعد كتابة كلمة المرور', 'Répétez le mot de passe', 'Repeat the password')}">`
      + `<p id="auErr" class="autherr" role="alert"></p><button type="button" class="primary" id="auGo">${U('دخول', 'Entrer', 'Sign in')}</button>`
      + (allowSkip ? `<button type="button" class="outline" id="auSkip">${U('المتابعة بدون حساب (على هذا الجهاز فقط)', 'Continuer sans compte (cet appareil seulement)', 'Continue without an account (this device only)')}</button>` : `<button type="button" class="outline" id="auSkip">${U('إلغاء', 'Annuler', 'Cancel')}</button>`)
      + `<details class="authsrv"><summary>${U('إعدادات الخادم', 'Réglages du serveur', 'Server settings')}</summary><input id="auUrl" dir="ltr" value="${esc(cloud.serverUrl())}" aria-label="URL"><input id="auKey" dir="ltr" value="${esc(cloud.serverKey())}" aria-label="Key"></details></div>`;
    const $$ = <T extends HTMLElement>(id: string) => box.querySelector('#' + id) as T;
    const err = (t: string) => { $$('auErr').textContent = t; };
    const finish = (v: boolean) => { box.remove(); resolve(v); };
    const setMode = (m: 'in' | 'up') => {
      mode = m; err('');
      box.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === m));
      $$('auPw2').hidden = m === 'in'; $$<HTMLInputElement>('auPw').autocomplete = m === 'in' ? 'current-password' : 'new-password';
      $$('auGo').textContent = m === 'in' ? U('دخول', 'Entrer', 'Sign in') : U('إنشاء الحساب', 'Créer le compte', 'Create account');
    };
    const go = async () => {
      if (busy) return;
      const mail = $$<HTMLInputElement>('auMail').value.trim(), pw = $$<HTMLInputElement>('auPw').value;
      if (!/^\S+@\S+\.\S+$/.test(mail)) { err(cloudMsg(new cloud.CloudError('', 'badEmail'))); return; }
      if (pw.length < 6) { err(cloudMsg(new cloud.CloudError('', 'weak'))); return; }
      if (mode === 'up' && pw !== $$<HTMLInputElement>('auPw2').value) { err(U('كلمتا المرور غير متطابقتين', 'Les mots de passe ne correspondent pas', 'The passwords do not match')); return; }
      busy = true; const btn = $$<HTMLButtonElement>('auGo'); btn.disabled = true; err('');
      try {
        cloud.setServer($$<HTMLInputElement>('auUrl').value, $$<HTMLInputElement>('auKey').value);
        if (mode === 'up') { if (await cloud.signUp(mail, pw) === 'confirm') { err(U('أُنشئ الحساب. افتح رسالة التأكيد في بريدك ثم سجّل الدخول.', 'Compte créé. Ouvrez le message de confirmation dans votre boîte e-mail puis connectez-vous.', 'Account created. Open the confirmation e-mail, then sign in.')); setMode('in'); busy = false; btn.disabled = false; return; } }
        else await cloud.signIn(mail, pw);
        while (await cloud.locked()) {
          const p = await askText(U('حسابك مشفّر. اكتب العبارة السرية لفتح ملفاتك على هذا الجهاز', 'Votre compte est chiffré. Saisissez la phrase secrète pour ouvrir vos fichiers sur cet appareil', 'Your account is encrypted. Enter the passphrase to open your files on this device'), '', true);
          if (p === null) { await cloud.signOut(false); err(U('أُلغي الدخول: العبارة السرية مطلوبة', 'Connexion annulée : phrase secrète requise', 'Sign-in cancelled: the passphrase is required')); busy = false; btn.disabled = false; return; }
          try { await cloud.unlock(p); } catch (e2) { err(cloudMsg(e2)); }
        }
        btn.textContent = U('جارٍ تحميل ملفاتك…', 'Chargement de vos fichiers…', 'Loading your files…');
        const r = await cloud.syncNow();
        if (!r) {
          err(`${U('تم الدخول لكن تعذّرت المزامنة: ', 'Connecté, mais la synchronisation a échoué : ', 'Signed in, but the sync failed: ')}${cloud.status().lastError}`);
          btn.textContent = U('متابعة', 'Continuer', 'Continue'); btn.disabled = false; busy = false; btn.onclick = () => finish(true); return;
        }
        localStorage.removeItem('cloud-skip'); finish(true);
      } catch (e) { err(cloudMsg(e)); btn.disabled = false; busy = false; }
    };
    box.addEventListener('click', e => {
      const t = e.target as HTMLElement;
      const tab = t.closest<HTMLElement>('[data-tab]'); if (tab) { setMode(tab.dataset.tab as 'in' | 'up'); return; }
      if (t.closest('#auSkip')) { if (allowSkip) localStorage.setItem('cloud-skip', '1'); finish(false); return; }
      if (t.closest('#auGo') && !(t.closest('#auGo') as HTMLButtonElement).onclick) void go();
    });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && !(e.target as HTMLElement).closest('.authsrv')) { e.preventDefault(); void go(); } });
    setTimeout(() => $$('auMail').focus(), 50);
  });
}
const cloudIcon = () => ({ off: '☁', idle: '☁✓', syncing: '☁↻', offline: '☁✕', error: '☁!' })[cloud.status().state];
const cloudTip = () => {
  const s = cloud.status(), t = s.lastSync ? new Date(s.lastSync).toLocaleString() : '—';
  const name = { off: U('بدون حساب', 'Sans compte', 'No account'), idle: U('متزامن', 'Synchronisé', 'Synced'), syncing: U('جارٍ المزامنة…', 'Synchronisation…', 'Syncing…'), offline: U('بلا اتصال: سيُرفع عند عودته', 'Hors ligne : envoi au retour du réseau', 'Offline: will upload when back'), error: U('خطأ في المزامنة', 'Erreur de synchronisation', 'Sync error') }[s.state];
  return `${U('الحساب السحابي', 'Compte en ligne', 'Online account')}: ${name}${cloud.signedIn() ? ` · ${cloud.email()} · ${t}` : ''}`;
};
/** Reload the lists after the account brought newer files (not while a document is open: that one is left alone). */
async function afterCloudChange() { try { await loadAll(); } catch { /* keep what is shown */ } if (!doc) home(); }
/** Six-day ring: one segment fills per day without a successful sync; the 7th day is when a free Supabase project may be paused. */
function keepRing(size = 64): string {
  const d = cloud.idleDays(); if (d === null) return '';
  const n = Math.min(6, d), col = n >= 6 ? '#ff5a5a' : n >= 4 ? '#ffb020' : '#3ddc97', R = 18, C = 22;
  const pt = (a: number) => `${(C + R * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(C + R * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
  const arcs = Array.from({ length: 6 }, (_, i) => `<path d="M${pt(-90 + i * 60 + 4)} A${R} ${R} 0 0 1 ${pt(-90 + i * 60 + 56)}" fill="none" stroke="${i < n ? col : 'currentColor'}" stroke-opacity="${i < n ? 1 : 0.2}" stroke-width="5" stroke-linecap="round"/>`).join('');
  return `<svg class="keepring" width="${size}" height="${size}" viewBox="0 0 44 44" role="img" aria-label="${d}/6">${arcs}<text x="22" y="26" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${Math.min(d, 6)}/6</text></svg>`;
}
const keepText = () => {
  const d = cloud.idleDays(); if (d === null) return '';
  return d >= 7 ? U('مرّ 7 أيام أو أكثر بلا مزامنة: قد يكون المشروع المجاني على Supabase قد أُوقف. افتح الموقع واضغط Resume project إن لزم.', '7 jours ou plus sans synchronisation : le projet Supabase gratuit est peut-être en pause. Ouvrez le site et cliquez sur Resume project si besoin.', '7+ days without a sync: the free Supabase project may be paused. Open the site and click Resume project if needed.')
    : d >= 4 ? U(`مرّ ${d} أيام بلا مزامنة: افتح التطبيق مع الإنترنت أو زر موقع Supabase قبل اليوم السابع.`, `${d} jours sans synchronisation : ouvrez l’app en ligne ou visitez Supabase avant le 7e jour.`, `${d} days without a sync: open the app online or visit Supabase before day 7.`)
    : U('آخر مزامنة ناجحة حديثة. تمتلئ الدائرة يوماً بعد يوم حتى اليوم السادس.', 'Dernière synchronisation récente. L’anneau se remplit jour après jour jusqu’au 6e jour.', 'Last sync is recent. The ring fills one day at a time up to day 6.');
};
const keepBanner = () => { const d = cloud.idleDays(); return d !== null && d >= 3 ? `<div class="keepbar" data-lv="${d >= 6 ? 3 : d >= 4 ? 2 : 1}">${keepRing(44)}<span>${esc(keepText())}</span><button type="button" class="outline" data-act="supa">☁ supabase.com</button></div>` : ''; };
function cloudDialog() {
  document.getElementById('cloudBox')?.remove();
  const box = document.body.appendChild(document.createElement('div')); box.className = 'modal'; box.id = 'cloudBox';
  const draw = () => {
    const s = cloud.status();
    box.innerHTML = `<div role="dialog" class="authdlg"><h3>☁ ${U('حسابي على الإنترنت', 'Mon compte en ligne', 'My online account')}</h3>`
      + (cloud.signedIn()
        ? `<p dir="ltr"><b>${esc(cloud.email())}</b></p><div class="keeprow">${keepRing()}<span>${esc(keepText())}</span></div><button type="button" class="outline" data-c="supa">🌐 ${U('فتح موقع Supabase في المتصفح', 'Ouvrir le site Supabase', 'Open the Supabase site in the browser')}</button><p>${esc(cloudTip().split(': ')[1].split(' · ')[0])}${s.lastSync ? ` · ${U('آخر مزامنة', 'dernière synchro', 'last sync')}: ${esc(new Date(s.lastSync).toLocaleString())}` : ''}</p>${s.state === 'error' ? `<p class="autherr" dir="ltr">${esc(s.lastError)}</p>` : ''}`
          + `<button type="button" class="primary" data-c="sync">${U('مزامنة الآن', 'Synchroniser maintenant', 'Sync now')}</button> <button type="button" class="outline" data-c="pw">${U('تغيير كلمة المرور', 'Changer le mot de passe', 'Change password')}</button>`
          + (s.state === 'error' && s.lastError === 'enckey' ? `<button type="button" class="primary" data-c="unlock">${U('إدخال العبارة السرية', 'Saisir la phrase secrète', 'Enter the passphrase')}</button>` : '')
          + (cloud.encrypted() ? `<p>🔒 ${U('التشفير الكامل مفعّل: الخادم لا يرى محتوى ملفاتك.', 'Chiffrement intégral actif : le serveur ne voit pas vos fichiers.', 'End-to-end encryption is on: the server cannot read your files.')}</p><button type="button" class="outline" data-c="encoff">${U('إيقاف التشفير', 'Désactiver le chiffrement', 'Turn encryption off')}</button>` : `<button type="button" class="outline" data-c="enc">🔒 ${U('تفعيل التشفير الكامل (اختياري)', 'Activer le chiffrement intégral (facultatif)', 'Turn on end-to-end encryption (optional)')}</button>`)
          + `<button type="button" class="outline" data-c="out">${U('تسجيل الخروج (تبقى الملفات في هذا الجهاز)', 'Se déconnecter (les fichiers restent sur cet appareil)', 'Sign out (files stay on this device)')}</button>`
          + `<button type="button" class="outline" data-c="wipe">${U('خروج ومسح ملفات هذا الجهاز (تبقى في حسابك)', 'Déconnexion et effacement des fichiers de cet appareil (ils restent dans votre compte)', 'Sign out and erase this device’s files (they stay in your account)')}</button>`
        : `<p>${U('أنت تعمل على هذا الجهاز فقط. سجّل الدخول لتحفظ ملفاتك على الإنترنت وتفتحها من أي جهاز.', 'Vous travaillez sur cet appareil seulement. Connectez-vous pour enregistrer vos fichiers en ligne et les ouvrir partout.', 'You are working on this device only. Sign in to keep your files online and open them anywhere.')}</p><button type="button" class="primary" data-c="login">${U('تسجيل الدخول / إنشاء حساب', 'Se connecter / Créer un compte', 'Sign in / Create account')}</button>`)
      + `<button type="button" class="outline" data-c="close">${U('إغلاق', 'Fermer', 'Close')}</button></div>`;
  };
  draw();
  box.addEventListener('click', async e => {
    const c = (e.target as HTMLElement).closest<HTMLElement>('[data-c]')?.dataset.c; if (!c) { if (e.target === box) box.remove(); return; }
    if (c === 'close') box.remove();
    else if (c === 'supa') void store.openUrl('https://supabase.com/dashboard');
    else if (c === 'login') { box.remove(); if (await authScreen(false)) await afterCloudChange(); refreshCloudBtn(); }
    else if (c === 'sync') { const r = await cloud.syncNow(); if (r && (r.pulled || r.removed || r.prefs)) await afterCloudChange(); draw(); toast(r ? U('تمت المزامنة', 'Synchronisation terminée', 'Sync done') : cloudMsg(new Error(cloud.status().lastError))); }
    else if (c === 'pw') {
      const pw = await askText(U('كلمة المرور الجديدة (6 أحرف على الأقل)', 'Nouveau mot de passe (6 caractères au moins)', 'New password (at least 6 characters)'));
      if (pw === null) return; if (pw.length < 6) { toast(cloudMsg(new cloud.CloudError('', 'weak'))); return; }
      try { await cloud.changePassword(pw); toast(U('تم تغيير كلمة المرور', 'Mot de passe modifié', 'Password changed')); } catch (er) { toast(cloudMsg(er)); }
    } else if (c === 'enc') {
      if (!await ask(U('تحذير: إن نسيت العبارة السرية ضاعت ملفاتك المحفوظة على الإنترنت نهائياً ولا يمكن لأحد استعادتها (تبقى النسخة المحلية في الأجهزة المفتوحة). متابعة؟', 'Attention : si vous oubliez la phrase secrète, vos fichiers en ligne sont perdus définitivement (les copies locales des appareils ouverts restent). Continuer ?', 'Warning: if you forget the passphrase your online files are lost for good (local copies on open devices remain). Continue?'))) return;
      const p1 = await askText(U('اختر عبارة سرية (8 أحرف على الأقل)', 'Choisissez une phrase secrète (8 caractères au moins)', 'Choose a passphrase (at least 8 characters)'), '', true); if (p1 === null) return;
      const p2 = await askText(U('أعد كتابة العبارة السرية', 'Répétez la phrase secrète', 'Repeat the passphrase'), '', true); if (p2 === null) return;
      if (p1 !== p2) { toast(U('العبارتان غير متطابقتين', 'Les phrases ne correspondent pas', 'The passphrases do not match')); return; }
      try { await cloud.enableEncryption(p1); toast(U('تم تفعيل التشفير', 'Chiffrement activé', 'Encryption on')); } catch (er) { toast(er instanceof cloud.CloudError && er.code === 'weak' ? U('العبارة قصيرة: 8 أحرف على الأقل', 'Phrase trop courte : 8 caractères', 'Passphrase too short: 8 characters') : cloudMsg(er)); }
      draw();
    } else if (c === 'encoff') { try { await cloud.disableEncryption(); toast(U('أُوقف التشفير', 'Chiffrement désactivé', 'Encryption off')); } catch (er) { toast(cloudMsg(er)); } draw();
    } else if (c === 'unlock') {
      const p = await askText(U('العبارة السرية', 'Phrase secrète', 'Passphrase'), '', true); if (p === null) return;
      try { await cloud.unlock(p); await cloud.syncNow(); await afterCloudChange(); } catch (er) { toast(cloudMsg(er)); } draw();
    } else if (c === 'out' || c === 'wipe') {
      if (c === 'wipe' && !await ask(U('سيُمسح كل ما في هذا الجهاز من وثائق وقوائم (تبقى نسخته في حسابك). متابعة؟', 'Tout ce qui est sur cet appareil (documents et listes) sera effacé ; la copie reste dans votre compte. Continuer ?', 'Everything on this device (documents and lists) will be erased; the copy stays in your account. Continue?'))) return;
      await cloud.signOut(c === 'wipe'); box.remove(); await afterCloudChange(); refreshCloudBtn(); toast(U('تم تسجيل الخروج', 'Déconnecté', 'Signed out'));
    }
  });
}
function refreshCloudBtn() { const b = document.getElementById('cloudBtn'); if (b) { const dd = cloud.idleDays(); b.dataset.warn = dd !== null && dd >= 6 ? '2' : dd !== null && dd >= 4 ? '1' : ''; b.textContent = cloudIcon(); b.title = cloudTip(); b.setAttribute('aria-label', cloudTip()); } }
cloud.onStatus(refreshCloudBtn);
cloud.onPulled(() => { void afterCloudChange(); });
cloud.keepOpen(() => (doc ? [doc.id] : []));

/** Special-characters window: stays open (so several symbols can be inserted) and writes into the field last clicked. */
function symDialog() {
  document.getElementById('symDlg')?.remove();
  const box = document.body.appendChild(document.createElement('div')); box.id = 'symDlg';
  const lg = (c: { ar: string; fr: string; en: string }) => U(c.ar, c.fr, c.en);
  let cat = pref('symCat', 'common'); if (!SYM_CATS.some(c => c.id === cat)) cat = 'common';
  const recent = (): string[] => { try { const o = JSON.parse(pref('symRecent', '[]')); return Array.isArray(o) ? o.filter((x: unknown) => typeof x === 'string').slice(0, 16) : []; } catch { return []; } };
  const cell = (ch: string) => `<button type="button" class="symc" data-ch="${esc(ch)}" title="${symCode(ch)}">${esc(ch)}</button>`;
  const symOp = () => Math.min(100, Math.max(20, Number(pref('symOp', '85')) || 85));
  const applyOp = () => box.style.setProperty('--symop', String(symOp()));
  applyOp();
  const draw = () => {
    const c = SYM_CATS.find(x => x.id === cat)!;
    box.innerHTML = `<div class="symhead"><b>${U('الرموز الخاصة', 'Caractères spéciaux', 'Special characters')}</b><label class="symop" title="${U('الشفافية', 'Transparence', 'Transparency')}">◐<input id="symOp" type="range" min="20" max="100" step="5" value="${symOp()}" aria-label="${U('الشفافية', 'Transparence', 'Transparency')}"></label><button type="button" class="symx" data-x="1" aria-label="${U('إغلاق', 'Fermer', 'Close')}">✕</button></div>`
      + `<select id="symCat" aria-label="${U('المجموعة', 'Groupe', 'Group')}">${SYM_CATS.map(x => `<option value="${x.id}" ${x.id === cat ? 'selected' : ''}>${esc(lg(x))}</option>`).join('')}</select>`
      + `<div class="symgrid" dir="ltr">${c.chars.map(cell).join('')}</div>`
      + `<div class="symlab">${U('المستعملة مؤخرا', 'Utilisés récemment', 'Recently used')}</div><div class="symgrid symrec" dir="ltr">${recent().map(cell).join('') || `<span class="symnone">—</span>`}</div>`
      + `<div class="symfoot"><span class="symbig" id="symBig" dir="ltr">&nbsp;</span><span id="symInfo" dir="ltr"></span><label class="symcode">${U('الكود', 'Code', 'Code')} <input id="symHex" type="text" dir="ltr" maxlength="6" placeholder="20AC" inputmode="text" autocomplete="off"></label><button type="button" class="primary" data-ins="1">${U('إدراج', 'Insérer', 'Insert')}</button></div>`
      + `<div class="symtip">${U('انقر الرمز لإدراجه في الخانة التي كنت تكتب فيها. النافذة تبقى مفتوحة لإدراج عدة رموز.', 'Cliquez un symbole pour l’insérer dans la case où vous écriviez. La fenêtre reste ouverte.', 'Click a symbol to insert it into the field you were typing in. The window stays open.')}</div>`;
  };
  const put = (ch: string) => {
    if (!document.querySelector('.editbar')) { box.remove(); return; }
    insertValue(ch);
    const r = [ch, ...recent().filter(x => x !== ch)].slice(0, 16); setPref('symRecent', JSON.stringify(r));
    const rec = box.querySelector('.symrec'); if (rec) rec.innerHTML = r.map(cell).join('');
  };
  const show = (ch: string) => { const b = box.querySelector('#symBig'), i = box.querySelector('#symInfo'); if (b) b.textContent = ch; if (i) i.textContent = symCode(ch); };
  draw();
  // Keep the keyboard focus in the document field while clicking the window (the cursor position is kept).
  box.addEventListener('mousedown', e => { const t = e.target as HTMLElement; if (!t.closest('input, select')) e.preventDefault(); });
  box.addEventListener('mouseover', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.symc'); if (b) show(b.dataset.ch!); });
  box.addEventListener('click', e => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-x]')) { box.remove(); return; }
    const c = t.closest<HTMLElement>('.symc'); if (c) { put(c.dataset.ch!); return; }
    if (t.closest('[data-ins]')) {
      const h = (box.querySelector('#symHex') as HTMLInputElement).value.trim().replace(/^u\+?/i, '');
      const n = /^[0-9a-f]{2,6}$/i.test(h) ? parseInt(h, 16) : NaN;
      if (!(n >= 0x20 && n <= 0x10ffff) || (n >= 0xd800 && n <= 0xdfff)) { toast(U('كود غير صالح (مثال: 20AC)', 'Code invalide (ex. 20AC)', 'Invalid code (e.g. 20AC)')); return; }
      put(String.fromCodePoint(n));
    }
  });
  box.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.id === 'symOp') { setPref('symOp', t.value); applyOp(); } });
  // Drag the window by its title bar so it can be moved off whatever it hides.
  let drag: { dx: number; dy: number } | null = null;
  box.addEventListener('pointerdown', e => {
    const h = (e.target as HTMLElement).closest('.symhead'); if (!h || (e.target as HTMLElement).closest('input, button')) return;
    const r = box.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    box.style.left = `${Math.max(0, Math.min(innerWidth - 60, e.clientX - drag.dx))}px`; box.style.top = `${Math.max(0, Math.min(innerHeight - 40, e.clientY - drag.dy))}px`; box.style.bottom = 'auto';
  });
  box.addEventListener('pointerup', () => { drag = null; });
  box.addEventListener('change', e => { const t = e.target as HTMLSelectElement; if (t.id === 'symCat') { cat = t.value; setPref('symCat', cat); draw(); } });
  box.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.id !== 'symHex') return; const h = t.value.trim().replace(/^u\+?/i, ''), n = /^[0-9a-f]{2,6}$/i.test(h) ? parseInt(h, 16) : NaN; if (n >= 0x20 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff)) show(String.fromCodePoint(n)); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'symHex') { e.preventDefault(); (box.querySelector('[data-ins]') as HTMLElement).click(); } if (e.key === 'Escape') box.remove(); });
}
/** The person written on the current document (client of an invoice, worker of a payslip, owner of a resume). */
function personFromDoc(): Person | null {
  if (!doc) return null;
  const cv = doc.cv, fr = (tab === 'inv' ? invLang(cv.inv) : tab === 'pay' ? payLang(cv.pay) : 'ar') === 'fr';
  let name = '', items: BItem[] = [], extra: Partial<Person> = {};
  if (tab === 'inv') { name = (cv.inv.client ?? '').split('\n')[0].trim(); items = [...(cv.inv.caddr?.trim() ? [{ l: fr ? 'Adresse' : 'العنوان', v: cv.inv.caddr.trim() }] : []), ...invInfo(cv.inv).filter(x => x.v.trim()).map(x => ({ l: x.l.trim(), v: x.v.trim() }))]; }
  else if (tab === 'pay') { name = (cv.pay.name ?? '').trim(); items = [...(cv.pay.job?.trim() ? [{ l: fr ? 'Fonction' : 'الوظيفة', v: cv.pay.job.trim() }] : []), ...payInfo(cv.pay).filter(x => x.g !== 'e' && x.v.trim()).map(x => ({ l: x.l.trim(), v: x.v.trim() }))]; }
  else { const p = cv.personal; name = [p.first, p.last].filter(Boolean).join(' ').trim(); extra = { first: p.first ?? '', last: p.last ?? '', ...(p.photo ? { photo: p.photo } : {}) }; items = (['email', 'phone', 'address', 'city', 'job'] as const).filter(k => p[k]?.trim()).map(k => ({ l: ({ email: 'E-mail', phone: 'Téléphone', address: 'Adresse', city: 'Ville', job: 'Fonction' } as Record<string, string>)[k], v: p[k].trim() })); }
  return name || items.length ? { id: uid(), name, items, ...extra, ...(tab === 'inv' || tab === 'pay' ? { pl: (fr ? 'fr' : 'ar') as BL } : {}) } : null;
}
function savePerson(p: Person) {
  p.at = new Date().toISOString();
  const list = getContacts(), at = list.findIndex(x => x.id === p.id || (p.name.trim() && x.name.trim().toLowerCase() === p.name.trim().toLowerCase()));
  if (at >= 0) list[at] = { ...p, id: list[at].id }; else list.unshift(p);
  setContacts(list);
}
/** A birthday typed as 17/07/1998 or 1998-07-17 becomes the ISO date the date fields keep (anything else is left alone). */
function dayIso(v: string) {
  const a = v.trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/), b = v.trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/), z = (x: string) => x.padStart(2, '0');
  return a ? `${a[1]}-${z(a[2])}-${z(a[3])}` : b ? `${b[3]}-${z(b[2])}-${z(b[1])}` : '';
}
/** Puts a saved person on the current document, every field it has a place for, written in the language of that document. */
function applyPerson(p: Person) {
  if (!doc) return;
  const q = personIn(p, useLang());
  const pick = (re: RegExp) => { const n = rowOf(p, re); return n >= 0 ? { n, ...q.items[n] } : undefined; };
  const addr = pick(ADDR), tel = pick(/هاتف|الهاتف|phone|tel|tél|mobile/i), mail = pick(/mail|بريد/i), job = pick(JOBL), city = pick(/مدينة|ville|city/i);
  const idRow = (num: RegExp, date: RegExp, place: RegExp) => ({ no: pick(num), date: pick(date), place: pick(place) });
  const idc = idRow(/^(رقم بطاقة التعريف|N° carte d.identité|ID card no)/i, /^(تاريخ صدور بطاقة التعريف|Date de délivrance de la carte d.identité|ID card issue date)/i, /(مكان صدور بطاقة التعريف|Lieu de délivrance de la carte d.identité|ID card issue place)/i);
  const pass = idRow(/^(رقم جواز السفر|N° passeport|Passport no)/i, /(تاريخ صدور جواز السفر|Date de délivrance du passeport|Passport issue date)/i, /(مكان صدور جواز السفر|Lieu de délivrance du passeport|Passport issue place)/i);
  const lic = idRow(/^(رقم رخصة السياقة|N° permis de conduire|Driving licence no)/i, /(تاريخ صدور رخصة السياقة|Date de délivrance du permis|Driving licence issue date)/i, /(مكان صدور رخصة السياقة|Lieu de délivrance du permis|Driving licence issue place)/i);
  const idDoc = idc.no ? { ...idc, type: 0 } : pass.no ? { ...pass, type: 1 } : lic.no ? { ...lic, type: 2 } : undefined;
  const dl = useLang(), idType = idDoc ? ID_TYPES[dl][idDoc.type] ?? '' : '';
  const bPlace = pick(/(مكان).*(ازدياد|ميلاد)|lieu de naissance|place of birth/i), bDate = pick(/(تاريخ).*(ازدياد|ميلاد)|date de naissance|date of birth/i);
  const cv = doc.cv, set = (k: Record<string, string>, key: string, v?: string) => { if (v?.trim()) k[key] = v.trim(); };
  if (tab === 'inv') {
    const k = cv.inv; k.client = q.name;
    if (addr) k.caddr = addr.v;
    saveInvList(k, 'cinfo', q.items.filter((_, n) => n !== addr?.n).map(i => ({ l: i.l, v: i.v })));
  } else if (tab === 'talab') {
    const k = cv.talab; k.name = q.name; set(k, 'address', addr?.v); set(k, 'phone', tel?.v); set(k, 'email', mail?.v); set(k, 'birthPlace', bPlace?.v); set(k, 'birthDate', dayIso(bDate?.v ?? '')); if (idDoc) { set(k, 'idType', idType); set(k, 'idNo', idDoc.no?.v); set(k, 'idPlace', idDoc.place?.v); set(k, 'idDate', dayIso(idDoc.date?.v ?? '')); }
  } else if (tab === 'honor') {
    const k = cv.honor; k.name = q.name; set(k, 'birthPlace', bPlace?.v); set(k, 'birthDate', dayIso(bDate?.v ?? '')); if (idc.no) { set(k, 'idNo', idc.no.v); set(k, 'idPlace', idc.place?.v); set(k, 'idDate', dayIso(idc.date?.v ?? '')); }
  } else if (tab === 'sale' || tab === 'admin') {
    const k = tab === 'sale' ? cv.sale : cv.admin; k.aName = q.name; set(k, 'aAddress', addr?.v); set(k, 'aBirthPlace', bPlace?.v); set(k, 'aBirthDate', dayIso(bDate?.v ?? ''));
    if (tab === 'admin' && idDoc) { set(k, 'aDocType', idType); set(k, 'aDocNo', idDoc.no?.v); set(k, 'aDocPlace', idDoc.place?.v); set(k, 'aDocDate', dayIso(idDoc.date?.v ?? '')); }
  } else if (tab === 'pay') {
    const k = cv.pay; k.name = q.name;
    if (job) k.job = job.v;
    const have = payInfo(k); const add = q.items.filter((_, n) => n !== job?.n && n !== addr?.n).map(i => ({ l: i.l, v: i.v })).filter(i => i.v.trim());
    savePayList(k, 'info', [...have.filter(h => !add.some(a => a.l.toLowerCase() === h.l.trim().toLowerCase() && !h.v.trim())), ...add.filter(a => !have.some(h => h.l.trim().toLowerCase() === a.l.toLowerCase() && h.v.trim()))]);
  } else {
    const k = cv.personal; set(k, 'first', q.first); set(k, 'last', q.last); set(k, 'email', mail?.v); set(k, 'phone', tel?.v); set(k, 'address', addr?.v); set(k, 'city', city?.v); set(k, 'job', job?.v); set(k, 'birthPlace', bPlace?.v); set(k, 'birthDate', dayIso(bDate?.v ?? ''));
    if (p.photo) { k.photo = p.photo; k.photoOrig = p.photo; }
  }
}
/** One tap on a person: fills the whole open document (undo brings the old values back). */
function fillFromPerson(p: Person) {
  if (!doc) return;
  pushUndo(structuredClone(doc.cv)); applyPerson(p); changed(); form();
  toast(U('تمت تعبئة الوثيقة من السجل', 'Pièce remplie depuis le carnet', 'Document filled from the book'));
}
const bookSorted = () => getContacts().map((p, i) => [p, i] as const).sort((a, b) => (b[0].at ?? '').localeCompare(a[0].at ?? '') || a[1] - b[1]).map(x => x[0]);
const bookAvatar = (p: Person, name: string, cls: string) => `<i class="${cls}">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(bookInitial(name))}</i>`;
/** The size the last book photo was cropped to (mm): an ID photo to start with. */
let bookPhW = 35, bookPhH = 45;
/** A picture for the book is cropped like the resume photo, then kept small (a long list of people stays light). */
function cropBookPhoto(src: string) {
  openCropper(src, { W: bookPhW, H: bookPhH, maxSide: 640, onApply: (photo, _orig, W, H) => { bookPhW = W; bookPhH = H; if (bookEdit) { bookEdit.photo = photo; renderBook(); } } });
}
/** Shrinks a picture already cropped (the resume photo) before it goes into the book. */
function shrinkPhoto(src: string, max = 640): Promise<string> {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      if (k === 1) { res(src); return; }
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => res(src); img.src = src;
  });
}
const bookShort = (x: string) => (x.length > 34 ? `${x.slice(0, 33)}…` : x);
const bookInitial = (s: string) => (s.trim().match(/\p{L}/u)?.[0] ?? '•').toUpperCase();
/* ---------- client file: his documents, new document for him, pictures (identity card, certificates…) ---------- */
const cfCache = new Map<string, CFile[]>();
function clientDocs(p: Person): Resume[] {
  const names = new Set([p.name, joinName(p.first, p.last), ...BLS.flatMap(l => { const s = p.tr?.[l]; return s ? [s.name, joinName(s.first, s.last)] : []; })].map(x => (x ?? '').trim().toLowerCase()).filter(Boolean));
  return resumes.filter(r => names.has((r.name ?? '').trim().toLowerCase())).slice(0, 30);
}
async function reloadClientFiles(cid: string) { cfCache.set(cid, await listFiles(cid)); renderBook(); }
function clientFileSection(p: Person): string {
  const docs = clientDocs(p), files = cfCache.get(p.id), chosen = doc ? attachIds(doc.cv) : [];
  if (!files) void reloadClientFiles(p.id);
  const docRow = (r: Resume) => `<button type="button" class="outline cfdoc" data-cb="cdoc" data-id="${esc(r.id)}"><b>${esc(tileName(docKind(normalize(r.content))))}</b><span>${esc((r.updated ?? '').slice(0, 10).split('-').reverse().join('/'))}</span></button>`;
  const th = (f: CFile) => `<figure class="cfth"><button type="button" class="cfimg" data-cb="catview" data-fid="${esc(f.id)}" title="${esc(f.name)}"><img src="${f.data}" alt="${esc(f.name)}"></button><figcaption>${doc ? `<label><input type="checkbox" data-cbuse="${esc(f.id)}" ${chosen.includes(f.id) ? 'checked' : ''}> ${U('ضمّ إلى طباعة الوثيقة المفتوحة', 'Joindre à l’impression du document ouvert', 'Add to the open document’s print')}</label>` : ''}<button type="button" class="outline cbx" data-cb="catdel" data-fid="${esc(f.id)}" data-id="${esc(p.id)}" aria-label="${L('delete')}">✕</button></figcaption></figure>`;
  return `<section class="cbsec cfsec"><div class="cbsech"><b>📁 ${U('ملف الزبون', 'Dossier du client', 'Client file')}</b></div>`
    + `<h4>${U('وثائقه', 'Ses documents', 'His documents')} <small class="muted">${docs.length}</small></h4>${docs.length ? `<div class="cfdocs">${docs.map(docRow).join('')}</div>` : `<p class="muted">${U('لا وثائق محفوظة بهذا الاسم بعد.', 'Aucun document enregistré à ce nom.', 'No saved document under this name yet.')}</p>`}`
    + `<h4>${U('إنشاء وثيقة جديدة له (تُعبَّأ ببياناته)', 'Nouveau document pour lui (pré-rempli)', 'New document for him (pre-filled)')}</h4><div class="chips">${['talab', 'honor', 'sale', 'admin', 'pay', 'inv'].map(k => `<button type="button" class="chip" data-cb="cnew" data-id="${esc(p.id)}" data-v="${k}">＋ ${esc(tileName(k))}</button>`).join('')}</div>`
    + `<p class="row"><button type="button" class="outline" data-cb="cbag" data-id="${esc(p.id)}">📁 ${U('حقيبة ملف كاملة لهذا الزبون', 'Pochette de dossier complète pour lui', 'Complete file bag for him')}</button></p><h4>${U('المرفقات (صور البطاقة والشهادات…)', 'Pièces jointes (carte d’identité, diplômes…)', 'Attachments (ID card, certificates…)')} <small class="muted">${files?.length ?? '…'}</small></h4>`
    + (files?.length ? `<div class="cfgrid">${files.map(th).join('')}</div>` : files ? `<p class="muted">${U('لا مرفقات.', 'Aucune pièce jointe.', 'No attachments.')}</p>` : '')
    + `<p class="row"><button type="button" class="outline" data-cb="catadd" data-id="${esc(p.id)}">📎 ${U('إضافة صور', 'Ajouter des images', 'Add pictures')}</button><input type="file" accept="image/*" multiple hidden data-cbatt></p>`
    + (doc ? `<p class="muted" style="font-size:.8rem">${U('الصور المحدّدة تُطبع بعد الوثيقة، كل صورة في صفحة. لا تدخل في ملف Word ولا في النسخة الاحتياطية.', 'Les images cochées sont imprimées après le document, une par page. Elles ne vont ni dans le Word ni dans la sauvegarde.', 'Ticked pictures print after the document, one per page. They are not in the Word file nor in the backup.')}</p>` : `<p class="muted" style="font-size:.8rem">${U('افتح وثيقة لتحديد الصور التي تُضمّ إلى طباعتها.', 'Ouvrez un document pour choisir les images à joindre à son impression.', 'Open a document to choose the pictures added to its print.')}</p>`)
    + `</section>`;
}
function renderBook() {
  const box = document.getElementById('cbook'); if (!box) return;
  const close = `<button type="button" class="outline cbx" data-cb="close" aria-label="${L('no')}">✕</button>`;
  if (bookShow) {
    const p = bookShow, v = personIn(p, bookPrevL), mine = (x: string, k: string) => ({ k, x });
    const head: { k: string; x: string }[] = [mine(v.first, U('الاسم', 'Prénom', 'First name')), mine(v.last, U('اللقب', 'Nom', 'Last name'))].filter(r => r.x.trim());
    const rows = v.items.map((i, n) => ({ ...i, n })).filter(i => i.v.trim());
    const seg = (['ar', 'fr', 'en'] as BL[]).map(l => `<button type="button" class="${l === bookPrevL ? 'on' : ''}" data-cb="pl" data-v="${l}" aria-pressed="${l === bookPrevL}">${BL_NAME[l]}${sideFilled(p, l) ? '<i class="cbdot"></i>' : ''}</button>`).join('');
    box.innerHTML = `<div class="cbh cbhead"><b>👁 ${U('معاينة البيانات الشخصية', 'Aperçu des informations', 'Personal information')}</b>${close}</div>`
      + `<div class="cbprev"><div class="cbhero">${bookAvatar(p, v.name, 'cbav xl')}<div><b>${esc(v.name || '—')}</b><div class="cblangs">${BLS.map(l => `<em class="${sideFilled(p, l) ? 'on' : ''}">${l.toUpperCase()}</em>`).join('')}</div></div></div>`
      + `<div class="cbseg cbprevseg" role="group" aria-label="${U('لغة العرض', 'Langue d’affichage', 'Display language')}">${seg}</div>`
      + `<dl class="cbdl">${head.map(r => `<div><dt>${esc(r.k)}</dt><dd>${esc(r.x)}</dd></div>`).join('')}${rows.map(i => `<div><dt>${esc(i.l)}</dt><dd><button type="button" class="cbval" data-cb="ins" data-id="${esc(p.id)}" data-n="${i.n}" title="${doc ? U('إدراج في الخانة المحددة', 'Insérer dans la case choisie', 'Insert in the chosen field') : esc(i.v)}">${esc(i.v)}</button></dd></div>`).join('')}</dl>${head.length || rows.length ? '' : `<p class="muted">${U('لا توجد معلومات بعد.', 'Aucune information.', 'No information yet.')}</p>`}</div>`
      + clientFileSection(p)
      + `<p class="row cbfoot"><button type="button" class="primary" data-cb="edit" data-id="${esc(p.id)}">✎ ${U('تعديل', 'Modifier', 'Edit')}</button>${doc ? `<button type="button" class="outline" data-cb="fill" data-id="${esc(p.id)}">⤓ ${U('تعبئة الوثيقة', 'Remplir la pièce', 'Fill the document')}</button>` : ''}<button type="button" class="outline" data-cb="back">${U('رجوع', 'Retour', 'Back')}</button></p>`;
    return;
  }
  if (bookEdit) {
    const p = bookEdit, main = primLang(p), s = sideOf(p, bookTab), other = bookTab !== main, sp = (x: Side) => (x.first !== undefined || x.last !== undefined ? { first: x.first ?? '', last: x.last ?? '' } : splitName(x.name)), mine = sp(s);
    const have = (n: number) => p.items.some(i => ideaRow(i.l) === n), ideas = BOOK_IDEAS[main].map((x, n) => [x, n] as const).filter(([, n]) => !GROUPED.has(n) && !have(n)), groups = BOOK_GROUPS.map((g, gi) => [g, gi] as const).filter(([g]) => g.rows.some(n => !have(n)));
    const tabs = BLS.map(l => `<button type="button" class="cbtab ${l === bookTab ? 'on' : ''}" data-cb="tab" data-v="${l}" aria-pressed="${l === bookTab}">${BL_NAME[l]}${sideFilled(p, l) ? '<i class="cbdot"></i>' : ''}${l === main ? `<small>${U('الأصل', 'original', 'original')}</small>` : ''}</button>`).join('');
    box.innerHTML = `<div class="cbh cbhead"><b>${p.name || p.items.length ? U('بيانات شخص / زبون', 'Fiche personne / client', 'Person / client record') : U('زبون جديد', 'Nouveau client', 'New client')}</b>${close}</div>`
      + `<div class="cbtabs" role="tablist" aria-label="${U('لغة الكتابة', 'Langue de saisie', 'Writing language')}">${tabs}</div>`
      + `<p class="muted cbnote">${other ? U('اكتب هنا النسخة بهذه اللغة. ما تتركه فارغًا يؤخذ من النسخة الأصلية، فلا حاجة لإعادة كتابة الأرقام.', 'Écrivez ici la version dans cette langue. Ce qui reste vide est repris de l’original : inutile de retaper les numéros.', 'Write this language’s version here. Anything left empty is taken from the original, so numbers need no retyping.') : U('هذه اللغة الأصلية للسجل. يمكنك إضافة نسخة بلغة أخرى من الألسنة أعلاه.', 'C’est la langue d’origine. Ajoutez une autre langue avec les onglets ci-dessus.', 'This is the original language. Add another language with the tabs above.')}</p>`
      + `<section class="cbsec cbwho"><div class="cbphoto">${bookAvatar(p, joinName(sp(p).first, sp(p).last), 'cbav lg')}<div class="cbphbtns"><button type="button" class="outline" data-cb="photo">📷 ${U('صورة', 'Photo', 'Photo')}</button>${p.photo ? `<button type="button" class="outline cbx" data-cb="cropph" title="${L('cropBtn')}" aria-label="${L('cropBtn')}">✂</button><button type="button" class="outline cbx" data-cb="nophoto" aria-label="${L('delete')}">✕</button>` : ''}</div><input type="file" accept="image/*" data-cbfile hidden></div>`
      + `<div class="cbnames"><label class="f"><span>${U('الاسم', 'Prénom', 'First name')}</span><input data-cbfirst value="${esc(mine.first)}" placeholder="${esc(other ? sp(p).first : '')}" dir="auto"></label><label class="f"><span>${U('اللقب', 'Nom', 'Last name')}</span><input data-cblast value="${esc(mine.last)}" placeholder="${esc(other ? sp(p).last : '')}" dir="auto"></label></div></section>`
      + `<section class="cbsec"><div class="cbsech"><b>${U('المعلومات', 'Informations', 'Information')}</b><small class="muted">${p.items.length}</small></div>`
      + (p.items.length ? p.items.map((b, n) => `<div class="cbrow"><input data-cbl="${n}" value="${esc(s.items[n].l)}" placeholder="${esc(other ? ideaIn(b.l, bookTab) : U('الخانة', 'Libellé', 'Label'))}" dir="auto"><input data-cbv="${n}" value="${esc(s.items[n].v)}" placeholder="${esc(other ? b.v : U('القيمة', 'Valeur', 'Value'))}" dir="auto"><button type="button" class="outline cbx" data-cb="rm" data-n="${n}" aria-label="${L('delete')}">✕</button></div>`).join('') : `<p class="muted">${U('أضف خانات من الاقتراحات أدناه.', 'Ajoutez des champs avec les suggestions ci-dessous.', 'Add fields from the suggestions below.')}</p>`)
      + `<div class="chips cbgroups">${groups.map(([g, gi]) => `<button type="button" class="chip cbgrp" data-cb="group" data-v="${gi}">＋ ${esc(g.n[bookTab])}</button>`).join('')}</div><div class="chips">${ideas.map(([x, n]) => `<button type="button" class="chip" data-cb="idea" data-v="${n}">＋ ${esc(BOOK_IDEAS[bookTab][n])}</button>`).join('')}<button type="button" class="chip" data-cb="add">＋ ${U('خانة أخرى', 'Autre', 'Other')}</button></div></section>`
      + `<p class="row cbfoot"><button type="button" class="primary" data-cb="save">${U('حفظ', 'Enregistrer', 'Save')}</button><button type="button" class="outline" data-cb="cancel">${L('no')}</button></p>`;
    return;
  }
  const q = bookQuery.trim().toLowerCase(), all = bookSorted();
  const list = all.filter(p => !q || [p, ...BLS.map(l => sideOf(p, l))].map(x => `${x.name} ${x.items.map(i => `${i.l} ${i.v}`).join(' ')}`).join(' ').toLowerCase().includes(q));
  const from = doc ? personFromDoc() : null, lang = useLang();
  const views: ['auto' | BL, string][] = [['auto', U('تلقائي', 'Auto', 'Auto')], ['ar', 'ع'], ['fr', 'FR'], ['en', 'EN']];
  const card = (p: Person) => {
    const v = personIn(p, lang), shown = v.items.map((i, n) => ({ ...i, n })).filter(i => i.v.trim());
    return `<article class="cbp"><div class="cbtop"><button type="button" class="cbname" data-cb="ins" data-id="${esc(p.id)}" data-n="-1" title="${U('تعبئة الوثيقة بكل بيانات هذا الشخص', 'Remplir la pièce avec toutes ses données', 'Fill the document with all of this person’s data')}">${bookAvatar(p, v.name, 'cbav')}<b>${esc(v.name || '—')}</b></button>`
      + `<span class="cbacts"><span class="cblangs" title="${U('اللغات المكتوبة', 'Langues renseignées', 'Languages filled in')}">${BLS.map(l => `<em class="${sideFilled(p, l) ? 'on' : ''}">${l.toUpperCase()}</em>`).join('')}</span><button type="button" class="outline cbx" data-cb="show" data-id="${esc(p.id)}" aria-label="${U('معاينة', 'Aperçu', 'Preview')}">👁</button><button type="button" class="outline cbx" data-cb="edit" data-id="${esc(p.id)}" aria-label="${U('تعديل', 'Modifier', 'Edit')}">✎</button><button type="button" class="outline danger cbx" data-cb="del" data-id="${esc(p.id)}" aria-label="${L('delete')}">✕</button></span></div>`
      + (shown.length ? `<div class="cbinfo">${shown.map(i => `<button type="button" class="cbi" data-cb="ins" data-id="${esc(p.id)}" data-n="${i.n}" title="${esc(i.v)}"><span>${esc(i.l)}</span><b>${esc(bookShort(i.v))}</b></button>`).join('')}</div>` : '')
      + `</article>`;
  };
  box.innerHTML = `<div class="cbh cbhead"><b>📇 ${U('سجل الزبائن والأشخاص', 'Carnet de clients et personnes', 'Clients and people')}</b>${close}</div>`
    + `<p class="muted cbnote">${doc ? U('انقر داخل أي خانة ثم اضغط على المعلومة لإدراجها فيها.', 'Cliquez dans une case puis sur l’information pour l’y insérer.', 'Click in a field, then on the information to insert it there.') : U('افتح وثيقة لإدراج المعلومات في خاناتها.', 'Ouvrez une pièce pour insérer les informations.', 'Open a document to insert the information.')}</p>`
    + `<div class="cbbar"><input data-cbq type="search" value="${esc(bookQuery)}" placeholder="${U('بحث…', 'Rechercher…', 'Search…')}" dir="auto"><button type="button" class="primary" data-cb="new">＋ ${U('جديد', 'Nouveau', 'New')}</button></div>`
    + `<div class="cbview"><span class="muted">${U('لغة الإدراج', 'Langue d’insertion', 'Insert in')}</span><div class="cbseg" role="group">${views.map(([v, t]) => `<button type="button" class="${v === bookView ? 'on' : ''}" data-cb="view" data-v="${v}" aria-pressed="${v === bookView}">${t}</button>`).join('')}</div><small class="muted">${bookView === 'auto' ? `${U('لغة الوثيقة', 'langue de la pièce', 'document language')}: ${lang.toUpperCase()}` : ''}</small></div>`
    + (from ? `<p class="row"><button type="button" class="outline" data-cb="from">⤓ ${U('حفظ بيانات الوثيقة الحالية', 'Enregistrer depuis la pièce ouverte', 'Save from the open document')}</button></p>` : '')
    + `<div class="cbcount muted">${list.length === all.length ? all.length : `${list.length} / ${all.length}`} ${U('سجل', 'fiche(s)', 'record(s)')}</div>`
    + (list.length ? list.map(card).join('') : `<p class="muted">${all.length ? U('لا نتيجة للبحث.', 'Aucun résultat.', 'No match.') : U('لا توجد سجلات بعد.', 'Aucune fiche pour l’instant.', 'No records yet.')}</p>`);
}
/** Drops translations that hold nothing of their own and rows that are empty in every language. */
function cleanPerson(p: Person): Person {
  const idx = p.items.map((b, n) => (b.l.trim() || b.v.trim() || BLS.some(l => { const i = p.tr?.[l]?.items[n]; return i && (i.l.trim() || i.v.trim()); }) ? n : -1)).filter(n => n >= 0);
  const items = idx.map(n => p.items[n]), main = primLang(p), tr: NonNullable<Person['tr']> = {};
  for (const l of BLS) {
    const s = p.tr?.[l]; if (!s || l === main) continue;
    const its = idx.map(n => s.items[n] ?? { l: '', v: '' }), name = joinName(s.first, s.last) || s.name.trim();
    if (name || its.some((i, m) => i.v.trim() || (i.l.trim() && i.l.trim() !== ideaIn(items[m].l, l)))) tr[l] = { name, ...(s.first !== undefined ? { first: s.first } : {}), ...(s.last !== undefined ? { last: s.last } : {}), items: its };
  }
  return { id: p.id, name: joinName(p.first, p.last) || p.name.trim(), ...(p.first !== undefined ? { first: p.first } : {}), ...(p.last !== undefined ? { last: p.last } : {}), items, pl: main, ...(p.photo ? { photo: p.photo } : {}), ...(p.at ? { at: p.at } : {}), ...(Object.keys(tr).length ? { tr } : {}) };
}
/* ---------- register the owner of the open resume as a client (photo, personal data and ID card) ---------- */
const CITY_LABEL: Record<BL, string> = { ar: 'المدينة', fr: 'Ville', en: 'City' }, JOB_LABEL: Record<BL, string> = { ar: 'الوظيفة', fr: 'Fonction', en: 'Job' };
/** A row of the record: found by its idea number (address, phone, ID card number…) or by a word in its label; added in every language when missing. */
type RowKey = { n: number } | { re: RegExp; labels: Record<BL, string> };
function putRow(p: Person, k: RowKey, v: string) {
  const val = v.trim(); if (!val) return;
  const main = primLang(p), label = (l: BL) => ('n' in k ? BOOK_IDEAS[l][k.n] : k.labels[l]);
  const at = 'n' in k ? p.items.findIndex(i => ideaRow(i.l) === k.n) : rowOf(p, k.re);
  if (at >= 0) {
    // A changed value makes the old translations of that row stale: they fall back to the new original.
    if (p.items[at].v.trim() !== val) for (const l of BLS) if (l !== main) { const t = p.tr?.[l]?.items[at]; if (t) t.v = ''; }
    p.items[at].v = val; return;
  }
  p.items.push({ l: label(main), v: val });
  for (const l of BLS) if (l !== main) { const t = editSide(p, l); t.items[t.items.length - 1].l = label(l); }
}
const rowValue = (p: Person | undefined, n: number) => p?.items.find(i => ideaRow(i.l) === n)?.v ?? '';
/** A date typed by hand is kept as day/month/year when it can be read, as typed otherwise. */
const dayText = (v: string) => { const t = v.trim(), iso = dayIso(t); return iso ? isoToFr(iso) : t; };
/** What the "📇 Register as client" dialog shows and saves: one person taken from the open document. */
type ClientSrc = { name: string; first?: string; last?: string; address?: string; phone?: string; email?: string; city?: string; job?: string; birthDate?: string; birthPlace?: string; idNo?: string; idDate?: string; idPlace?: string; photo?: string };
/** The people of the open document: the resume owner, the applicant (request, honour declaration) or each named party (sale, other documents). */
function docPeople(): ClientSrc[] {
  if (!doc) return [];
  const cv = doc.cv, p = cv.personal;
  if (tab === 'talab') { const v = talabValues(cv); return [{ name: v.name, address: v.address, phone: v.phone, email: v.email, city: v.city, birthDate: v.birthDate, birthPlace: v.birthPlace, idNo: v.idNo, idDate: v.idDate, idPlace: v.idPlace, photo: p.photo }]; }
  if (tab === 'honor') { const v = honorValues(cv); return [{ name: v.name, city: v.city, birthDate: v.birthDate, birthPlace: v.birthPlace, idNo: v.idNo, idDate: v.idDate, idPlace: v.idPlace, photo: p.photo }]; }
  if (tab === 'sale' || tab === 'admin') {
    const v = (tab === 'sale' ? saleValues(cv) : adminValues(cv)) as Record<string, string>;
    return (tab === 'sale' ? ['a', 'b'] : ['a', 'b', 'c', 'd']).filter(s => (v[s + 'Name'] ?? '').trim())
      .map(s => ({ name: v[s + 'Name'], address: v[s + 'Address'], birthDate: v[s + 'BirthDate'], birthPlace: v[s + 'BirthPlace'], idNo: v[s + 'DocNo'], idDate: v[s + 'DocDate'], idPlace: v[s + 'DocPlace'], photo: s === 'a' ? p.photo : undefined }));
  }
  return [{ name: joinName(p.first, p.last), first: (p.first ?? '').trim(), last: (p.last ?? '').trim(), address: p.address, phone: p.phone, email: p.email, city: p.city, job: p.job, birthDate: p.birthDate, birthPlace: p.birthPlace, photo: p.photo }];
}
/** The "📇 Register as client" button of every document: shows what will be saved, asks for the ID card (number required) and saves the person in the clients book. */
function registerCvClient() {
  if (!doc) return;
  const lang = curLang(), ul: BL = ui === 'ar' ? 'ar' : ui === 'en' ? 'en' : 'fr';
  const people = docPeople().filter(x => (x.name ?? '').trim());
  if (!people.length) { toast(U('اكتب الاسم واللقب أولا', 'Saisissez d’abord le prénom et le nom', 'Enter the first and last name first')); return; }
  let at = 0;
  const box = document.body.appendChild(document.createElement('div'));
  box.className = 'modal';
  const cur = () => {
    const s = people[at], full = s.name.trim(), same = (x: Person) => [x.name, joinName(x.first, x.last)].some(n => n.trim() && n.trim().toLowerCase() === full.toLowerCase());
    const found = getContacts().find(same), sp = s.first !== undefined ? { first: s.first, last: s.last ?? '' } : splitName(full);
    const base: Person = found ? structuredClone(found) : { id: uid(), name: full, first: sp.first, last: sp.last, items: [], pl: lang };
    return { s, full, found, base };
  };
  const draw = () => {
    const { s, full, found, base } = cur();
    const rows: [string, string][] = [
      [BOOK_IDEAS[ul][0], s.address ?? ''], [BOOK_IDEAS[ul][1], s.phone ?? ''], [BOOK_IDEAS[ul][2], s.email ?? ''], [CITY_LABEL[ul], s.city ?? ''], [JOB_LABEL[ul], s.job ?? ''],
      [BOOK_IDEAS[ul][8], s.birthDate ? isoToFr(s.birthDate) : ''], [BOOK_IDEAS[ul][9], s.birthPlace ?? ''],
    ];
    const shown = rows.filter(r => r[1].trim());
    const idField = (n: number, attr: string, extra = '') => {
      const own = rowValue(base, n) || (n === 7 ? s.idNo : n === 11 ? s.idDate : s.idPlace) || '';
      return `<label class="f"><span>${esc(BOOK_IDEAS[ul][n])}${n === 7 ? ' *' : ''}</span><input type="text" ${attr} value="${esc(n === 11 ? dayText(own) : own)}" dir="auto" autocomplete="off" ${extra}></label>`;
    };
    box.innerHTML = `<div role="dialog" class="bkdlg" style="max-width:480px;width:100%;max-height:88vh;overflow:auto">`
      + `<p><b>📇 ${U('تسجيل كزبون في السجل', 'Enregistrer comme client', 'Register as a client')}</b></p>`
      + (people.length > 1 ? `<p class="muted">${U('اختر الشخص المراد تسجيله:', 'Choisissez la personne à enregistrer :', 'Choose the person to save:')}</p><div class="chips" style="margin-bottom:8px">${people.map((x, i) => `<button type="button" class="chip${i === at ? ' on' : ''}" data-v="p${i}" dir="auto">${esc(x.name)}</button>`).join('')}</div>` : '')
      + (found ? `<p class="muted">${U('هذا الشخص مسجل من قبل: ستُحدَّث بياناته دون حذف ما سجلته سابقا.', 'Cette personne existe déjà : ses données seront mises à jour sans effacer le reste.', 'This person is already in the book: the data is updated and nothing else is erased.')}</p>` : '')
      + `<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px">${s.photo ? `<img src="${esc(s.photo)}" alt="" style="width:56px;height:72px;object-fit:cover;border-radius:8px;flex:none">` : `<span class="muted" style="flex:none">${U('بلا صورة', 'Sans photo', 'No photo')}</span>`}<b style="font-size:16px">${esc(full)}</b></div>`
      + (shown.length ? `<div style="display:grid;grid-template-columns:minmax(90px,38%) 1fr;gap:4px 10px;font-size:13px;margin-bottom:10px">${shown.map(r => `<span class="muted">${esc(r[0])}</span><b dir="auto" style="overflow-wrap:anywhere">${esc(r[1])}</b>`).join('')}</div>` : `<p class="muted">${U('لا توجد بيانات شخصية أخرى في هذه الوثيقة.', 'Pas d’autres données personnelles dans cette pièce.', 'No other personal data in this document.')}</p>`)
      + `<p class="muted"><b>${U('معلومات بطاقة التعريف', 'Carte d’identité', 'ID card details')}</b> — ${U('الرقم إلزامي، أدخله إن لم يكن مسجلا', 'le numéro est obligatoire, saisissez-le s’il manque', 'the number is required, enter it if it is missing')}</p>`
      + `<div class="grid2">${idField(7, 'data-idno', 'inputmode="numeric"')}${idField(11, 'data-iddate', 'inputmode="numeric" maxlength="10"')}</div>${idField(12, 'data-idplace')}`
      + `<p class="row"><button class="primary" data-v="go">${U('تسجيل في السجل', 'Enregistrer', 'Save to the book')}</button><button class="outline" data-v="x">${L('no')}</button></p></div>`;
    box.querySelector<HTMLInputElement>('[data-idno]')!.focus();
  };
  draw();
  const q = (sel: string) => box.querySelector<HTMLInputElement>(sel)!;
  box.addEventListener('click', async e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-v]'); if (!b) return;
    const v = b.dataset.v ?? '';
    if (/^p\d+$/.test(v)) { at = +v.slice(1); draw(); return; }
    if (v !== 'go') { box.remove(); return; }
    const no = q('[data-idno]').value.trim();
    if (!no) { q('[data-idno]').focus(); q('[data-idno]').style.borderColor = '#d33'; toast(U('أدخل رقم بطاقة التعريف قبل التسجيل', 'Saisissez le numéro de la carte d’identité avant d’enregistrer', 'Enter the ID card number before saving')); return; }
    b.disabled = true;
    const { s, found, base } = cur();
    if (s.photo) base.photo = await shrinkPhoto(s.photo);
    putRow(base, { n: 0 }, s.address ?? ''); putRow(base, { n: 1 }, s.phone ?? ''); putRow(base, { n: 2 }, s.email ?? '');
    putRow(base, { re: /مدينة|ville|city/i, labels: CITY_LABEL }, s.city ?? ''); putRow(base, { re: JOBL, labels: JOB_LABEL }, s.job ?? '');
    putRow(base, { n: 8 }, s.birthDate ? dayText(s.birthDate) : ''); putRow(base, { n: 9 }, s.birthPlace ?? '');
    putRow(base, { n: 7 }, no); putRow(base, { n: 11 }, dayText(q('[data-iddate]').value)); putRow(base, { n: 12 }, q('[data-idplace]').value);
    savePerson(cleanPerson(base));
    box.remove(); refreshBookPage(); if (document.getElementById('cbook')) renderBook();
    toast(found ? U('تم تحديث الزبون في السجل', 'Client mis à jour dans le carnet', 'Client updated in the book') : U('تم تسجيل الزبون في السجل', 'Client enregistré dans le carnet', 'Client saved in the book'));
  });
}
/** Opens the record in the editing window (the window is opened first if it is not there). */
function startEdit(p: Person) {
  if (!document.getElementById('cbook')) toggleBook();
  bookShow = null;
  const e = (bookEdit = { ...p, pl: primLang(p) }), fix = (x: Side) => { if (x.first === undefined && x.last === undefined && x.name.trim()) Object.assign(x, splitName(x.name)); };
  fix(e); for (const l of BLS) { const t = e.tr?.[l]; if (t) fix(t); }
  bookTab = e.pl!; renderBook();
}
/** The clients page shows the same cards again after a change made in the editing window. */
const refreshBookPage = () => { const g = document.getElementById('bookgrid'); if (g) g.innerHTML = bookCards(); };
function bookCards(): string {
  const q = bookQuery.trim().toLowerCase(), lang = useLang();
  const list = bookSorted().filter(p => !q || [p, ...BLS.map(l => sideOf(p, l))].map(x => `${x.name} ${x.first ?? ''} ${x.last ?? ''} ${x.items.map(i => `${i.l} ${i.v}`).join(' ')}`).join(' ').toLowerCase().includes(q));
  if (!list.length) return `<p class="muted">${q ? U('لا نتيجة للبحث.', 'Aucun résultat.', 'No match.') : U('لا توجد سجلات بعد. أضف أول زبون.', 'Aucune fiche. Ajoutez le premier client.', 'No records yet. Add the first client.')}</p>`;
  return list.map(p => {
    const v = personIn(p, lang), shown = v.items.filter(i => i.v.trim()).slice(0, 4);
    return `<article class="card cl" data-bid="${esc(p.id)}"><button type="button" class="clhead" data-act="bshow" data-v="${esc(p.id)}" title="${U('معاينة البيانات الشخصية', 'Aperçu des informations', 'Preview the personal information')}">${bookAvatar(p, v.name, 'cbav xl')}<span class="clname"><b>${esc(v.name || '—')}</b><span class="cblangs">${BLS.map(l => `<em class="${sideFilled(p, l) ? 'on' : ''}">${l.toUpperCase()}</em>`).join('')}</span></span></button>`
      + (shown.length ? `<div class="clinfo">${shown.map(i => `<div><span>${esc(i.l)}</span><b>${esc(bookShort(i.v))}</b></div>`).join('')}</div>` : '')
      + `<div class="clacts"><button type="button" class="outline" data-act="bedit" data-v="${esc(p.id)}">✎ ${U('تعديل', 'Modifier', 'Edit')}</button><button type="button" class="outline danger" data-act="bdel" data-v="${esc(p.id)}" aria-label="${L('delete')}">✕</button></div></article>`;
  }).join('');
}
document.addEventListener('input', e => { const el = e.target as HTMLInputElement; if (el.matches?.('[data-bq]')) { bookQuery = el.value; refreshBookPage(); } });
/* ---------- page: company and trade files (companies, doctors, employers, shop owners…) ---------- */
const COMPANY_FIELDS: [string, [string, string, string]][] = [['company', ['اسم الشركة', 'Raison sociale', 'Company name']], ['activity', ['النشاط', 'Activité', 'Activity']], ['legal', ['الشكل القانوني', 'Forme juridique', 'Legal form']], ['address', ['العنوان', 'Adresse', 'Address']], ['seat', ['المقر الاجتماعي', 'Siège social', 'Head office']], ['phone', ['الهاتف', 'Téléphone', 'Phone']], ['fax', ['الفاكس', 'Fax', 'Fax']], ['email', ['البريد الإلكتروني', 'E-mail', 'E-mail']], ['rc', ['السجل التجاري (RC)', 'RC', 'RC']], ['nif', ['NIF', 'NIF', 'NIF']], ['nis', ['NIS', 'NIS', 'NIS']], ['ai', ['ART', 'ART', 'ART']], ['bank', ['البنك', 'Banque', 'Bank']], ['rib', ['الحساب البنكي (RIB)', 'RIB', 'RIB']]];
const roleFields = (): [string, string][] => [['Name', L('k_name')], ['Father', L('s_Father')], ['Mother', L('s_Mother')], ['BirthDate', L('birthDate')], ['BirthPlace', L('birthPlace')], ['DocType', L('s_DocType')], ['DocNo', L('s_DocNo')], ['DocDate', L('h_idDate')], ['DocPlace', L('s_DocPlace')], ['Address', L('address')]];
/** Every role that can have a saved file, with its names in the three languages. */
const roleCards = (): Map<string, [string, string, string]> => { const m = new Map<string, [string, string, string]>(); for (const t of Object.values(ADMIN) as any[]) for (const q of ['b', 'c', 'd']) if (t[q]?.card) m.set(t[q].card[0], t[q].card); return m; };
const allRoleFiles = (): [string, RoleFile[]][] => { try { const o = JSON.parse(pref('roleFiles', '{}')); return o && typeof o === 'object' ? Object.entries(o).map(([k, v]) => [k, getRoleFiles(k)] as [string, RoleFile[]]).filter(x => x[1].length) : []; } catch { return []; } };
function filesPage(): string {
  const u3 = (l: [string, string, string]) => l[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2];
  const row = (k: string, v: string) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  const comps = getProfiles(), cards = roleCards();
  const compHtml = comps.length ? comps.map((c, i) => `<article class="card cl"><div class="clhead"><b dir="auto">🏢 ${esc(profName(c))}</b></div><div class="clinfo">${COMPANY_FIELDS.filter(([k]) => k !== 'company' && c[k]?.trim()).slice(0, 5).map(([k, l]) => row(u3(l), c[k])).join('')}</div><div class="clacts"><button type="button" class="outline" data-act="fcedit" data-v="${i}">✎ ${U('تعديل', 'Modifier', 'Edit')}</button><button type="button" class="outline danger" data-act="fcdel" data-v="${i}" aria-label="${U('حذف', 'Supprimer', 'Delete')}">✕</button></div></article>`).join('')
    : `<p class="muted">${U('لا توجد شركات محفوظة. أضف شركة هنا أو من فاتورة.', 'Aucune société enregistrée. Ajoutez-en une ici ou depuis une facture.', 'No saved companies. Add one here or from an invoice.')}</p>`;
  const roles = allRoleFiles().map(([slot, list]) => `<h2>${esc(roleTitle(cards.get(slot) ?? [slot, slot, slot]))}</h2><div class="cards">${list.map((f, i) => `<article class="card cl"><div class="clhead"><b dir="auto">👤 ${esc(f.name)}</b></div><div class="clinfo">${roleFields().filter(([k]) => k !== 'Name' && f.data[k]?.trim()).slice(0, 4).map(([k, l]) => row(l, f.data[k])).join('')}</div><div class="clacts"><button type="button" class="outline" data-act="fredit" data-v="${esc(encodeURIComponent(slot))}|${i}">✎ ${U('تعديل', 'Modifier', 'Edit')}</button><button type="button" class="outline danger" data-act="frdel" data-v="${esc(encodeURIComponent(slot))}|${i}" aria-label="${U('حذف', 'Supprimer', 'Delete')}">✕</button></div></article>`).join('')}</div>`).join('');
  return `<div class="home"><div class="homehead"><h1>🏢 ${U('ملفات الشركات والحرفيين', 'Fichiers sociétés et artisans', 'Company and trade files')}</h1><button class="primary" data-act="fcnew">＋ ${U('شركة جديدة', 'Nouvelle société', 'New company')}</button></div>`
    + `<p class="muted">${U('الشركات المُصدِرة للفواتير، وملفات الأطراف (الطبيب، صاحب العمل، التاجر…) المحفوظة من الوثائق الأخرى.', 'Sociétés émettrices de factures et fichiers des parties (médecin, employeur, commerçant…) enregistrés depuis les autres documents.', 'Invoice issuers and the files of parties (doctor, employer, trader…) saved from other documents.')}</p>`
    + `<h2>${U('الشركات', 'Sociétés', 'Companies')}</h2><div class="cards">${compHtml}</div>${roles || `<p class="muted">${U('ملفات الأطراف تُحفظ من داخل «وثائق أخرى» بزر «حفظ في ملف…».', 'Les fichiers des parties s’enregistrent depuis « Autres documents ».', 'Party files are saved from inside “Other documents”.')}</p>`}</div>`;
}
/** A small form for the fields of a file; resolves with the values or null. */
function fileForm(title: string, fields: [string, string][], data: Record<string, string>): Promise<Record<string, string> | null> {
  return new Promise(resolve => {
    const box = document.body.appendChild(document.createElement('div')); box.className = 'modal';
    box.innerHTML = `<div role="dialog" style="max-height:88vh;overflow:auto;text-align:start"><p><b>${esc(title)}</b></p><div class="grid2">${fields.map(([k, l]) => `<label class="f"><span>${esc(l)}</span><input type="text" data-ff="${k}" value="${esc(data[k] ?? '')}" dir="auto" autocomplete="off"></label>`).join('')}</div><p><button class="primary" data-v="1">${U('حفظ', 'Enregistrer', 'Save')}</button> <button class="outline" data-v="">${U('إلغاء', 'Annuler', 'Cancel')}</button></p></div>`;
    box.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; const out: Record<string, string> = {}; box.querySelectorAll<HTMLInputElement>('[data-ff]').forEach(i => { out[i.dataset.ff!] = i.value.trim(); }); box.remove(); resolve(b.dataset.v ? out : null); });
  });
}
const askDelete = (what: string) => ask(U(`حذف «${what}» نهائيا؟ لا يمكن التراجع عن هذا الإجراء.`, `Supprimer « ${what} » définitivement ? Cette action est irréversible.`, `Delete “${what}” permanently? This cannot be undone.`));
/* ---------- designation suggestions ----------
 * Chakouri invoice: the designations you typed (and a starter list of food products) are remembered, shown as a list that can be edited or deleted (deleting asks first).
 * Other invoices: ready-made designations grouped by field (food, school supplies, electronics…); they never see the Chakouri list. */
const CHK_SEED = ['PAIN', 'YAHOURT', 'THON TOMATE', 'ŒUF', 'TOMATE', 'RIZ Kg', 'VITAJUS 25ml', 'POIVRON ROUGE Kg', 'LENTILLE Kg', 'SPAGUETTI Kg', 'MACARONE Kg', 'BERKOUKES Kg', 'FROMAGE', 'EAU 1.5 L', 'EAU 0.5 L', 'LAIT POUDRE', 'KERKEM Kg', 'KAMOUNE Kg', 'SKENJBIRE Kg', 'GOUBLET', 'BEURRE LABELLE 500g', 'SERVIETTES', 'RAMY 1.25 L', 'MAYIZ Boite', 'HUILE 1 L'];
const getDesigns = (): string[] => {
  let a: string[] = [];
  try { const o = JSON.parse(pref('chkDesigns', '[]')); if (Array.isArray(o)) a = o.filter((x: unknown) => typeof x === 'string' && x.trim()); } catch { /* none */ }
  if (pref('chkDesignsSeed', '') !== '1') { // once: add the starter list without touching what the user already has
    const have = new Set(a.map(x => x.toLowerCase())); a = [...a, ...CHK_SEED.filter(x => !have.has(x.toLowerCase()))];
    setPref('chkDesigns', JSON.stringify(a)); setPref('chkDesignsSeed', '1');
  }
  return a;
};
/** Price remembered for a product (text as typed, e.g. 120 or 120.00); products without one simply fill nothing. */
const getDPrices = (): Record<string, string> => { try { const o = JSON.parse(pref('chkDesignPrices', '{}')); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const setDPrice = (name: string, price: string) => { const o = getDPrices(); if (price.trim()) o[name] = price.trim(); else delete o[name]; setPref('chkDesignPrices', JSON.stringify(o)); };
const qtyBoxOf = (el: HTMLTextAreaElement) => document.querySelector<HTMLInputElement>(`[data-bind="${(el.dataset.bind ?? '').replace(/\.d$/, '.q')}"]`);
/** After a product is chosen or added, go straight to its quantity box. */
const jumpToQty = (el: HTMLTextAreaElement) => setTimeout(() => { const q = qtyBoxOf(el); if (q) { q.focus(); q.select?.(); } }, 0);
const priceBoxOf = (el: HTMLTextAreaElement) => document.querySelector<HTMLInputElement>(`[data-bind="${(el.dataset.bind ?? '').replace(/\.d$/, '.p')}"]`);
const setDesigns = (a: string[]) => setPref('chkDesigns', JSON.stringify(a.slice(0, 2000)));
const isChkBox = (el: EventTarget | null): el is HTMLTextAreaElement => el instanceof HTMLTextAreaElement && /^vg\.\d+\.\d+\.\d+\.d$/.test(el.dataset.bind ?? '');
const isInvBox = (el: EventTarget | null): el is HTMLTextAreaElement => el instanceof HTMLTextAreaElement && /^vr\.rows\.\d+\.d$/.test(el.dataset.bind ?? '') && doc?.cv.inv.type !== 'chk';
let desigBox: HTMLElement | null = null, desigCat = '';
const hideDesigns = () => { desigBox?.remove(); desigBox = null; };
function showDesigns(el: HTMLTextAreaElement) {
  const q = el.value.trim().toLowerCase(), chk = isChkBox(el);
  hideDesigns(); desigIdx = -1;
  const r = el.getBoundingClientRect(), box = document.body.appendChild(document.createElement('div')); desigBox = box; box.className = 'desugg';
  const w0 = Math.min(Math.max(260, r.width), document.documentElement.clientWidth - 8), x0 = Math.min(Math.max(4, r.left), document.documentElement.clientWidth - w0 - 4);
  box.style.cssText = `position:absolute;z-index:60;left:${x0 + window.scrollX}px;top:${r.bottom + window.scrollY + 2}px;width:${w0}px;max-height:300px;overflow:auto;background:var(--card,#fff);color:inherit;border:1px solid var(--line,#888);border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.35);padding:4px`;
  const row = 'display:flex;gap:6px;align-items:center;padding:5px 8px;cursor:pointer;border-radius:6px';
  let html = '';
  if (chk) {
    const prices = getDPrices(), all = getDesigns(), typed = el.value.trim(), isNew = !!typed && !all.some(x => x.toLowerCase() === q);
    const list = all.filter(x => x.toLowerCase() !== q && (!q || x.toLowerCase().includes(q))).slice(0, 12);
    if (!list.length && !isNew) { hideDesigns(); return; }
    html = (isNew ? `<div data-dadd="1" style="${row};background:var(--accent,#2563eb);color:#fff;margin-bottom:4px;font-weight:bold"><span style="flex:1" dir="auto">＋ ${U('إضافة إلى قائمة المنتوجات:', 'Ajouter à la liste des produits :', 'Add to the product list:')} «${esc(typed.length > 40 ? typed.slice(0, 40) + '…' : typed)}»</span></div>` : '') + list.map(x => `<div style="${row}" data-dpick="${esc(x)}"><span style="flex:1;white-space:pre-wrap" dir="auto">${esc(x)}</span>${prices[x] ? `<small dir="ltr" style="opacity:.8">${esc(prices[x])}</small>` : ''}<span data-dedit="${esc(x)}" title="${U('تعديل', 'Modifier', 'Edit')}" style="opacity:.7;padding:0 4px">✎</span><span data-ddel="${esc(x)}" title="${U('حذف من الاقتراحات', 'Retirer des suggestions', 'Remove from suggestions')}" style="opacity:.7;padding:0 4px">✕</span></div>`).join('');
  } else {
    const ar = doc?.cv.inv.lang === 'ar', li = ar ? 1 : 0;
    const cat = DESIG_CATS.find(c => c.id === desigCat);
    const pool: [string, string, string][] = (q || !cat ? DESIG_CATS : [cat]).flatMap(c => c.items.map(it => [it[li], u3(c.n), c.id] as [string, string, string]));
    const list = pool.filter(x => x[0].toLowerCase() !== q && (!q || x[0].toLowerCase().includes(q))).slice(0, 14);
    const chip = (id: string, label: string) => `<span data-dcat="${id}" style="padding:3px 9px;border-radius:99px;border:1px solid var(--line,#888);cursor:pointer;white-space:nowrap;${id === desigCat ? 'background:var(--accent,#2563eb);color:#fff;' : ''}">${esc(label)}</span>`;
    html = `<div style="display:flex;flex-wrap:wrap;gap:4px;padding:2px 2px 6px">${chip('', U('الكل', 'Tout', 'All'))}${DESIG_CATS.map(c => chip(c.id, u3(c.n))).join('')}</div>`
      + (list.length ? list.map(x => `<div style="${row}" data-dpick="${esc(x[0])}"><span style="flex:1" dir="auto">${esc(x[0])}</span>${!cat || q ? `<small style="opacity:.55">${esc(x[1])}</small>` : ''}</div>`).join('') : `<div style="padding:6px 8px;opacity:.6">${U('لا نتيجة', 'Aucun résultat', 'No match')}</div>`);
  }
  box.innerHTML = html;
  box.addEventListener('mousedown', async ev => {
    ev.preventDefault(); const t = ev.target as HTMLElement;
    const add = t.closest<HTMLElement>('[data-dadd]'), cat = t.closest<HTMLElement>('[data-dcat]'), del = t.closest<HTMLElement>('[data-ddel]'), edit = t.closest<HTMLElement>('[data-dedit]'), pick = t.closest<HTMLElement>('[data-dpick]');
    if (add) {
      const v = el.value.trim(), a = getDesigns(); hideDesigns();
      if (v && !a.some(x => x.toLowerCase() === v.toLowerCase())) {
        // the price is asked once, here; afterwards it can only be changed with the pencil of the list
        const pb = priceBoxOf(el), r = await fileForm(U('سعر المنتج (مرة واحدة)', 'Prix du produit (une seule fois)', 'Product price (asked once)'), [['p', `${v} — ${U('السعر', 'Prix', 'Price')}`]], { p: pb?.value.trim() ?? '' });
        if (r) { setDesigns([v, ...getDesigns()]); setDPrice(v, r.p ?? ''); if (r.p && pb) { pb.value = r.p; pb.dispatchEvent(new Event('input', { bubbles: true })); } toast(U('أُضيف إلى قائمة المنتوجات', 'Ajouté à la liste des produits', 'Added to the product list')); syncPriceLocks(); jumpToQty(el); return; }
      }
      el.focus(); return;
    }
    if (cat) { desigCat = cat.dataset.dcat ?? ''; showDesigns(el); return; }
    if (del) { const name = del.dataset.ddel ?? ''; hideDesigns(); if (await askDelete(name)) { setDesigns(getDesigns().filter(x => x !== name)); setDPrice(name, ''); } el.focus(); return; }
    if (edit) { const name = edit.dataset.dedit ?? ''; hideDesigns(); const r = await fileForm(U('تعديل المنتج', 'Modifier le produit', 'Edit the product'), [['n', U('التعيين', 'Désignation', 'Description')], ['p', U('السعر (اختياري)', 'Prix (facultatif)', 'Price (optional)')]], { n: name, p: getDPrices()[name] ?? '' }); if (r && r.n.trim()) { const nn = r.n.trim(), a = getDesigns(), i = a.indexOf(name); if (i >= 0) { a[i] = nn; setDesigns([...new Set(a)]); } const o = getDPrices(); delete o[name]; setPref('chkDesignPrices', JSON.stringify(o)); setDPrice(nn, r.p ?? ''); } el.focus(); return; }
    if (pick) applyProduct(el, pick.dataset.dpick ?? '');
  });
}
/** Price boxes of Chakouri lines whose product is in the list with a price are read-only: the price changes only with the pencil of the list. */
function syncPriceLocks() {
  if (doc?.cv.inv.type !== 'chk') return;
  const prices = getDPrices(), low: Record<string, string> = {}; for (const [k, v] of Object.entries(prices)) low[k.toLowerCase()] = v;
  document.querySelectorAll<HTMLTextAreaElement>('textarea[data-bind]').forEach(t => {
    if (!isChkBox(t)) return;
    const pb = priceBoxOf(t); if (!pb) return;
    const locked = low[t.value.trim().toLowerCase()] !== undefined && low[t.value.trim().toLowerCase()] !== '';
    if (pb.readOnly !== locked) { pb.readOnly = locked; pb.style.opacity = locked ? '.7' : ''; pb.title = locked ? U('السعر مسجّل في قائمة المنتوجات — عدّله بزر ✎ من القائمة', 'Prix enregistré dans la liste — modifiez-le avec ✎', 'Price saved in the product list — change it with ✎') : ''; }
  });
}
let lockT = 0;
new MutationObserver(() => { clearTimeout(lockT); lockT = window.setTimeout(syncPriceLocks, 0); }).observe(document.body, { childList: true, subtree: true });
document.addEventListener('input', e => { if (isChkBox(e.target)) syncPriceLocks(); });
/** Puts a chosen product in the line: designation, remembered price (Chakouri), then the cursor goes to the quantity. */
function applyProduct(el: HTMLTextAreaElement, nm: string) {
  el.value = nm; el.dispatchEvent(new Event('input', { bubbles: true })); hideDesigns();
  const pr = isChkBox(el) ? getDPrices()[nm] : '', pb = pr ? priceBoxOf(el) : null;
  if (pr && pb) { pb.value = pr; pb.dispatchEvent(new Event('input', { bubbles: true })); }
  jumpToQty(el);
}
let desigIdx = -1;
const markDesig = (items: HTMLElement[]) => items.forEach((x, i) => { x.style.outline = i === desigIdx ? '2px solid var(--accent,#2563eb)' : ''; x.style.background = i === desigIdx ? 'rgba(120,120,160,.28)' : x.dataset.dadd ? 'var(--accent,#2563eb)' : ''; if (i === desigIdx) x.scrollIntoView({ block: 'nearest' }); });
/** Keyboard: ↑ ↓ choose a suggestion, Enter validates it and jumps to the quantity; Enter in the quantity goes to the next line's designation. */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  if ((e as KeyboardEvent).isComposing || e.shiftKey || e.ctrlKey || e.altKey) return;
  const t = e.target as HTMLElement;
  if (isChkBox(t) || isInvBox(t)) {
    const el = t as HTMLTextAreaElement;
    if (e.key !== 'Enter') { if (!desigBox) showDesigns(el); const items = desigBox ? Array.from(desigBox.querySelectorAll<HTMLElement>('[data-dadd],[data-dpick]')) : []; if (!items.length) return; e.preventDefault(); desigIdx = e.key === 'ArrowDown' ? (desigIdx + 1) % items.length : (desigIdx <= 0 ? items.length - 1 : desigIdx - 1); markDesig(items); return; }
    e.preventDefault();
    const items = desigBox ? Array.from(desigBox.querySelectorAll<HTMLElement>('[data-dadd],[data-dpick]')) : [], it = desigIdx >= 0 ? items[desigIdx] : undefined;
    if (it) { it.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); return; }
    const v = el.value.trim().toLowerCase(), known = isChkBox(el) ? getDesigns().find(x => x.toLowerCase() === v) : undefined;
    if (known) applyProduct(el, known); else { hideDesigns(); jumpToQty(el); }
    return;
  }
  if (e.key === 'Enter' && t instanceof HTMLInputElement) {
    const m = /^(vg\.\d+\.\d+\.\d+|vr\.rows\.\d+)\.q$/.exec(t.dataset.bind ?? ''); if (!m) return;
    const boxes = Array.from(document.querySelectorAll<HTMLTextAreaElement>('textarea[data-bind]')).filter(x => isChkBox(x) || isInvBox(x)), cur = boxes.findIndex(x => x.dataset.bind === m[1] + '.d'), nx = boxes[cur + 1];
    if (nx) { e.preventDefault(); e.stopImmediatePropagation(); nx.focus(); nx.scrollIntoView({ block: 'center' }); }
  }
});
const u3 = (l: [string, string, string]) => l[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2];
document.addEventListener('input', e => { if (isChkBox(e.target) || isInvBox(e.target)) showDesigns(e.target as HTMLTextAreaElement); });
document.addEventListener('focusin', e => { if (isChkBox(e.target) || isInvBox(e.target)) showDesigns(e.target as HTMLTextAreaElement); });
document.addEventListener('focusout', e => { if (isChkBox(e.target) || isInvBox(e.target)) setTimeout(() => { if (!document.activeElement || !isChkBox(document.activeElement) && !isInvBox(document.activeElement)) hideDesigns(); }, 0); });
function bookPage(): string {
  return `<div class="home"><div class="homehead"><h1>📇 ${U('سجل الزبائن', 'Carnet de clients', 'Clients book')}</h1><button class="primary" data-act="bnew">＋ ${U('زبون جديد', 'Nouveau client', 'New client')}</button></div><input class="search" data-bq type="search" value="${esc(bookQuery)}" placeholder="${U('بحث في الزبائن…', 'Rechercher un client…', 'Search clients…')}" dir="auto"><div class="cards" id="bookgrid">${bookCards()}</div></div>`;
}
/** Small floating window with the company and trade files (same behaviour as the clients book): click a field, then a value to insert it. */
function toggleFiles() {
  const old = document.getElementById('cbook'); if (old) { const same = old.classList.contains('cfiles'); old.remove(); if (same) return; }
  const box = document.body.appendChild(document.createElement('div')); box.id = 'cbook'; box.className = 'cfiles';
  let q = '', vals: string[] = [];
  box.addEventListener('mousedown', e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); });
  const val = (x: string) => `${vals.push(x) - 1}`;
  const render = (keep = false) => {
    vals = [];
    const t = q.trim().toLowerCase(), hit = (...x: string[]) => !t || x.some(y => (y ?? '').toLowerCase().includes(t));
    const comps = getProfiles().map((c, i) => ({ c, i })).filter(({ c }) => hit(profName(c), ...COMPANY_FIELDS.map(([k]) => c[k]))), cards = roleCards();
    const rows = (list: [string, string][]) => `<div class="cbinfo">${list.filter(r => r[1]?.trim()).map(([l, v]) => `<button type="button" class="cbi" data-cf="ins" data-i="${val(v)}" title="${esc(v)}"><span>${esc(l)}</span><b>${esc(bookShort(v))}</b></button>`).join('')}</div>`;
    const compHtml = comps.map(({ c, i }) => `<article class="cbp"><div class="cbtop"><button type="button" class="cbname" data-cf="cpick" data-v="${i}" data-i="${val(profName(c))}" title="${doc && (tab === 'inv' || tab === 'pay') ? U('تعبئة الوثيقة بهذه الشركة', 'Remplir le document', 'Fill the document') : U('إدراج الاسم', 'Insérer le nom', 'Insert the name')}"><i class="cbav">🏢</i><b dir="auto">${esc(profName(c))}</b></button><div class="cbacts">${tab === 'inv' && doc ? `<button type="button" class="outline cbx" data-cf="use" data-v="${i}" title="${U('تعبئة الفاتورة بهذه الشركة', 'Remplir la facture', 'Fill the invoice')}">⤵</button>` : ''}<button type="button" class="outline cbx" data-cf="cedit" data-v="${i}" aria-label="${U('تعديل', 'Modifier', 'Edit')}">✎</button><button type="button" class="outline cbx danger" data-cf="cdel" data-v="${i}" aria-label="${U('حذف', 'Supprimer', 'Delete')}">✕</button></div></div>${rows(COMPANY_FIELDS.filter(([k]) => k !== 'company').map(([k, l]) => [l[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2], c[k] ?? '']))}</article>`).join('');
    const roleHtml = allRoleFiles().map(([slot, list]) => list.map((f, i) => ({ f, i })).filter(({ f }) => hit(f.name, ...Object.values(f.data))).map(({ f, i }) => `<article class="cbp"><div class="cbtop"><button type="button" class="cbname" data-cf="rpick" data-v="${esc(encodeURIComponent(slot))}|${i}" data-i="${val(f.name)}" title="${U('تعبئة الوثيقة بهذا الملف', 'Remplir le document', 'Fill the document')}"><i class="cbav">👤</i><b dir="auto">${esc(f.name)}</b></button><div class="cbacts"><button type="button" class="outline cbx" data-cf="redit" data-v="${esc(encodeURIComponent(slot))}|${i}" aria-label="${U('تعديل', 'Modifier', 'Edit')}">✎</button><button type="button" class="outline cbx danger" data-cf="rdel" data-v="${esc(encodeURIComponent(slot))}|${i}" aria-label="${U('حذف', 'Supprimer', 'Delete')}">✕</button></div></div><p class="muted" style="margin:0;font-size:11px">${esc(roleTitle(cards.get(slot) ?? [slot, slot, slot]))}</p>${rows(roleFields().filter(([k]) => k !== 'Name').map(([k, l]) => [l, f.data[k] ?? '']))}</article>`).join('')).join('');
    const active = document.activeElement?.matches('[data-cfq]');
    box.innerHTML = `<div class="cbh cbhead"><b>🏢 ${U('ملفات الشركات والحرفيين', 'Fichiers sociétés et artisans', 'Company and trade files')}</b><button type="button" class="outline cbx" data-cf="close" aria-label="${L('no')}">✕</button></div>`
      + `<p class="cbnote muted">${doc ? U('اضغط على اسم الملف لتعبئة الوثيقة مباشرة، أو انقر داخل خانة ثم اضغط معلومة لإدراجها.', 'Touchez le nom d’un fichier pour remplir le document, ou cliquez dans une case puis sur une information.', 'Press a file name to fill the document, or click a field then press an item to insert it.') : ''}</p>`
      + `<div class="cbbar"><input data-cfq type="search" value="${esc(q)}" placeholder="${U('بحث…', 'Rechercher…', 'Search…')}" dir="auto"><button type="button" class="primary" data-cf="cnew">＋ ${U('شركة', 'Société', 'Company')}</button></div>`
      + (compHtml || roleHtml ? compHtml + roleHtml : `<p class="muted">${U('لا توجد ملفات بعد. أضف شركة، أو احفظ ملف طرف من «وثائق أخرى».', 'Aucun fichier. Ajoutez une société ou enregistrez une partie depuis « Autres documents ».', 'No files yet. Add a company, or save a party from “Other documents”.')}</p>`);
    if (keep && active) { const n = box.querySelector<HTMLInputElement>('[data-cfq]'); if (n) { n.focus(); n.setSelectionRange(q.length, q.length); } }
  };
  box.addEventListener('input', e => { const el = e.target as HTMLInputElement; if (el.matches('[data-cfq]')) { q = el.value; render(true); } });
  box.addEventListener('click', async e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-cf]'); if (!b) return;
    const act = b.dataset.cf, v = b.dataset.v ?? '';
    if (act === 'close') { box.remove(); return; }
    if (act === 'ins') { insertValue(vals[Number(b.dataset.i)] ?? ''); return; }
    // Pressing a file fills the document straight away (no field to pick): an invoice takes the company, a payslip its employer, an "other document" the matching party.
    if ((act === 'use' || act === 'cpick') && doc) {
      const p = getProfiles()[Number(v)];
      if (p && tab === 'inv') { pushUndo(structuredClone(doc.cv)); for (const key of PROFILE_KEYS) doc.cv.inv[key] = typeof p[key] === 'string' ? p[key] : ''; setPref('companyProfile', JSON.stringify(p)); changed(); form(); preview(); toast(U('اختيرت الشركة: ', 'Société choisie : ', 'Company chosen: ') + profName(p)); return; }
      if (p && tab === 'pay') { pushUndo(structuredClone(doc.cv)); doc.cv.pay.company = profName(p); changed(); form(); preview(); toast(U('اختيرت الشركة: ', 'Société choisie : ', 'Company chosen: ') + profName(p)); return; }
    }
    if (act === 'cpick') { insertValue(vals[Number(b.dataset.i)] ?? ''); return; }
    if (act === 'rpick') {
      const [sl, i] = v.split('|'), slot = decodeURIComponent(sl), f = getRoleFiles(slot)[Number(i)]; if (!f) return;
      const k = doc?.cv.admin, sp = k && tab === 'admin' ? (['a', 'b', 'c', 'd'] as const).filter(x => ADMIN[adminType(k)][x]?.card?.[0] === slot) : [];
      if (doc && k && sp.length) { const x = sp.find(y => !(k[y + 'Name'] ?? '').trim()) ?? sp[0]; pushUndo(structuredClone(doc.cv)); for (const suf of ROLE_SUF) if (f.data[suf] !== undefined) k[x + suf] = f.data[suf]; changed(); form(); preview(); toast(U('عُبّئت الوثيقة من ملف: ', 'Document rempli depuis : ', 'Document filled from: ') + f.name); return; }
      insertValue(f.name); return;
    }
    if (act === 'cnew' || act === 'cedit') {
      const ps = getProfiles(), at = act === 'cedit' ? Number(v) : -1, cur = at >= 0 ? ps[at] : {};
      const r = await fileForm(act === 'cnew' ? U('شركة جديدة', 'Nouvelle société', 'New company') : U('تعديل الشركة', 'Modifier la société', 'Edit the company'), COMPANY_FIELDS.map(([k, l]) => [k, l[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2]] as [string, string]), cur);
      if (!r) return;
      const next: Record<string, string> = { ...cur }; for (const [k, val2] of Object.entries(r)) if (val2) next[k] = val2; else delete next[k];
      if (!profName(next) || profName(next) === '—') { toast(U('اكتب اسم الشركة', 'Saisissez le nom', 'Enter the name')); return; }
      if (at >= 0) { if (sameProf(getProfile(), cur)) setPref('companyProfile', JSON.stringify(next)); ps[at] = next; } else ps.push(next);
      saveProfiles(ps); render(); return;
    }
    if (act === 'cdel') { const ps = getProfiles(); if (!(await askDelete(profName(ps[Number(v)] ?? {})))) return; const gone = ps.splice(Number(v), 1)[0]; saveProfiles(ps); if (gone && sameProf(getProfile(), gone)) setPref('companyProfile', JSON.stringify(ps[0] ?? {})); render(); return; }
    if (act === 'redit' || act === 'rdel') {
      const [sl, i] = v.split('|'), slot = decodeURIComponent(sl), list = getRoleFiles(slot), f = list[Number(i)]; if (!f) return;
      if (act === 'rdel') { if (!(await askDelete(f.name))) return; list.splice(Number(i), 1); setRoleFiles(slot, list); render(); return; }
      const r = await fileForm(roleTitle(roleCards().get(slot) ?? [slot, slot, slot]), roleFields(), f.data); if (!r) return;
      const data = { ...f.data }; for (const [k, val2] of Object.entries(r)) if (val2) data[k] = val2; else delete data[k];
      list[Number(i)] = { name: (data.Name ?? f.name).trim() || f.name, data }; setRoleFiles(slot, list); render();
    }
  });
  render();
}
function toggleBook() {
  const old = document.getElementById('cbook'); if (old) { const wasFiles = old.classList.contains('cfiles'); old.remove(); if (!wasFiles) return; }
  const box = document.body.appendChild(document.createElement('div')); box.id = 'cbook'; bookEdit = null; bookShow = null; bookQuery = '';
  // Buttons must not take the focus away from the field that is waiting for the value.
  box.addEventListener('mousedown', e => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); });
  box.addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (el.matches('[data-cbq]')) { bookQuery = el.value; const pos = el.selectionStart; renderBook(); const n = box.querySelector<HTMLInputElement>('[data-cbq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
    if (bookEdit) { const s = editSide(bookEdit, bookTab); if (el.matches('[data-cbfirst], [data-cblast]')) { if (s.first === undefined && s.last === undefined) Object.assign(s, splitName(s.name)); if (el.matches('[data-cbfirst]')) s.first = el.value; else s.last = el.value; s.name = joinName(s.first, s.last); } else if (el.matches('[data-cbname]')) s.name = el.value; else if (el.dataset.cbl !== undefined) s.items[+el.dataset.cbl].l = el.value; else if (el.dataset.cbv !== undefined) s.items[+el.dataset.cbv].v = el.value; }
  });
  box.addEventListener('change', e => {
    const el = e.target as HTMLInputElement;
    if (bookShow && el.matches('[data-cbatt]') && el.files?.length) {
      const fs = [...el.files], cid = bookShow.id; el.value = '';
      void (async () => { let bad = 0; for (const f of fs) { try { const data = await prepImage(f, { max: 1600, jpeg: true }); if (!(await addFile({ id: uid(), cid, name: f.name, data, at: Date.now() }))) bad++; } catch { bad++; } } if (bad) toast(U('تعذّر حفظ بعض الصور.', 'Certaines images n’ont pas pu être enregistrées.', 'Some pictures could not be saved.')); await reloadClientFiles(cid); })();
      return;
    }
    if (doc && el.matches('[data-cbuse]')) {
      const fid = el.dataset.cbuse ?? '', x = (doc.cv.x = doc.cv.x ?? {}), a = attachIds(doc.cv).filter(i => i !== fid); if (el.checked) a.push(fid);
      if (a.length) x.attach = JSON.stringify(a); else delete x.attach;
      changed(); void loadAttach(); return;
    }
    if (bookEdit && el.matches('[data-cbfile]') && el.files?.[0]) { const f = el.files[0]; el.value = ''; const r = new FileReader(); r.onload = () => cropBookPhoto(String(r.result)); r.readAsDataURL(f); }
  });
  box.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-cb]'); if (!b) return;
    const act = b.dataset.cb, id = b.dataset.id, person = getContacts().find(x => x.id === id);
    if (act === 'close') box.remove();
    else if (act === 'cdoc') { const r = resumes.find(x => x.id === id); if (r) { box.remove(); openEditor(r); } }
    else if (act === 'cnew' && person) { const k = b.dataset.v ?? 'talab'; box.remove(); openEditor(undefined, k); if (doc) { applyPerson(person); changed(); form(); preview(); toast(U('أُنشئت الوثيقة وعُبّئت من ملف الزبون', 'Document créé et rempli depuis le dossier', 'Document created and filled from the client file')); } }
    else if (act === 'cbag' && person) { box.remove(); openPacks(person.id); }
    else if (act === 'catadd') box.querySelector<HTMLInputElement>('[data-cbatt]')?.click();
    else if (act === 'catdel') { const fid = b.dataset.fid ?? '', cid = id ?? ''; void removeFile(fid).then(() => { attachCache.delete(fid); if (doc) { const a = attachIds(doc.cv).filter(i => i !== fid); if (doc.cv.x) { if (a.length) doc.cv.x.attach = JSON.stringify(a); else delete doc.cv.x.attach; changed(); } } return reloadClientFiles(cid); }); }
    else if (act === 'catview') { const fid = b.dataset.fid ?? '', f = [...cfCache.values()].flat().find(x => x.id === fid); if (f) { const w = document.body.appendChild(document.createElement('div')); w.className = 'cfview'; w.innerHTML = `<img src="${f.data}" alt="">`; w.addEventListener('click', () => w.remove()); } }
    else if (act === 'ins' && person) { const n = +(b.dataset.n ?? -1); if (n < 0 && doc) fillFromPerson(person); else { const q = personIn(person, useLang()); insertValue(n < 0 ? q.name : q.items[n].v); } }
    else if (act === 'show' && person) { bookShow = person; bookPrevL = useLang(); renderBook(); }
    else if (act === 'pl' && bookShow) { bookPrevL = (b.dataset.v ?? 'ar') as BL; renderBook(); }
    else if (act === 'back') { bookShow = null; renderBook(); }
    else if (act === 'fill' && person) fillFromPerson(person);
    else if (act === 'photo' && bookEdit) box.querySelector<HTMLInputElement>('[data-cbfile]')?.click();
    else if (act === 'cropph' && bookEdit?.photo) cropBookPhoto(bookEdit.photo);
    else if (act === 'nophoto' && bookEdit) { delete bookEdit.photo; renderBook(); }
    else if (act === 'view') { bookView = (b.dataset.v ?? 'auto') as 'auto' | BL; renderBook(); }
    else if (act === 'new') startEdit({ id: uid(), name: '', items: [], pl: curLang() });
    else if (act === 'from') { const p = personFromDoc(); if (p) startEdit(p); }
    else if (act === 'edit' && person) startEdit(structuredClone(person));
    else if (act === 'del' && person) { setContacts(getContacts().filter(x => x.id !== id)); void removeAllFiles(person.id); cfCache.delete(person.id); renderBook(); refreshBookPage(); }
    else if (act === 'tab' && bookEdit) { bookTab = (b.dataset.v ?? 'ar') as BL; editSide(bookEdit, bookTab); renderBook(); }
    else if ((act === 'idea' || act === 'group') && bookEdit) {
      const main = primLang(bookEdit), e = bookEdit, rows = act === 'idea' ? [+(b.dataset.v ?? -1)] : BOOK_GROUPS[+(b.dataset.v ?? -1)].rows;
      let first = -1;
      for (const n of rows) {
        if (e.items.some(i => ideaRow(i.l) === n)) continue;
        e.items.push({ l: BOOK_IDEAS[main][n], v: '' }); if (first < 0) first = e.items.length - 1;
        for (const l of BLS) if (l !== main) { const s = editSide(e, l); s.items[s.items.length - 1].l = BOOK_IDEAS[l][n]; }
      }
      renderBook(); if (first >= 0) box.querySelector<HTMLInputElement>(`[data-cbv="${first}"]`)?.focus();
    }
    else if (act === 'add' && bookEdit) { bookEdit.items.push({ l: '', v: '' }); renderBook(); box.querySelector<HTMLInputElement>(`[data-cbl="${bookEdit.items.length - 1}"]`)?.focus(); }
    else if (act === 'rm' && bookEdit) { const n = +(b.dataset.n ?? -1); bookEdit.items.splice(n, 1); for (const l of BLS) bookEdit.tr?.[l]?.items.splice(n, 1); renderBook(); }
    else if (act === 'cancel') { bookEdit = null; renderBook(); }
    else if (act === 'save' && bookEdit) {
      const p = cleanPerson(bookEdit);
      if (!BLS.some(l => sideOf(p, l).name.trim()) && !p.items.length) { bookEdit = null; renderBook(); return; }
      if (!p.name.trim()) p.name = BLS.map(l => sideOf(p, l).name).find(x => x.trim()) ?? '';
      savePerson(p); bookEdit = null; renderBook(); refreshBookPage(); if (doc) form();
    }
  });
  renderBook();
}
/** Who has payslips: the latest slip of each worker (name and employer), newest first. */
function latestPayslips() {
  const seen = new Map<string, Resume>();
  for (const r of [...resumes].sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? ''))) {
    const cv = normalize(r.content); if (docKind(cv) !== 'pay') continue;
    const key = `${(cv.pay.name ?? '').trim().toLowerCase()}|${(cv.pay.company ?? '').trim().toLowerCase()}`;
    if (!seen.has(key)) seen.set(key, r);
  }
  return [...seen.values()];
}
const periodKey = (x: string | undefined) => (x ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
/** The payslips of a whole month: pick the workers, type the month, one new slip each from their latest one. */
function monthDialog(): Promise<{ ids: string[]; period: string; base: boolean } | null> {
  return new Promise(resolve => {
    const list = latestPayslips(), box = document.body.appendChild(document.createElement('div'));
    box.className = 'modal';
    const firstNext = nextPeriod(normalize(list[0].content).pay.period ?? '');
    box.innerHTML = `<div role="dialog" class="bkdlg" style="max-width:520px;width:100%;max-height:85vh;overflow:auto"><p><b>${U('كشوف الراتب للشهر الجديد', 'Fiches de paie du nouveau mois', 'Payslips for the new month')}</b></p>`
      + `<label class="f"><span>${U('الشهر / السنة الجديدان', 'Nouveau mois / année', 'New month / year')}</span><input data-period value="${esc(firstNext)}" dir="auto" placeholder="${esc(U('مثال: سبتمبر 2025', 'ex. Septembre 2025', 'e.g. September 2025'))}"></label>`
      + `<label class="f"><span>${U('المبالغ', 'Montants', 'Amounts')}</span><select data-mode><option value="same">${U('نفس مبالغ آخر كشف', 'Mêmes montants que le dernier', 'Same amounts as the last one')}</option><option value="base">${U('أبقِ الأجر القاعدي والنسب % فقط', 'Garder le salaire de base et les taux % seulement', 'Keep the base salary and % rates only')}</option></select></label>`
      + `<p class="muted"><b>${U('العمال', 'Salariés', 'Workers')}</b></p>`
      + list.map(r => { const c = normalize(r.content), net = payTotals(c.pay); return `<label class="check"><input type="checkbox" data-id="${esc(r.id)}" checked> ${esc(c.pay.name || L('untitled'))}${c.pay.company ? ` — ${esc(c.pay.company)}` : ''} <span class="muted">(${esc(c.pay.period ?? '')}${!net.bad && net.any ? ` · ${money(net.net, 'space')}` : ''})</span></label>`; }).join('')
      + `<p class="row"><button class="outline" data-v="all">${L('bkAll')}</button><button class="outline" data-v="none">${L('bkNone')}</button></p><p class="row"><button class="primary" data-v="go">${U('إنشاء الكشوف', 'Créer les fiches', 'Create the payslips')}</button> <button class="outline" data-v="x">${L('no')}</button></p></div>`;
    const boxes = () => [...box.querySelectorAll<HTMLInputElement>('[data-id]')];
    box.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'); if (!b) return;
      const v = b.dataset.v;
      if (v === 'all' || v === 'none') { boxes().forEach(x => { x.checked = v === 'all'; }); return; }
      const period = box.querySelector<HTMLInputElement>('[data-period]')!.value.trim();
      if (v === 'go' && !period) { box.querySelector<HTMLInputElement>('[data-period]')!.focus(); return; }
      const out = { ids: boxes().filter(x => x.checked).map(x => x.dataset.id!), period, base: box.querySelector<HTMLSelectElement>('[data-mode]')!.value === 'base' };
      box.remove(); resolve(v === 'go' && out.ids.length ? out : null);
    });
  });
}
const U = (ar: string, fr: string, en: string) => (ui === 'ar' ? ar : ui === 'fr' ? fr : en);
/* ---------- company profile: entered once, offered in every invoice and payslip ---------- */
const PROFILE_KEYS = ['company', 'activity', 'legal', 'address', 'seat', 'phone', 'fax', 'email', 'rc', 'nif', 'nis', 'ai', 'bank', 'rib', 'logo', 'logoPos', 'logoH', 'seal'];
const getProfile = (): Record<string, string> => { try { const o = JSON.parse(pref('companyProfile', '{}')); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
/** Several companies: the list is kept in 'companyProfiles'; 'companyProfile' stays the one used for new invoices (the last chosen / saved). */
const getProfiles = (): Record<string, string>[] => {
  let a: Record<string, string>[] = [];
  try { const o = JSON.parse(pref('companyProfiles', '[]')); if (Array.isArray(o)) a = o.filter(x => x && typeof x === 'object' && !Array.isArray(x)); } catch { /* none */ }
  const cur = getProfile();
  if (!a.length && (cur.company || cur.rc)) a = [cur];
  return a;
};
const profName = (p: Record<string, string>) => (p.company || p.rc || '—').trim();
const sameProf = (a: Record<string, string>, b: Record<string, string>) => profName(a).toLowerCase() === profName(b).toLowerCase();
const saveProfiles = (a: Record<string, string>[]) => setPref('companyProfiles', JSON.stringify(a));
/* ---------- "other documents": a saved file per role (employer, doctor, trader…), separate from the clients book ---------- */
const ROLE_SUF = ['Name', 'Gender', 'Father', 'Mother', 'BirthDate', 'BirthPlace', 'DocType', 'DocNo', 'DocDate', 'DocPlace', 'Address'];
type RoleFile = { name: string; data: Record<string, string> };
const getRoleFiles = (slot: string): RoleFile[] => { try { const o = JSON.parse(pref('roleFiles', '{}'))?.[slot]; return Array.isArray(o) ? o.filter((x: any) => x && typeof x.name === 'string' && x.data && typeof x.data === 'object') : []; } catch { return []; } };
const setRoleFiles = (slot: string, list: RoleFile[]) => { let all: Record<string, RoleFile[]> = {}; try { const o = JSON.parse(pref('roleFiles', '{}')); if (o && typeof o === 'object' && !Array.isArray(o)) all = o; } catch { /* fresh */ } if (list.length) all[slot] = list; else delete all[slot]; setPref('roleFiles', JSON.stringify(all)); };
/** Short role name without the bracket: «الطبيب (الدكتور)» → «الطبيب». */
const roleShort = (card: [string, string, string]) => (card[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2] || card[0]).replace(/\s*[(（].*$/, '').trim();
const roleTitle = (card: [string, string, string]) => U(`ملف ${roleShort(card)}`, `Fichier : ${roleShort(card)}`, `${roleShort(card)} file`);
/** Copies the profile into an invoice; `overwrite` false keeps what is already typed. */
const applyProfile = (k: Record<string, string>, overwrite: boolean) => { const p = getProfile(); let n = 0; for (const key of PROFILE_KEYS) if (typeof p[key] === 'string' && p[key] && (overwrite || !k[key]?.trim())) { k[key] = p[key]; n++; } return n; };
/** Label of an invoice on the home page: type, number and, for invoices, the payment state. */
const invRole = (k: Record<string, string>) => {
  const fr = invLang(k) === 'fr', ty = invType(k);
  const st = ty !== 'invoice' ? '' : k.paid === 'paid' ? (fr ? 'Payée' : 'مسددة') : k.paid === 'partial' ? (fr ? 'Acompte' : 'مسددة جزئيا') : (fr ? 'Non réglée' : 'غير مسددة');
  return [INV_TYPES[ty].name[fr ? 1 : 0], k.no, st].filter(Boolean).join(' — ');
};
const isUnpaidInv = (k: Record<string, string>) => invType(k) === 'invoice' && k.paid !== 'paid';
function toast(message: string) {
  const el = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', textContent: message }));
  setTimeout(() => el.remove(), 5000);
}

/* ---------- persistence ---------- */
const hasTalab = (cv: CV) => ['name', 'recipient', 'org', 'position', 'body', 'certs', 'attach', 'reason', 'target', 'acct'].some(k => cv.talab[k]) && cv.talab.certs !== '[]';
const hasHonor = (cv: CV) => ['name', 'birthDate', 'birthPlace', 'idNo', 'idDate', 'idPlace', 'body', 'city', 'closing'].some(k => cv.honor[k]);
const hasResume = (cv: CV) => ['first', 'last', 'job'].some(k => cv.personal[k]) || cv.sections.some(s => s.text || s.items.length);
/** What a stored document is: a CV, a written request or an honour declaration (the last two have no CV content). */
// The model's header values alone do not make a sale declaration: something about the parties or the goods must be typed.
const hasSale = (cv: CV) => Object.entries(cv.sale).some(([k, v]) => v && /^([ab](Name|Father|Mother|DocNo|Address|BirthPlace)|make|category|chassis|engine|power|extra)$/.test(k));
// Typing a party, an object or an amount makes it one of the other administrative documents (type, language, city, date alone do not).
const hasAdmin = (cv: CV) => Object.entries(cv.admin).some(([k, v]) => v && /^([abcd](Name|Father|Mother|DocNo|Address|BirthPlace)|purpose|subject|item|itemNo|against|facts|requests|org|position|amount|reason|property|location|rent|text)$/.test(k));
// A payslip counts once a header field, an amount or an added line exists (template and language alone do not).
const hasPay = (cv: CV) => ['company', 'name', 'job', 'period', 'notes'].some(k => cv.pay[k]?.trim()) || (!!(cv.pay.gains || cv.pay.deds) && payTotals(cv.pay).any) || payInfo(cv.pay).some(x => x.v.trim());
// An invoice counts once the seller or the client is named, a number, object or text exists, or a line carries a description or price.
const hasInv = (cv: CV) => ['company', 'client', 'no', 'obj', 'notes', 'caddr', 'rc', 'nif', 'nis', 'ai', 'rib', 'address'].some(k => cv.inv[k]?.trim()) || invRows(cv.inv).some(r => r.d.trim() || r.p.trim()) || invInfo(cv.inv).some(x => x.v.trim());
const docKind = (cv: CV): 'cv' | 'talab' | 'honor' | 'sale' | 'admin' | 'pay' | 'inv' => (hasResume(cv) ? 'cv' : hasTalab(cv) ? 'talab' : hasHonor(cv) ? 'honor' : hasSale(cv) ? 'sale' : hasAdmin(cv) ? 'admin' : hasPay(cv) ? 'pay' : hasInv(cv) ? 'inv' : 'cv');
const hasContent = (cv: CV) => hasTalab(cv) || hasHonor(cv) || hasSale(cv) || hasAdmin(cv) || hasPay(cv) || hasInv(cv) || Object.values(cv.personal).some(Boolean) || cv.sections.some(s => s.text || s.items.length) || !!cv.letter.body || cv.apps.length > 0;
function changed() {
  dirty = true;
  const s = $('#saveState'); if (s) { s.textContent = L('saving'); s.dataset.s = 'saving'; }
  clearTimeout(timer); timer = window.setTimeout(flush, 600);
  schedulePreview();
}
function flush(): Promise<void> {
  clearTimeout(timer);
  if (!doc || !dirty) return queue;
  dirty = false;
  // A new resume with nothing in it is not stored.
  if (!hasContent(doc.cv) && !resumes.some(r => r.id === doc!.id)) { const s = $('#saveState'); if (s) s.textContent = ''; return queue; }
  const record: Resume = { id: doc.id, language: doc.lang, name: fullName(doc.cv) || doc.cv.talab.name || doc.cv.honor.name || doc.cv.sale.aName || doc.cv.admin.aName || doc.cv.pay.name || doc.cv.inv.client?.split('\n')[0] || doc.cv.inv.company || '', role: (docKind(doc.cv) === 'inv' ? invRole(doc.cv.inv) : '') || (docKind(doc.cv) === 'pay' ? [t('tabPay', 'ar'), doc.cv.pay.period].filter(Boolean).join(' — ') : '') || doc.cv.personal.job || doc.cv.talab.position || (docKind(doc.cv) === 'honor' ? t('tabHonor', 'ar') : docKind(doc.cv) === 'sale' ? t('tabSale', 'ar') : docKind(doc.cv) === 'admin' ? ADMIN[adminType(doc.cv.admin)].name[adminLang(doc.cv.admin) === 'fr' ? 1 : 0] : ''), updated: new Date().toISOString(), content: structuredClone(doc.cv) as unknown as Record<string, unknown> };
  syncNumber(doc, docKind(doc.cv), record.name);
  queue = queue.then(async () => {
    try {
      await store.saveResume(record);
      void addSnap(record.id, record.content);
      resumes = [record, ...resumes.filter(r => r.id !== record.id)];
      const s = $('#saveState'); if (s) { s.textContent = L('saved'); s.dataset.s = 'saved'; }
    } catch (e) { dirty = true; toast(`${L('saveErr')}: ${e}`); }
  });
  return queue;
}
addEventListener('pagehide', () => { flush(); });
addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

/* ---------- home ---------- */
/** Injected at build time from package.json (see vite.config.ts). */
declare const __APP_VERSION__: string;
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';
/* Kind colours and icons: shared by the home tiles, the work list, the quick search and the editor bar. */
const KIND_COLOR: Record<string, string> = { cv: '#f59e0b', talab: '#5b6cff', honor: '#8b5cf6', sale: '#f4714f', admin: '#06b6d4', pay: '#10a37f', inv: '#ec4899', chk: '#d946ef' };
const svg = (d: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const KIND_ICON: Record<string, string> = {
  chk: svg('<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h8"/><path d="M6 9.5h.01M6 13.5h.01"/>'),
  cv: svg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  talab: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  honor: svg('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'),
  sale: svg('<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h2l-3 5.5-3-3.5H8"/><path d="M12 17.5 9 11l-3.5 6.5"/>'),
  admin: svg('<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h8M8 9h2"/>'),
  pay: svg('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
  inv: svg('<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
};
const ICON_SEARCH = svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>');
const ICON_DOWNLOAD = svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>');
const ICON_FOCUS = svg('<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/>');
const ICON_EYE = svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>');
const ICON_NEXT = () => svg(ui === 'ar' ? '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>' : '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>');
const kindName = (k: string) => L('tab' + k[0].toUpperCase() + k.slice(1));
/** Short names used on the home tiles (the long ones stay in the tabs). */
const TILE_NAMES: Record<string, [string, string, string]> = {
  cv: ['سيرة ذاتية', 'CV', 'Resume'], talab: ['طلب خطي', 'Demande manuscrite', 'Written request'], honor: ['تصريح شرفي', 'Déclaration sur l’honneur', 'Honour declaration'],
  sale: ['تصريح بيع', 'Déclaration de vente', 'Sale declaration'], admin: ['وثائق أخرى', 'Autres documents', 'Other documents'], pay: ['كشف الراتب', 'Fiche de paie', 'Payslip'], inv: ['فاتورة', 'Facture', 'Invoice'], chk: ['فاتورة شاقوري', 'Facture Chakouri', 'Chakouri invoice'],
};
const tileName = (k: string) => U(...TILE_NAMES[k]);
const NEW_KIND: Record<string, string> = { new: 'cv', newtalab: 'talab', newhonor: 'honor', newsale: 'sale', newadmin: 'admin', newpay: 'pay', newinv: 'inv' };

/** A small round button at the bottom right of every screen that opens (or closes) the clients book window directly. */
function bookFab() {
  let b = document.getElementById('bookfab') as HTMLButtonElement | null;
  if (!b) {
    b = Object.assign(document.createElement('button'), { id: 'bookfab', type: 'button', textContent: '📇' });
    b.addEventListener('click', () => toggleBook());
    document.body.appendChild(b);
  }
  const t = U('سجل الزبائن والأشخاص', 'Carnet de clients et personnes', 'Clients and people book');
  b.title = t; b.setAttribute('aria-label', t);
}
function shell(inner: string) {
  document.documentElement.lang = ui; document.documentElement.dir = ui === 'ar' ? 'rtl' : 'ltr';
  bookFab();
  const nav = (act: string, label: string, on: boolean, extra = '') => `<button type="button" class="navbtn${on ? ' on' : ''}" data-act="${act}"${on ? ' aria-current="page"' : ''}>${label}${extra}</button>`;
  app.innerHTML = `<header class="top"><div class="brand"><span class="brandmark" aria-hidden="true">iT</span><b>iTech Pen</b><small class="ver" dir="ltr" title="${U('رقم الإصدار', 'Numéro de version', 'Version number')}">v ${APP_VERSION}</small></div><button type="button" class="outline backbtn" data-act="back" title="${U('الرجوع إلى آخر مكان كنت فيه', 'Retourner au dernier endroit', 'Go back to the last place')}" aria-label="${L('back')}">${ui === 'ar' ? '→' : '←'} ${L('back')}</button>`
    + `<nav class="topnav" aria-label="${U('التنقل الرئيسي', 'Navigation principale', 'Main navigation')}">${nav('home', L('homeBtn'), !doc && view === 'home')}${nav('docs', U('وثائقي', 'Mes documents', 'My documents'), !doc && view === 'docs')}${nav('book', U('سجل الزبائن', 'Carnet de clients', 'Clients book'), !doc && view === 'book')}${nav('files', U('ملفات الشركات والحرفيين', 'Fichiers sociétés et artisans', 'Company and trade files'), !doc && view === 'files')}${nav('trash', U('المحذوفات', 'Corbeille', 'Trash'), !doc && view === 'trash', trashed.length ? `<span class="count">${trashed.length}</span>` : '')}</nav>`
    + `<span class="grow"></span><button type="button" class="qsbtn" data-act="qs" aria-label="${U('بحث سريع', 'Recherche rapide', 'Quick search')}">${ICON_SEARCH}<span>${U('بحث سريع', 'Recherche rapide', 'Quick search')}</span><kbd>Ctrl+K</kbd></button>`
    + `<button class="outline" id="cloudBtn" data-act="cloud" title="${cloudTip()}" aria-label="${cloudTip()}">${cloudIcon()}</button><button class="outline" id="styleBtn" data-act="styles" title="${U('مظهر الواجهة', 'Style de l’interface', 'Interface style')}" aria-label="${U('مظهر الواجهة', 'Style de l’interface', 'Interface style')}">🎨</button><button class="outline" id="themeBtn" data-act="theme" title="${L('theme')}" aria-label="${L('theme')}"></button><button class="outline" id="lockBtn" data-act="applock" title="${U('قفل التطبيق', 'Verrouillage de l’application', 'App lock')}" aria-label="${U('قفل التطبيق', 'Verrouillage de l’application', 'App lock')}">${hasLock() ? '🔒' : '🔓'}</button><select id="uiLang" aria-label="language">${(['ar', 'fr', 'en'] as Lang[]).map(l => `<option value="${l}" ${l === ui ? 'selected' : ''}>${{ ar: 'العربية', fr: 'Français', en: 'English' }[l]}</option>`).join('')}</select></header>${inner}<main id="page"></main>`;
  applyTheme();
}
const thumbOf = (r: Resume) => (c => ({ talab: renderTalab, honor: renderHonor, sale: renderSale, admin: renderAdmin, pay: renderPay, inv: renderInv, cv: (x: CV) => renderCv(x, r.language) })[docKind(c)](c))(normalize(r.content));
const badgeOf = (r: Resume) => { const c = normalize(r.content), kd = docKind(c); return kd === 'inv' ? invLang(c.inv).toUpperCase() : kd === 'pay' ? payLang(c.pay).toUpperCase() : kd === 'admin' ? adminLang(c.admin).toUpperCase() : kd !== 'cv' ? 'AR' : esc(r.language.toUpperCase()); };
function trashHome() {
  $('#page')!.innerHTML = `<div class="home"><div class="homehead"><h1>🗑 ${L('trash')}</h1><span class="row"><button class="outline" data-act="closetrash">${ui === 'ar' ? '→' : '←'} ${L('back')}</button>${trashed.length ? `<button class="outline danger" data-act="emptytrash">${L('emptyTrash')}</button>` : ''}</span></div><p class="muted">${L('trashNote')}</p><div class="cards">${trashed.map(r => `<article class="card" data-id="${esc(r.id)}"><div class="thumb"><span class="scale">${thumbOf(r)}</span></div><b>${esc(r.name || L('untitled'))}</b><small>${esc(r.role)} · ${badgeOf(r)} · ${daysText(daysLeft(r))}</small><div class="row"><button class="outline" data-act="untrash">${L('restoreItem')}</button><button class="outline danger" data-act="purge">${L('purge')}</button></div></article>`).join('') || `<p class="muted">${L('trashEmpty')}</p>`}</div></div>`;
}
const isPinned = (r: Resume) => r.content?.pinned === true;
/** A document saved as "incomplete": it is kept apart in its own row of the documents page until it is marked complete. */
const isDraft = (r: Resume) => r.content?.draft === true;
const draftTxt = (on: boolean) => on ? `✔ ${U('اكتملت الوثيقة', 'Pièce terminée', 'Mark as complete')}` : `📝 ${U('حفظ كغير مكتملة', 'Enregistrer comme incomplète', 'Save as incomplete')}`;
const kindOf = (r: Resume) => docKind(normalize(r.content));
/** Documents of the chosen type, pinned ones first (the stored order is kept inside each group). */
/** Title shown on the cards: the name the person gave to the document (✎), else the name written in it. */
const docNameOf = (r: Resume) => (typeof r.content?.docTitle === 'string' && r.content.docTitle.trim()) || r.name || L('untitled');
/** What the document is about, shown under the title (the request's subject, the kind of paper, the invoice number…). */
function subjectOf(r: Resume): string {
  const cv = normalize(r.content), kd = docKind(cv), sep = (a: string, b: string) => (b ? `${a} — ${b}` : a), one = (x: string | undefined) => (x ?? '').replace(/\s+/g, ' ').trim();
  switch (kd) {
    case 'talab': return one(talabSubject(cv));
    case 'admin': return sep(adminTitleDefault(cv.admin), one(cv.admin.subject || cv.admin.purpose || cv.admin.item));
    case 'honor': return sep(tileName('honor'), one(cv.honor.body).slice(0, 70));
    case 'sale': return sep(tileName('sale'), one(cv.sale.make));
    case 'pay': return sep(tileName('pay'), one(cv.pay.period));
    case 'inv': return sep(`${tileName('inv')}${one(cv.inv.no) ? ` N° ${one(cv.inv.no)}` : ''}`, one(cv.inv.client));
    default: return one(r.role) || tileName('cv');
  }
}
const tagsOf = (r: Resume): string[] => (Array.isArray(r.content?.tags) ? (r.content.tags as unknown[]).filter((x): x is string => typeof x === 'string') : []);
const visibleDocs = () => resumes.filter(r => typeFilter === 'all' || (typeFilter.startsWith('tag:') ? tagsOf(r).includes(typeFilter.slice(4)) : typeFilter === 'pinned' ? isPinned(r) : typeFilter === 'draft' ? isDraft(r) : typeFilter === 'unpaid' ? kindOf(r) === 'inv' && isUnpaidInv(normalize(r.content).inv) : kindOf(r) === typeFilter)).sort((a, b) => Number(isPinned(b)) - Number(isPinned(a)));
function filterChips() {
  const kinds = new Map<string, number>(); for (const r of resumes) kinds.set(kindOf(r), (kinds.get(kindOf(r)) ?? 0) + 1);
  const pinned = resumes.filter(isPinned).length, unpaid = resumes.filter(r => kindOf(r) === 'inv' && isUnpaidInv(normalize(r.content).inv)).length;
  const drafts = resumes.filter(isDraft).length;
  const items: [string, string, number][] = [['all', L('fAll'), resumes.length], ...(drafts ? [['draft', `📝 ${U('غير مكتملة', 'Incomplètes', 'Incomplete')}`, drafts] as [string, string, number]] : []), ...(pinned ? [['pinned', `★ ${L('pinned')}`, pinned] as [string, string, number]] : []),
    ...(['cv', 'talab', 'honor', 'sale', 'admin', 'pay', 'inv'] as const).filter(k => kinds.has(k)).map(k => [k, L('tab' + k[0].toUpperCase() + k.slice(1)), kinds.get(k)!] as [string, string, number]), ...(unpaid ? [['unpaid', `⚠ ${U('فواتير غير مسددة', 'Factures impayées', 'Unpaid invoices')}`, unpaid] as [string, string, number]] : [])];
  const tagCount = new Map<string, number>(); for (const r of resumes) for (const g of tagsOf(r)) tagCount.set(g, (tagCount.get(g) ?? 0) + 1);
  for (const [g, n] of [...tagCount].sort((a, b) => a[0].localeCompare(b[0]))) items.push([`tag:${g}`, `# ${g}`, n]);
  if (items.length < 3) { typeFilter = 'all'; return ''; }
  if (!items.some(x => x[0] === typeFilter)) typeFilter = 'all';
  return `<div class="chips filters" role="group">${items.map(([k, name, n]) => `<button type="button" class="chip ${typeFilter === k ? 'on' : ''}" aria-pressed="${typeFilter === k}" data-act="filter" data-v="${k}">${name} (${n})</button>`).join('')}</div>`;
}
function applySearch() {
  const q = searchQ.toLowerCase();
  app.querySelectorAll<HTMLElement>('.card').forEach(c => c.hidden = !(c.querySelector(':scope > b')!.textContent + ' ' + c.querySelector(':scope > small')!.textContent).toLowerCase().includes(q));
}
/** "9 days" / "٩ أيام": a count of days written the way the language says it. */
const daysWord = (n: number) => (ui === 'ar' ? (n === 0 ? 'اليوم' : n === 1 ? 'يوم' : n === 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يوما`) : ui === 'fr' ? (n === 0 ? 'aujourd’hui' : `${n} j`) : n === 0 ? 'today' : `${n} d`);
const agoDays = (n: number) => (ui === 'ar' ? (n === 0 ? 'اليوم' : n === 1 ? 'قبل يوم' : n === 2 ? 'قبل يومين' : n <= 10 ? `قبل ${n} أيام` : `قبل ${n} يوما`) : ui === 'fr' ? (n === 0 ? 'aujourd’hui' : `il y a ${n} j`) : n === 0 ? 'today' : `${n} d ago`);
/** Relative time of the work list: "قبل ساعة", "أمس", "قبل أسبوع"… */
function relTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (!isFinite(ms) || ms < 0) return '';
  const min = Math.floor(ms / 6e4), h = Math.floor(min / 60), d = Math.floor(h / 24), w = Math.floor(d / 7), mo = Math.floor(d / 30);
  if (ui === 'ar') {
    if (min < 1) return 'الآن';
    if (h < 1) return min === 1 ? 'قبل دقيقة' : min === 2 ? 'قبل دقيقتين' : `قبل ${min} ${min <= 10 ? 'دقائق' : 'دقيقة'}`;
    if (d < 1) return h === 1 ? 'قبل ساعة' : h === 2 ? 'قبل ساعتين' : `قبل ${h} ${h <= 10 ? 'ساعات' : 'ساعة'}`;
    if (d === 1) return 'أمس';
    if (d < 7) return d === 2 ? 'قبل يومين' : `قبل ${d} ${d <= 10 ? 'أيام' : 'يوما'}`;
    if (d < 30) return w === 1 ? 'قبل أسبوع' : w === 2 ? 'قبل أسبوعين' : `قبل ${w} أسابيع`;
    return mo === 1 ? 'قبل شهر' : mo === 2 ? 'قبل شهرين' : mo <= 10 ? `قبل ${mo} أشهر` : `قبل ${mo} شهرا`;
  }
  if (ui === 'fr') return min < 1 ? 'à l’instant' : h < 1 ? `il y a ${min} min` : d < 1 ? `il y a ${h} h` : d === 1 ? 'hier' : d < 7 ? `il y a ${d} j` : d < 30 ? `il y a ${w} sem.` : `il y a ${mo} mois`;
  return min < 1 ? 'just now' : h < 1 ? `${min} min ago` : d < 1 ? `${h} h ago` : d === 1 ? 'yesterday' : d < 7 ? `${d} d ago` : d < 30 ? `${w} wk ago` : `${mo} mo ago`;
}
const BACKUP_EVERY = 7;
/** Title shown in the work list: the resume is "CV - name", everything else its own name. */
const workTitle = (r: Resume) => (typeof r.content?.docTitle === 'string' && r.content.docTitle.trim()) || (kindOf(r) === 'cv' && r.name ? `CV - ${r.name}` : r.name || r.role || L('untitled'));
function backupCard(): string {
  const last = pref('lastBackup', ''), days = last ? Math.max(0, Math.floor((Date.now() - new Date(last).getTime()) / DAY)) : -1;
  const late = (resumes.length > 0 || getContacts().length > 0) && (days < 0 || days >= BACKUP_EVERY), C = 263.9, frac = days < 0 ? (late ? 1 : 0) : Math.min(1, days / BACKUP_EVERY);
  const line1 = days < 0 ? U('لم تأخذ أي نسخة احتياطية بعد', 'Aucune sauvegarde pour l’instant', 'No backup yet') : `${U('آخر نسخة', 'Dernière sauvegarde', 'Last backup')} ${agoDays(days)}`;
  return `<section class="panel backup" aria-label="${U('النسخ الاحتياطي', 'Sauvegarde', 'Backup')}"><h3>${U('النسخ الاحتياطي', 'Sauvegarde', 'Backup')}</h3><div class="row2"><div class="ring${late ? ' late' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#5a7bf5"/></linearGradient></defs><circle class="trk" cx="50" cy="50" r="42"/><circle class="bar" cx="50" cy="50" r="42" style="stroke:${frac >= 1 ? '#dc2626' : '#f97316'};opacity:${frac ? 1 : 0}" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - frac)).toFixed(1)}"/></svg><b>${days < 0 ? '—' : daysWord(days)}</b></div><p>${line1}<br>${U(`التذكير كل ${BACKUP_EVERY} أيام`, `Rappel tous les ${BACKUP_EVERY} jours`, `Reminder every ${BACKUP_EVERY} days`)}</p></div><button type="button" class="primary" data-act="backup">${ICON_DOWNLOAD}${U('نسخة احتياطية الآن', 'Sauvegarder maintenant', 'Back up now')}</button><div class="ghost"><button type="button" class="linkbtn" data-act="restore">${U('استعادة من نسخة احتياطية', 'Restaurer une sauvegarde', 'Restore from a backup')}</button><button type="button" class="linkbtn" data-act="wipe" style="color:#e5484d">🗑 ${U('حذف جميع البيانات', 'Supprimer toutes les données', 'Delete all data')}</button></div></section>`;
}
/* ---------- small days calculator on the home page (sick-leave days, notice periods…) ---------- */
let dcTab: 'add' | 'between' = 'add';
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const isoMs = (iso: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
const msIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayName = (ms: number) => new Intl.DateTimeFormat(ui === 'ar' ? 'ar-DZ-u-nu-latn' : ui, { weekday: 'long', timeZone: 'UTC' }).format(new Date(ms));
function dcCalc() {
  const out = document.getElementById('dcOut'); if (!out) return;
  const val = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? '';
  const incl = (document.getElementById('dcIncl') as HTMLInputElement | null)?.checked ? 1 : 0, DAY = 86400000;
  const line = (label: string, ms: number) => `<div class="dcres"><span>${label}</span><b dir="ltr">${isoToFr(msIso(ms))}</b> <small>${esc(dayName(ms))}</small></div>`;
  if (dcTab === 'add') {
    const a = isoMs(val('dcStart')), n = Math.floor(Number(val('dcN'))), back = val('dcDir') === 'back';
    if (isNaN(a) || !Number.isFinite(n) || n < 0) { out.innerHTML = `<p class="muted">${U('اختر التاريخ واكتب عدد الأيام.', 'Choisissez la date et saisissez le nombre de jours.', 'Pick the date and enter the number of days.')}</p>`; return; }
    const span = Math.max(0, n - incl), end = back ? a - span * DAY : a + span * DAY;
    out.innerHTML = line(back ? U('أول يوم:', 'Premier jour :', 'First day:') : U('آخر يوم:', 'Dernier jour :', 'Last day:'), end) + (back ? '' : line(U('يوم الاستئناف:', 'Reprise le :', 'Back on:'), end + DAY));
  } else {
    const a = isoMs(val('dcStart')), b = isoMs(val('dcEnd'));
    if (isNaN(a) || isNaN(b)) { out.innerHTML = `<p class="muted">${U('اختر التاريخين.', 'Choisissez les deux dates.', 'Pick both dates.')}</p>`; return; }
    const n = Math.round(Math.abs(b - a) / DAY) + incl;
    out.innerHTML = `<div class="dcres"><span>${U('عدد الأيام:', 'Nombre de jours :', 'Number of days:')}</span><b>${n}</b></div>${b < a ? `<small class="muted">${U('تاريخ النهاية قبل البداية.', 'La fin est avant le début.', 'The end is before the start.')}</small>` : ''}`;
  }
}
function daysCard(): string {
  const f = (l: string, inner: string) => `<label class="f"><span>${l}</span>${inner}</label>`;
  const chips = [3, 7, 10, 15, 20, 30, 60, 90].map(n => `<button type="button" class="chip" data-act="dcn" data-v="${n}">${n}</button>`).join('');
  return `<section class="panel" aria-label="${U('حاسبة الأيام', 'Calculateur de jours', 'Days calculator')}"><h3>📅 ${U('حاسبة الأيام', 'Calculateur de jours', 'Days calculator')}</h3>`
    + `<div class="chips" role="group"><button type="button" class="chip ${dcTab === 'add' ? 'on' : ''}" data-act="dctab" data-v="add" aria-pressed="${dcTab === 'add'}">${U('بعد عدد أيام', 'Après N jours', 'After N days')}</button><button type="button" class="chip ${dcTab === 'between' ? 'on' : ''}" data-act="dctab" data-v="between" aria-pressed="${dcTab === 'between'}">${U('بين تاريخين', 'Entre deux dates', 'Between two dates')}</button></div>`
    + f(dcTab === 'add' ? U('من تاريخ', 'À partir du', 'From') : U('من', 'Du', 'From'), `<input id="dcStart" type="date" value="${todayIso()}">`)
    + (dcTab === 'add'
      ? f(U('عدد الأيام', 'Nombre de jours', 'Number of days'), `<input id="dcN" type="number" min="0" inputmode="numeric" value="30">`) + `<div class="chips">${chips}</div>` + f(U('الاتجاه', 'Sens', 'Direction'), `<select id="dcDir"><option value="fwd">${U('بعد التاريخ', 'Après la date', 'After the date')}</option><option value="back">${U('قبل التاريخ', 'Avant la date', 'Before the date')}</option></select>`)
      : f(U('إلى', 'Au', 'To'), `<input id="dcEnd" type="date" value="${todayIso()}">`))
    + `<label class="check"><input id="dcIncl" type="checkbox" checked> ${U('احتساب يوم البداية', 'Compter le premier jour', 'Count the first day')}</label><div id="dcOut" aria-live="polite"></div></section>`;
}
document.addEventListener('input', e => { const id = (e.target as HTMLElement)?.id; if (id && /^dc(Start|N|End|Dir|Incl)$/.test(id)) dcCalc(); });
document.addEventListener('change', e => { const id = (e.target as HTMLElement)?.id; if (id && /^dc(Start|N|End|Dir|Incl)$/.test(id)) dcCalc(); });
function dashboard(): string {
  const recent = [...resumes].sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? '')).slice(0, 5);
  const tile = (k: string, act: string, wide = false) => `<button type="button" class="tile${wide ? ' wide' : ''}" style="--c:${KIND_COLOR[k]}" data-act="${act}"><span class="tic">${KIND_ICON[k]}</span><b>${tileName(k)}</b></button>`;
  const row = (r: Resume) => `<button type="button" class="workrow" style="--c:${KIND_COLOR[kindOf(r)]}" data-act="open" data-id="${esc(r.id)}"><i></i><b>${esc(workTitle(r))}</b><span>${tileName(kindOf(r))}</span><span>${relTime(r.updated)}</span></button>`;
  const stats: [number, string][] = [[resumes.length, U('وثائق', 'Documents', 'Documents')], [getContacts().length, U('زبائن', 'Clients', 'Clients')], [resumes.filter(isPinned).length, U('مثبّتة', 'Épinglés', 'Pinned')]];
  return `<div class="home2"><div class="homemain"><h1>${U('مرحباً، ماذا نكتب اليوم؟', 'Bonjour, que rédigeons-nous aujourd’hui ?', 'Hello, what shall we write today?')}</h1>${keepBanner()}<p class="sub">${U('اختر نوع الوثيقة وابدأ، أو تابع من حيث توقفت.', 'Choisissez un type de document pour commencer, ou reprenez là où vous vous êtes arrêté.', 'Pick a document type to start, or continue where you left off.')}</p>`
    + `<div class="tiles">${tile('cv', 'new', true)}${tile('talab', 'newtalab')}${tile('honor', 'newhonor')}${tile('sale', 'newsale')}${tile('admin', 'newadmin')}${tile('pay', 'newpay')}${tile('inv', 'newinv')}${tile('chk', 'newchk')}<button type="button" class="tile wide" style="--c:#14b8a6" data-act="packs"><span class="tic">📁</span><b>${U('حقيبة ملف', 'Pochette de dossier', 'File bag')}</b></button></div>`
    + `${tplsBlock()}<section class="panel worklist" aria-label="${U('متابعة العمل', 'Suivi du travail', 'Recent work')}"><div class="workhead"><h3>${U('متابعة العمل', 'Suivi du travail', 'Recent work')}</h3>${resumes.length ? `<button type="button" class="linkbtn" data-act="docs">${U('عرض الكل', 'Tout afficher', 'View all')}</button>` : ''}</div>${recent.map(row).join('') || `<div class="workempty">${L('empty')}</div>`}</section></div>`
    + `<aside class="homeside">${daysCard()}${backupCard()}<section class="panel" aria-label="${U('إحصاءات', 'Statistiques', 'Statistics')}"><h3>${U('إحصاءات', 'Statistiques', 'Statistics')}</h3><div class="stats">${stats.map(([n, name]) => `<div><b>${n}</b><small>${name}</small></div>`).join('')}</div></section>${priceCard(U)}</aside></div>`;
}
/** "وثائقي": every document, with search and type filters. */
const docCard = (r: Resume) => `<article class="card" data-id="${esc(r.id)}"><label class="pick" title="${U('تحديد للطباعة', 'Sélectionner pour imprimer', 'Select to print')}"><input type="checkbox" data-pick="${esc(r.id)}"></label><button class="thumb" data-act="open" aria-label="${L('open')}"><span class="scale">${thumbOf(r)}</span></button><b>${isPinned(r) ? '★ ' : ''}${esc(docNameOf(r))}</b>${isDraft(r) ? `<span class="draftbadge">📝 ${U('غير مكتملة', 'Incomplète', 'Incomplete')}</span>` : ''}<small class="subj" title="${badgeOf(r)}">${esc(subjectOf(r))}${kindOf(r) === 'cv' ? ` · ${badgeOf(r)}` : ''}${tagsOf(r).length ? ` · <span class="tagline">${tagsOf(r).map(g => '#' + esc(g)).join(' ')}</span>` : ''}</small><div class="row"><button class="outline" data-act="open">${L('open')}</button><button class="outline" data-act="rename" title="${U('تغيير عنوان الوثيقة', 'Renommer le document', 'Rename the document')}" aria-label="${U('تغيير عنوان الوثيقة', 'Renommer le document', 'Rename the document')}">✎</button><button class="outline" data-act="tags" title="${U('وسوم', 'Étiquettes', 'Tags')}" aria-label="${U('وسوم', 'Étiquettes', 'Tags')}">🏷</button><button class="outline" data-act="pin" title="${isPinned(r) ? L('unpin') : L('pin')}" aria-label="${isPinned(r) ? L('unpin') : L('pin')}" aria-pressed="${isPinned(r)}">${isPinned(r) ? '★' : '☆'}</button><button class="outline" data-act="cdraft" title="${isDraft(r) ? U('اكتملت الوثيقة', 'Pièce terminée', 'Mark as complete') : U('حفظ كغير مكتملة', 'Enregistrer comme incomplète', 'Save as incomplete')}" aria-pressed="${isDraft(r)}">${isDraft(r) ? '✔' : '📝'}</button><button class="outline" data-act="dup">${L('duplicate')}</button><button class="outline danger" data-act="del">${L('delete')}</button></div></article>`;
function docsPage(): string {
  const hasPay = resumes.some(r => kindOf(r) === 'pay');
  return `<div class="home"><div class="homehead"><h1>${U('وثائقي', 'Mes documents', 'My documents')}</h1>${hasPay ? `<button class="outline" data-act="monthbatch">${U('كشوف الشهر دفعة واحدة', 'Fiches du mois en une fois', 'Month payslips at once')}</button>` : ''}<button class="outline" data-act="packs">📁 ${U('حقيبة ملف', 'Pochette de dossier', 'File bag')}</button><button class="outline" data-act="outreg">📒 ${U('سجل الصادر', 'Registre des départs', 'Outgoing register')}</button><button class="outline" data-act="restore">${U('استعادة', 'Restaurer', 'Restore')}</button><button class="outline" data-act="backup">${U('نسخة احتياطية', 'Sauvegarde', 'Backup')}</button></div><input id="search" class="search" placeholder="${L('search')}">${filterChips()}<div class="batchbar" id="batchbar" hidden><b id="batchN"></b><button class="outline" data-act="batchall">${U('تحديد الكل', 'Tout sélectionner', 'Select all')}</button><button class="primary" data-act="batchprint">${U('طباعة المحدد في PDF واحد', 'Imprimer la sélection en un PDF', 'Print selection as one PDF')}</button><button class="outline danger" data-act="batchdel">🗑 ${U('حذف المحدد', 'Supprimer la sélection', 'Delete selection')}</button><button class="outline" data-act="batchclear" aria-label="${L('no')}">✕</button></div>${(() => { const all = visibleDocs(), dr = typeFilter === 'draft' ? [] : all.filter(isDraft), rest = typeFilter === 'draft' ? all : all.filter(r => !isDraft(r)); return (dr.length ? `<section class="draftrow"><h3>📝 ${U('غير مكتملة', 'Incomplètes', 'Incomplete')} (${dr.length})</h3><div class="cards">${dr.map(docCard).join('')}</div></section>` : '') + `<div class="cards">${rest.map(docCard).join('') || (dr.length ? '' : `<p class="muted">${L('empty')}</p>`)}</div>`; })()}</div>`;
}
/* ---------- back button: the places visited, most recent last ---------- */
type Place = { id?: string; tab?: string; view?: string };
const trail: Place[] = []; let curPlace: Place | null = null, goingBack = false;
const samePlace = (a?: Place | null, b?: Place | null) => !!a && !!b && (a.id ? a.id === b.id : !b.id && a.view === b.view);
/** Called before the page changes: the place being left is kept for the back button. */
function noteLeave() {
  if (goingBack) return;
  const p: Place | null = doc ? { id: doc.id, tab } : curPlace;
  if (p && !samePlace(trail[trail.length - 1], p)) { trail.push({ ...p }); if (trail.length > 40) trail.shift(); }
}
/** Called once the new page is shown. */
function arrive(p: Place) { curPlace = p; if (samePlace(trail[trail.length - 1], p)) trail.pop(); }
/** The "back" button: saves the open document, then returns to the last place that is still there. */
async function goBack() {
  if (doc) { await flush(); if (dirty) return; }
  while (trail.length) {
    const p = trail.pop()!;
    if (samePlace(p, curPlace) && !doc) continue;
    if (p.id) {
      const r = resumes.find(x => x.id === p.id); if (!r) continue;
      goingBack = true; openEditor(r); goingBack = false;
      if (p.tab && p.tab !== tab && visibleTabs().includes(p.tab)) { tab = p.tab; editor(); }
      arrive({ id: p.id }); return;
    }
    goingBack = true; view = (p.view ?? 'home') as typeof view; if (view === 'trash') await loadAll(); home(); goingBack = false; return;
  }
  toast(U('لا يوجد مكان سابق', 'Aucun endroit précédent', 'No previous place'));
}
function home() {
  applyPaper();
  noteLeave();
  doc = null;
  document.documentElement.style.setProperty('--ebar', '0px');
  shell('');
  if (view === 'trash') { trashHome(); arrive({ view }); return; }
  $('#page')!.innerHTML = view === 'docs' ? docsPage() : view === 'book' ? bookPage() : view === 'files' ? filesPage() : dashboard();
  arrive({ view }); dcCalc();
  const box = $<HTMLInputElement>('#search'); if (box && searchQ) { box.value = searchQ; applySearch(); }
}

/* ---------- editor ---------- */
let editKind = 'cv', freshFold = true, focusOn = pref('focus', '0') === '1', barObs: ResizeObserver | undefined;
/** Each kind of document shows only its own tabs (a resume also has its design and cover letter), plus any tab that already holds content. */
const tabGroup = (k: string) => (k === 'cv' ? ['cv', 'design', 'letter'] : [k]);
function visibleTabs(): string[] {
  const cv = doc!.cv, set = new Set<string>([...tabGroup(editKind), tab]);
  const has: Record<string, boolean> = { cv: hasResume(cv), talab: hasTalab(cv), honor: hasHonor(cv), sale: hasSale(cv), admin: hasAdmin(cv), pay: hasPay(cv), inv: hasInv(cv) };
  for (const k of Object.keys(has)) if (has[k]) tabGroup(k).forEach(x => set.add(x));
  return ['cv', 'design', 'letter', 'talab', 'honor', 'sale', 'admin', 'pay', 'inv'].filter(x => set.has(x));
}
function openEditor(r?: Resume, kind = 'cv', seed?: Record<string, unknown>, preset?: (cv: CV) => void) {
  noteLeave(); tgActive = -1;
  const cv = r ? normalize(r.content) : normalize(seed ? structuredClone(seed) : { v: 2, sections: DEFAULT_SECTIONS.map(newSection), design: { template: 15 } });
  if (r) void addSnap(r.id, r.content);
  if (!r) {
    applyAutoDefaults(cv);
  }
  if (!r && !seed) cv.paper = PAPERS[pref('paper', 'a4')] ? pref('paper', 'a4') : 'a4';
  doc = { id: r?.id ?? uid(), lang: r?.language ?? (pref('cvLang', 'fr') as Lang), cv };
  if (!['ar', 'fr', 'en'].includes(doc.lang)) doc.lang = 'fr';
  tab = r ? docKind(cv) : kind; editKind = tab;
  if (!r && !seed) autoAssign(doc, kind, docLangNow());
  if (!r && !seed && kind === 'pay' && getProfile().company) cv.pay.company = getProfile().company;
  if (!r && !seed && kind === 'inv') applyProfile(cv.inv, false);
  if (!r && preset) preset(cv);
  // One part at a time: the resume opens on the personal data, every other kind on its first card.
  openPersonal = true; cv.sections.forEach(x => { x.open = false; });
  folded = new Set(); freshFold = true; openItem = ''; mobileView = 'edit'; dirty = false; undoStack.length = 0;
  editor(); scrollTo(0, 0); arrive({ id: doc.id });
  if (!r && !seed) focusFirst();
  void loadAttach();
}
function editor() {
  const tabs = visibleTabs(), single = tabs.length < 2, ko = U('إدخال الوثيقة', 'Saisie du document', 'Document entry');
  shell(`<div class="editbar"><div class="docbar"><div class="doctype" style="--c:${KIND_COLOR[editKind]}" title="${ko}"><i></i>${tileName(editKind)}</div><span id="saveState" data-s="saved">${L('saved')}</span><span class="grow"></span><button type="button" class="outline" id="draftBtn" data-act="draft" title="${U('يُحفظ في وثائقي بعلامة «غير مكتملة» لتكملها لاحقا', 'Gardée dans Mes documents avec la mention « incomplète »', 'Kept in My documents marked as incomplete')}">${draftTxt(!!doc?.cv.draft)}</button><button type="button" class="outline" data-act="book" title="${U('سجل الزبائن والأشخاص', 'Carnet de clients et personnes', 'Clients and people')}" aria-label="${U('سجل الزبائن والأشخاص', 'Carnet de clients et personnes', 'Clients and people')}">📇</button><button type="button" class="outline" data-act="cfiles" title="${U('ملفات الشركات والحرفيين', 'Fichiers sociétés et artisans', 'Company and trade files')}" aria-label="${U('ملفات الشركات والحرفيين', 'Fichiers sociétés et artisans', 'Company and trade files')}">🏢</button><button type="button" class="outline" data-act="symdlg" title="${U('الرموز الخاصة', 'Caractères spéciaux', 'Special characters')}" aria-label="${U('الرموز الخاصة', 'Caractères spéciaux', 'Special characters')}">Ω</button><button type="button" class="outline" data-act="only" title="${U('عرض الوثيقة وحدها للتدقيق (Esc للعودة)', 'Voir le document seul pour le vérifier (Échap pour revenir)', 'View the document alone to proofread (Esc to return)')}" aria-label="${U('عرض الوثيقة وحدها', 'Document seul', 'Document only')}">${ICON_EYE}</button>${editKind !== 'cv' ? `<button type="button" class="outline" data-act="sigdlg" title="${U('الإمضاء والختم', 'Signature et cachet', 'Signature and stamp')}" aria-label="${U('الإمضاء والختم', 'Signature et cachet', 'Signature and stamp')}">✍</button>` : ''}${NUM_KINDS.includes(editKind) ? `<button type="button" class="outline" data-act="numdlg" title="${U('ترقيم الوثيقة وسجل الصادر', 'Numérotation et registre', 'Numbering and register')}" aria-label="${U('ترقيم الوثيقة وسجل الصادر', 'Numérotation et registre', 'Numbering and register')}">🔢</button>` : ''}<select id="paperSel" title="${L('paper')}" aria-label="${L('paper')}">${Object.entries(PAPERS).map(([id, x]) => `<option value="${id}" ${doc!.cv.paper === id ? 'selected' : ''}>${x.name}</option>`).join('')}</select><select id="numSel" title="${U('ترقيم الصفحات', 'Numérotation des pages', 'Page numbers')}" aria-label="${U('ترقيم الصفحات', 'Numérotation des pages', 'Page numbers')}">${([['', U('ترقيم تلقائي', 'Pages : auto', 'Pages: auto')], ['on', U('ترقيم دائما', 'Pages : toujours', 'Pages: always')], ['off', U('بدون ترقيم', 'Pages : non', 'Pages: none')]] as [string, string][]).map(([x, n]) => `<option value="${x}" ${(doc!.cv.pagenum ?? '') === x ? 'selected' : ''}>${n}</option>`).join('')}</select><label class="padbox" title="${U('الفراغ أعلى وأسفل الصفحات (مم): الأسفل في كل صفحة والأعلى في الصفحات بعد الأولى. اتركه فارغا للوضع التلقائي', 'Espace en haut et en bas des pages (mm) : en bas de chaque page et en haut des suivantes. Vide = automatique', 'Space at the top and bottom of pages (mm): bottom of every page, top of later pages. Empty = automatic')}"><span>${U('فراغ الصفحة', 'Espace page', 'Page space')}</span><input id="padInp" type="number" min="0" max="30" step="0.5" inputmode="decimal" value="${esc(doc!.cv.pgpad ?? '')}" placeholder="${autoPageSpace()}" aria-label="${U('الفراغ أعلى وأسفل الصفحات (مم)', 'Espace haut et bas des pages (mm)', 'Page top and bottom space (mm)')}"></label><button type="button" class="outline focusbtn${focusOn ? ' on' : ''}" data-act="focus" aria-pressed="${focusOn}" title="${U('وضع التركيز: النموذج وحده في وسط الشاشة', 'Mode concentration : le formulaire seul, au centre', 'Focus mode: the form alone, centred')}">${ICON_FOCUS} ${U('تركيز', 'Focus', 'Focus')}</button><button type="button" class="outline zbtn" data-act="fz" data-v="-1" title="${U('تصغير النموذج', 'Réduire le formulaire', 'Smaller form')}">A−</button><button type="button" class="outline zbtn" data-act="fz" data-v="1" title="${U('تكبير النموذج', 'Agrandir le formulaire', 'Larger form')}">A+</button><button type="button" class="outline" data-act="hist" title="${U('النسخ السابقة لهذه الوثيقة', 'Versions précédentes', 'Earlier versions')}">🕘</button><button type="button" class="outline" data-act="savetpl" title="${U('حفظ هذه الوثيقة كقالب', 'Enregistrer comme modèle', 'Save as template')}">💾 ${U('قالب', 'Modèle', 'Template')}</button><button class="outline" id="undoBtn" data-act="undo" title="${L('undo')} (Ctrl+Z)" aria-label="${L('undo')}" disabled>↶</button><button class="outline" data-act="word">${L('word')}</button><button class="primary" data-act="pdf">${L('pdf')}</button></div>`
    + `<nav class="tabs${single ? ' notabs' : ''}">${single ? '' : tabs.map(x => `<button data-act="tab" data-v="${x}">${L('tab' + x[0].toUpperCase() + x.slice(1))}</button>`).join('')}<span class="mobileonly"><button data-act="view" data-v="edit">${L('edit')}</button><button data-act="view" data-v="preview">${L('preview')}</button></span></nav></div>`);
  $('#page')!.innerHTML = `<div class="work" data-view="${mobileView}" data-focus="${focusOn ? 'on' : 'off'}"><div id="form" class="form"></div><div class="previewarea"><div class="zoombar">${icon('zoom', '−', L('zoomOut'), '-1')}<button type="button" class="zoomval" data-act="zoom" data-v="0">100%</button>${icon('zoom', '+', L('zoomIn'), '1')}<small>${L('zoomHint')}</small></div><div id="fit"><div id="paper"></div></div></div><button type="button" class="primary peekbtn" data-act="peek">${ICON_EYE} ${L('preview')}</button><button type="button" class="outline peekclose" data-act="peek">✕ ${U('إغلاق المعاينة', 'Fermer l’aperçu', 'Close preview')}</button><button type="button" class="primary onlyclose" data-act="only">✕ ${U('العودة للتحرير', 'Retour à l’édition', 'Back to editing')}</button></div>`;
  document.body.classList.remove('pvonly');
  form(); preview(); updateUndo();
  // The sticky preview sits under the bar whatever its height (the tabs can wrap on a narrow window).
  const bar = $('.editbar'); barObs?.disconnect();
  if (bar) { barObs = new ResizeObserver(() => document.documentElement.style.setProperty('--ebar', `${bar.offsetHeight}px`)); barObs.observe(bar); }
}
/** Moves to the first empty field of the open card (a new document starts with the cursor where the typing starts). */
function focusFirst() { const list = fields($('#form')!); (list.find(x => !(x as HTMLInputElement).value) ?? list[0])?.focus({ preventScroll: true }); }
const FIELD_SKIP = ['hidden', 'checkbox', 'radio', 'range', 'file', 'color', 'button', 'submit'];
/** Text boxes that are on screen now, in reading order. */
const fields = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('input, textarea')].filter(x => !(x as HTMLInputElement).disabled && !FIELD_SKIP.includes((x as HTMLInputElement).type) && !x.closest('#sg, .fmtbar') && !x.classList.contains('minein') && x.offsetParent !== null);
const STEP_HEAD = '.blockhead [data-act=fold], .blockhead [data-act=toggle], .blockhead [data-act=personal]';
const stepBlocks = (): HTMLElement[] => [...$('#form')!.querySelectorAll<HTMLElement>('.block')].filter(b => b.querySelector(STEP_HEAD));
function setShut(b: HTMLElement, shut: boolean) {
  const id = b.dataset.fold; if (id === undefined) return;
  b.toggleAttribute('data-shut', shut); if (shut) folded.add(id); else folded.delete(id);
  const arrow = b.querySelector<HTMLElement>('.icon[data-act=fold]'); if (arrow) arrow.textContent = shut ? '▾' : '▴';
  b.querySelector('.title')?.setAttribute('aria-expanded', String(!shut));
}
/** Opens one card and closes the others, so only the part being filled stays in view. */
function openBlock(target: HTMLElement, focus = true) {
  let t: HTMLElement | null = target;
  if (target.dataset.fold !== undefined) stepBlocks().forEach(b => setShut(b, b !== target));
  else if (doc) {
    const n = target.dataset.sec; openPersonal = n === undefined;
    doc.cv.sections.forEach((x, i) => { x.open = String(i) === n; });
    form(); t = n === undefined ? stepBlocks()[0] : $(`[data-sec="${n}"]`);
  }
  if (!t) return;
  t.scrollIntoView({ block: 'start', behavior: 'smooth' });
  if (focus) fields(t)[0]?.focus({ preventScroll: true });
}
/** After a card is drawn: number it, add the "next" button, and (when a document was just opened) close all but the first card. */
function decorateBlocks() {
  const blocks = stepBlocks();
  if (freshFold) { freshFold = false; blocks.forEach((b, i) => { if (i > 0) setShut(b, true); }); }
  blocks.forEach((b, i) => {
    b.classList.add('step');
    if (i < blocks.length - 1 && b.children.length > 1) b.insertAdjacentHTML('beforeend', `<div class="nextrow"><button type="button" class="outline nextbtn" data-act="next">${U('التالي', 'Suivant', 'Next')} ${ICON_NEXT()}</button></div>`);
  });
}
/** Enter moves to the next box; at the end of a card it opens the next card. */
function gotoNext(el: HTMLElement) {
  const list = fields($('#form')!), at = list.indexOf(el), next = list[at + 1], cur = el.closest<HTMLElement>('.block');
  if (next && next.closest('.block') === cur) { next.focus(); (next as HTMLInputElement).select?.(); return; }
  const blocks = stepBlocks(), i = cur ? blocks.indexOf(cur) : -1;
  if (i >= 0 && blocks[i + 1]) { openBlock(blocks[i + 1]); return; }
  if (next) { next.focus(); (next as HTMLInputElement).select?.(); } else el.blur();
}
const input = (bind: string, label: string, value: string, sg = '', extra = '') => `<label class="f"><span>${label}</span><input data-bind="${bind}" ${sg ? `data-sg="${sg}"` : ''} value="${esc(value)}" autocomplete="off" dir="auto" ${extra}></label>`;
/** Language of a field, so the system spell checker uses the right dictionary (free-text boxes only, not names). */
const fieldLang = (bind: string) => { const c = doc?.cv, sc = bind.split('.')[0]; return !c ? ui : sc === 'k' ? docLang(c.talab) : sc === 'h' ? docLang(c.honor) : sc === 's' ? docLang(c.sale) : sc === 'x' ? adminLang(c.admin) : sc === 'y' || sc === 'yr' ? payLang(c.pay) : sc === 'v' || sc === 'vr' ? invLang(c.inv) : doc!.lang; };
const area = (bind: string, label: string, value: string, sg: string, rows = 5) => `<label class="f"><span>${label}</span><textarea data-bind="${bind}" data-sg="${sg}" rows="${rows}" spellcheck="true" lang="${fieldLang(bind)}" dir="auto">${esc(value)}</textarea></label>`;
const options = (list: [string, string][], value: string) => list.map(([v, n]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(n)}</option>`).join('');
const icon = (act: string, text: string, label: string, v = '') => `<button type="button" class="icon" data-act="${act}" data-v="${v}" title="${label}" aria-label="${label}">${text}</button>`;
/** Dates are typed and shown day-first (JJ/MM/AAAA) and stored as ISO yyyy-mm-dd. */
const isoToFr = (iso: string) => iso.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3/$2/$1');
const frToIso = (v: string) => {
  const m = v.match(/^(\d\d)\/(\d\d)\/(\d{4})$/); if (!m) return '';
  const [d, mo, y] = [+m[1], +m[2], +m[3]], dt = new Date(y, mo - 1, d);
  return y >= 1900 && dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
const maskDate = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 8); return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
/** Written request: dates are typed and printed year first (AAAA/MM/JJ), stored as ISO. */
const maskDateY = (v: string) => {
  const fr = v.match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/); // a pasted JJ/MM/AAAA is turned around
  if (fr) return `${fr[3]}/${fr[2].padStart(2, '0')}/${fr[1].padStart(2, '0')}`;
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.length > 6 ? `${d.slice(0, 4)}/${d.slice(4, 6)}/${d.slice(6)}` : d.length > 4 ? `${d.slice(0, 4)}/${d.slice(4)}` : d;
};
const ymdToIso = (v: string) => {
  const m = v.match(/^(\d{4})\/(\d\d)\/(\d\d)$/); if (!m) return '';
  const [y, mo, d] = [+m[1], +m[2], +m[3]], dt = new Date(y, mo - 1, d);
  return y >= 1900 && dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? `${m[1]}-${m[2]}-${m[3]}` : '';
};
/** A "today" button next to the dates of the document itself (not birth or issue dates). */
const todayBtn = (bind: string) => (/^[khlsx]\.date$|^y\.payDate$|^v\.date$/.test(bind) ? `<button type="button" class="todaybtn" data-act="today" title="${L('today')}" aria-label="${L('today')}">📅</button>` : '');
const dateField = (bind: string, label: string, iso: string) => `<label class="f ${todayBtn(bind) ? 'hasToday' : ''}"><span>${label}</span><input class="dateinp" data-bind="${bind}" value="${esc(isoToFr(iso))}" inputmode="numeric" maxlength="10" placeholder="${L('datePh')}" autocomplete="off" dir="ltr">${todayBtn(bind)}</label>`;
const card = (head: string, tools: string, body: string, attrs = '') => `<section class="block" ${attrs}><div class="blockhead">${head}<span class="tools">${tools}</span></div>${body}</section>`;

const quickFill = () => {
  if (!['talab', 'honor', 'sale', 'admin', 'pay', 'inv'].includes(tab)) return '';
  const l = getContacts(), reg = ['talab', 'honor', 'sale', 'admin'].includes(tab)
    ? `<button type="button" class="outline" data-act="cvclient" title="${U('حفظ الشخص وبيانات بطاقة التعريف في سجل الزبائن (رقم البطاقة إلزامي)', 'Enregistrer la personne et sa carte d’identité dans le carnet (numéro obligatoire)', 'Save the person and the ID card in the clients book (number required)')}">📇 ${U('تسجيل كزبون', 'Enregistrer comme client', 'Register as a client')}</button>` : '';
  if (!l.length && !reg) return '';
  return `<div class="quickfill" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">`
    + (l.length ? `<label style="display:contents"><span>📇 ${U('تعبئة من السجل:', 'Remplir depuis le carnet :', 'Fill from the book:')}</span><select id="quickClient" aria-label="${U('تعبئة من السجل', 'Remplir depuis le carnet', 'Fill from the book')}"><option value="">${U('اختر شخصا أو زبونا…', 'Choisir une personne…', 'Pick a person…')}</option>${l.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>` : '')
    + reg + `</div>`;
};
const kbHint = () => `<div class="kbhint"><span><kbd>Enter</kbd> ${U('للانتقال إلى الحقل التالي', 'pour passer au champ suivant', 'to go to the next field')}</span><span>·</span><span>${U('تُحفظ تغييراتك تلقائيا', 'vos modifications sont enregistrées automatiquement', 'your changes are saved automatically')}</span></div>`;
/** Rebuilds the form. Only called on structural changes, never while typing. */
function form() {
  if (!doc) return;
  app.querySelectorAll<HTMLElement>('.tabs [data-act=tab]').forEach(b => b.classList.toggle('on', b.dataset.v === tab));
  app.querySelectorAll<HTMLElement>('.tabs [data-act=view]').forEach(b => b.classList.toggle('on', b.dataset.v === mobileView));
  const y = scrollY;
  $('#form')!.innerHTML = kbHint() + quickFill() + progHtml() + (tab === 'cv' ? cvForm() : tab === 'design' ? designForm() : tab === 'letter' ? letterForm() : tab === 'talab' ? talabForm() : tab === 'honor' ? honorForm() : tab === 'sale' ? saleForm() : tab === 'pay' ? payForm() : tab === 'inv' ? invForm() : adminForm());
  decorateBlocks(); applyFormZoom(); updateProgress();
  scrollTo(0, y);
}
function cvForm() {
  const { cv, lang } = doc!, p = cv.personal;
  const field = (k: string) => k === 'birthDate' ? dateField(`p.${k}`, L(k), p[k]) : input(`p.${k}`, L(k), p[k], `p.${k}`, k === 'email' ? 'inputmode="email"' : k === 'phone' ? 'inputmode="tel"' : '');
  const personal = `<div class="photorow">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : ''}<label class="outline filebtn">📷 ${L('addPhoto')}<input id="photo" type="file" accept="image/*" hidden></label>${p.photo ? `<button class="outline" data-act="crop">✂ ${L('cropBtn')}</button><button class="outline danger" data-act="nophoto">${L('delete')}</button>` : ''}</div><div class="grid2">${PERSONAL_MAIN.map(field).join('')}</div><label class="check"><input type="checkbox" data-bind="titleFromJob" ${cv.titleFromJob ? 'checked' : ''}> ${L('asTitle')}</label><div class="grid2">${PERSONAL_EXTRA.map(field).join('')}</div><div class="row"><button type="button" class="outline" data-act="cvclient" title="${U('حفظ الاسم والصورة والبيانات الشخصية وبطاقة التعريف في سجل الزبائن', 'Enregistrer le nom, la photo, les données personnelles et la carte d’identité dans le carnet', 'Save the name, photo, personal data and ID card in the clients book')}">📇 ${U('تسجيل كزبون', 'Enregistrer comme client', 'Register as a client')}</button></div>`;
  const missing = KINDS_PRESENT();
  return `<div class="score" id="score"></div><label class="f"><span>${L('resumeLang')}</span><select data-bind="lang">${options([['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']], lang)}</select></label>
  ${card(`<button class="title" data-act="personal">${L('personal')}</button>`, icon('personal', openPersonal ? '▴' : '▾', L('personal')), openPersonal ? personal : '')}
  ${cv.sections.map((s, n) => card(`<button class="title" data-act="toggle">${esc(heading(s, ui))}</button>`, icon('move', '↑', L('up'), '-1') + icon('move', '↓', L('down'), '1') + icon('delsec', '✕', L('delete')) + icon('toggle', s.open ? '▴' : '▾', L('edit')), s.open ? sectionForm(s) : '', `data-sec="${n}"`)).join('')}
  <div class="addsec"><b>＋ ${L('addSection')}</b><div class="chips">${missing.map(k => `<button class="chip" data-act="addsec" data-v="${k}">${L(k)}</button>`).join('')}</div></div>`;
}
const KINDS_PRESENT = () => Object.keys(KINDS).filter(k => k === 'custom' || !doc!.cv.sections.some(s => s.type === k));

function sectionForm(s: Section) {
  const kind = KINDS[s.type];
  const rename = input('title', L('rename'), s.title, 'title', `placeholder="${esc(t(s.type, doc!.lang))}"`);
  if (kind === 'text') return rename + area('text', heading(s, ui), s.text, 'text');
  if (kind !== 'entries') {
    return `${rename}<div class="items">${s.items.map((i, n) => `<div class="pill" data-item="${n}"><input data-bind="i.title" value="${esc(i.title)}" dir="auto">${kind === 'levels' ? `<select data-bind="i.level" aria-label="${L('level')}">${options([0, 1, 2, 3, 4, 5].map(v => [String(v), v ? `${'●'.repeat(v)} ${levelName(v, doc!.lang)}` : '—'] as [string, string]), String(i.level))}</select>` : ''}${icon('delitem', '✕', L('delete'))}</div>`).join('')}</div><div class="adder"><input class="addinput" data-sg="add" placeholder="${L('addTag')}" dir="auto"><button class="outline" data-act="addtag">＋</button></div>`;
  }
  const type = ['education', 'experience', 'references'].includes(s.type) ? s.type : s.type === 'internships' ? 'experience' : 'other';
  const ref = s.type === 'references';
  const nowY = new Date().getFullYear();
  const dates = (i: Item, m: 'fm' | 'tm', y: 'fy' | 'ty', label: string) => `<div class="f"><span>${label}</span><div class="row"><select data-bind="i.${m}">${options([['', L('month')], ...Array.from({ length: 12 }, (_, k) => [String(k + 1), monthName(k, ui)] as [string, string])], i[m])}</select><select data-bind="i.${y}">${options([['', L('year')], ...Array.from({ length: 76 }, (_, k) => [String(nowY + 5 - k), String(nowY + 5 - k)] as [string, string])], i[y])}</select></div></div>`;
  return `${rename}${s.items.map((i, n) => {
    const open = openItem === `${s.id}:${n}`;
    return `<div class="entry" data-item="${n}"><div class="blockhead"><button class="title" data-act="item"><b>${esc(i.title || L('untitled'))}</b><small>${esc([i.org, range(i, doc!.cv, ui)].filter(Boolean).join(' · '))}</small></button><span class="tools">${icon('moveitem', '↑', L('up'), '-1')}${icon('moveitem', '↓', L('down'), '1')}${icon('delitem', '✕', L('delete'))}${icon('item', open ? '▴' : '✎', L('edit'))}</span></div>${open ? `${input('i.title', L('t_' + type), i.title, 'i.title')}<div class="grid2">${input('i.org', L('o_' + type), i.org, 'i.org')}${input('i.city', L('city'), i.city, 'i.city')}</div>${ref ? '' : `<div class="grid2">${dates(i, 'fm', 'fy', L('from'))}${dates(i, 'tm', 'ty', L('to'))}</div><label class="check"><input type="checkbox" data-bind="i.current" ${i.current ? 'checked' : ''}> ${L('current')}</label>`}${area('i.desc', L('desc'), i.desc, 'i.desc')}` : ''}</div>`;
  }).join('')}<div class="row"><button class="outline" data-act="additem">＋ ${L('addItem')}</button>${s.items.length > 1 && !ref ? `<button class="outline" data-act="sort">⇅ ${L('sort')}</button>` : ''}</div>`;
}
function designForm() {
  const d = doc!.cv.design, k = ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2;
  const slider = (key: 'size' | 'line' | 'spacing' | 'margin' | 'tone', label: string, min: number, max: number, step: number) => `<label class="f"><span>${label}: <output>${d[key]}</output></span><input type="range" min="${min}" max="${max}" step="${step}" data-bind="d.${key}" value="${d[key]}"></label>`;
  return card(`<b>${L('template')}</b>`, '', `<div class="templates">${ORDER.map(n => { const x = TEMPLATES[n]; return `<button class="tpl ${n === d.template ? 'on' : ''}" data-act="template" data-v="${n}"><span class="mini ${x[3].split(' ').map(c => 'm-' + c).join(' ')}" style="--c:${d.color || x[4]}"><i></i><i></i><i></i><i></i></span>${x[k]}</button>`; }).join('')}</div>`)
    + card(`<b>${L('tabDesign')}</b>`, '', `<div class="grid2"><label class="f"><span>${L('color')}</span><input type="color" data-bind="d.color" value="${accent(doc!.cv)}"></label><button class="outline" data-act="resetcolor">${L('reset')}</button>${TEMPLATES[d.template][3].includes('navy') ? `<label class="f"><span>${L('color2')}</span><input type="color" data-bind="d.color2" value="${d.color2 || GOLD}"></label><button class="outline" data-act="resetcolor2">${L('reset')}</button>` : ''}
      ${slider('size', L('size'), 8, 16, 0.5)}${slider('line', L('line'), 1.1, 2.2, 0.05)}${slider('spacing', L('spacing'), 0.3, 2.5, 0.1)}${slider('margin', L('margin'), 4, 28, 1)}${slider('tone', L('tone'), 0, 1, 0.05)}<small class="muted span2">${L('toneHint')}</small>
      ${fontBlock(d.font)}
      <label class="f"><span>${L('shape')}</span><select data-bind="d.shape">${options(['round', 'soft', 'square'].map(v => [v, L(v)] as [string, string]), d.shape)}</select></label>
      <label class="f"><span>${L('dateFmt')}</span><select data-bind="d.dates">${options([['my', `${monthName(2, doc!.lang)} 2024`], ['num', '03/2024'], ['y', '2024']], d.dates)}</select></label>
      <button class="outline" data-act="resetdesign">${L('resetDesign')}</button></div>${input('cvTitle', L('docTitle'), doc!.cv.cvTitle, 'cvTitle', `placeholder="${esc(docTitle(doc!.cv, doc!.lang))}"`)}`)
    + card(`<b>${L('boldTitle')}</b>`, '', boldPanel());
}
const fontBlock = (current: string) => `<label class="f"><span>${L('font')}</span><select data-bind="d.font">${(['sans', 'serif', 'arabic', 'other'] as const).map(g => `<optgroup label="${L('fg' + g[0].toUpperCase() + g.slice(1))}">${FONTS.filter(f => f[3] === g).map(f => `<option value="${f[0]}" style="font-family:${esc(fontStack(f[0]))}" ${f[0] === current ? 'selected' : ''}>${esc(f[1])}</option>`).join('')}</optgroup>`).join('')}</select></label><div style="grid-column:1/-1"><div class="fontsample" id="fontSample" style="font-family:${esc(fontStack(current))}">${L('fontSample')}</div><small class="muted">${L('fontNote')}</small></div>`;
/** Every field of the resume with a checkbox for its label and/or content; a box that differs from the layout default is stored as an override. */
function boldPanel() {
  const { cv } = doc!, p = cv.personal, official = TEMPLATES[cv.design.template][3].startsWith('official');
  const cb = (key: string) => `<label><input type="checkbox" data-bold="${key}" ${isBold(cv, key) ? 'checked' : ''}></label>`;
  const fields: [string, string][] = [['name', 'nameLabel'], ['job', 'job'], ['email', 'email'], ['phone', 'phone'], ['address', 'address'], ...(official ? [] : [['postal', 'city'] as [string, string]]), ...['birthDate', 'birthPlace', 'license', 'sex', 'nationality', 'marital', 'military', 'website', 'linkedin'].map(k => [k, k] as [string, string])];
  const rows = fields.filter(([k]) => (k === 'name' ? p.first || p.last : k === 'postal' ? p.postal || p.city : p[k]))
    .map(([k, lk]) => `<span class="bn">${esc(L(lk))}</span>${official || !['name', 'job'].includes(k) ? cb('l.' + k) : '<span></span>'}${cb('v.' + k)}`).join('');
  const title = official ? `<span class="bn">${L('bDocTitle')}</span><span></span>${cb('c.title')}` : '';
  const secs = cv.sections.map(s => {
    const kind = KINDS[s.type];
    const parts: [string, string][] = [['h', 'bHead'], ...(kind === 'text' ? [['x', 'bText']] : kind === 'entries' ? [['t', 'bTitle'], ['o', 'bOrg'], ...(s.type === 'references' ? [] : [['d', 'bDate']]), ['x', 'bDesc']] : [['t', 'bItems']]) as [string, string][]];
    return `<span class="bsec">${esc(heading(s, ui))}</span>${parts.map(([k, n]) => `<span class="bn">${L(n)}</span><span></span>${cb(`${k}.${s.id}`)}`).join('')}`;
  }).join('');
  return `<p class="muted">${L('boldHint')}</p><details class="boldpanel"><summary>${L('edit')}</summary><div class="btbl"><span></span><span class="bh">${L('boldLabel')}</span><span class="bh">${L('boldContent')}</span>${rows}${title}${secs}</div></details>`;
}
let adText = '';
/** Result of the job-ad match: score, missing and found keywords. */
function adResultHtml(): string {
  if (!adText.trim()) return '';
  const r = matchAd(adText, doc!.cv);
  if (!r.total) return `<p class="muted">${L('adNone')}</p>`;
  const chips = (l: string[], c: string) => l.map(w => `<span class="kw ${c}" dir="auto">${esc(w)}</span>`).join('');
  return `<p><b>${r.found.length} / ${r.total}</b> ${L('adScore')} (${Math.round(r.found.length / r.total * 100)}%)</p>`
    + (r.missing.length ? `<h4>${L('adMissing')} (${r.missing.length})</h4><div>${chips(r.missing, 'miss')}</div><p class="muted">${L('adTip')}</p>` : `<p>${L('adAll')}</p>`)
    + (r.found.length ? `<h4>${L('adFound')} (${r.found.length})</h4><div>${chips(r.found, 'ok')}</div>` : '');
}
function adCard() {
  return card(`<b>${L('adTitle')}</b>`, '', `<p class="muted">${L('adHint')}</p><label class="f"><span>${L('adPaste')}</span><textarea id="adText" rows="7" dir="auto">${esc(adText)}</textarea></label><div id="adResult" class="adres">${adResultHtml()}</div>`);
}
function letterForm() {
  const x = doc!.cv.letter;
  return adCard() + card(`<b>${L('tabLetter')}</b>`, '', `<div class="grid2">${input('l.company', L('company'), x.company, 'l.company')}${input('l.recipient', L('recipient'), x.recipient, 'l.recipient')}${input('l.position', L('position'), x.position, 'l.position')}${input('l.city', L('city'), x.city, 'l.city')}${dateField('l.date', L('date'), x.date)}${input('l.subject', L('subject'), x.subject, 'l.subject')}</div><p class="muted">${L('drafts')}</p><div class="chips">${letterTexts(doc!.cv, doc!.lang).map((d, n) => `<button class="chip" data-act="draft" data-v="${n}">${esc(d.label)}</button>`).join('')}</div>${area('l.body', L('body'), x.body, 'l.body', 14)}`);
}
/** Bold / underline / size buttons for one part of the written request. */
/** Buttons of a design tab: keep this document type's design for every new document (or forget it). */
/** Where a document type keeps its automatic design: every kind of the "other documents" family has its own. */
const autoSlot = (sc: AutoScope) => (sc === 'admin' ? `admin/${adminType(doc!.cv.admin)}` : sc);
const autoName = (sc: AutoScope): [string, string, string] => (sc === 'admin' ? ADMIN[adminType(doc!.cv.admin)].name : sc === 'talab' ? ['الطلب الخطي', 'la demande manuscrite', 'the written request'] : TILE_NAMES[sc]);
const autoDesignLabel = (sc: AutoScope) => { const n = autoName(sc), ar = n[0].startsWith('ال') ? 'لل' + n[0].slice(2) : 'ل' + n[0]; return U(`★ حفظ هذا التصميم كتلقائي ${ar}`, `★ Enregistrer ce style comme automatique : ${n[1]}`, `★ Save this design as automatic for: ${n[2]}`); };
const autoBar = (sc: AutoScope) => { const slot = autoSlot(sc); return `<label class="f"><span>${L('defFontT')}</span><select data-deffont="${slot}">${options([['', L('defFontAuto')], ...FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string])], autoFont(slot))}</select></label><p class="row"><button type="button" class="outline" data-act="designdef" data-v="${slot}">${autoDesignLabel(sc)}</button><button type="button" class="outline" data-act="designdefclear" data-v="${slot}">${L('autoClearT')}</button></p>`; };
function fmtBar(key: string, kind: boolean | 'sale' | 'admin' | 'inv' = false) {
  const f = kind === 'inv' ? fmtOf(doc!.cv.inv, key, INV_FMT) : kind === 'admin' ? fmtOf(doc!.cv.admin, key, ADMIN_FMT) : kind === 'sale' ? fmtOf(doc!.cv.sale, key, saleDef(doc!.cv.sale, key)) : kind ? fmtOf(doc!.cv.honor, key, HONOR_FMT) : fmtOf(doc!.cv.talab, key);
  const act = kind === 'inv' ? 'ifmt' : kind === 'admin' ? 'xfmt' : kind === 'sale' ? 'sfmt' : kind ? 'hfmt' : 'tfmt', scope = kind === 'inv' ? 'v' : kind === 'admin' ? 'x' : kind === 'sale' ? 's' : kind ? 'h' : 'k';
  const btn = (kind: 'b' | 'u', on: boolean, label: string, inner: string) => `<button type="button" class="fmtb ${on ? 'on' : ''}" data-act="${act}" data-v="${kind}:${key}" title="${label}" aria-label="${label}" aria-pressed="${on}">${inner}</button>`;
  const sizes = [['', L('fmtAuto')], ...FMT_SIZES.map(n => [String(n), String(n)])] as [string, string][];
  const sc: AutoScope = kind === 'inv' ? 'inv' : kind === 'admin' ? 'admin' : kind === 'sale' ? 'sale' : kind ? 'honor' : 'talab';
  const slot = autoSlot(sc), star = `<button type="button" class="fmtb ${fmtAutoSaved(slot, key, doc!.cv[sc]) ? 'on' : ''}" data-act="fmtdef" data-v="${slot}:${key}" title="${L('autoFmtT')}" aria-label="${L('autoFmtT')}">★</button>`;
  const fontSel = scope === 'k' ? `<select class="fmtsize fmtfont" data-bind="k.ff_${key}" title="${L('fmtFont')}" aria-label="${L('fmtFont')}">${options([['', L('fmtFontAuto')], ...FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string])], 'font' in f ? (f as { font: string }).font : '')}</select>` : '';
  // Chakouri invoice: fields that have a title and a content get a bold switch for each (title alone / content alone).
  const lab = kind === 'inv' && doc!.cv.inv.type === 'chk' && CHK_LABELED.includes(key);
  const lbOn = lab && chkLabelBold(doc!.cv.inv, key);
  const lbtn = lab ? `<button type="button" class="fmtb ${lbOn ? 'on' : ''}" data-act="ifmt" data-v="bl:${key}" title="${U('تغليظ العنوان وحده', 'Titre en gras seul', 'Bold the title only')}" aria-label="${U('تغليظ العنوان وحده', 'Titre en gras seul', 'Bold the title only')}" aria-pressed="${lbOn}"><b>B</b><sub>${U('عنوان', 'titre', 'title')}</sub></button>` : '';
  const bTitle = lab ? U('تغليظ المحتوى وحده', 'Contenu en gras seul', 'Bold the content only') : L('fmtBold');
  return `<div class="fmtbar">${fontSel}${lbtn}${btn('b', f.b, bTitle, lab ? `<b>B</b><sub>${U('محتوى', 'contenu', 'content')}</sub>` : '<b>B</b>')}${btn('u', f.u, L('fmtUnder'), '<u>U</u>')}${star}<select class="fmtsize" data-bind="${scope}.fs_${key}" title="${L('fmtSize')}" aria-label="${L('fmtSize')}">${options(sizes, f.size ? String(f.size) : '')}</select></div>`;
}
/** Dates of a written request / declaration: year first in Arabic (1998/07/17), day first in French and English. */
const docDate = (dl: DLang, bind: string, label: string, iso: string, fmt = '', honor: boolean | 'sale' | 'admin' = false) => dl === 'ar' ? dateFieldY(bind, label, iso, fmt, honor) : `<div class="tf">${fmt ? fmtBar(fmt, honor) : ''}${dateField(bind, label, iso)}</div>`;
const NAMES: Record<DLang, string> = { ar: 'العربية', fr: 'Français', en: 'English' };
const langChips = (scope: 'k' | 'h' | 's' | 'x', cur: DLang) => `<div class="chips" dir="ltr" role="group" aria-label="${L('docLang')}">${((scope === 'x' ? ['ar', 'fr'] : ['ar', 'fr', 'en']) as DLang[]).map(x => `<button type="button" class="chip ${cur === x ? 'on' : ''}" data-act="doclang" data-v="${scope}:${x}">${NAMES[x]}</button>`).join('')}</div>`;
/** Chosen per document; until then it follows the CV. */
const genderChips = (scope: 'k' | 'h', female: boolean) => `<p class="muted"><b>${L('s_gender')}</b></p><div class="chips" role="group" aria-label="${L('s_gender')}">${([['m', L('s_male')], ['f', L('s_female')]] as const).map(([x, name]) => `<button type="button" class="chip ${(x === 'f') === female ? 'on' : ''}" aria-pressed="${(x === 'f') === female}" data-act="gender" data-v="${scope}:${x}">${name}</button>`).join('')}</div>`;
const dateFieldY = (bind: string, label: string, iso: string, fmt = '', honor: boolean | 'sale' | 'admin' = false) => `<div class="tf">${fmt ? fmtBar(fmt, honor) : ''}<label class="f ${todayBtn(bind) ? 'hasToday' : ''}"><span>${label}</span><input class="dateinpy" data-bind="${bind}" value="${esc(ymd(iso))}" inputmode="numeric" maxlength="10" placeholder="${L('datePhY')}" autocomplete="off" dir="ltr">${todayBtn(bind)}</label></div>`;
/** A card whose fields can be hidden with the arrow, so only the part being filled stays in view. */
/** Where the official header sits: right, centre or left (talab k, honor h, sale s, other documents x, payslip y). */
const hposChips = (scope: string, k: Record<string, string>) => { const cur = headerAlign(k); return `<div class="span2"><p class="muted"><b>${L('hposT')}</b></p><div class="chips" dir="ltr" role="group">${(['left', 'center', 'right'] as const).map(x => `<button type="button" class="chip ${cur === x ? 'on' : ''}" aria-pressed="${cur === x}" data-act="hpos" data-v="${scope}:${x}">${L('hpos_' + x)}</button>`).join('')}</div></div>`; };
/** Empty lines after the official header, 0–10 (talab k, honor h, sale s, other documents x). */
const hlinesSlider = (scope: string, k: Record<string, string>) => { const n = headerLines(k); return `<label class="f"><span>${L('hlinesT')}: <output>${n}</output></span><input type="range" min="0" max="10" step="1" data-bind="${scope}.hlines" value="${n}"></label>`; };
const fold = (id: string, title: string, body: string) => {
  const shut = folded.has(id);
  const clear = CLEARABLE.has(id) ? icon('clearfold', '🧹', U('تفريغ حقول هذا القسم', 'Vider les champs de cette section', 'Clear this section’s fields'), id) : '';
  return card(`<button type="button" class="title" data-act="fold" data-v="${id}" aria-expanded="${!shut}">${title}</button>`, clear + icon('fold', shut ? '▾' : '▴', L('foldToggle'), id), body, `data-fold="${id}"${shut ? ' data-shut' : ''}`);
};
const foldBar = () => `<div class="foldbar"><small class="muted">${L('foldHint')}</small><span><button type="button" class="outline" data-act="foldall" data-v="1">▴ ${L('foldAll')}</button><button type="button" class="outline" data-act="foldall" data-v="0">▾ ${L('openAll')}</button></span></div>`;
/** «معلومات خاصة بالنموذج»: حقول يعرّفها المستخدم لكل نموذج (تُحفظ مع النموذج) وتُملأ قيمها في الوثيقة. */
function mfCard(cv: CV, dl: 'ar' | 'fr' | 'en') {
  const k = cv.talab, meta = typeOf(k.type), fs = fieldsOf(meta.id, meta.name);
  const kindName: Record<string, string> = { text: U('نص قصير', 'Texte court', 'Short text'), date: U('تاريخ', 'Date', 'Date'), list: U('قائمة (سطر لكل عنصر)', 'Liste (une ligne par élément)', 'List (one per line)'), table: U('جدول بأعمدة', 'Tableau à colonnes', 'Table with columns') };
  const placeName: Record<string, string> = { block: U('ضمن بيانات صاحب الطلب', 'Avec les données du demandeur', 'With the applicant’s details'), ref: U('تحت سطر المرجع', 'Sous la ligne Référence', 'Under the reference line'), intro: U('بعد جملة «يشرفني أن...» وقبل بقية النص', 'Après la phrase d’ouverture, avant le reste du texte', 'After the opening sentence, before the rest of the text'), body: U('آخر النص قبل عبارة الختام', 'Fin du texte, avant la formule de politesse', 'End of the text, before the closing line'), section: U('كتلة مستقلة بعد النص', 'Bloc à part après le texte', 'Separate block after the text') };
  const value = (f: MField) => {
    const tb = `<p class="muted"><small>${U('تنسيق العنوان', 'Format du titre', 'Title format')}</small></p>${fmtBar(tkey(f.id, dl))}<p class="muted"><small>${U('تنسيق القيمة', 'Format de la valeur', 'Value format')}</small></p>`;
    const lab = esc(titleOf(f, ui) || U('حقل بلا عنوان', 'Champ sans titre', 'Untitled field')), key = `k.${mkey(f.id)}`, fk = mkey(f.id);
    if (f.kind === 'date') return `<div class="span2">${tb}</div>${docDate(dl, key, lab, k[mkey(f.id)] ?? '', fk)}`;
    if (f.kind === 'list') return `<div class="tf span2">${tb}${fmtBar(fk)}<label class="f"><span>${lab}</span><textarea data-bind="${key}" rows="4" dir="auto" spellcheck="true"${''}>${esc(k[mkey(f.id)] ?? '')}</textarea></label></div>`;
    if (f.kind === 'table') {
      const head = colsOf(f, ui), rows = rowsOf(k, f), n = Math.max(rows.length, 1);
      const line = (r: number) => `<div class="mfrow" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;align-items:center">${head.map((h, c) => `<input style="flex:1 1 120px;min-width:0" data-bind="m.${f.id}.${r}.${c}" value="${esc(rows[r]?.[c] ?? '')}" placeholder="${esc(h)}" aria-label="${esc(h)}" autocomplete="off" dir="auto">`).join('')}${icon('mfrowdel', '✕', U('حذف السطر', 'Supprimer la ligne', 'Delete row'), `${f.id}:${r}`)}</div>`;
      return `<div class="tf span2"><p class="muted"><b>${lab}</b></p>${tb}${fmtBar(fk)}${Array.from({ length: n }, (_, r) => line(r)).join('')}<button type="button" class="chip" data-act="mfrowadd" data-v="${f.id}">➕ ${U('إضافة سطر', 'Ajouter une ligne', 'Add a row')}</button></div>`;
    }
    return `<div class="tf span2">${tb}${fmtBar(fk)}${input(key, lab, k[mkey(f.id)] ?? '', '', '')}</div>`;
  };
  const editor = (f: MField, n: number) => `<div class="xfield">${input(`md.${f.id}.ar`, U('العنوان بالعربية', 'Titre en arabe', 'Title in Arabic'), f.ar)}${fmtBar(tkey(f.id, 'ar'))}${input(`md.${f.id}.fr`, U('العنوان بالفرنسية (اختياري)', 'Titre en français (facultatif)', 'Title in French (optional)'), f.fr, '', 'dir="ltr"')}${fmtBar(tkey(f.id, 'fr'))}${input(`md.${f.id}.en`, U('العنوان بالإنجليزية (اختياري)', 'Titre en anglais (facultatif)', 'Title in English (optional)'), f.en, '', 'dir="ltr"')}${fmtBar(tkey(f.id, 'en'))}`
    + `<label class="f"><span>${U('النوع', 'Type', 'Type')}</span><select data-bind="md.${f.id}.kind">${options((['text', 'date', 'list', 'table'] as const).map(x => [x, kindName[x]] as [string, string]), f.kind)}</select></label>`
    + `<p class="muted"><b>${U('أماكن الطباعة (يمكن اختيار أكثر من مكان)', 'Emplacements d’impression (plusieurs possibles)', 'Where it prints (several allowed)')}</b></p><div class="showrows">${placesFor(f.kind).map(x => `<label class="check"><input type="checkbox" data-bind="mp.${f.id}.${x}" ${f.places.includes(x) ? 'checked' : ''}> ${placeName[x]}</label>`).join('')}</div>${f.places.includes('block') ? `<p class="muted">${U('يظهر هذا الحقل في قائمة «بيانات صاحب الطلب» (بطاقة البيانات) حيث ترتّبه وتُظهره أو تُخفيه، مع عنوانه.', 'Ce champ figure dans la liste des données du demandeur (carte « Données »), où vous l’ordonnez, l’affichez ou le masquez, avec son titre.', 'This field is listed with the applicant’s details (the Data card), where you order, show or hide it and its title.')}</p>` : ''}`
    + (f.kind === 'table' ? `<p class="muted">${U('أسماء الأعمدة تفصل بينها شرطة عمودية |', 'Noms des colonnes séparés par une barre verticale |', 'Column names separated by a vertical bar |')}</p>${input(`md.${f.id}.cols`, U('الأعمدة بالعربية', 'Colonnes en arabe', 'Columns in Arabic'), f.cols, '', 'placeholder="النوع|الرقم|التاريخ"')}${input(`md.${f.id}.colsFr`, U('الأعمدة بالفرنسية (اختياري)', 'Colonnes en français (facultatif)', 'Columns in French (optional)'), f.colsFr, '', 'dir="ltr"')}${input(`md.${f.id}.colsEn`, U('الأعمدة بالإنجليزية (اختياري)', 'Colonnes en anglais (facultatif)', 'Columns in English (optional)'), f.colsEn, '', 'dir="ltr"')}` : '')
    + `<p class="row">${icon('mfup', '▲', U('أعلى', 'Haut', 'Up'), f.id)}${icon('mfdn', '▼', U('أسفل', 'Bas', 'Down'), f.id)}<button type="button" class="chip" data-act="mfdel" data-v="${f.id}">🗑 ${U('حذف الحقل', 'Supprimer le champ', 'Delete field')}</button></p></div>`;
  const body = (fs.length ? `<div class="grid2">${fs.map(value).join('')}</div>` : `<p class="muted">${U('لا توجد معلومات خاصة بهذا النموذج بعد. أضف ما يحتاجه (رقم، قائمة، جدول...).', 'Aucune information propre à ce modèle. Ajoutez ce qu’il faut (numéro, liste, tableau…).', 'No information is defined for this model yet. Add what it needs (a number, a list, a table…).')}</p>`)
    + `<p class="row"><button type="button" class="chip${mfEdit ? ' on' : ''}" data-act="mfedit" aria-pressed="${mfEdit}">✎ ${mfEdit ? U('إنهاء تعديل الحقول', 'Terminer la modification', 'Done editing fields') : U('تعديل حقول هذا النموذج', 'Modifier les champs de ce modèle', 'Edit this model’s fields')}</button></p>`
    + (mfEdit ? `<p class="muted">${U('هذه الحقول تُحفظ لهذا النموذج وتظهر كلما اخترته؛ أما قيمها فتُحفظ في هذه الوثيقة.', 'Ces champs sont enregistrés pour ce modèle ; leurs valeurs le sont dans ce document.', 'These fields are saved for this model; their values are saved in this document.')}</p>${fs.map(editor).join('')}<p class="row"><button type="button" class="chip" data-act="mfadd">➕ ${U('إضافة حقل', 'Ajouter un champ', 'Add a field')}</button>${isCustomized(meta.id) ? `<button type="button" class="chip" data-act="mfreset">↺ ${U('استرجاع الحقول الافتراضية', 'Rétablir les champs par défaut', 'Restore default fields')}</button>` : ''}</p>` : '');
  return fold('mf', U('معلومات خاصة بالنموذج', 'Informations propres au modèle', 'Model-specific information'), body);
}
function talabForm() {
  const cv = doc!.cv, k = cv.talab, v = talabValues(cv), meta = typeOf(v.type), dl = docLang(k), dir = dl === 'ar' ? 'rtl' : 'ltr';
  const has = (x: string) => meta.fields.includes(x);
  setBlockFields(blockIds(meta.id, meta.name));
  const mfName = (id: string) => { const f = fieldsOf(meta.id, meta.name).find(x => mkey(x.id) === id); return esc((f && titleOf(f, ui)) || U('حقل بلا عنوان', 'Champ sans titre', 'Untitled field')); };
  const lbl = (key: string) => typeLabels(meta, ui)?.[key] ?? L('k_' + key);
  const ph = (key: string) => (v[key] && !k[key] ? `placeholder="${esc(v[key])}"` : '');
  /** One text field; `fmt` adds its format bar (only for fields that print on their own). */
  const tf = (key: string, label = lbl(key), fmt = true) => `<div class="tf">${fmt ? fmtBar(key) : ''}${input(`k.${key}`, label, k[key] ?? '', `k.${key}`, ph(key))}</div>`;
  const ta = (key: string, label: string, value: string, rows: number, extra = '', hint = '') => `<div class="tf span2">${fmtBar(key)}${hint ? `<small class="muted">${hint}</small>` : ''}<label class="f"><span>${label}</span><textarea id="talab_${key}" data-bind="k.${key}" data-sg="k.${key}" rows="${rows}" spellcheck="true" lang="${fieldLang('k.x')}" dir="${dir}" ${extra}>${esc(value)}</textarea></label></div>`;
  const slider = (key: string, label: string, min: number, max: number, step: number, def: number) => `<label class="f"><span>${label}: <output>${k[key] || def}</output></span><input type="range" min="${min}" max="${max}" step="${step}" data-bind="k.${key}" value="${k[key] || def}"></label>`;
  const certs = parseCerts(k.certs);
  const edu = cv.sections.filter(x => x.type === 'education').flatMap(x => x.items).filter(i => i.title.trim());
  const certCard = has('certs') ? fold('certs', L('certs'), `<p class="muted">${L('certHint')}</p>${certs.map((c, n) => `<div class="cert" data-cert="${n}"><div class="certhead"><label class="check"><input type="checkbox" data-bind="c.on" ${c.on ? 'checked' : ''}> ${L('certN')} ${n + 1} — ${L('certUse')}</label><span class="tools">${icon('movecert', '↑', L('up'), '-1')}${icon('movecert', '↓', L('down'), '1')}${icon('delcert', '✕', L('delete'))}</span></div><div class="grid2"><div class="tf">${fmtBar('cert_d')}${input('c.d', L('k_diploma'), c.d, 'k.diploma')}</div><div class="tf">${fmtBar('cert_s')}${input('c.s', L('k_specialty'), c.s, 'k.specialty')}</div><div class="tf">${fmtBar('cert_i')}${input('c.i', L('k_issuer'), c.i, 'k.issuer')}</div><div class="tf">${fmtBar('cert_y')}${input('c.y', L('k_year'), c.y, 'k.year', 'inputmode="numeric"')}</div></div></div>`).join('') || `<p class="muted">${L('certNone')}</p>`}<div class="row"><button class="outline" data-act="addcert">＋ ${L('certAdd')}</button></div>${edu.length ? `<div class="chips"><small class="muted">${L('certFromCv')}</small>${edu.map((i, n) => `<button type="button" class="chip" data-act="importcert" data-v="${n}">${esc(i.title)}</button>`).join('')}</div>` : ''}`) : '';
  const extras = ['org', 'position', 'reference', 'target', 'acct', 'eff', 'eff2', 'reason', 'experience'].filter(has)
    .map(key => key === 'eff' || key === 'eff2' ? docDate(dl, `k.${key}`, lbl(key), k[key] ?? '') : tf(key, lbl(key), key === 'reference' || (key === 'org' && !meta.merge))).join('');
  const allDef = `<div class="card alldef"><p class="row"><button type="button" class="primary" data-act="designdef" data-v="talab">${L('allDefT')}</button><button type="button" class="outline" data-act="designdefclear" data-v="talab">${L('allDefClearT')}</button></p><p class="muted">${L('allDefHint')}${hasAuto('talab') ? ` <b>${L('allDefOn')}</b>` : ''}</p></div>`;
  const labNames: Record<(typeof LABEL_KEYS)[number], string> = { name: L('k_name'), born: `${L('birthDate')} / ${L('birthPlace')}`, address: L('address'), phone: L('phone'), email: L('email'), subject: L('k_subject').replace(/\s*\(.*$/, ''), reference: L('k_reference').replace(/\s*\(.*$/, ''), attach: L('k_attach').replace(/\s*\(.*$/, '') };
  const labelFmt = `<p class="muted"><b>${L('labelFmtT')}</b></p><p class="muted">${L('labelFmtHint')}</p><div class="grid2">${LABEL_KEYS.map(x => `<div class="fmtrow"><span>${labNames[x]}</span>${fmtBar('l_' + x)}</div>`).join('')}</div>`;
  return allDef + foldBar() + fold('type', L('talabType'), `<div class="chips"><button type="button" class="chip" data-act="tadd">➕ ${U('نموذج جديد', 'Nouveau modèle', 'New model')}</button>${v.type.startsWith('u:') ? `<button type="button" class="chip" data-act="tedit">✎ ${U('تعديل النموذج المختار', 'Modifier le modèle choisi', 'Edit selected model')}</button>` : ''}<button type="button" class="chip" data-act="tdel">🗑 ${U('حذف النموذج المختار', 'Supprimer le modèle choisi', 'Delete selected model')}</button>${hidden().size ? `<button type="button" class="chip" data-act="trestore">↺ ${U('استرجاع المحذوفة', 'Restaurer', 'Restore deleted')} (${hidden().size})</button>` : ''}</div><p class="muted"><b>${L('docLang')}</b></p>${langChips('k', dl)}${genderChips('k', v.female)}${(() => {
    const groups = GROUPS.map(([title], g) => ({ g, name: dl === 'fr' ? GROUPS_FR[g][0] : title, list: TYPES.filter(x => (x.group ?? OLD_GROUP[x.id] ?? GROUPS.length - 1) === g && (dl !== 'en' || x.group === undefined) && !hidden().has(x.id)) })).filter(o => o.list.length || dl !== 'en');
    const act = groups.find(o => o.g === tgActive) ?? groups.find(o => o.list.some(x => x.id === v.type)) ?? groups[0];
    return `<div class="tgbar" role="tablist" aria-label="${L('talabType')}">${groups.map(o => `<button type="button" role="tab" class="chip tgbtn${o === act ? ' on' : ''}" aria-selected="${o === act}" data-act="tgopen" data-v="${o.g}">${o.name} (${o.list.length})</button>`).join('')}</div>`
      + groups.map(o => `<div class="chips tgpanel" data-g="${o.g}" ${o === act ? '' : 'hidden'} dir="${ui === 'ar' ? 'rtl' : 'ltr'}">${o.list.map(x => `<button class="chip ${v.type === x.id ? 'on' : ''}" data-act="talabtype" data-v="${x.id}">${typeName(x, ui)}</button>`).join('')}${dl === 'en' ? '' : `<button type="button" class="chip" data-act="tadd" data-v="${o.g}">➕ ${U('نموذج جديد هنا', 'Nouveau modèle ici', 'New model here')}</button>`}</div>`).join('');
  })()}<p class="muted">${L('talabNote')}</p><p class="muted">${L('fmtHint')}</p>`)
    + fold('data', L('talabData'), `<div class="grid2">${tf('name', L('k_name'))}${docDate(dl, 'k.birthDate', L('birthDate'), k.birthDate || (k.nf_birthDate ? '' : cv.personal.birthDate) || '', 'birthDate')}${tf('birthPlace', L('birthPlace'))}${tf('address', L('address'))}${tf('phone', L('phone'))}${tf('email', L('email'))}${tf('city', L('k_city'))}${docDate(dl, 'k.date', L('date'), k.date ?? '', 'date')}</div>`
      + lineOrder(k).filter(isExtra).map(id => `<div class="xfield">${input(`k.xt_${id}`, U('عنوان الحقل', 'Titre du champ', 'Field title'), k['xt_' + id] ?? '', `k.xt_${id}`, '')}<div class="tf">${fmtBar('xv_' + id)}${input(`k.xv_${id}`, k['xt_' + id] || U('نص الحقل', 'Texte du champ', 'Field text'), k['xv_' + id] ?? '', `k.xv_${id}`, '')}</div><button type="button" class="chip" data-act="lfdel" data-v="${id}">🗑 ${U('حذف الحقل', 'Supprimer le champ', 'Delete field')}</button></div>`).join('')
      + `<p><button type="button" class="chip" data-act="lfadd">➕ ${U('إضافة حقل جديد', 'Ajouter un champ', 'Add a field')}</button></p>`
      + `<p class="muted"><b>${L('showHideHead')}</b></p><div class="showrows">${lineOrder(k).map(id => [id, isExtra(id) ? esc(k['xt_' + id] || U('حقل جديد', 'Nouveau champ', 'New field')) : isMf(id) ? mfName(id) : ({ name: L('k_name'), born: `${L('birthDate')} / ${L('birthPlace')}`, address: L('address'), phone: L('phone'), email: L('email') } as Record<string, string>)[id]]).map(([key, name]) => `<div class="showrow"><span><button type="button" class="chip" data-act="lfup" data-v="${key}" aria-label="up">▲</button> <button type="button" class="chip" data-act="lfdn" data-v="${key}" aria-label="down">▼</button> ${name}</span><label class="check"><input type="checkbox" data-bind="k.hide_${key}" ${k['hide_' + key] === '1' ? '' : 'checked'}> ${L('showField')}</label><label class="check"><input type="checkbox" data-bind="k.nolabel_${key}" ${k['nolabel_' + key] === '1' ? '' : 'checked'}> ${L('showLabel')}</label></div>`).join('')}</div>` + labelFmt)
    + fold('job', L('talabJob'), `<p class="muted"><b>${L('rgenderT')}</b></p><div class="chips" role="group" aria-label="${L('rgenderT')}">${(['m', 'f'] as const).map(x => `<button type="button" class="chip ${(x === 'f') === isMadam(cv) ? 'on' : ''}" aria-pressed="${(x === 'f') === isMadam(cv)}" data-act="rgender" data-v="${x}">${x === 'f' ? L('s_female') : L('s_male')}</button>`).join('')}</div><p class="muted">${L('rgenderHint')}</p><div class="grid2">${ta('recipient', L('k_recipient'), k.recipient ?? '', 3, `placeholder="${esc(talabRecipient(cv))}"`, L('k_recipientHint'))}${extras}${has('military') && !v.female ? `<label class="f"><span>${L('k_military')}</span><select data-bind="k.military">${options(militaryOptions(ui), k.military ?? '')}</select></label>` : ''}</div>`)
    + mfCard(cv, dl)
    + certCard
    + fold('identity', L('idT'), `<label class="check"><input type="checkbox" data-bind="k.idon" ${identityOn(k) ? 'checked' : ''}> ${L('idOn')}</label><p class="muted">${L('idHint')}</p><div class="fmtrow"><span>${L('idName')}</span>${fmtBar('idName')}</div><div class="chips">${ID_TYPES[dl].map((x, n) => `<button type="button" class="chip ${(k.idType || ID_TYPES[dl][0]) === x ? 'on' : ''}" data-act="idtype" data-v="${n}">${esc(x)}</button>`).join('')}</div><div class="grid2"><div class="tf">${fmtBar('idType')}${input('k.idType', L('s_DocType'), k.idType ?? '', 'k.idType', `placeholder="${esc(ID_TYPES[dl][0])}"`)}</div><div class="tf">${fmtBar('idNo')}${input('k.idNo', L('s_DocNo'), k.idNo ?? '', 'k.idNo', 'dir="ltr"')}</div>${docDate(dl, 'k.idDate', L('h_idDate'), k.idDate ?? '', 'idDate')}<div class="tf">${fmtBar('idPlace')}${input('k.idPlace', L('s_DocPlace'), k.idPlace ?? '', 'k.idPlace')}</div></div><label class="check"><input type="checkbox" data-bind="k.idBirth" ${k.idBirth === '1' ? 'checked' : ''}> ${L('idBirth')}</label><label class="check"><input type="checkbox" data-bind="k.idAddr" ${k.idAddr === '1' ? 'checked' : ''}> ${L('idAddr')}</label><div class="fmtrow"><span>${L('idWhole')}</span>${fmtBar('idp')}</div>`)
    + fold('body', L('k_body'), `<p class="muted"><b>${U('صياغة النص', 'Ton du texte', 'Wording')}</b> — ${U('تغيير الصياغة يعيد كتابة النص تلقائيا', 'changer le ton réécrit le texte', 'changing it rewrites the text')}</p><div class="chips">${MODELS.map(m => `<button type="button" class="chip ${modelOf(k) === m.id ? 'on' : ''}" aria-pressed="${modelOf(k) === m.id}" data-act="tmodel" data-v="${m.id}">${esc(m[ui === 'ar' ? 'ar' : ui === 'fr' ? 'fr' : 'en'])}</button>`).join('')}</div><div class="chips"><button type="button" class="chip" data-act="wadd">➕ ${U('صياغة من عندي', 'Ma propre formulation', 'My own wording')}</button><button type="button" class="chip" data-act="wsave">💾 ${U('حفظ النص الحالي كصياغة', 'Enregistrer ce texte comme formulation', 'Save this text as a wording')}</button>${modelOf(k).startsWith('w') ? `<button type="button" class="chip" data-act="wedit">✎ ${U('تعديل الصياغة المختارة', 'Modifier la formulation choisie', 'Edit chosen wording')}</button><button type="button" class="chip" data-act="wdel">🗑 ${U('حذف الصياغة المختارة', 'Supprimer la formulation choisie', 'Delete chosen wording')}</button>` : ''}</div><div class="tf">${fmtBar('subject')}${input('k.subject', L('k_subject'), k.subject ?? '', 'k.subject', `placeholder="${esc(talabSubject(cv))}"`)}</div>${ta('attach', L('k_attach'), k.attach ?? '', 4)}${ta('body', L('k_body'), k.body || talabBody(cv), 11)}<button class="outline" data-act="talabregen">↻ ${L('k_regen')}</button><label class="check"><input type="checkbox" data-bind="k.header" ${k.header === '1' ? 'checked' : ''}> ${L('k_header')}</label><label class="check"><input type="checkbox" data-bind="k.hgap" ${k.hgap === '0' ? '' : 'checked'}> ${L('hgapT')}</label>${hlinesSlider('k', k)}${hposChips('k', k)}`)
    + fold('design', L('tabDesign'), `<p class="muted"><b>${L('talabDesignT')}</b></p><div class="adtiles" role="group">${TALAB_DESIGN_IDS.map(x => `<button type="button" class="adtile ${x === talabDesign(k) ? 'on' : ''}" aria-pressed="${x === talabDesign(k)}" data-act="tdesign" data-v="${x}">${talabDesignMini(x)}<span>${TALAB_DESIGNS[x][ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2]}</span></button>`).join('')}</div><div class="grid2">${slider('size', L('size'), 12, 20, 0.5, 15)}${slider('line', L('line'), 1.2, 2.4, 0.1, 1.8)}${slider('margin', L('margin'), 8, 30, 1, 18)}<label class="f"><span>${L('font')}</span><select data-bind="k.font">${options(FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string]), k.font || (dl === 'ar' ? 'naskh' : 'times'))}</select></label><div class="span2"><p class="muted"><b>${L('toposT')}</b></p><div class="chips" dir="ltr" role="group">${(['left', 'center', 'right'] as const).map(x => { const cur = k.topos === 'left' || k.topos === 'right' ? k.topos : 'center'; return `<button type="button" class="chip ${cur === x ? 'on' : ''}" aria-pressed="${cur === x}" data-act="topos" data-v="${x}">${L('hpos_' + x)}</button>`; }).join('')}</div></div><label class="check"><input type="checkbox" data-bind="k.tobf" ${k.tobf === '1' ? 'checked' : ''}> ${L('tobfT')}</label><label class="check"><input type="checkbox" data-bind="k.toaf" ${k.toaf === '1' ? 'checked' : ''}> ${L('toafT')}</label><label class="check"><input type="checkbox" data-bind="k.sbbf" ${k.sbbf === '1' ? 'checked' : ''}> ${L('sbbfT')}</label><label class="check"><input type="checkbox" data-bind="k.sbaf" ${k.sbaf === '1' ? 'checked' : ''}> ${L('sbafT')}</label><div class="fmtrow"><span>${L('k_state')}</span>${fmtBar('state')}</div><div class="fmtrow"><span>${L('k_sign')}</span>${fmtBar('sign')}</div></div>` + autoBar('talab'));
}
/** "تصريح شرفي": fields copied from the written request and adapted to the honour-declaration model. */
function honorForm() {
  const cv = doc!.cv, k = cv.honor, v = honorValues(cv), dl = docLang(k), dir = dl === 'ar' ? 'rtl' : 'ltr';
  const ph = (key: string) => (v[key] && !k[key] ? `placeholder="${esc(v[key])}"` : '');
  const hf = (key: string, label: string, extra = '') => `<div class="tf">${fmtBar(key, true)}${input(`h.${key}`, label, k[key] ?? '', `h.${key}`, `${ph(key)} ${extra}`)}</div>`;
  const hd = (key: string, label: string, iso: string) => docDate(dl, `h.${key}`, label, iso, key, true);
  const slider = (key: string, label: string, min: number, max: number, step: number, def: number) => `<label class="f"><span>${label}: <output>${k[key] || def}</output></span><input type="range" min="${min}" max="${max}" step="${step}" data-bind="h.${key}" value="${k[key] || def}"></label>`;
  const part: Record<(typeof HONOR_PARTS)[number], string> = { state: L('k_state'), title: L('p_title'), lead: L('p_lead'), intro: L('p_intro'), decl: L('p_decl'), closing: L('h_closing'), sign: L('k_sign') };
  const dots = [1, 2, 3, 4, 5, 6, 7, 8].map(n => [String(n), String(n)] as [string, string]);
  return foldBar()
    + fold('hid', L('honorId'), `<p class="muted"><b>${L('docLang')}</b></p>${langChips('h', dl)}${genderChips('h', v.female)}<p class="muted">${L('honorNote')}</p><div class="grid2">${hf('name', L('k_name'))}${hd('birthDate', L('birthDate'), v.birthDate)}${hf('birthPlace', L('birthPlace'))}${hf('idNo', L('h_idNo'), 'inputmode="numeric"')}${hd('idDate', L('h_idDate'), k.idDate ?? '')}${hf('idPlace', L('h_idPlace'))}</div>`)
    + fold('hbody', L('honorText'), `<div class="grid2"><div class="tf span2">${fmtBar('body', true)}<label class="f"><span>${L('h_body')}</span><textarea id="honor_body" data-bind="h.body" data-sg="h.body" rows="6" spellcheck="true" lang="${fieldLang('h.x')}" dir="${dir}">${esc(k.body ?? '')}</textarea></label></div>`
      + `<label class="f"><span>${L('h_lines')}</span><select data-bind="h.dots">${options(dots, k.dots || String(HONOR_DEFAULTS.dots))}</select></label>${hf('closing', L('h_closing'), `placeholder="${esc(honorClosings(dl)[0])}"`)}</div>`)
    + fold('hplace', L('honorPlace'), `<div class="grid2">${hf('city', L('k_city'))}${hd('date', L('date'), k.date ?? '')}</div>`)
    + fold('hdesign', L('tabDesign'), `<div class="grid2"><label class="check"><input type="checkbox" data-bind="h.header" ${honorHeaderOn(cv) ? 'checked' : ''}> ${L('h_header')}</label><label class="check"><input type="checkbox" data-bind="h.hgap" ${cv.honor.hgap === '0' ? '' : 'checked'}> ${L('hgapT')}</label>${hlinesSlider('h', cv.honor)}${hposChips('h', cv.honor)}<label class="check"><input type="checkbox" data-bind="h.border" ${honorBorderOn(cv) ? 'checked' : ''}> ${L('h_border')}</label>`
      + `${slider('size', L('size'), 14, 28, 0.5, HONOR_DEFAULTS.size)}${slider('line', L('line'), 1.4, 3, 0.1, HONOR_DEFAULTS.line)}${slider('margin', L('margin'), 10, 35, 1, HONOR_DEFAULTS.margin)}`
      + `<label class="f"><span>${L('font')}</span><select data-bind="h.font">${options(FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string]), k.font || 'times')}</select></label>`
      + `${HONOR_PARTS.map(p => `<div class="fmtrow"><span>${part[p]}</span>${fmtBar(p, true)}</div>`).join('')}</div>` + autoBar('honor'));
}

/** "تصريح بالبيع": seller, goods, buyer — following the attached model. */
function saleForm() {
  const cv = doc!.cv, k = cv.sale, v = saleValues(cv), dl = docLang(k), W = SALE_WORDS[dl];
  /** A field with its own bold / underline / size buttons above it. */
  const bar = (fmt: string, html: string) => `<div class="tf">${fmtBar(fmt, 'sale')}${html}</div>`;
  const f = (key: string, label = L('s_' + key), sg = `s.${key.replace(/^[ab](?=[A-Z])/, '')}`, extra = '') => bar(key, input(`s.${key}`, label, k[key] ?? '', sg, extra));
  const hint = (key: string) => (v[key] && !k[key] ? `placeholder="${esc(v[key])}"` : '');
  const preset = (key: string, label: string, value: string, fmt = key) => bar(fmt, input(`s.${key}`, label, k[key] ?? value, `s.${key}`));
  const date = (key: string, label: string, iso: string, fmt = key) => docDate(dl, `s.${key}`, label, iso, fmt, 'sale');
  const party = (p: 'a' | 'b') => `<div class="grid2">${f(p + 'Name', L('k_name'), 's.Name', hint(p + 'Name'))}<label class="f"><span>${L('s_gender')}</span><select data-bind="s.${p}Gender">${options([['m', L('s_male')], ['f', L('s_female')]], (v as any)[p + 'Female'] ? 'f' : 'm')}</select></label>`
    + `${f(p + 'Father', L('s_Father'))}${f(p + 'Mother', L('s_Mother'))}${date(p + 'BirthDate', L('birthDate'), p === 'a' ? v.aBirthDate : k[p + 'BirthDate'] ?? '')}${f(p + 'BirthPlace', L('birthPlace'), 's.BirthPlace', hint(p + 'BirthPlace'))}`
    + `${bar(p + 'DocType', input(`s.${p}DocType`, L('s_DocType'), k[p + 'DocType'] ?? W.docType, 's.DocType'))}${f(p + 'DocNo', L('s_DocNo'))}${date(p + 'DocDate', L('h_idDate'), k[p + 'DocDate'] ?? '')}${f(p + 'DocPlace', L('s_DocPlace'))}${f(p + 'Address', L('address'), 's.Address', hint(p + 'Address'))}</div>`;
  const slider = (key: string, label: string, min: number, max: number, step: number, def: number) => `<label class="f"><span>${label}: <output>${k[key] || def}</output></span><input type="range" min="${min}" max="${max}" step="${step}" data-bind="s.${key}" value="${k[key] || def}"></label>`;
  const toggle = (key: string) => `<label class="check"><input type="checkbox" data-bind="s.${key}" ${k[key] === '0' ? '' : 'checked'}> ${L(key === 'hgap' ? 'hgapT' : 's_' + key)}</label>`;
  return foldBar()
    + fold('shead', L('saleHead'), `<p class="muted"><b>${L('docLang')}</b></p>${langChips('s', dl)}<p class="muted">${L('saleNote')}</p><div class="grid2">${preset('wilaya', L('s_wilaya'), v.wilaya)}${preset('daira', L('s_daira'), v.daira)}${preset('commune', L('s_commune'), v.commune)}${preset('number', L('s_number'), v.number)}</div>`
      + `<p class="muted"><b>${L('showHideHead')}</b></p><div class="showrows">${(['wilaya', 'daira', 'commune', 'number'] as const).map(key => `<div class="showrow"><span>${L('s_' + key)}</span><label class="check"><input type="checkbox" data-bind="s.hide_${key}" ${k['hide_' + key] === '1' ? '' : 'checked'}> ${L('showField')}</label><label class="check"><input type="checkbox" data-bind="s.nolabel_${key}" ${k['nolabel_' + key] === '1' ? '' : 'checked'}> ${L('showLabel')}</label></div>`).join('')}</div>`)
    + fold('sseller', L('saleSeller'), party('a'))
    + fold('sgoods', L('saleGoods'), `${preset('declare', L('s_declare'), W.declare, 'decl')}<div class="grid2">${(['make', 'category', 'chassis', 'engine', 'power', 'extra'] as const).map((key, n) => f(key, W.specs[n])).join('')}</div>${preset('certify', L('s_certify'), W.certify)}`)
    + fold('sbuyer', L('saleBuyer'), party('b'))
    + fold('splace', L('honorPlace'), `<div class="grid2">${bar('cityF', input('s.city', L('k_city'), k.city ?? '', 's.city'))}${date('date', L('date'), k.date ?? '', 'dateF')}</div>`)
    + fold('sdesign', L('tabDesign'), `<div class="grid2">${toggle('header')}${toggle('hgap')}${hlinesSlider('s', k)}${hposChips('s', k)}${toggle('admin')}${toggle('legal')}${slider('size', L('size'), 14, 22, 0.5, SALE_DEFAULTS.size)}${slider('line', L('line'), 1.2, 2.2, 0.1, SALE_DEFAULTS.line)}${slider('margin', L('margin'), 10, 30, 1, SALE_DEFAULTS.margin)}`
      + `<label class="f"><span>${L('font')}</span><select data-bind="s.font">${options(FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string]), k.font || (dl === 'ar' ? 'arial' : 'times'))}</select></label></div>`
      + `<p class="muted">${L('fmtHint')}</p><p class="muted"><b>${L('sfmtWhole')}</b></p>${SALE_PARTS.map(x => `<div class="fmtrow"><span>${L('sp_' + x)}</span>${fmtBar(x, 'sale')}</div>`).join('')}` + autoBar('sale'));
}

/** Tiny drawing of a written-request design, for the picker. */
function talabDesignMini(id: string): string {
  const g = '#9aa3b2', k = '#222', t = (y: number, x1 = 8, x2 = 40) => `<path d="M${x1} ${y}h${x2 - x1}" stroke="${g}" stroke-width="1.4"/>`;
  const info = `<path d="M26 8h14M26 11h12M26 14h13" stroke="${g}" stroke-width="1.2"/><path d="M8 8h8" stroke="${g}" stroke-width="1.2"/>`;
  const body = t(32) + t(36) + t(40, 8, 32);
  const d: Record<string, string> = {
    classic: `${info}<path d="M17 21h14" stroke="${k}" stroke-width="1.6"/><path d="M8 26h18" stroke="${k}" stroke-width="1.2"/>${body}`,
    frame: `<rect x="2.5" y="2.5" width="43" height="43" fill="none" stroke="${k}" stroke-width="1"/>${info}<path d="M17 21h14" stroke="${k}" stroke-width="1.6"/><path d="M8 26h18" stroke="${k}" stroke-width="1.2"/>${body}`,
  };
  return `<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><rect width="48" height="48" fill="#fff" rx="2"/>${d[id] ?? ''}</svg>`;
}

/** Tiny drawing of an "other documents" design, for the picker. */
function adminDesignMini(id: string, accent: string): string {
  const d = ADMIN_DESIGNS[id as keyof typeof ADMIN_DESIGNS], c = d.accent ? accent : '#222', lines = '<path d="M6 30h36M6 35h36M6 40h26" stroke="#9aa3b2" stroke-width="1.6"/>';
  const title: Record<string, string> = {
    classic: `<rect x="12" y="11" width="24" height="9" fill="none" stroke="${c}" stroke-width="1.3"/>`,
    rule: `<path d="M8 11h32M8 20h32" stroke="${c}" stroke-width="1.2"/><path d="M8 20.6h32" stroke="${c}" stroke-width="2"/><path d="M18 15.5h12" stroke="${c}" stroke-width="1.6"/>`,
    ornament: `<path d="M18 13h12" stroke="${c}" stroke-width="1.8"/><path d="M8 20h14M26 20h14" stroke="${c}" stroke-width="1"/><path d="M24 18l2 2-2 2-2-2z" fill="${c}"/>`,
    plain: `<path d="M17 15.5h14" stroke="#222" stroke-width="2"/>`,
    frame: `<rect x="2.5" y="2.5" width="43" height="43" fill="none" stroke="${c}" stroke-width="1"/><rect x="12" y="11" width="24" height="9" fill="none" stroke="${c}" stroke-width="1.1"/>`,
    frame2: `<rect x="2" y="2" width="44" height="44" fill="none" stroke="${c}" stroke-width="1"/><rect x="4" y="4" width="40" height="40" fill="none" stroke="${c}" stroke-width="1"/><rect x="12" y="11" width="24" height="9" fill="none" stroke="${c}" stroke-width="1.8"/>`,
    letterhead: `<rect x="0" y="0" width="48" height="7" fill="${c}"/><path d="M6 14h20" stroke="${c}" stroke-width="2.4"/><path d="M33 11v7" stroke="${c}" stroke-width="1.4"/><path d="M35 13h8M35 16h6" stroke="#9aa3b2" stroke-width="1.2"/><path d="M6 21h36" stroke="${c}" stroke-width=".8"/>`,
    form: `<rect x="5" y="5" width="38" height="8" fill="${c}"/><rect x="5" y="16" width="38" height="4" fill="${c}" opacity=".25"/><rect x="5" y="16" width="1.6" height="4" fill="${c}"/><rect x="5" y="22" width="38" height="7" fill="none" stroke="${c}" stroke-width=".7" opacity=".6"/>`,
    certificate: `<rect x="2" y="2" width="44" height="44" fill="none" stroke="${c}" stroke-width="2.2"/><rect x="4.6" y="4.6" width="38.8" height="38.8" fill="none" stroke="${c}" stroke-width=".6"/><path d="M15 13h18" stroke="${c}" stroke-width="2.6"/><path d="M17 19h5M26 19h5" stroke="${c}" stroke-width="1"/><circle cx="24" cy="19" r="1.3" fill="${c}"/>`,
    twocol: `<path d="M6 12h26" stroke="${c}" stroke-width="2.4"/><path d="M6 16h36" stroke="${c}" stroke-width="1"/><path d="M16 19v24" stroke="${c}" stroke-width="1"/><path d="M6 22h8M6 32h7" stroke="${c}" stroke-width="1.4"/>`,
    tabbed: `<rect x="16" y="7" width="16" height="7" fill="${c}"/><rect x="5" y="14" width="38" height="30" fill="none" stroke="${c}" stroke-width="1.3"/>`,
    numbered: `<path d="M10 12h28" stroke="${c}" stroke-width="2.2"/><circle cx="9" cy="21" r="3" fill="${c}"/><circle cx="9" cy="33" r="3" fill="${c}"/><path d="M9 24v6" stroke="${c}" stroke-width=".8" opacity=".5"/>`,
    ruled: `<path d="M14 12h20" stroke="#222" stroke-width="2.2"/><path d="M14 15h20M14 16.6h20" stroke="${c}" stroke-width=".8"/><path d="M7 20v24" stroke="#e2a3a3" stroke-width="1"/>`,
    tags: `<rect x="6" y="8" width="3" height="8" fill="${c}"/><path d="M12 12h20" stroke="#222" stroke-width="2.4"/><rect x="6" y="20" width="16" height="5" rx="2.5" fill="${c}"/>`,
    split: `<path d="M6 8v8" stroke="${c}" stroke-width="1.6"/><path d="M8 10h12M8 13h9" stroke="${c}" stroke-width="1"/><rect x="25" y="6" width="18" height="11" fill="${c}"/><path d="M5 20h38" stroke="${c}" stroke-width="1.6"/><path d="M5 22h38" stroke="${c}" stroke-width=".6"/>`,
  };
  const body = id === 'twocol' ? '<path d="M19 22h23M19 26h23M19 32h23M19 36h16" stroke="#9aa3b2" stroke-width="1.6"/>' : id === 'form' ? '<path d="M8 26h32" stroke="#9aa3b2" stroke-width="1.6"/><rect x="5" y="35" width="18" height="9" fill="none" stroke="#9aa3b2" stroke-width=".8"/><rect x="25" y="35" width="18" height="9" fill="none" stroke="#9aa3b2" stroke-width=".8"/>' : id === 'numbered' ? '<path d="M14 21h26M14 25h22M14 33h26M14 37h18" stroke="#9aa3b2" stroke-width="1.4"/>' : id === 'ruled' ? '<path d="M9 26h33M9 31h33M9 36h33M9 41h24" stroke="#9aa3b2" stroke-width="1"/>' : id === 'tabbed' ? '<path d="M9 22h30M9 27h30M9 32h24" stroke="#9aa3b2" stroke-width="1.6"/>' : id === 'tags' ? '<path d="M6 30h36M6 35h30" stroke="#9aa3b2" stroke-width="1.6"/><rect x="6" y="39" width="12" height="5" rx="2.5" fill="#9aa3b2"/>' : lines;
  return `<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><rect width="48" height="48" fill="#fff" rx="2"/>${title[id] ?? ''}${body}</svg>`;
}

/** "وثائق أخرى": seven administrative documents (proxy, undertaking, loss, complaint, work certificate, receipt, lease). */
function adminForm() {
  const cv = doc!.cv, k = cv.admin, v = adminValues(cv), dl = adminLang(k), type = adminType(k), spec = ADMIN[type];
  const u3 = (l: [string, string, string]) => l[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2];
  const hint = (key: string) => (v[key] && !k[key] ? `placeholder="${esc(v[key])}"` : '');
  const f = (key: string, label: string, sg = `x.${key.replace(/^[abcd](?=[A-Z])/, '')}`, extra = '') => `<div class="tf">${fmtBar('f_' + key, 'admin')}${input(`x.${key}`, label, k[key] ?? '', sg, extra)}</div>`;
  const date = (key: string, label: string, iso: string) => docDate(dl, `x.${key}`, label, iso, 'f_' + key, 'admin');
  const party = (p: 'a' | 'b' | 'c' | 'd') => {
    const groups = spec[p]!.groups, card = spec[p]!.card, slot = card[0], files = p === 'a' ? [] : getRoleFiles(slot);
    const roleBar = p === 'a' ? '' : `<div class="rolefiles"><p class="muted"><b>${esc(roleTitle(card))}</b></p><div class="row"><button type="button" class="outline" data-act="rolesave" data-v="${p}">💾 ${U('حفظ في ', 'Enregistrer dans ', 'Save to ')}${esc(roleTitle(card))}</button></div>${files.length ? `<div class="chips" role="group">${files.map((f, i) => `<span class="chip" style="display:inline-flex;gap:6px;align-items:center"><button type="button" style="all:unset;cursor:pointer" data-act="rolepick" data-v="${p}:${i}">${esc(f.name)}</button><button type="button" style="all:unset;cursor:pointer;opacity:.7" data-act="roledel" data-v="${p}:${i}" aria-label="${U('حذف', 'Supprimer', 'Delete')}">✕</button></span>`).join('')}</div>` : ''}</div>`;
    return roleBar + `<div class="grid2">${f(p + 'Name', L('k_name'), 'x.Name', hint(p + 'Name'))}<label class="f"><span>${L('s_gender')}</span><select data-bind="x.${p}Gender">${options([['m', L('s_male')], ['f', L('s_female')]], (p === 'a' ? v.aFemale : v.bFemale) ? 'f' : 'm')}</select></label>`
      + (groups.includes('Parents') ? `${f(p + 'Father', L('s_Father'), 'x.Father')}${f(p + 'Mother', L('s_Mother'), 'x.Mother')}` : '')
      + (groups.includes('Birth') ? `${date(p + 'BirthDate', L('birthDate'), p === 'a' ? v.aBirthDate : k.bBirthDate ?? '')}${f(p + 'BirthPlace', L('birthPlace'), 'x.BirthPlace', hint(p + 'BirthPlace'))}` : '')
      + (groups.includes('Doc') ? `<div class="tf">${fmtBar(`f_${p}DocType`, 'admin')}${input(`x.${p}DocType`, L('s_DocType'), k[p + 'DocType'] ?? defaultDocType(dl), 'x.DocType')}</div>${f(p + 'DocNo', L('s_DocNo'), 'x.DocNo')}${date(p + 'DocDate', L('h_idDate'), k[p + 'DocDate'] ?? '')}${f(p + 'DocPlace', L('s_DocPlace'), 'x.DocPlace')}` : '')
      + (groups.includes('Address') ? f(p + 'Address', L('address'), 'x.Address', hint(p + 'Address')) : '') + '</div>';
  };
  const field = (fd: (typeof spec.fields)[number]) => {
    const label = u3(fd.label);
    if (fd.kind === 'date') return date(fd.key, label, k[fd.key] ?? '');
    if (fd.kind === 'amount') return f(fd.key, label, `x.${fd.key}`, 'inputmode="numeric"');
    if (fd.key.endsWith('Words')) return f(fd.key, label, `x.${fd.key}`, `placeholder="${esc(autoWords(cv, fd.key.replace(/Words$/, '')) || L('adminWordsAuto'))}"`);
    return f(fd.key, label);
  };
  const plain = spec.fields.filter(x => x.kind !== 'area'), areas = spec.fields.filter(x => x.kind === 'area');
  const slider = (key: string, label: string, min: number, max: number, step: number, def: number) => `<label class="f"><span>${label}: <o>${k[key] || def}</o></span><input type="range" min="${min}" max="${max}" step="${step}" data-bind="x.${key}" value="${k[key] || def}"></label>`;
  const toggle = (key: string, on: boolean, label: string) => `<label class="check"><input type="checkbox" data-bind="x.${key}" ${on ? 'checked' : ''}> ${label}</label>`;
  /** The title: own text per type and language, font, size (B / U / size bar), colour, alignment and empty lines after it. */
  const titleCard = () => {
    const tk = adminTitleKey(k), tc = /^#[0-9a-f]{6}$/i.test(k.titleColor ?? '') ? k.titleColor : adminAccent(k), gapN = Math.max(0, Math.min(10, Math.round(Number(k.tgap) || 0)));
    const al = (x: string, label: string) => `<button type="button" class="chip ${(k.talign ?? '') === x ? 'on' : ''}" data-act="xtalign" data-v="${x}">${label}</button>`;
    return `<p class="muted">${L('adminTitleHint')}</p><div class="tf span2">${fmtBar('title', 'admin')}<label class="f"><span>${L('adminTitleText')}</span><textarea data-bind="x.${tk}" rows="2" spellcheck="true" lang="${dl}" dir="${dl === 'ar' ? 'rtl' : 'ltr'}" placeholder="${esc(adminTitleDefault(k))}">${esc(k[tk] ?? adminTitleDefault(k))}</textarea></label></div>`
      + `<p class="row"><button type="button" class="outline" data-act="xttlreset">${L('adminTitleReset')}</button></p>`
      + `<div class="grid2"><label class="f"><span>${L('adminTitleFont')}</span><select data-bind="x.titleFont">${options([['', L('adminTitleSameFont')], ...FONTS.map(x => [x[0], x[1]] as [string, string])], k.titleFont ?? '')}</select></label>`
      + `<label class="f"><span>${L('adminTitleColor')}</span><input type="color" data-bind="x.titleColor" value="${tc}"></label><button type="button" class="outline" data-act="xtcolor">${L('adminTitleColorAuto')}</button>`
      + `<label class="f"><span>${L('adminTitleGap')}: <output>${gapN}</output></span><input type="range" min="0" max="10" step="1" data-bind="x.tgap" value="${gapN}"></label></div>`
      + `<p class="muted"><b>${L('adminTitleAlign')}</b></p><div class="chips" role="group">${al('', L('alAuto'))}${al('start', L('alStart'))}${al('center', L('alCenter'))}${al('end', L('alEnd'))}</div>`;
  };
  /** Optional logo at the top of the page (company, clinic, doctor): chosen picture, position left / centre / right and height. */
  const logoCard = () => {
    const has = !!k.logo?.startsWith('data:image/'), lp = k.logoPos === 'left' || k.logoPos === 'right' ? k.logoPos : 'center', last = pref('adminLogo', '').startsWith('data:image/') && pref('adminLogo', '') !== k.logo;
    return `<input type="file" id="invFile" accept="image/*" hidden><p class="muted">${U('صورة اختيارية تظهر في أعلى الوثيقة، اختر مكانها وحجمها كما تشاء.', 'Image facultative en haut du document : choisissez sa place et sa taille.', 'Optional picture at the top of the document: choose its place and size.')}</p>`
      + `<div class="row invimg">${has ? `<img src="${k.logo}" alt="" style="max-height:38px;max-width:110px;background:#fff;border:1px solid #dde3ec;border-radius:6px">` : ''}<button type="button" class="outline" data-act="xlogo">🖼 ${has ? U('تغيير', 'Changer', 'Change') : U('اختيار صورة', 'Choisir une image', 'Choose a picture')}</button>${last ? `<button type="button" class="outline" data-act="xlogolast">↺ ${U('استعمال آخر شعار', 'Reprendre le dernier logo', 'Use the last logo')}</button>` : ''}${has ? `<button type="button" class="outline danger" data-act="xlogodel">✕ ${U('إزالة', 'Retirer', 'Remove')}</button>` : ''}</div>`
      + (has ? `<p class="muted"><b>${U('موضع الشعار', 'Position du logo', 'Logo position')}</b></p><div class="chips" dir="ltr" role="group">${(['left', 'center', 'right'] as const).map(x => `<button type="button" class="chip ${lp === x ? 'on' : ''}" aria-pressed="${lp === x}" data-act="xlogopos" data-v="${x}">${L('hpos_' + x)}</button>`).join('')}</div>${slider('logoH', U('حجم الشعار (ارتفاع)', 'Hauteur du logo', 'Logo height'), 30, 220, 2, 80)}` : '');
  };
  return foldBar()
    + fold('atype', L('adminType'), `<div class="chips" dir="${ui === 'ar' ? 'rtl' : 'ltr'}" role="group">${ATYPES.map(x => `<button type="button" class="chip ${x === type ? 'on' : ''}" data-act="admintype" data-v="${x}">${u3(ADMIN[x].name)}</button>`).join('')}</div>`
      + `<p class="muted"><b>${L('docLang')}</b></p>${langChips('x', dl)}<p class="muted">${u3(spec.note)}</p>`)
    + fold('atitle', L('adminTitleCard'), titleCard())
    + fold('alogo', U('الشعار (الشركة / العيادة)', 'Logo (société / cabinet)', 'Logo (company / practice)'), logoCard())
    + fold('aparty1', u3(spec.a.card), party('a'))
    + (spec.b ? fold('aparty2', u3(spec.b.card), party('b')) : '')
    + (spec.c ? fold('aparty3', u3(spec.c.card), party('c')) : '')
    + (spec.d ? fold('aparty4', u3(spec.d.card), party('d')) : '')
    + fold('adetails', L('adminDetails'), `<div class="grid2">${plain.map((fd, i) => (fd.sec && (i === 0 || plain[i - 1].sec !== fd.sec) ? `<p class="muted span2"><b>${u3(fd.sec)}</b></p>` : '') + field(fd)).join('')}</div>${areas.map(fd => `<div class="tf span2">${fmtBar('f_' + fd.key, 'admin')}${area(`x.${fd.key}`, u3(fd.label), k[fd.key] ?? '', `x.${fd.key}`, fd.rows ?? 4)}</div>`).join('')}`)
    + fold('atext', L('adminTextHead'), `<p class="muted">${L('adminTextHint')}</p><label class="f"><span>${L('adminTextHead')}</span><textarea id="admin_text" data-bind="x.text" data-sg="x.text" rows="12" spellcheck="true" lang="${dl}" dir="${dl === 'ar' ? 'rtl' : 'ltr'}">${esc(k.text ?? adminDefaultText(cv))}</textarea></label>`
      + `<p class="row"><button type="button" class="outline" data-act="xregen">${L('adminRegen')}</button></p>${input('x.closing', L('adminClosing'), k.closing ?? spec.closing[dl], 'x.closing')}`)
    + fold('aplace', L('honorPlace'), `<div class="grid2">${f('city', L('k_city'), 'x.city')}${date('date', L('date'), k.date ?? '')}</div>`)
    + fold('adesign', L('tabDesign'), `<p class="muted"><b>${L('adminDesign')}</b></p><div class="adtiles" role="group">${ADMIN_DESIGN_IDS.map(x => `<button type="button" class="adtile ${x === adminDesign(k) ? 'on' : ''}" aria-pressed="${x === adminDesign(k)}" data-act="xdesign" data-v="${x}">${adminDesignMini(x, adminAccent(k))}<span>${u3(ADMIN_DESIGNS[x].name)}</span></button>`).join('')}</div><p class="muted">${L('adminDesignHint')}</p><div class="grid2"><label class="f"><span>${L('color')}</span><input type="color" data-bind="x.accent" value="${adminAccent(k)}"></label><button type="button" class="outline" data-act="xaccent">${L('reset')}</button></div><div class="grid2">${toggle('header', adminHeaderOn(k), L('adminHeaderT'))}${toggle('hgap', k.hgap !== '0', L('hgapT'))}${hlinesSlider('x', k)}${hposChips('x', k)}${toggle('legal', adminLegalOn(k), L('adminLegalT'))}${spec.c && spec.d ? toggle('witgap', k.witgap === '1', L('adminWitGapT')) + toggle('witgap2', k.witgap2 !== '0', L('adminWitGap2T')) : ''}${slider('size', L('size'), 14, 22, 0.5, adminLook(k).size)}${slider('line', L('line'), 1.2, 2.2, 0.1, adminLook(k).line)}${slider('margin', L('margin'), 10, 30, 1, ADMIN_DEFAULTS.margin)}`
      + `<label class="f"><span>${L('font')}</span><select data-bind="x.font">${options(FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string]), k.font || (dl === 'ar' ? 'arial' : 'times'))}</select></label></div>`
      + `<p class="muted">${L('fmtHint')}</p>${ADMIN_PARTS.map(x => `<div class="fmtrow"><span>${L('ap_' + x)}</span>${fmtBar(x, 'admin')}</div>`).join('')}` + autoBar('admin'));
}

/** "كشف الراتب": header information, pay lines, deductions, net — following the supplied spreadsheet. */
function payForm() {
  const cv = doc!.cv, k = cv.pay, dl = payLang(k), dir = dl === 'ar' ? 'rtl' : 'ltr', T = payTemplate(k);
  const u = (ar: string, fr: string, en: string) => (ui === 'ar' ? ar : ui === 'fr' ? fr : en);
  const field = (key: string, label: string, extra = '') => input(`y.${key}`, label, k[key] ?? '', '', `${extra} dir="auto"`);
  const et = etypeOf(k), st = statusOf(k);
  const datalist = (id: 'gains' | 'deds' | 'info') => `<datalist id="pay_${id}"></datalist>`;
  const set = (key: string, value: string, label: string, on: boolean) => `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="payset" data-v="${key}:${value}">${esc(label)}</button>`;
  const cell = (list: string, n: number, key: string, value: string, label: string, extra = '') => `<input data-bind="yr.${list}.${n}.${key}" value="${esc(value)}" aria-label="${esc(label)}" placeholder="${esc(label)}" autocomplete="off" ${extra}>`;
  const tools = (list: string, n: number) => `<span class="tools">${icon('paymove', '↑', L('up'), `${list}:${n}:-1`)}${icon('paymove', '↓', L('down'), `${list}:${n}:1`)}${icon('paydel', '✕', L('delete'), `${list}:${n}`)}</span>`;
  const t = payTotals(k);
  const lines = (list: 'gains' | 'deds') => {
    const rows = payRows(k, list);
    return rows.map((r, n) => {
      const c = t[list][n];
      return `<div class="payrow"><b>${n + 1}</b>${cell(list, n, 'd', rowName(r, dl, k), u('البيان', 'Désignation', 'Label'), `list="pay_${list}" dir="${dir}"`)}${cell(list, n, 'a', r.a, u('المبلغ', 'Montant', 'Amount'), `class="payamt${c.c === null ? ' bad' : ''}" inputmode="decimal" dir="ltr"`)}${tools(list, n)}</div>`;
    }).join('') + `<div class="row"><button type="button" class="outline" data-act="payadd" data-v="${list}">＋ ${u('إضافة سطر', 'Ajouter une ligne', 'Add a line')}</button></div><div id="payIdeas_${list}">${payChips(list)}</div>` + datalist(list);
  };
  const info = payInfo(k);
  const toggle = (key: string, label: string, on: boolean) => `<label class="check"><input type="checkbox" data-bind="y.${key}" ${on ? 'checked' : ''}> ${label}</label>`;
  const infoRow = (x: ReturnType<typeof payInfo>[number], n: number) => `<div class="payrow info"><b>+</b>${cell('info', n, 'l', x.l, u('اسم الخانة', 'Libellé', 'Label'), `list="pay_info" dir="${dir}"`)}${cell('info', n, 'v', x.v, u('القيمة', 'Valeur', 'Value'), 'dir="auto"')}${icon('payg', '⇄', x.g === 'e' ? u('نقل إلى العامل', 'Déplacer vers le salarié', 'Move to employee') : u('نقل إلى صاحب العمل', 'Déplacer vers l’employeur', 'Move to employer'), String(n))}${tools('info', n)}</div>`;
  const infoRows = (employer: boolean) => info.map((x, n) => [x, n] as const).filter(([x]) => (x.g === 'e') === employer).map(([x, n]) => infoRow(x, n)).join('');
  return foldBar()
    + fold('ytpl', L('template'), `<p class="muted"><b>${L('docLang')}</b></p><div class="chips" dir="ltr">${([['fr', 'Français'], ['ar', 'العربية']] as const).map(([x, n]) => `<button type="button" class="chip ${dl === x ? 'on' : ''}" data-act="paylang" data-v="${x}">${n}</button>`).join('')}</div>`
      + `<div class="chips">${Object.entries(PAY_TEMPLATES).map(([id, x]) => `<button type="button" class="chip ${T === id ? 'on' : ''}" aria-pressed="${T === id}" data-act="paytpl" data-v="${id}"><i class="paydot" style="background:${x.main}"></i>${esc(u(...x.name))}</button>`).join('')}</div>`)
    + fold('yinfo', u('معلومات الكشف', 'Informations', 'Information'), `<p class="muted"><b>🏢 ${u('صاحب العمل', 'Employeur', 'Employer')}</b></p><div class="chips">${Object.entries(ETYPES).map(([x, n]) => set('etype', x, n[ui === 'ar' ? 'ar' : 'fr'], et === x)).join('')}</div>`
      + (getProfile().company ? `<div class="chips"><button type="button" class="chip" data-act="profpay">🏢 ${esc(getProfile().company)}</button></div>` : '')
      + `<div class="grid2">${field('company', payWording(k, ui === 'ar' ? 'ar' : 'fr').employer, 'list="pay_company"')}<datalist id="pay_company"></datalist></div>`
      + infoRows(true)
      + `<p class="muted"><b>👤 ${u('العامل (المستخدَم)', 'Le salarié', 'Employee')}</b></p>`
      + `<div class="chips">${getContacts().slice(0, 8).map(p => `<button type="button" class="chip" data-act="cbuse" data-v="${esc(p.id)}" dir="auto">📇 ${esc(p.name || '—')}</button>`).join('')}<button type="button" class="chip" data-act="cbsave">💾 ${u('حفظ هذا العامل', 'Enregistrer ce salarié', 'Save this worker')}</button></div>`
      + `${payHistory()}`
      + `<div class="grid2">${field('name', u('الاسم واللقب (العامل)', 'Nom et prénom (salarié)', 'Full name (employee)'), 'list="pay_name"')}${field('job', payWording(k, ui === 'ar' ? 'ar' : 'fr').job, 'list="pay_job"')}<datalist id="pay_name"></datalist><datalist id="pay_job"></datalist></div>`
      + infoRows(false)
      + `<p class="muted"><b>${u('صفة المستخدَم', 'Statut de l’employé', 'Employee status')}</b></p><div class="chips">${Object.entries(STATUSES).map(([x, n]) => set('status', x, n[ui === 'ar' ? 'ar' : 'fr'], st === x)).join('')}${set('status', 'none', u('بدون تحديد', 'Non précisé', 'Unspecified'), st === '')}</div>`
      + `<div class="chips">${set('sex', 'm', L('s_male'), k.sex !== 'f')}${set('sex', 'f', L('s_female'), k.sex === 'f')}</div>`
      + `<p class="muted"><b>📄 ${u('بيانات الكشف', 'La fiche de paie', 'The payslip')}</b></p><div class="grid2">${field('period', u('الشهر / السنة', 'Mois / Année', 'Month / year'))}${docDate(dl, 'y.payDate', u('تاريخ الدفع', 'Date de paiement', 'Payment date'), k.payDate ?? '')}</div>`
      + `<p class="muted"><b>${u('معلومات إضافية (تظهر تحت صاحب العمل أو العامل حسب مجموعتها، وزر ⇄ ينقلها)', 'Informations supplémentaires (sous l’employeur ou le salarié ; ⇄ pour changer)', 'Extra information (under employer or employee; ⇄ switches)')}</b></p>`
      + `<div id="payIdeas_info">${payChips('info')}</div><div class="chips"><button type="button" class="chip" data-act="payadd" data-v="info">＋ ${u('خانة أخرى', 'Autre', 'Other')}</button></div>` + datalist('info'))
    + fold('ygains', u('عناصر الأجر', 'Éléments de rémunération', 'Pay lines'), `<p class="muted">${u('اكتب المبلغ، أو نسبة مثل 10% تحسب من السطر الأول (الأجر القاعدي).', 'Saisissez un montant, ou un taux comme 10% calculé sur la première ligne (salaire de base).', 'Type an amount, or a rate such as 10% of the first line (base salary).')}</p>${lines('gains')}`)
    + fold('ydeds', u('الاقتطاعات', 'Retenues', 'Deductions'), `<p class="muted">${u('اكتب المبلغ، أو نسبة مثل 9% تحسب من الأجر الخام. البرنامج لا يحدد النسب ولا يحسب الضريبة بنفسه.', 'Saisissez un montant, ou un taux comme 9% calculé sur le salaire brut. L’application ne fixe aucun taux et ne calcule pas l’impôt.', 'Type an amount, or a rate such as 9% of the gross. The app sets no rate and does not compute tax.')}</p>${lines('deds')}`)
    + `<div class="paysum" id="paySum">${paySummary()}</div>`
    + fold('ydesign', L('tabDesign'), `${toggle('words', u('كتابة الصافي بالحروف', 'Net à payer en lettres', 'Net amount in words'), k.words === '1')}${toggle('header', u('ترويسة الجمهورية', 'En-tête officiel', 'Official header'), k.header === '1')}${hposChips('y', k)}${toggle('hgap', L('hgapT'), k.hgap !== '0')}${toggle('signs', u('خانتا الإمضاء', 'Signatures', 'Signatures'), k.signs !== '0')}${toggle('foot', u('الملاحظة أسفل الورقة', 'Mention en bas de page', 'Footer line'), payFoot(k))}${toggle('sign2', u('إمضاء العامل أيضا (القوالب البحرية)', 'Signature du marin aussi (modèles marins)', 'Employee signature too (maritime templates)'), k.sign2 === '1')}`
      + input('y.footer', u('نص أسفل الورقة', 'Texte du bas de page', 'Footer text'), k.footer ?? '', '', `placeholder="${esc(PAY_FOOT[dl])}" dir="auto"`)
      + `<label class="f"><span>${u('ملاحظات', 'Observations', 'Notes')}</span><textarea data-bind="y.notes" rows="3" dir="auto">${esc(k.notes ?? '')}</textarea></label>`
      + `<div class="grid2"><label class="f"><span>${L('color')}</span><input type="color" data-bind="y.color" value="${payColor(k)}"></label><button type="button" class="outline" data-act="paycolor">${L('reset')}</button>`
      + `<label class="f"><span>${L('size')}: <output>${k.size || PAY_SIZE}</output></span><input type="range" min="11" max="17" step="0.5" data-bind="y.size" value="${k.size || PAY_SIZE}"></label>`
      + `<label class="f"><span>${L('font')}</span><select data-bind="y.font">${options(FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string]), k.font || 'arial')}</select></label>`
      + `<label class="f"><span>${u('كتابة المبالغ', 'Format des montants', 'Number format')}</span><select data-bind="y.numfmt">${options([['', '3,500.00'], ['space', '3 500,00']], k.numfmt ?? '')}</select></label></div>`
      + `<p class="muted">${u('عند إضافة أسطر كثيرة يصغر الخط تلقائيا لتبقى الورقة في صفحة واحدة.', 'Quand les lignes s’ajoutent, le texte rétrécit pour rester sur une page.', 'As lines are added the text shrinks to stay on one page.')}</p>` + autoBar('pay'));
}
/** Earlier payslips (newest first), one per employee: the source of names and of "copy from". */
function pastPayslips(): { id: string; k: Record<string, string> }[] {
  const seen = new Set<string>();
  return resumes.filter(r => r.id !== doc!.id).map(r => ({ id: r.id, k: normalize(r.content).pay })).filter(x => {
    const key = `${x.k.name ?? ''}|${x.k.company ?? ''}`;
    if (!x.k.name?.trim() || seen.has(key)) return false;
    seen.add(key); return true;
  });
}
function payHistory() {
  const k = doc!.cv.pay, past = pastPayslips().filter(x => !k.company?.trim() || !x.k.company || x.k.company === k.company).slice(0, 8);
  if (!past.length) return '';
  return `<p class="muted"><b>${ui === 'ar' ? 'انطلق من كشف سابق (الشهر وتاريخ الدفع لا ينسخان)' : ui === 'fr' ? 'Repartir d’une fiche précédente (sans le mois ni la date de paiement)' : 'Start from an earlier payslip (month and payment date are not copied)'}</b></p><div class="chips">${past.map(x => `<button type="button" class="chip" data-act="paycopy" data-v="${esc(x.id)}" dir="auto">${esc([x.k.name, x.k.company, x.k.period].filter(Boolean).join(' — '))}</button>`).join('')}</div>`;
}
/** Clickable names that follow the job, the status and the employer. Lines already there are not offered again. */
function payChips(list: 'gains' | 'deds' | 'info') {
  const k = doc!.cv.pay, dl = payLang(k), ideas = payIdeas(k, list, dl), family = jobFamily(k.job);
  const used = new Set(list === 'info' ? payInfo(k).map(x => x.l) : payRows(k, list).map(r => rowName(r, dl, k)));
  const row = (title: string, names: string[]) => {
    const free = names.filter(x => !used.has(x));
    return free.length ? `<p class="muted">${title}</p><div class="chips" dir="${dl === 'ar' ? 'rtl' : 'ltr'}">${free.map(x => `<button type="button" class="chip" data-act="${list === 'info' ? 'payidea' : 'payline'}" data-v="${list === 'info' ? '' : `${list}:`}${esc(x)}">＋ ${esc(x)}</button>`).join('')}</div>` : '';
  };
  const u = (ar: string, fr: string, en: string) => (ui === 'ar' ? ar : ui === 'fr' ? fr : en);
  return row(family ? `💼 ${u('حسب المهنة', 'Selon le métier', 'For this job')}: ${family.name[ui === 'ar' ? 'ar' : 'fr']}` : '', ideas.job)
    + row(u('💡 حسب صاحب العمل والصفة', '💡 Selon l’employeur et le statut', '💡 For this employer and status'), ideas.general);
}
/** Fills the drop-down lists (also after typing, without rebuilding the form). */
function payLists() {
  if (!doc || tab !== 'pay') return;
  const k = doc.cv.pay, dl = payLang(k), past = pastPayslips();
  const fill = (id: string, values: (string | undefined)[]) => { const el = $(`#${id}`); if (el) el.innerHTML = [...new Set(values.filter((x): x is string => !!x?.trim()))].map(x => `<option value="${esc(x)}">`).join(''); };
  fill('pay_company', [...past.map(x => x.k.company), ...employerNames(k, dl)]);
  fill('pay_name', past.filter(x => !k.company?.trim() || x.k.company === k.company).map(x => x.k.name));
  fill('pay_job', [...jobTitles(k, dl), ...past.map(x => x.k.job)]);
  for (const list of ['gains', 'deds', 'info'] as const) { const i = payIdeas(k, list, dl); fill(`pay_${list}`, [...i.job, ...i.general]); }
}
/** Live totals shown in the form, with the warnings that matter before printing. */
function paySummary() {
  const k = doc!.cv.pay, t = payTotals(k);
  const u = (ar: string, fr: string, en: string) => (ui === 'ar' ? ar : ui === 'fr' ? fr : en);
  const m = (c: number) => (t.bad ? '—' : `<span dir="ltr">${money(c, k.numfmt)}</span>`);
  const warn = t.bad ? u('⚠ مبلغ غير مفهوم (باللون الأحمر): صححه ليظهر المجموع.', '⚠ Un montant est illisible (en rouge) : corrigez-le pour obtenir les totaux.', '⚠ An amount cannot be read (red): fix it to get the totals.')
    : t.net < 0 ? u('⚠ الاقتطاعات أكبر من الأجر الخام.', '⚠ Les retenues dépassent le salaire brut.', '⚠ Deductions exceed the gross pay.') : '';
  return `<span>${u('الأجر الخام', 'Salaire brut', 'Gross')} <b>${m(t.gross)}</b></span><span>${u('الاقتطاعات', 'Retenues', 'Deductions')} <b>${m(t.total)}</b></span><span class="net">${u('الصافي', 'Net à payer', 'Net')} <b>${m(t.net)}</b></span>${warn ? `<small>${warn}</small>` : ''}<small id="payPages"></small>`;
}
/** Says when the payslip no longer fits one A4 sheet. */
function payPageNote() {
  const out = $('#payPages');
  if (!out || tab !== 'pay') return;
  out.textContent = pageCount() > 1 ? (ui === 'ar' ? '⚠ الكشف يتجاوز صفحة واحدة: صغّر الخط أو احذف أسطرا.' : ui === 'fr' ? '⚠ La fiche dépasse une page : réduisez le texte ou des lignes.' : '⚠ The payslip is longer than one page.') : '';
}

/* ---------- preview & export ---------- */
let previewTimer: number | undefined;
const schedulePreview = () => { clearTimeout(previewTimer); previewTimer = window.setTimeout(preview, 120); };
/* ---------- invoice (فاتورة / Facture) ---------- */
/** Earlier invoices (newest first), one per client and number: the source of client names and of "start from". */
function pastInvoices(): { id: string; k: Record<string, string> }[] {
  const seen = new Set<string>();
  return resumes.filter(r => r.id !== doc!.id).map(r => ({ id: r.id, k: normalize(r.content).inv })).filter(x => {
    if (!(x.k.client?.trim() || x.k.company?.trim())) return false;
    const key = `${x.k.client ?? ''}|${x.k.no ?? ''}|${x.k.company ?? ''}|${x.k.type ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
/** "18/2024" after "17/2024" of the same kind of document and year. */
function nextInvNo(): string { return nextInvNoFor(doc!.cv.inv); }
function nextInvNoFor(k: Record<string, string>): string {
  const year = k.date?.slice(0, 4) || String(new Date().getFullYear());
  let max = 0;
  for (const x of pastInvoices()) { const m = (x.k.no ?? '').trim().match(/^(\d+)\s*\/\s*(\d{4})$/); if (m && m[2] === year && invType(x.k) === invType(k)) max = Math.max(max, +m[1]); }
  return `${max + 1}/${year}`;
}
/** Reads a picture, scales it down (logo / stamp stay light) and keeps transparency (PNG). */
function readImage(file: File, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(ui === 'ar' ? 'تعذرت قراءة الصورة' : ui === 'fr' ? 'Image illisible' : 'Unreadable image'));
      img.onload = () => {
        const sc = Math.min(1, max / Math.max(img.width, img.height, 1)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
/** "فاتورة": seller, client, lines, totals, conditions — following the supplied proforma invoice. */
/** Live update of subtotals, red marks and the summary after a field of the grouped sheet changes. */
function chkRefresh(k: Record<string, string>) {
  const t = invTotals(k), g = chkGroups(k); let at = 0;
  g.forEach((b, i) => {
    const bcFrom = at, bcN = b.bls.reduce((a, x) => a + x.rows.length, 0);
    b.bls.forEach((l, j) => {
      const from = at;
      l.rows.forEach((_, n) => { const c = t.lines[at++]; $(`[data-bind="vg.${i}.${j}.${n}.q"]`)?.classList.toggle('bad', c?.q === null); $(`[data-bind="vg.${i}.${j}.${n}.p"]`)?.classList.toggle('bad', c?.p === null); });
      const s = $(`[data-sub="${i}.${j}"]`); if (s) s.textContent = chkSub(k, t.lines, from, l.rows.length);
    });
    const s = $(`[data-sub="${i}"]`); if (s) s.textContent = chkSub(k, t.lines, bcFrom, bcN);
  });
  const sum = $('#invSum'); if (sum) sum.innerHTML = invSummary();
}
/** Subtotal text of one group of lines. */
const chkSub = (k: Record<string, string>, lines: { t: number | null }[], from: number, n: number) => {
  const part = lines.slice(from, from + n);
  return part.some(x => x.t === null) ? '—' : chkMoney(part.reduce((a, x) => a + (x.t ?? 0), 0), k, true);
};
let chkPaste = '';
/** Number typed next to an "add" button (1–100). */
const chkCount = (id: string) => Math.max(1, Math.min(100, Math.floor(Number(($<HTMLInputElement>(`#${id}`))?.value) || 1)));
/** Three levels: B/C (number + date) → B/L (number + date) → lines. */
function chkEditor(k: Record<string, string>, t: ReturnType<typeof invTotals>, u: (a: string, f: string, e: string) => string): string {
  const g = chkGroups(k);
  const bind = (path: string, v: string, label: string, extra = '') => `<input data-bind="vg.${path}" value="${esc(v)}" aria-label="${esc(label)}" placeholder="${esc(label)}" autocomplete="off" ${extra}>`;
  const tools = (path: string, dup = true) => `<span class="tools">${icon('chkmove', '↑', L('up'), `${path}:-1`)}${icon('chkmove', '↓', L('down'), `${path}:1`)}${dup ? icon('chkdup', '⧉', u('نسخ', 'Dupliquer', 'Duplicate'), path) : ''}${icon('chkdel', '✕', L('delete'), path)}</span>`;
  let at = 0;
  const html = g.map((b, i) => {
    const bcFrom = at, bcN = b.bls.reduce((a, x) => a + x.rows.length, 0);
    const bls = b.bls.map((l, j) => {
      const blFrom = at;
      const rows = l.rows.map((r, n) => {
        const c = t.lines[at++];
        return `<div class="invrow chkrow"><b>${n + 1}</b><textarea data-bind="vg.${i}.${j}.${n}.d" rows="1" placeholder="${u('التعيين', 'Désignation', 'Description')}" aria-label="${u('التعيين', 'Désignation', 'Description')}" dir="auto">${esc(r.d)}</textarea>${bind(`${i}.${j}.${n}.q`, r.q, u('الكمية', 'Qté', 'Qty'), `class="invq${c?.q === null ? ' bad' : ''}" inputmode="decimal" dir="ltr"`)}${bind(`${i}.${j}.${n}.p`, r.p, u('سعر الوحدة', 'PU HT', 'Unit price'), `class="invp${c?.p === null ? ' bad' : ''}" inputmode="decimal" dir="ltr"`)}${tools(`${i}.${j}.${n}`)}</div>`;
      }).join('');
      const open = chkPaste === `${i}.${j}`;
      return `<div class="chkbl"><div class="chkhead"><span class="chktag">B/L</span>${bind(`${i}.${j}.n`, l.n, u('رقم وصل التسليم (اختياري)', 'N° B/L (facultatif)', 'Delivery note no. (optional)'), 'dir="ltr"')}<input type="date" data-bind="vg.${i}.${j}.d" value="${esc(l.d)}" aria-label="${u('تاريخ وصل التسليم', 'Date du B/L', 'Delivery note date')}"><small class="chksub" data-sub="${i}.${j}">${chkSub(k, t.lines, blFrom, l.rows.length)}</small>${tools(`${i}.${j}`)}</div>${rows}<div class="row chkadd"><input type="number" class="chkn" id="chkn-r-${i}-${j}" min="1" max="100" value="1" inputmode="numeric" aria-label="${u('عدد الأسطر', 'Nombre de lignes', 'Number of lines')}"><button type="button" class="outline" data-act="chkadd" data-v="${i}.${j}.row">＋ ${u('سطر', 'Ligne', 'Line')}</button><button type="button" class="outline" data-act="chkpaste" data-v="${i}.${j}">📋 ${u('لصق أسطر', 'Coller des lignes', 'Paste lines')}</button></div>${open ? `<div class="chkpaste"><p class="muted">${u('سطر لكل مادة: التعيين ⇥ الكمية ⇥ السعر (فاصل: Tab أو ; أو |). يمكن اللصق من Excel.', 'Une ligne par article : désignation ⇥ qté ⇥ prix (séparateur : tab, ; ou |). Collage depuis Excel possible.', 'One line per item: description ⇥ qty ⇥ price (separator: tab, ; or |). Pasting from Excel works.')}</p><textarea id="chkPasteTa" rows="5" dir="auto"></textarea><div class="row"><button type="button" class="primary" data-act="chkpasteok" data-v="${i}.${j}">${u('إضافة الأسطر', 'Ajouter les lignes', 'Add the lines')}</button></div></div>` : ''}</div>`;
    }).join('');
    return `<div class="chkbc"><div class="chkhead"><span class="chktag bc">B/C</span>${bind(`${i}.n`, b.n, u('رقم سند الطلب', 'N° B/C', 'Purchase order no.'), 'dir="ltr"')}<input type="date" data-bind="vg.${i}.d" value="${esc(b.d)}" aria-label="${u('تاريخ سند الطلب', 'Date du B/C', 'Purchase order date')}"><small class="chksub" data-sub="${i}">${chkSub(k, t.lines, bcFrom, bcN)}</small>${tools(`${i}`)}</div>${bls}<div class="row chkadd"><input type="number" class="chkn" id="chkn-b-${i}" min="1" max="100" value="1" inputmode="numeric" aria-label="${u('عدد الوصولات', 'Nombre de B/L', 'Number of B/L')}"><button type="button" class="outline" data-act="chkadd" data-v="${i}.bl">＋ ${u('وصل تسليم B/L', 'Bon de livraison B/L', 'Delivery note B/L')}</button><span class="muted">${u('وفي كل وصل', 'avec', 'each with')}</span><input type="number" class="chkn" id="chkr-b-${i}" min="1" max="100" value="1" inputmode="numeric" aria-label="${u('عدد الأسطر في كل وصل', 'Lignes par B/L', 'Lines per B/L')}"><span class="muted">${u('سطر', 'ligne(s)', 'line(s)')}</span></div></div>`;
  }).join('');
  return `<p class="muted">${u('كل سند طلب (B/C) يضم عدة وصولات تسليم (B/L)، وكل وصل يضم عدة أسطر. المجموع الظاهر لكل مستوى للمراجعة فقط ولا يُطبع.', 'Chaque B/C contient plusieurs B/L, chacun avec ses lignes. Les sous-totaux affichés ici ne sont pas imprimés.', 'Each purchase order holds several delivery notes, each with its lines. Subtotals shown here are not printed.')}</p>${html}<div class="row"><button type="button" class="outline" data-act="chkadd" data-v="bc">＋ ${u('سند طلب B/C', 'Bon de commande B/C', 'Purchase order B/C')}</button></div>`;
}
function invForm() {
  const cv = doc!.cv, k = cv.inv, dl = invLang(k), dir = dl === 'ar' ? 'rtl' : 'ltr', T = invTemplate(k), ty = invType(k), t = invTotals(k);
  const u = (ar: string, fr: string, en: string) => (ui === 'ar' ? ar : ui === 'fr' ? fr : en);
  const field = (key: string, label: string, extra = '') => input(`v.${key}`, label, k[key] ?? '', '', `${extra} dir="auto"`);
  const area = (key: string, label: string, rows: number, extra = '') => `<label class="f"><span>${label}</span><textarea data-bind="v.${key}" rows="${rows}" dir="auto" ${extra}>${esc(k[key] ?? '')}</textarea></label>`;
  const set = (key: string, value: string, label: string, on: boolean) => `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="invset" data-v="${key}:${value}">${esc(label)}</button>`;
  const toggle = (key: string, label: string, on: boolean) => `<label class="check"><input type="checkbox" data-bind="v.${key}" ${on ? 'checked' : ''}> ${label}</label>`;
  const tools = (list: string, n: number) => `<span class="tools">${icon('invmove', '↑', L('up'), `${list}:${n}:-1`)}${icon('invmove', '↓', L('down'), `${list}:${n}:1`)}${icon('invdel', '✕', L('delete'), `${list}:${n}`)}</span>`;
  const cell = (list: string, n: number, key: string, value: string, label: string, extra = '') => `<input data-bind="vr.${list}.${n}.${key}" value="${esc(value)}" aria-label="${esc(label)}" placeholder="${esc(label)}" autocomplete="off" ${extra}>`;
  const logoCtl = () => { const lp = k.logoPos === 'left' || k.logoPos === 'center' || k.logoPos === 'right' ? k.logoPos : '', lh = Math.min(220, Math.max(30, Number(k.logoH) || (ty === 'chk' ? 70 : 72)));
    return `<p class="muted"><b>${u('موضع الشعار (أو اسم الشركة)', 'Position du logo (ou du nom)', 'Logo (or name) position')}</b></p><div class="chips" dir="ltr" role="group">${([['', u('تلقائي', 'Auto', 'Auto')], ['left', u('يسار', 'Gauche', 'Left')], ['center', u('وسط', 'Centre', 'Centre')], ['right', u('يمين', 'Droite', 'Right')]] as [string, string][]).map(([x, n]) => `<button type="button" class="chip ${lp === x ? 'on' : ''}" aria-pressed="${lp === x}" data-act="invset" data-v="logoPos:${x}">${n}</button>`).join('')}</div>`
      + `<label class="f"><span>${u('حجم الشعار', 'Taille du logo', 'Logo size')}: <output>${lh}</output></span><input type="range" min="30" max="220" step="2" data-bind="v.logoH" value="${lh}"></label>`; };
  const image = (kind: 'logo' | 'seal', title: string) => `<div class="row invimg"><span>${title}</span>${k[kind] ? `<img src="${k[kind]}" alt="" style="max-height:38px;max-width:110px;background:#fff;border:1px solid #dde3ec;border-radius:6px">` : ''}<button type="button" class="outline" data-act="invimg" data-v="${kind}">🖼 ${k[kind] ? u('تغيير', 'Changer', 'Change') : u('اختيار صورة', 'Choisir une image', 'Choose a picture')}</button>${k[kind] ? `<button type="button" class="outline danger" data-act="invimgdel" data-v="${kind}">✕ ${u('إزالة', 'Retirer', 'Remove')}</button>` : ''}</div>`;
  const linesFlat = invRows(k).map((r, n) => `<div class="invrow"><b>${n + 1}</b>${cell('rows', n, 'r', r.r ?? '', u('المرجع', 'Réf.', 'Ref.'), `placeholder="${esc(refOf(r, n))}" dir="ltr"`)}<textarea data-bind="vr.rows.${n}.d" rows="2" placeholder="${u('التعيين (يمكن كتابة عدة أسطر)', 'Désignation (plusieurs lignes possibles)', 'Description (several lines allowed)')}" aria-label="${u('التعيين', 'Désignation', 'Description')}" dir="auto">${esc(r.d)}</textarea>${cell('rows', n, 'q', r.q, u('الكمية', 'Qté', 'Qty'), `class="invq${t.lines[n]?.q === null ? ' bad' : ''}" inputmode="decimal" dir="ltr"`)}${cell('rows', n, 'p', r.p, u('سعر الوحدة', 'PU HT', 'Unit price'), `class="invp${t.lines[n]?.p === null ? ' bad' : ''}" inputmode="decimal" dir="ltr"`)}${tools('rows', n)}</div>`).join('')
    + `<div class="row"><button type="button" class="outline" data-act="invadd" data-v="rows">＋ ${u('إضافة سطر', 'Ajouter une ligne', 'Add a line')}</button></div>`;
  const lines = ty === 'chk' ? chkEditor(k, t, u) : linesFlat;
  const info = invInfo(k), ideas = INV_CLIENT_IDEAS[dl].filter(x => !info.some(i => i.l.trim() === x));
  const past = pastInvoices().filter(x => !k.company?.trim() || !x.k.company || x.k.company === k.company).slice(0, 8);
  const rate = invRate(k);
  return foldBar() + `<input type="file" id="invFile" accept="image/*" hidden>`
    + fold('itpl', L('template'), `<p class="muted"><b>${L('docLang')}</b></p><div class="chips" dir="ltr">${([['fr', 'Français'], ['ar', 'العربية']] as const).map(([x, n]) => `<button type="button" class="chip ${dl === x ? 'on' : ''}" data-act="invlang" data-v="${x}">${n}</button>`).join('')}</div>`
      + `<p class="muted"><b>${u('نوع الوثيقة', 'Type de document', 'Document type')}</b></p><div class="chips">${Object.entries(INV_TYPES).map(([id, x]) => `<button type="button" class="chip ${ty === id ? 'on' : ''}" aria-pressed="${ty === id}" data-act="invtype" data-v="${id}">${esc(u(...x.name))}</button>`).join('')}</div>`
      + `<p class="muted"><b>${u('القالب', 'Modèle', 'Template')}</b></p><div class="chips">${Object.entries(INV_TEMPLATES).map(([id, x]) => `<button type="button" class="chip ${T === id ? 'on' : ''}" aria-pressed="${T === id}" data-act="invtpl" data-v="${id}"><i class="paydot" style="background:${x.main}"></i>${esc(u(...x.name))}</button>`).join('')}</div>`)
    + fold('iseller', u('المُصدِر (الشركة)', 'Émetteur (votre société)', 'Issuer (your company)'), `<div class="row invprof"><button type="button" class="outline" data-act="profuse" ${getProfile().company || getProfile().rc ? '' : 'disabled'}>⤵ ${u('استعمال ملف الشركة', 'Utiliser le profil', 'Use the profile')}</button><button type="button" class="outline" data-act="profsave">💾 ${u('حفظ كملف الشركة', 'Enregistrer comme profil', 'Save as profile')}</button></div>${(() => { const ps = getProfiles(), me = { company: k.company ?? '', rc: k.rc ?? '' }; return ps.length ? `<p class="muted">${u('الشركات المحفوظة (اضغط للاختيار):', 'Sociétés enregistrées (touchez pour choisir) :', 'Saved companies (tap to choose):')}</p><div class="chips" role="group">${ps.map((p, i) => `<span class="chip ${sameProf(p, me) ? 'on' : ''}" style="display:inline-flex;gap:6px;align-items:center"><button type="button" class="linkbtn" style="all:unset;cursor:pointer" data-act="profpick" data-v="${i}">${esc(profName(p))}</button><button type="button" style="all:unset;cursor:pointer;opacity:.7" data-act="profdel" data-v="${i}" aria-label="${u('حذف', 'Supprimer', 'Delete')}">✕</button></span>`).join('')}</div>` : ''; })()}${image('logo', u('الشعار', 'Logo', 'Logo'))}${logoCtl()}`
      + `<div class="grid2">${field('company', u('اسم الشركة', 'Nom de la société', 'Company name'), 'list="inv_company"')}${field('activity', u('النشاط (تحت الاسم)', 'Activité (sous le nom)', 'Activity (under the name)'))}${field('legal', u('الشكل القانوني ورأس المال', 'Forme juridique et capital', 'Legal form and capital'), `placeholder="${esc(dl === 'ar' ? 'ش.ذ.م.م برأس مال ...' : 'SARL au capital de ... DA')}"`)}${field('address', u('العنوان (أعلى الورقة)', 'Adresse (en-tête)', 'Address (header)'))}${field('seat', u('المقر الاجتماعي (أسفل الورقة)', 'Siège social (bas de page)', 'Registered office (footer)'))}${field('phone', u('الهاتف', 'Téléphone', 'Phone'))}${field('fax', u('الفاكس', 'Fax', 'Fax'))}${field('email', u('البريد الإلكتروني', 'E-mail', 'E-mail'))}</div>`
      + `<p class="muted"><b>${u('المعرفات الجبائية والبنكية', 'Identifiants fiscaux et bancaires', 'Tax and bank identifiers')}</b></p><div class="grid2">${field('rc', u('رقم السجل التجاري (RC)', 'RC N°', 'RC no.'))}${field('nif', u('رقم التعريف الجبائي (NIF)', 'NIF N°', 'NIF no.'))}${field('nis', u('رقم التعريف الإحصائي (NIS)', 'NIS N°', 'NIS no.'))}${field('ai', u('رقم المادة (ART)', 'ART N°', 'ART no.'))}${field('bank', u('البنك', 'Banque', 'Bank'), `placeholder="${esc('AL SALAM')}"`)}${field('rib', u('الحساب البنكي (RIB)', 'RIB N°', 'RIB'))}</div>`
      + image('seal', u('الختم / الإمضاء (صورة شفافة PNG أفضل)', 'Cachet / signature (PNG transparent de préférence)', 'Stamp / signature (transparent PNG is best)')) + `<datalist id="inv_company"></datalist>`)
    + fold('idoc', u('الوثيقة', 'Document', 'Document'), `${['proforma', 'quote', 'order', 'delivery'].includes(ty) ? `<div class="row"><button type="button" class="outline" data-act="invconvert">🧾 ${u('إنشاء فاتورة من هذه الوثيقة', 'Créer la facture à partir de cette pièce', 'Create the invoice from this document')}</button></div>` : ''}${past.length ? `<p class="muted"><b>${u('انطلق من فاتورة سابقة (الرقم والتاريخ لا ينسخان)', 'Repartir d’une pièce précédente (sans le numéro ni la date)', 'Start from an earlier document (number and date are not copied)')}</b></p><div class="chips">${past.map(x => `<button type="button" class="chip" data-act="invcopy" data-v="${esc(x.id)}" dir="auto">${esc([x.k.client?.split('\n')[0], x.k.no, x.k.company].filter(Boolean).join(' — '))}</button>`).join('')}</div>` : ''}`
      + `<div class="grid2">${field('no', u('الرقم', 'Numéro', 'Number'), `placeholder="${esc(nextInvNo())}"`)}${field('place', u('المكان', 'Lieu', 'Place'), `placeholder="${esc(dl === 'ar' ? 'الجزائر' : 'Alger')}"`)}${docDate(dl, 'v.date', u('التاريخ', 'Date', 'Date'), k.date ?? '')}</div>`
      + (k.no?.trim() ? '' : `<div class="chips">${set('no', nextInvNo(), `${u('الرقم التالي', 'Numéro suivant', 'Next number')} : ${nextInvNo()}`, false)}</div>`))
    + fold('ipaid', u('حالة الدفع', 'Règlement', 'Payment'), `<div class="chips">${([['', u('غير مسددة', 'Non réglée', 'Unpaid')], ['partial', u('مسددة جزئيا', 'Acompte versé', 'Part paid')], ['paid', u('مسددة', 'Payée', 'Paid')]] as [string, string][]).map(([x, n]) => set('paid', x, n, (k.paid ?? '') === x)).join('')}</div>${k.paid === 'partial' ? `<div class="grid2">${field('paidAmt', u('المبلغ المدفوع', 'Montant versé', 'Amount paid'), 'inputmode="decimal"')}</div>` : ''}<p class="muted">${u('تظهر «مدفوعة» أو المتبقي على الورقة، وتُحصى الفواتير غير المسددة في الصفحة الرئيسية.', 'La mention « Payée » ou le reste à payer s’imprime ; les factures impayées sont comptées sur l’accueil.', '“Paid” or the remainder is printed; unpaid invoices are counted on the home page.')}</p>`)
    + fold('iclient', u('الزبون', 'Client', 'Client'), `<div class="chips">${getContacts().slice(0, 8).map(p => `<button type="button" class="chip" data-act="cbuse" data-v="${esc(p.id)}" dir="auto">📇 ${esc(p.name || '—')}</button>`).join('')}<button type="button" class="chip" data-act="cbsave">💾 ${u('حفظ هذا الزبون', 'Enregistrer ce client', 'Save this client')}</button></div><div class="grid2">${field('client', u('اسم الزبون', 'Client', 'Client'), 'list="inv_client"')}${field('caddr', u('العنوان', 'Adresse', 'Address'), 'list="inv_caddr"')}</div><datalist id="inv_client"></datalist><datalist id="inv_caddr"></datalist>`
      + info.map((x, n) => `<div class="invrow info"><b>+</b>${cell('cinfo', n, 'l', x.l, u('اسم الخانة', 'Libellé', 'Label'), `dir="${dir}"`)}${cell('cinfo', n, 'v', x.v, u('القيمة', 'Valeur', 'Value'), 'dir="auto"')}${tools('cinfo', n)}</div>`).join('')
      + `<div class="chips">${ideas.map(x => `<button type="button" class="chip" data-act="invidea" data-v="${esc(x)}">＋ ${esc(x)}</button>`).join('')}<button type="button" class="chip" data-act="invadd" data-v="cinfo">＋ ${u('خانة أخرى', 'Autre', 'Other')}</button></div>`
      + area('obj', u('الموضوع (يمكن كتابة عدة أسطر)', 'Objet (plusieurs lignes possibles)', 'Subject (several lines allowed)'), 2))
    + fold('ilines', u('الأسطر والمبالغ', 'Lignes et montants', 'Lines and amounts'), `<p class="muted">${u('الكمية × سعر الوحدة = مبلغ السطر. تُكتب المبالغ دون رسم.', 'Quantité × prix unitaire = total de la ligne. Les prix sont saisis hors taxe (HT).', 'Quantity × unit price = line total. Prices are entered before VAT.')}</p>${lines}`
      + `<p class="muted"><b>${u('الرسم على القيمة المضافة', 'TVA', 'VAT')}</b></p><div class="chips">${[['19', '19%'], ['9', '9%'], ['0', '0%']].map(([x, n]) => set('tva', x, n, rate === x)).join('')}${set('tva', '', u('بدون رسم', 'Sans TVA', 'No VAT'), rate === '')}</div>`
      + `<div class="grid2">${input('v.tva', u('نسبة الرسم %', 'Taux de TVA %', 'VAT rate %'), rate, '', 'inputmode="decimal" dir="auto"')}${field('discount', u('تخفيض (مبلغ أو %)', 'Remise (montant ou %)', 'Discount (amount or %)'), 'inputmode="decimal" placeholder="5%"')}${field('stamp', u('حق الطابع (مبلغ أو % من المجموع بكل الرسوم)', 'Droit de timbre (montant ou % du TTC)', 'Stamp duty (amount or % of the total)'), 'inputmode="decimal"')}</div>`
      + `<p class="muted">${u('البرنامج لا يفرض أي نسبة: اكتب النسبة أو المبلغ الواجب تطبيقه.', 'L’application n’impose aucun taux : saisissez le taux ou le montant à appliquer.', 'The app imposes no rate: type the rate or amount that applies.')}</p>`)
    + fold('iterms', u('الشروط والملاحظات', 'Conditions et mentions', 'Terms and notes'), `<div class="grid2">${field('validity', u('مدة صلاحية العرض', 'Validité de l’offre', 'Offer validity'))}${field('payment', u('طريقة الدفع', 'Mode de règlement', 'Payment method'))}${field('delay', u('أجل التسليم', 'Délai de livraison', 'Delivery time'))}</div>`
      + area('notes', u('ملاحظات (سطر لكل ملاحظة)', 'Mentions (une par ligne)', 'Notes (one per line)'), 3) + area('footer', u('أسطر إضافية أسفل الورقة', 'Lignes supplémentaires en bas de page', 'Extra footer lines'), 2))
    + `<div class="paysum" id="invSum">${invSummary()}</div>`
    + fold('ifields', u('الحقول: إظهار وتنسيق', 'Champs : affichage et mise en forme', 'Fields: show and format'), `<p class="muted">${u('علّم الحقل لإظهاره، وغيّر الخط العريض B والتسطير U وحجم الخط لكل حقل على حدة (تلقائي = حجم القالب). الحقول الفارغة لا تظهر أصلا.', 'Cochez un champ pour l’afficher ; gras B, souligné U et taille propres à chaque champ (auto = taille du modèle). Un champ vide n’est pas imprimé.', 'Tick a field to show it; bold B, underline U and size are set per field (auto = the template size). Empty fields are not printed.')}</p>`
      + [u('الترويسة', 'En-tête', 'Header'), u('الزبون', 'Client', 'Client'), u('الجدول', 'Tableau', 'Table'), u('أسفل الورقة', 'Bas de page', 'Bottom')].map((g, gi) => `<p class="muted"><b>${g}</b></p><div class="showrows">${INV_FIELDS.filter(f => f.g === gi).map(f => `<div class="showrow invfld"><span>${esc(u(...f.n))}</span>${f.hide ? `<label class="check" title="${u('إظهار', 'Afficher', 'Show')}"><input type="checkbox" data-bind="v.hide_${f.key}" ${invHidden(k, f.key) ? '' : 'checked'} aria-label="${esc(u(...f.n))}"></label>` : '<span></span>'}${f.key === 'seal' ? '<span></span>' : fmtBar(f.key, 'inv')}</div>`).join('')}</div>`).join(''))
    + fold('idesign', L('tabDesign'), `${toggle('signclient', u('خانة الزبون (موافقة / استلام)', 'Case du client (accord / réception)', 'Client box (approval / receipt)'), invClientSign(k))}`
      + `<div class="grid2"><label class="f"><span>${L('color')}</span><input type="color" data-bind="v.color" value="${invColor(k)}"></label><button type="button" class="outline" data-act="invcolor">${L('reset')}</button>`
      + `<label class="f"><span>${L('size')}: <output>${k.size || INV_SIZE}</output></span><input type="range" min="10" max="17" step="0.5" data-bind="v.size" value="${k.size || INV_SIZE}"></label>`
      + `<label class="f"><span>${L('font')}</span><select data-bind="v.font">${options(FONTS.filter(x => x[3] !== 'other').map(x => [x[0], x[1]] as [string, string]), k.font || (INV_TEMPLATES[T].serif ? 'times' : 'arial'))}</select></label>`
      + `<label class="f"><span>${u('كتابة المبالغ', 'Format des montants', 'Number format')}</span><select data-bind="v.numfmt">${k.type === 'chk' ? options([['', '474 115.00 (' + u('كما في الأصل', 'comme l’original', 'as the original') + ')'], ['space', '474 115,00'], ['comma', '474,115.00']], k.numfmt ?? '') : options([['', '1 200 000,00'], ['comma', '1,200,000.00']], k.numfmt ?? '')}</select></label></div>`
      + `<p class="muted">${u('عند إضافة أسطر كثيرة يصغر الخط تلقائيا لتبقى الفاتورة في صفحة واحدة.', 'Quand les lignes s’ajoutent, le texte rétrécit pour rester sur une page.', 'As lines are added the text shrinks to stay on one page.')}</p>` + autoBar('inv'));
}
/** Clickable earlier companies, clients and addresses. */
function invLists() {
  if (!doc || tab !== 'inv') return;
  const past = pastInvoices();
  const fill = (id: string, values: (string | undefined)[]) => { const el = $(`#${id}`); if (el) el.innerHTML = [...new Set(values.filter((x): x is string => !!x?.trim()))].map(x => `<option value="${esc(x)}">`).join(''); };
  fill('inv_company', past.map(x => x.k.company));
  fill('inv_client', past.map(x => x.k.client?.split('\n')[0]));
  fill('inv_caddr', past.map(x => x.k.caddr));
}
/** Live totals shown in the form, with the warnings that matter before printing. */
function invSummary() {
  const k = doc!.cv.inv, t = invTotals(k);
  const u = (ar: string, fr: string, en: string) => (ui === 'ar' ? ar : ui === 'fr' ? fr : en);
  const m = (c: number) => (t.bad ? '—' : `<span dir="ltr">${k.type === 'chk' ? chkMoney(c, k, true) : money(c, k.numfmt === 'comma' ? '' : 'space')}</span>`);
  const warn = t.bad ? u('⚠ مبلغ أو كمية أو نسبة غير مفهومة (باللون الأحمر): صححها ليظهر المجموع.', '⚠ Un montant, une quantité ou un taux est illisible (en rouge) : corrigez-le pour obtenir les totaux.', '⚠ An amount, quantity or rate cannot be read (red): fix it to get the totals.')
    : t.netHt < 0 ? u('⚠ التخفيض أكبر من المجموع.', '⚠ La remise dépasse le total.', '⚠ The discount exceeds the total.') : '';
  return `<span>${u('المجموع دون رسم', 'Total HT', 'Total excl. VAT')} <b>${m(t.ht)}</b></span>${t.hasTva ? `<span>${u('الرسم', 'TVA', 'VAT')} <b>${m(t.tva)}</b></span>` : ''}<span class="net">${u('المجموع بكل الرسوم', 'Total TTC', 'Total incl. VAT')} <b>${m(t.hasStamp ? t.net : t.ttc)}</b></span>${warn ? `<small>${warn}</small>` : ''}<small id="invPages"></small>`;
}
/** Says when the sheet no longer fits one A4 page. */
function invPageNote() {
  const out = $('#invPages');
  if (!out || tab !== 'inv') return;
  out.textContent = pageCount() > 1 && doc?.cv.inv.type !== 'chk' ? (ui === 'ar' ? '⚠ الفاتورة تتجاوز صفحة واحدة: صغّر الخط أو احذف أسطرا.' : ui === 'fr' ? '⚠ La pièce dépasse une page : réduisez le texte ou des lignes.' : '⚠ The document is longer than one page: reduce the text or some lines.') : '';
}

const attachCache = new Map<string, string>();
const attachIds = (cv: CV): string[] => { try { const a = JSON.parse(cv.x?.attach || '[]'); return Array.isArray(a) ? a.filter((i): i is string => typeof i === 'string') : []; } catch { return []; } };
/** Loads the client files chosen for this document, then redraws once. */
async function loadAttach() { if (!doc) return; const need = attachIds(doc.cv).filter(i => !attachCache.has(i)); if (!need.length) return; const m = await getFiles(need); m.forEach((v, k) => attachCache.set(k, v)); preview(); }
initDrag({ doc: () => doc, commit: () => { changed(); preview(); } });
const exCtx = (): ExCtx => ({ U, toast, doc: () => doc, kind: () => tab, kindName: tileName, lang: () => docLangNow(), commit: () => { changed(); preview(); }, refresh: () => form(), resumes: () => resumes, open: id => { const r = resumes.find(x => x.id === id); if (r) openEditor(r); } });
const baseHtml = () => (tab === 'talab' ? renderTalab(doc!.cv) : tab === 'honor' ? renderHonor(doc!.cv) : tab === 'sale' ? renderSale(doc!.cv) : tab === 'admin' ? renderAdmin(doc!.cv) : tab === 'pay' ? renderPay(doc!.cv) : tab === 'inv' ? renderInv(doc!.cv) : tab === 'letter' ? renderLetter(doc!.cv, doc!.lang) : renderCv(doc!.cv, doc!.lang));
const documentHtml = () => decorate(baseHtml(), doc!.cv, tab, attachCache);
/* ---------- pages ---------- */
/** Vertical page margin (mm) of the current document: pages after the first get it at the top, every page at the bottom. */
const pageMargin = () => (!doc ? 0 : tab === 'talab' ? Number(doc.cv.talab.margin) || 18 : tab === 'honor' || tab === 'sale' || tab === 'admin' ? 0 : tab === 'pay' || tab === 'inv' ? 12 : doc.cv.design.margin);
/** Automatic vertical page space (mm): used when the person has not typed a value in the page-space box. */
const autoPageSpace = () => Math.round(pageMargin() * 3.5) / 10;
/** Vertical page space (mm): the box in the document bar, else automatic. Top of later pages and bottom of every page; the first page's bottom gets it twice. */
const pageSpace = () => { const v = doc?.cv.pgpad; return v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Math.min(30, Math.max(0, Number(v))) : autoPageSpace(); };
/** Sets the paper size and the page-flow variables (width, height, usable height, top margin of later pages). */
function applyPaper() {
  const p = doc ? paperOf(doc.cv) : PAPERS.a4, pt = pageSpace(), s = document.documentElement.style;
  s.setProperty('--paper-w', `${p.w}mm`); s.setProperty('--paper-h', `${p.h}mm`); s.setProperty('--pt', `${pt}mm`); s.setProperty('--hc', `${Math.round((p.h - 2 * pt) * 10) / 10}mm`);
}
/**
 * Flows the document into columns exactly one page high and gives each column its own page frame (#paper .pg).
 * The text breaks between lines, never through one, and a page is never stretched: what does not fit goes to the next page.
 * Preview and print use the same frames, so they always agree.
 */
function paginate(html: string): string {
  applyPaper();
  const box = $('#paper')!;
  box.innerHTML = `<div class="pg"><div class="pgc">${html}</div></div>`;
  let pgc = box.querySelector<HTMLElement>('.pgc')!;
  // Chakouri invoice: find which rows start a page, then redraw with the table closed / reopened there (labels repeated).
  if (tab === 'inv' && doc?.cv.inv.type === 'chk') {
    for (let it = 0; it < 4; it++) {
      const st = parseFloat(getComputedStyle(pgc).columnGap) || 0, pr = pgc.getBoundingClientRect(), sc = pr.width / (pgc.clientWidth || 1), step = ((pgc.clientWidth || 1) + st) * sc;
      const rows = Array.from(pgc.querySelectorAll<HTMLElement>('tr[data-chk]')), nb: number[] = [];
      let last = 0;
      rows.forEach(r => { const c = Math.max(0, Math.round((r.getBoundingClientRect().left - pr.left) / step)); if (c !== last) nb.push(Number(r.dataset.chk)); last = c; });
      if (nb.join() === getChkBreaks().join()) break;
      setChkBreaks(nb); html = documentHtml();
      box.innerHTML = `<div class="pg"><div class="pgc">${html}</div></div>`; pgc = box.querySelector<HTMLElement>('.pgc')!;
    }
  }
  const gap = parseFloat(getComputedStyle(pgc).columnGap) || 0, w = pgc.clientWidth || 1;
  const n = Math.min(60, Math.max(1, Math.round((pgc.scrollWidth + gap) / (w + gap))));
  const mode = doc?.cv.pagenum ?? '', num = mode === 'on' || (mode === '' && n > 1), pl = docLangNow();
  // The page border / side band is drawn on the page frame, which cannot read a variable set on the document inside it.
  const fc = /data-frame="[^"]*" style="--fc:(#[0-9a-fA-F]{3,6})/.exec(html)?.[1], fcs = fc ? `;--fc:${fc}` : '';
  // The navy sidebar must run down every page, also where the last page's text ends early.
  const nv = /class="cvpage[^"]*l-navy[^"]*"[^>]*style="--accent:(#[0-9a-fA-F]{6})/.exec(html)?.[1], nvg = /class="cvpage[^"]*l-navy[^"]*"[^>]*--gold:(#[0-9a-fA-F]{6})/.exec(html)?.[1], nvs = nv ? `;--nv:${nv}${nvg ? `;--gold-pg:${nvg}` : ''}` : '';
  return Array.from({ length: n }, (_, i) => `<div class="pg${i ? ' pg2' : ''}" style="--i:${i}${fcs}${nvs}"><div class="pgc">${html}</div>${doc ? overlays(doc.cv, i, n) : ''}${num ? `<div class="pgn" dir="${pl === 'ar' ? 'rtl' : 'ltr'}">${pl === 'ar' ? 'صفحة' : 'Page'} ${i + 1} / ${n}</div>` : ''}</div>`).join('');
}
/** Language of the document being edited (page numbers, Word footer). */
const docLangNow = (): 'ar' | 'fr' | 'en' => !doc ? 'fr' : tab === 'inv' ? invLang(doc.cv.inv) : tab === 'pay' ? payLang(doc.cv.pay) : tab === 'talab' ? docLang(doc.cv.talab) : tab === 'honor' ? docLang(doc.cv.honor) : tab === 'sale' ? docLang(doc.cv.sale) : tab === 'admin' ? docLang(doc.cv.admin) : doc.lang === 'ar' || doc.lang === 'en' ? doc.lang : 'fr';
/** Tells the Word export to add a "Page x / y" footer (always, or when the preview has several pages). */
const pageMeta = () => { const m = doc?.cv.pagenum ?? ''; return m === 'on' || (m === '' && pageCount() > 1) ? `<meta name="pagenum" content="${docLangNow()}">` : ''; };
const pageCount = () => document.querySelectorAll('#paper .pg').length;
const paperCss = () => { const p = doc ? paperOf(doc.cv) : PAPERS.a4; return `${p.w}mm ${p.h}mm`; };
function preview() {
  if (!doc || !$('#paper')) return;
  $('#paper')!.innerHTML = paginate(documentHtml());
  const pi = $('#padInp') as HTMLInputElement | null; if (pi) pi.placeholder = String(autoPageSpace());
  // A picture that loads late can change the height: lay the pages out again once.
  $('#paper')!.querySelectorAll('img').forEach(i => { if (!i.complete) i.addEventListener('load', schedulePreview, { once: true }); });
  fit(); score(); updateProgress(); payPageNote(); payLists(); invPageNote(); invLists();
}
let zoom = Math.min(4, Math.max(0.4, Number(pref('zoom', '1')) || 1));
/** The sheet fills the preview width at 100%; the zoom factor multiplies that and the area scrolls. */
function fit() {
  const area = $('.previewarea'), box = $('#fit'), paper = $('#paper');
  if (!area || !box || !paper || !area.clientWidth) return;
  const cs = getComputedStyle(area), avail = area.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  const pw = Math.max(1, paper.offsetWidth || 794), scale = Math.min(1, avail / pw) * zoom;
  paper.style.transform = `scale(${scale})`;
  box.style.width = `${pw * scale}px`;
  box.style.height = `${paper.offsetHeight * scale}px`;
  const label = $('.zoomval'); if (label) label.textContent = `${Math.round(zoom * 100)}%`;
}
/** Zooms around a point of the preview so what is under the mouse stays there. */
function setZoom(next: number, clientX?: number, clientY?: number) {
  const area = $('.previewarea'), box = $('#fit'); if (!area || !box) return;
  const r = box.getBoundingClientRect(), a = area.getBoundingClientRect();
  const x = clientX ?? a.left + a.width / 2, y = clientY ?? a.top + a.height / 2;
  const before = zoom;
  zoom = Math.min(4, Math.max(0.4, Math.round(next * 100) / 100));
  setPref('zoom', String(zoom));
  fit();
  const grow = zoom / before - 1, now = box.getBoundingClientRect();
  area.scrollLeft += now.left - r.left + (x - r.left) * grow;
  area.scrollTop += now.top - r.top + (y - r.top) * grow;
}
app.addEventListener('wheel', e => {
  if (!e.ctrlKey || !(e.target as Element).closest?.('.previewarea')) return;
  e.preventDefault(); // otherwise the whole window would zoom too
  setZoom(zoom * Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0015), e.clientX, e.clientY);
}, { passive: false });
addEventListener('resize', fit);
function score() {
  const el = $('#score'); if (!el) return;
  const { cv } = doc!, p = cv.personal;
  const items = (type: string) => cv.sections.filter(s => s.type === type).flatMap(s => s.items).filter(i => i.title).length;
  const checks: [string, boolean][] = [['tipName', !!(p.first && p.last)], ['tipJob', !!p.job], ['tipContact', !!(p.phone || p.email)], ['tipProfile', cv.sections.some(s => s.type === 'profile' && s.text.trim().length > 30)], ['tipEducation', items('education') > 0], ['tipExperience', items('experience') > 0], ['tipSkills', items('skills') >= 3], ['tipLanguages', items('languages') > 0]];
  const pct = Math.round(100 * checks.filter(c => c[1]).length / checks.length);
  const next = checks.find(c => !c[1]);
  el.innerHTML = `<div><b>${L('score')}: ${pct}%</b>${next ? `<small>${L(next[0])}</small>` : ''}</div><progress max="100" value="${pct}"></progress>`;
}
function printDoc() {
  if (!doc) return;
  // The printed pages are the preview frames themselves, so the page breaks are the ones on screen.
  preview();
  printRoot.innerHTML = `<style>@page{size:${paperCss()};margin:0}</style>${$('#paper')!.innerHTML}`;
}
addEventListener('beforeprint', printDoc);
function download(name: string, data: string, type: string) { downloadBlob(name, new Blob([data], { type })); }
function downloadBlob(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const fileBase = () => {
  const cv = doc!.cv, name = tab === 'talab' ? talabValues(cv).name : tab === 'honor' ? honorValues(cv).name : tab === 'sale' ? saleValues(cv).aName : tab === 'admin' ? adminValues(cv).aName : tab === 'pay' ? cv.pay.name ?? '' : fullName(cv);
  if (tab === 'inv') return [INV_TYPES[invType(cv.inv)].name[invLang(cv.inv) === 'ar' ? 0 : 1], cv.inv.no, cv.inv.client?.split('\n')[0]].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, '-');
  if (tab === 'pay') return [payLang(cv.pay) === 'ar' ? 'كشف الراتب' : 'Fiche de paie', name, cv.pay.period].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, '-');
  const dl = docLang(tab === 'honor' ? cv.honor : tab === 'sale' ? cv.sale : tab === 'admin' ? cv.admin : cv.talab);
  const label = tab === 'talab' ? { ar: 'طلب خطي', fr: 'Demande', en: 'Request' }[dl] : tab === 'honor' ? { ar: 'تصريح شرفي', fr: 'Déclaration sur l’honneur', en: 'Honour declaration' }[dl] : tab === 'sale' ? { ar: 'تصريح بالبيع', fr: 'Déclaration de vente', en: 'Declaration of sale' }[dl] : tab === 'admin' ? ADMIN[adminType(cv.admin)].name[dl === 'fr' ? 1 : 0] : '';
  return (label ? (name ? `${label} - ${name}` : label) : name || 'CV').replace(/[\\/:*?"<>|]+/g, '-');
}
/** Word export: a plain single-column document that stays easy to edit. */
/** The styles of the written request (the same rules as the screen: paragraph spacing, first-line indent, centred addressee…) for its Word file. */
const TALAB_WORD_CSS = (lh: number) => `.talab p{margin:0 0 .6em}.talab .tl-state{margin-bottom:max(1.4em,${lh}em)}.tl-top{border-collapse:collapse}.tl-top td{padding:0;vertical-align:top}.tl-top td:last-child{text-align:left;white-space:nowrap}.talab .tl-to{margin:1.8em 0 1.4em;text-align:center}.talab ul{margin:0 0 .8em;padding-inline-start:2em}.talab .tl-hello{margin-top:1em}.talab li{margin-bottom:.2em}.talab .tl-p{text-align:justify;text-indent:2.5em}.talab .tl-sign{margin-top:2.5em;text-align:left;padding-inline-end:6mm}`;
/** Word cannot be asked where it breaks pages, so for the Chakouri table the page breaks are computed here from the measured row heights
 *  and Word's own page body (paper minus 10 mm top and bottom), with a small safety margin; the rows get fixed heights in the export. */
function wordHtml(): string {
  if (tab !== 'inv' || doc?.cv.inv.type !== 'chk') return wordHtml0();
  const saved = getChkBreaks();
  try {
    const pgc = document.querySelector<HTMLElement>('#paper .pg .pgc'), p = doc ? paperOf(doc.cv) : PAPERS.a4;
    if (pgc) {
      const sc = pgc.getBoundingClientRect().width / (pgc.clientWidth || 1) || 1, top0 = pgc.getBoundingClientRect().top;
      const rows = Array.from(pgc.querySelectorAll<HTMLElement>('tr[data-chk]'));
      const cap = ((p.h - 20) * 96 / 25.4) * 0.955, nb: number[] = [];
      let used = rows.length ? (rows[0].getBoundingClientRect().top - top0) / sc : 0;
      rows.forEach((r, i) => { const h = r.getBoundingClientRect().height / sc; if (i && used + h > cap) { nb.push(Number(r.dataset.chk)); used = 0; } used += h; });
      setChkBreaks(nb);
    }
    return wordHtml0();
  } finally { setChkBreaks(saved); }
}
function wordHtml0(): string {
  const { cv, lang } = doc!, dir = lang === 'ar' ? 'rtl' : 'ltr';
  if (tab === 'talab') {
    const k = cv.talab, stack = fontStack(k.font || (docLang(k) === 'ar' ? 'naskh' : 'times')).replace(/"/g, "'");
    const wl = docLang(k), wd = wl === 'ar' ? 'rtl' : 'ltr';
    return `\uFEFF<!doctype html><html dir="${wd}" lang="${wl}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:${Number(k.margin) || 18}mm}body{font-family:${stack};font-size:${(Number(k.size) || 15) * 0.75}pt;line-height:${Number(k.line) || 1.8}}table{width:100%}${TALAB_WORD_CSS(Number(k.line) || 1.8)}</style></head><body dir="${wd}">${decorate(renderTalab(cv, true), cv, tab, attachCache, true)}</body></html>`;
  }
  if (tab === 'inv') { const sl = invLang(cv.inv), sd = sl === 'ar' ? 'rtl' : 'ltr'; return `\uFEFF<!doctype html><html dir="${sd}" lang="${sl}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:10mm 14mm}table{width:100%}</style></head><body dir="${sd}">${decorate(renderInv(cv, true), cv, tab, attachCache, true)}</body></html>`; }
  if (tab === 'pay') { const sl = payLang(cv.pay), sd = sl === 'ar' ? 'rtl' : 'ltr'; return `\uFEFF<!doctype html><html dir="${sd}" lang="${sl}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:10mm 14mm}table{width:100%}</style></head><body dir="${sd}">${decorate(renderPay(cv, true), cv, tab, attachCache, true)}</body></html>`; }
  if (tab === 'admin') { const sl = adminLang(cv.admin), sd = sl === 'ar' ? 'rtl' : 'ltr', side = Number(cv.admin.margin) || ADMIN_DEFAULTS.margin; return `\uFEFF<!doctype html><html dir="${sd}" lang="${sl}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:12mm ${side}mm}table{width:100%}</style></head><body dir="${sd}">${decorate(renderAdmin(cv, true), cv, tab, attachCache, true)}</body></html>`; }
  if (tab === 'sale') { const sl = docLang(cv.sale), sd = sl === 'ar' ? 'rtl' : 'ltr', side = Number(cv.sale.margin) || SALE_DEFAULTS.margin; return `\uFEFF<!doctype html><html dir="${sd}" lang="${sl}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:12mm ${side}mm}table{width:100%}</style></head><body dir="${sd}">${decorate(renderSale(cv, true), cv, tab, attachCache, true)}</body></html>`; }
  if (tab === 'honor') { const hl = docLang(cv.honor), hd = hl === 'ar' ? 'rtl' : 'ltr'; return `\uFEFF<!doctype html><html dir="${hd}" lang="${hl}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:8.5mm}table{width:100%}</style></head><body dir="${hd}">${decorate(renderHonor(cv, true), cv, tab, attachCache, true)}</body></html>`; }
  const official = TEMPLATES[cv.design.template][3].startsWith('official');
  const bw = (key: string, html: string, def: boolean) => ((cv.bold[key] ?? def) ? `<b>${html}</b>` : html);
  const plain = (key: string) => (cv.bold[key] === false ? ' style="font-weight:normal"' : '');
  const nl = (v: string) => esc(v).replace(/\n/g, '<br>');
  const sep = lang === 'ar' ? '، ' : ', ';
  const row = (k: string, v: string) => `<tr><td width="33%" valign="top">${k}</td><td valign="top">${v}</td></tr>`;
  const table = (rows: string) => `<table width="100%" dir="${dir}" cellpadding="3">${rows}</table>`;
  const px = (mm: number) => Math.round(mm * 3.78);
  const photo = cv.personal.photo ? `<img src="${esc(cv.personal.photo)}" width="${cv.design.photoW ? px(cv.design.photoW) : 110}" height="${cv.design.photoH ? px(cv.design.photoH) : 110}">` : '';
  const section = (s: Section) => {
    const kind = KINDS[s.type], id = s.id;
    let inner = '';
    if (kind === 'text') inner = s.text ? `<p>${bw('x.' + id, nl(s.text), false)}</p>` : '';
    else if (!s.items.length) inner = '';
    else if (kind === 'entries') inner = official
      ? table(s.items.map(i => row(bw('d.' + id, esc(range(i, cv, lang)), true), `${bw('t.' + id, esc(i.title), true)}<br>${bw('o.' + id, esc([i.org, i.city].filter(Boolean).join(sep)), false)}${i.desc ? '<br>' + bw('x.' + id, nl(i.desc), false) : ''}`)).join(''))
      : s.items.map(i => `<p>${bw('t.' + id, esc(i.title), true)} ${bw('d.' + id, esc(range(i, cv, lang)), false)}<br>${bw('o.' + id, esc([i.org, i.city].filter(Boolean).join(sep)), false)}<br>${bw('x.' + id, nl(i.desc), false)}</p>`).join('');
    else if (kind === 'levels') inner = official
      ? table(s.items.map(i => row(bw('t.' + id, esc(i.title), false), esc(levelName(i.level, lang)))).join(''))
      : `<ul>${s.items.map(i => `<li>${bw('t.' + id, esc(i.title), false)}${i.level ? ` (${levelName(i.level, lang)})` : ''}</li>`).join('')}</ul>`;
    else inner = `<ul>${s.items.map(i => `<li>${bw('t.' + id, esc(i.title), false)}</li>`).join('')}</ul>`;
    return inner ? `<h2${plain('h.' + id)}>${esc(heading(s, lang))}</h2>${inner}` : '';
  };
  const body = tab === 'letter' ? renderLetter(cv, lang)
    : official ? `<h1 align="center"${plain('c.title')}>${esc(docTitle(cv, lang))}</h1>${photo ? `<p align="center">${photo}</p>` : ''}<h2>${L2('personal', lang)}</h2>${table(officialRows(cv, lang).map(([k, v, key]) => row(bw('l.' + key, esc(k), true), bw('v.' + key, esc(v), false))).join(''))}${cv.sections.map(section).join('')}`
    : `${photo}<h1${plain('v.name')}>${esc(fullName(cv))}</h1><p>${bw('v.job', esc(cv.personal.job), true)}</p><p>${contactRows(cv, lang).map(([k, v, key]) => `${bw('l.' + key, esc(k), false)}: ${bw('v.' + key, esc(v), false)}`).join('<br>')}</p>${cv.sections.map(section).join('')}`;
  return `\uFEFF<!doctype html><html dir="${dir}" lang="${lang}"><head><meta charset="utf-8">${pageMeta()}<style>@page{size:${paperCss()};margin:${cv.design.margin}mm}body{font-family:${fontStack(cv.design.font).replace(/"/g, "'")};font-size:${cv.design.size * 1.1}pt;line-height:${cv.design.line}}h2{margin-top:${cv.design.spacing * 14}pt}h1{font-size:22pt;margin:0}h2{font-size:1.2em;color:${accent(cv)};border-bottom:1px solid #999}.pre{white-space:pre-wrap}</style></head><body dir="${dir}">${body}</body></html>`;
}

/* ---------- photo crop ---------- */
const PRESETS: [number, number][] = [[30, 30], [35, 35], [30, 40], [35, 45], [40, 50]];
type CropOpts = { W: number; H: number; /** longest side of the result in pixels (default: sharp enough to print) */ maxSide?: number; onApply: (photo: string, orig: string, W: number, H: number) => void };
/** Opens the crop dialog for an image: drag to move, slider/wheel to zoom, rotate, pick the printed size in mm. Nothing is placed until "Apply". Used by the resume photo and by the clients book. */
function openCropper(src: string, opt: CropOpts) {
  const img = new Image();
  img.onerror = () => toast('Image?');
  img.onload = () => {
    const k = Math.min(1, 2000 / Math.max(img.width, img.height));
    let S = document.createElement('canvas');
    S.width = Math.max(1, Math.round(img.width * k)); S.height = Math.max(1, Math.round(img.height * k));
    const g0 = S.getContext('2d')!; g0.imageSmoothingQuality = 'high'; g0.fillStyle = '#fff'; g0.fillRect(0, 0, S.width, S.height); g0.drawImage(img, 0, 0, S.width, S.height);
    let W = opt.W, H = opt.H, zoom = 1, cx = S.width / 2, cy = S.height / 2;
    const BOX = 320, PAD = 14;
    const box = document.body.appendChild(document.createElement('div'));
    box.className = 'modal';
    box.innerHTML = `<div role="dialog" class="cropbox"><h3>${L('cropTitle')}</h3><canvas id="cropCv" width="${BOX}" height="${BOX}"></canvas><small class="muted">${L('cropHint')}</small>`
      + `<div class="grid3"><label class="f"><span>${L('ratio')}</span><select id="cropPreset">${PRESETS.map(([w, h]) => `<option value="${w},${h}">${w} × ${h}${w === 35 && h === 45 ? ` · ${L('idPhoto')}` : ''}</option>`).join('')}<option value="">${L('customSize')}</option></select></label>`
      + `<label class="f"><span>${L('widthMm')}</span><input id="cropW" type="number" min="10" max="70" step="1"></label><label class="f"><span>${L('heightMm')}</span><input id="cropH" type="number" min="10" max="90" step="1"></label></div>`
      + `<label class="f"><span>${L('zoom')}</span><input id="cropZ" type="range" min="1" max="4" step="0.01" value="1"></label>`
      + `<div class="row"><button class="outline" data-c="rot">⟳ ${L('rotate')}</button><span class="grow"></span><button class="primary" data-c="ok">${L('apply')}</button><button class="outline" data-c="no">${L('no')}</button></div></div>`;
    const canvas = box.querySelector<HTMLCanvasElement>('#cropCv')!, g = canvas.getContext('2d')!;
    const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!;
    const geom = () => {
      const a = W / H, inner = BOX - 2 * PAD, fw = a >= 1 ? inner : inner * a, fh = a >= 1 ? inner / a : inner;
      return { fw, fh, s: Math.max(fw / S.width, fh / S.height) * zoom };
    };
    const clampC = () => { const { fw, fh, s } = geom(), vw = fw / s, vh = fh / s; cx = Math.min(Math.max(cx, vw / 2), S.width - vw / 2); cy = Math.min(Math.max(cy, vh / 2), S.height - vh / 2); };
    const draw = () => {
      clampC();
      const { fw, fh, s } = geom(), fx = (BOX - fw) / 2, fy = (BOX - fh) / 2;
      g.fillStyle = '#222'; g.fillRect(0, 0, BOX, BOX);
      g.drawImage(S, BOX / 2 - cx * s, BOX / 2 - cy * s, S.width * s, S.height * s);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.rect(0, 0, BOX, BOX); g.rect(fx, fy, fw, fh); g.fill('evenodd');
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(fx, fy, fw, fh);
    };
    // Portraits start nearer the top so the face stays in frame.
    const recenter = () => { cx = S.width / 2; const { fh, s } = geom(), vh = fh / s; cy = S.height > vh ? vh / 2 + (S.height - vh) * 0.2 : S.height / 2; };
    const sync = () => { q<HTMLInputElement>('#cropW').value = String(W); q<HTMLInputElement>('#cropH').value = String(H); q<HTMLSelectElement>('#cropPreset').value = PRESETS.some(([w, h]) => w === W && h === H) ? `${W},${H}` : ''; };
    const rotate = () => {
      const R = document.createElement('canvas'); R.width = S.height; R.height = S.width;
      const r = R.getContext('2d')!; r.translate(R.width, 0); r.rotate(Math.PI / 2); r.drawImage(S, 0, 0);
      const ncx = S.height - cy, ncy = cx; S = R; cx = ncx; cy = ncy; draw();
    };
    const apply = () => {
      const { fw, fh, s } = geom(), vw = fw / s, vh = fh / s, ppm = Math.min(20, (opt.maxSide ?? 900) / Math.max(W, H));
      const out = Object.assign(document.createElement('canvas'), { width: Math.round(W * ppm), height: Math.round(H * ppm) });
      const o = out.getContext('2d')!; o.imageSmoothingQuality = 'high'; o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height);
      o.drawImage(S, cx - vw / 2, cy - vh / 2, vw, vh, 0, 0, out.width, out.height);
      // The original is kept by the caller when it wants to redo the crop later.
      opt.onApply(out.toDataURL('image/jpeg', 0.93), S.toDataURL('image/jpeg', 0.85), W, H);
    };
    box.addEventListener('input', e => {
      const el = e.target as HTMLInputElement;
      if (el.id === 'cropW' || el.id === 'cropH') {
        const v = +el.value, [lo, hi] = el.id === 'cropW' ? [10, 70] : [10, 90];
        if (el.value === '' || !Number.isFinite(v) || v < lo || v > hi) return;
        if (el.id === 'cropW') W = v; else H = v;
        q<HTMLSelectElement>('#cropPreset').value = PRESETS.some(([w, h]) => w === W && h === H) ? `${W},${H}` : '';
        draw();
      } else if (el.id === 'cropZ') { zoom = +el.value; draw(); }
    });
    box.addEventListener('change', e => { const el = e.target as HTMLSelectElement; if (el.id === 'cropPreset' && el.value) { [W, H] = el.value.split(',').map(Number); sync(); draw(); } });
    let drag: { x: number; y: number } | null = null;
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const r = canvas.getBoundingClientRect(), f = BOX / r.width, { s } = geom();
      cx -= (e.clientX - drag.x) * f / s; cy -= (e.clientY - drag.y) * f / s; drag = { x: e.clientX, y: e.clientY }; draw();
    });
    const release = () => { drag = null; };
    canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(4, Math.max(1, zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); q<HTMLInputElement>('#cropZ').value = String(zoom); draw(); }, { passive: false });
    box.addEventListener('click', e => {
      if (e.target === box) { box.remove(); return; }
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]'); if (!b) return;
      if (b.dataset.c === 'rot') { rotate(); return; }
      if (b.dataset.c === 'ok') apply();
      box.remove();
    });
    sync(); recenter(); draw();
  };
  img.src = src;
}
/** The resume photo: the size starts from the design (square for side layouts), the result goes to the resume. */
function openCrop(src: string) {
  if (!doc) return;
  const d = doc.cv.design, sideLayout = TEMPLATES[d.template][3].startsWith('side'), navyLayout = TEMPLATES[d.template][3].includes('navy');
  openCropper(src, { W: d.photoW || (navyLayout ? 50 : sideLayout ? 38 : 30), H: d.photoH || (navyLayout ? 50 : sideLayout ? 38 : 30), onApply: (photo, orig, W, H) => {
    if (!doc) return;
    doc.cv.personal.photo = photo;
    doc.cv.personal.photoOrig = orig; // kept so the crop can be redone later
    doc.cv.design.photoW = W; doc.cv.design.photoH = H;
    changed(); form();
  } });
}

/* ---------- suggestions ---------- */
const sectionOf = (el: Element): Section | undefined => { const n = el.closest<HTMLElement>('[data-sec]')?.dataset.sec; return n === undefined ? undefined : doc?.cv.sections[+n]; };
const itemOf = (el: Element): Item | undefined => { const n = el.closest<HTMLElement>('[data-item]')?.dataset.item; return n === undefined ? undefined : sectionOf(el)?.items[+n]; };
let sgField: HTMLInputElement | HTMLTextAreaElement | null = null;
/** Saved suggestions are kept apart per field, section type and resume language. */
const sgLang = (field: Element): Lang => ((field as HTMLElement).dataset.sg!.startsWith('s.') ? docLang(doc!.cv.sale) : (field as HTMLElement).dataset.sg!.startsWith('x.') ? adminLang(doc!.cv.admin) : /^[kh]\./.test((field as HTMLElement).dataset.sg!) ? 'ar' : doc!.lang);
const mineKey = (field: Element) => `${sgLang(field)}|${(field as HTMLElement).dataset.sg}|${sectionOf(field)?.type ?? ''}`;
/** Suggestions can be switched off one field at a time (by suggestion key); the choice is kept on the device. */
const sgOffList = (): string[] => { try { const a = JSON.parse(pref('sgOff', '[]')); return Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };
function toggleSuggestions(key: string) { const l = sgOffList(), on = l.includes(key); setPref('sgOff', JSON.stringify(on ? l.filter(x => x !== key) : [...l, key])); }
function showSuggestions(field: HTMLInputElement | HTMLTextAreaElement) {
  if (!doc) return;
  sgField = field;
  let box = $('#sg');
  if (!box) box = Object.assign(document.createElement('div'), { id: 'sg' });
  const key = field.dataset.sg!;
  const ctx: Ctx = { cv: doc.cv, lang: sgLang(field), resumes: resumes.filter(r => r.id !== doc!.id), section: sectionOf(field), item: itemOf(field) };
  const saved = mine.get(mineKey(field));
  const have = key === 'add' ? (ctx.section?.items ?? []).map(i => i.title) : [];
  const own = saved.filter(x => !have.includes(x));
  const list = suggest(key, field.value, ctx).filter(x => !saved.includes(x));
  const chip = (x: string) => { const on = isChosen(key, field.value, x); return `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="use" data-v="${esc(x)}" dir="auto">${on ? '✓ ' : ''}${esc(x)}</button>`; };
  const host = field.closest('.adder') ?? field.closest('label') ?? field;
  if (host.nextElementSibling !== box) host.after(box);
  const off = sgOffList().includes(key), toggle = `<button type="button" class="chip sgtoggle" data-act="sgtoggle" aria-pressed="${!off}">${off ? `▶ ${U('تشغيل الاقتراحات لهذا الحقل', 'Activer les suggestions pour ce champ', 'Turn suggestions on for this field')}` : `⏸ ${U('إيقاف الاقتراحات لهذا الحقل', 'Désactiver les suggestions pour ce champ', 'Turn suggestions off for this field')}`}</button>`;
  if (off) { box.className = 'off'; box.innerHTML = `<div class="sghead"><small>${L('ideas')} — ${U('متوقفة', 'désactivées', 'off')}</small>${toggle}</div>`; return; }
  box.className = ['text', 'i.desc', 'l.body', 'k.body', 'k.recipient', 'k.subject', 'h.body'].includes(key) ? 'long' : '';
  const draft = box.querySelector<HTMLInputElement>('.minein');
  const typed = draft && draft.dataset.for === mineKey(field) ? draft.value : '';
  box.innerHTML = `<div class="sghead"><small>${L('ideas')}</small>${toggle}</div><div class="sglist">${own.map(x => `<span class="mine">${chip(x)}<button type="button" class="chip del" data-act="unsave" data-v="${esc(x)}" aria-label="${L('delete')}">✕</button></span>`).join('')}${list.map(chip).join('')}</div><div class="minerow"><input class="minein" data-for="${esc(mineKey(field))}" placeholder="${L('mineNew')}" value="${esc(typed)}" dir="auto"><button type="button" class="chip" data-act="savemine">${L('mineSave')}</button>${key === 'add' ? '' : `<button type="button" class="chip" data-act="savefield">${L('mineFromField')}</button>`}</div>`;
}
function useSuggestion(value: string) {
  const field = sgField;
  if (!field?.isConnected || !doc) return;
  const key = field.dataset.sg!;
  if (key === 'add') { addTag(sectionOf(field)!, value); return; }
  const scroll = $('#sg .sglist')?.scrollTop ?? 0;
  const cursor = field.selectionStart ?? undefined;
  const before = field.value.length;
  field.value = applySuggestion(key, field.value, value, sgLang(field), key === 'l.body' ? cursor : undefined);
  if (key === 'l.body' && cursor !== undefined) { const at = Math.max(0, cursor + field.value.length - before); field.setSelectionRange(at, at); }
  field.dispatchEvent(new Event('input', { bubbles: true }));
  showSuggestions(field);
  const listEl = $('#sg .sglist'); if (listEl) listEl.scrollTop = scroll;
}
function saveMine(value: string) {
  if (!sgField?.isConnected || !value.trim()) return;
  mine.add(mineKey(sgField), value.trim());
  const draft = $<HTMLInputElement>('#sg .minein'); if (draft) draft.value = '';
  showSuggestions(sgField);
  toast(L('mineSaved'));
}
function addTag(s: Section, value: string) {
  const title = value.trim(); if (!title) return;
  if (!s.items.some(i => i.title.toLowerCase() === title.toLowerCase())) s.items.push(newItem({ title }));
  const n = doc!.cv.sections.indexOf(s);
  changed(); form();
  const again = $<HTMLInputElement>(`[data-sec="${n}"] .addinput`);
  if (again) { again.focus({ preventScroll: true }); showSuggestions(again); }
}

/* ---------- extras: templates, text prompt, progress, print check, batch print, history, form zoom ---------- */
type Tpl = { id: string; name: string; kind: string; content: Record<string, unknown> };
const getTpls = (): Tpl[] => { try { const a = JSON.parse(pref('templates', '[]')); return Array.isArray(a) ? a.filter(x => x && typeof x.id === 'string' && typeof x.name === 'string' && x.content && KIND_COLOR[x.kind]) : []; } catch { return []; } };
const setTpls = (l: Tpl[]) => setPref('templates', JSON.stringify(l));
function tplsBlock(): string {
  const l = getTpls(); if (!l.length) return '';
  return `<section class="tpls" aria-label="${U('قوالبي', 'Mes modèles', 'My templates')}"><h3>${U('قوالبي', 'Mes modèles', 'My templates')}</h3>${l.map(x => `<span class="tplchip" style="--c:${KIND_COLOR[x.kind]}"><button type="button" data-act="usetpl" data-v="${esc(x.id)}" title="${U('وثيقة جديدة من هذا القالب', 'Nouveau document depuis ce modèle', 'New document from this template')}">${esc(x.name)}</button><button type="button" data-act="deltpl" data-v="${esc(x.id)}" aria-label="${L('delete')}">✕</button></span>`).join('')}</section>`;
}
function askText(message: string, value = '', secret = false): Promise<string | null> {
  return new Promise(resolve => {
    const box = document.body.appendChild(document.createElement('div')); box.className = 'modal';
    box.innerHTML = `<div role="dialog"><p>${esc(message)}</p><input class="textin" type="${secret ? 'password' : 'text'}" value="${esc(value)}" autocomplete="off"><div class="btns"><button class="primary" data-v="1">${L('yes')}</button><button class="outline" data-v="">${L('no')}</button></div></div>`;
    const input = box.querySelector('input')!, done = (ok: boolean) => { const v = input.value; box.remove(); resolve(ok ? v : null); };
    box.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b) done(!!b.dataset.v); });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(true); } else if (e.key === 'Escape') done(false); });
    input.focus(); input.select();
  });
}
/** Press a button of the app from code (used by the quick-search commands). */
function fire(act: string, v = '') { const b = Object.assign(document.createElement('button'), { hidden: true }); b.dataset.act = act; b.dataset.v = v; app.appendChild(b); b.click(); b.remove(); }
/** The boxes a finished document is expected to have, per tab. */
const REQ: Record<string, string[]> = {
  cv: ['p.first', 'p.last', 'p.job', 'p.phone'], talab: ['k.name', 'k.birthDate', 'k.address', 'k.phone', 'k.recipient'], honor: ['h.name', 'h.birthDate', 'h.birthPlace', 'h.idNo', 'h.city'],
  sale: ['s.aName', 's.bName', 's.make'], admin: ['x.aName'], pay: ['y.company', 'y.name', 'y.job', 'y.period'], inv: ['v.company', 'v.client', 'v.no', 'v.date'],
};
function bindValue(bind: string): string {
  if (!doc) return '';
  const [sc, key] = bind.split('.'), cv = doc.cv;
  const src: Record<string, Record<string, string>> = { p: cv.personal, k: talabValues(cv) as Record<string, string>, h: honorValues(cv) as Record<string, string>, s: cv.sale, x: cv.admin, y: cv.pay, v: cv.inv };
  return String(src[sc]?.[key] ?? '').trim();
}
function missingFields(): { bind: string; label: string }[] {
  if (!doc || !$('#form')) return [];
  return (REQ[tab] ?? []).filter(b => $(`[data-bind="${b}"]`) && !bindValue(b)).map(b => ({ bind: b, label: ($(`[data-bind="${b}"]`)!.closest('label')?.querySelector('span')?.textContent ?? b).replace(/[:：]\s*$/, '').trim() }));
}
const progHtml = () => (REQ[tab] ? '<div class="prog" id="prog"></div>' : '');
function updateProgress() {
  const el = $('#prog'); if (!el || !doc) return;
  const all = (REQ[tab] ?? []).filter(b => $(`[data-bind="${b}"]`)), miss = missingFields(), pct = all.length ? Math.round(100 * (all.length - miss.length) / all.length) : 100;
  el.innerHTML = `<div class="ptop"><b>${pct}%</b><span class="bar"><i style="width:${pct}%"></i></span></div>` + (miss.length ? `<div class="pmiss"><span>${U('ناقص:', 'À compléter :', 'Missing:')}</span>${miss.map(m => `<button type="button" class="chip" data-act="gofield" data-v="${esc(m.bind)}">${esc(m.label)}</button>`).join('')}</div>` : `<div class="done">✓ ${U('الحقول الأساسية مكتملة', 'Les champs essentiels sont remplis', 'Essential fields are filled')}</div>`);
}
/** Dates that look wrong: a birth date in the future, a document dated far from today. */
function dateWarnings(): string[] {
  if (!doc) return [];
  const out: string[] = [], now = Date.now(), val = (b: string) => { const t = Date.parse(bindValue(b)); return isNaN(t) ? null : t; };
  for (const b of ['p.birthDate', 'k.birthDate', 'h.birthDate']) { const t = val(b); if (t !== null && t > now) out.push(U('تاريخ الميلاد في المستقبل', 'Date de naissance dans le futur', 'Birth date is in the future')); }
  for (const b of ['k.date', 'h.date', 'x.date', 'v.date', 'y.payDate']) { const t = val(b); if (t !== null && Math.abs(t - now) > 400 * DAY) out.push(U('تاريخ الوثيقة بعيد عن اليوم', 'Date du document éloignée d’aujourd’hui', 'Document date is far from today')); }
  return [...new Set(out)];
}
async function confirmPrint(): Promise<boolean> {
  const miss = REQ[tab] ? missingFields() : [], warn = dateWarnings();
  if (!miss.length && !warn.length) return true;
  const msg = [miss.length ? `${U('حقول ناقصة', 'Champs vides', 'Empty fields')}: ${miss.map(m => m.label).join('، ')}` : '', ...warn].filter(Boolean).join(' — ');
  return ask(`${msg}. ${U('هل تريد المتابعة؟', 'Continuer quand même ?', 'Continue anyway?')}`);
}
function updateBatch() {
  const n = app.querySelectorAll('[data-pick]:checked').length, bar = $('#batchbar'); if (!bar) return;
  bar.hidden = n === 0; const c = $('#batchN'); if (c) c.textContent = U(`تم تحديد ${n}`, `${n} sélectionné(s)`, `${n} selected`);
}
/** Several documents, one print job: each is laid out like in the editor and all the pages are printed together. */
async function batchPrint(ids: string[]) {
  const list = ids.map(id => resumes.find(r => r.id === id)).filter((r): r is Resume => !!r); if (!list.length) return;
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-12000px;top:0;visibility:hidden'; host.innerHTML = '<div id="paper"></div>'; $('#page')!.appendChild(host);
  const keep = { doc, tab }, pages: string[] = []; let size = '';
  try {
    for (const r of list) { const cv = normalize(r.content); doc = { id: r.id, lang: r.language, cv }; tab = docKind(cv); pages.push(paginate(documentHtml())); size ||= paperCss(); }
  } finally { doc = keep.doc; tab = keep.tab; host.remove(); }
  printRoot.innerHTML = `<style>@page{size:${size};margin:0}</style>${pages.join('')}`;
  document.title = `iTech Pen (${list.length})`; toast(L('printHint')); window.print();
}
/* ---------- file bag: several documents of one procedure made at once for one client ---------- */
/** Makes (and stores) one document of a bag, filled from a client of the book or from a typed name; the open document is left as it was. */
async function makePackDoc(d: PackDoc, personId: string, typedName: string, lang: PL, o: { lines: string[]; attach: string[]; bag: string }): Promise<string> {
  await flush();
  const keep = { doc, tab, dirty };
  try {
    const cv = normalize({ v: 2, sections: DEFAULT_SECTIONS.map(newSection), design: { template: 15 } });
    if (d.kind === 'admin') cv.admin.type = d.type ?? 'proxy';
    applyAutoDefaults(cv);
    cv.paper = PAPERS[pref('paper', 'a4')] ? pref('paper', 'a4') : 'a4';
    const slot = d.kind === 'talab' ? cv.talab : d.kind === 'honor' ? cv.honor : d.kind === 'sale' ? cv.sale : d.kind === 'admin' ? cv.admin : undefined;
    if (slot && lang === 'fr') slot.lang = 'fr';
    if (d.kind === 'talab') { slot!.type = d.type ?? 'job'; if (o.attach.length) slot!.attach = o.attach.join('\n'); }
    if (d.kind === 'honor' && o.lines.length) slot!.body = o.lines.join('\n');
    if (slot && d.fields?.[lang]) Object.assign(slot, d.fields[lang]);
    cv.x = { ...(cv.x ?? {}), bag: o.bag };
    doc = { id: uid(), lang, cv }; tab = d.kind;
    autoAssign(doc, d.kind, lang);
    const person: Person | undefined = personId ? getContacts().find(x => x.id === personId) : typedName.trim() ? { id: '', name: typedName.trim(), items: [] } : undefined;
    if (person) applyPerson(person);
    dirty = true; await flush();
    return doc.id;
  } finally { doc = keep.doc; tab = keep.tab; dirty = keep.dirty; }
}
/** Prints the cover sheet, then every document of the bag, as one job (like "print selection"). */
async function printBag(ids: string[], cover: string) {
  const list = ids.map(id => resumes.find(r => r.id === id)).filter((r): r is Resume => !!r);
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-12000px;top:0;visibility:hidden'; host.innerHTML = '<div id="paper"></div>'; $('#page')!.appendChild(host);
  const keep = { doc, tab }, pages: string[] = []; let size = '';
  try {
    const first = list[0], c0 = first ? normalize(first.content) : normalize({ v: 2 });
    doc = { id: first?.id ?? 'cover', lang: first?.language ?? 'fr', cv: c0 }; tab = docKind(c0); pages.push(paginate(cover)); size = paperCss();
    for (const r of list) { const cv = normalize(r.content); doc = { id: r.id, lang: r.language, cv }; tab = docKind(cv); pages.push(paginate(documentHtml())); }
  } finally { doc = keep.doc; tab = keep.tab; host.remove(); }
  printRoot.innerHTML = `<style>@page{size:${size};margin:0}</style>${pages.join('')}`;
  document.title = 'iTech Pen'; toast(L('printHint')); window.print();
}
function openPacks(personId = '') {
  const people = getContacts().map(p => ({ id: p.id, name: p.name || joinName(p.first, p.last) }));
  packDialog({
    U, ui, toast, people: () => people, make: makePackDoc, exists: id => resumes.some(r => r.id === id),
    open: id => { const r = resumes.find(x => x.id === id); if (r) openEditor(r); }, print: printBag,
  }, personId);
}
async function historyDialog() {
  if (!doc) return;
  await flush();
  const snaps = await listSnaps(doc.id), box = document.body.appendChild(document.createElement('div')); box.className = 'modal';
  const when = (s: Snap) => `${new Date(s.ts).toLocaleString(ui === 'ar' ? 'ar-DZ' : ui, { dateStyle: 'medium', timeStyle: 'short' })}`;
  box.innerHTML = `<div role="dialog" style="max-width:480px;width:100%"><p><b>🕘 ${U('النسخ السابقة لهذه الوثيقة', 'Versions précédentes', 'Earlier versions')}</b></p><div class="histlist">${snaps.map((s, i) => `<div class="histrow"><span>${when(s)}<small>${relTime(new Date(s.ts).toISOString())}</small></span><button class="outline" data-i="${i}">${U('استعادة', 'Restaurer', 'Restore')}</button></div>`).join('') || `<p class="muted">${U('لا توجد نسخ سابقة بعد: تُحفظ نسخة كل عشر دقائق أثناء العمل.', 'Aucune version pour l’instant : une copie est gardée toutes les dix minutes.', 'No versions yet: a copy is kept every ten minutes while you work.')}</p>`}</div><button class="outline" data-i="x">${L('no')}</button></div>`;
  box.addEventListener('click', async e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) { if (e.target === box) box.remove(); return; }
    box.remove(); const i = b.dataset.i; if (i === 'x' || !doc) return;
    const snap = snaps[+i!]; if (!snap || !(await ask(U('استعادة هذه النسخة؟ تُحفظ النسخة الحالية أولا.', 'Restaurer cette version ? La version actuelle est d’abord gardée.', 'Restore this version? The current one is kept first.')))) return;
    await addSnap(doc.id, doc.cv as unknown as Record<string, unknown>, true);
    pushUndo(structuredClone(doc.cv)); doc.cv = normalize(snap.content); changed(); form(); preview(); toast(U('استُعيدت النسخة', 'Version restaurée', 'Version restored'));
  });
}
/** Size of the form (A− / A+); wide screens start a little larger. */
const formZoom = () => Number(pref('formZoom', '')) || (innerWidth >= 1700 ? 1.12 : 1);
const applyFormZoom = () => { const f = $('#form'); if (f) (f.style as CSSStyleDeclaration & { zoom: string }).zoom = String(formZoom()); };

const STYLE_INFO: Record<UiStyle, [string, string, string, string, string, string, string, 'dark' | 'light']> = {
  studio: ['استوديو', 'Studio', 'Studio', 'شريط علوي، بطاقات ملوّنة كبيرة، داكن', 'Barre haute, grandes tuiles colorées, sombre', 'Top bar, large coloured tiles, dark', '', 'dark'],
  sidebar: ['مساحة العمل', 'Espace de travail', 'Workspace', 'قائمة جانبية ثابتة، ألوان ورقية دافئة، قوائم بدل البطاقات', 'Menu latéral fixe, tons papier chauds, listes', 'Fixed side menu, warm paper tones, lists', '', 'light'],
  classic: ['مكتبي', 'Bureautique', 'Classic office', 'شريط عنوان أزرق وتبويبات مثل برامج المكتب، أزرار مسطحة', 'Barre bleue et onglets façon bureautique, boutons plats', 'Blue title bar and tabs like office apps, flat buttons', '', 'light'],
  ocean: ['زجاج المحيط', 'Verre océan', 'Ocean glass', 'أزرق بحري وبطاقات دائرية وشريط جانبي عائم', 'Verre océan', 'Ocean glass', '', 'dark'],
  sunset: ['زجاج الغروب', 'Verre couchant', 'Sunset glass', 'ألوان دافئة وبطاقات على شكل أوراق', 'Verre couchant', 'Sunset glass', '', 'light'],
  forest: ['زجاج الغابة', 'Verre forêt', 'Forest glass', 'أخضر وبطاقات أفقية وشريط عائم في الزاوية', 'Verre forêt', 'Forest glass', '', 'dark'],
  ice: ['زجاج الجليد', 'Verre glacé', 'Ice glass', 'فاتح بارد وبطاقات مثمنة', 'Verre glacé', 'Ice glass', '', 'light'],
  prism: ['منشور ملوّن', 'Prisme', 'Prism', 'باستيل متقزّح وبطاقات مربعة مستديرة جدا وشريط تبويب عريض تحت الترويسة', 'Pastel irisé, tuiles carrées très rondes, bandeau d’onglets large sous l’en-tête', 'Iridescent pastel, very round square tiles, wide tab strip under the header', '', 'light'],
  ruby: ['ياقوت أحمر', 'Rubis', 'Ruby', 'قرمزي زجاجي وبطاقات على شكل تذاكر بحواف مقعّرة وتبويبات معلّقة من أعلى الشاشة', 'Verre cramoisi, tuiles en forme de tickets, onglets suspendus en haut', 'Crimson glass, ticket-shaped tiles, tabs hanging from the top edge', '', 'dark'],
  lagoon: ['بحيرة فستقية', 'Lagon pistache', 'Pistachio lagoon', 'أزرق عميق مع أخضر فستقي، زجاج لامع وعمود تنقل كالدرج على حافة الشاشة وبطاقات عريضة', 'Bleu profond et vert pistache, verre brillant, onglets en tiroir sur le bord, grandes tuiles', 'Deep blue with pistachio green, glossy glass, drawer-style nav on the screen edge, wide tiles', '', 'dark'],
  onyx: ['عقيق أسود', 'Onyx', 'Onyx', 'أسود نقي وفضي، عمود جانبي عريض ملتصق بالحافة وبطاقات مربعة بحواف رفيعة', 'Noir pur et argent, large barre latérale collée au bord, tuiles carrées à fins contours', 'Pure black and silver, wide edge-attached sidebar, square tiles with thin outlines', '', 'dark'],
  ember: ['جمر ونحاس', 'Braise', 'Ember', 'أسود زجاجي يتوهج من الأسفل بلون الجمر، بطاقات طويلة مضيئة وشريط سفلي رفيع', 'Verre noir éclairé par des braises cuivrées, hautes tuiles lumineuses, fin dock en bas', 'Black glass lit from below by copper embers, tall glowing tiles, slim bottom dock', '', 'dark'],
  neon: ['نيون', 'Néon', 'Neon', 'أسود ليلي بإطارات نيون سماوية ووردية مضيئة وعمود تنقل مستطيل على الحافة اليمنى', 'Noir nuit, contours néon cyan et magenta, colonne de navigation rectangulaire sur le bord droit', 'Night black with glowing cyan and magenta neon outlines and a rectangular nav rail on the right edge', '', 'dark'],
  chrome: ['iTech Pen', 'iTech Pen', 'iTech Pen', 'المظهر الافتراضي بألوان شعار iTech Ghz: كحلي ليلي وأزرق كهربائي وفضي معدني وسماوي مضيء، شريط معدني في الأعلى وبطاقات دائرية متوهجة', 'Style par défaut aux couleurs du logo iTech Ghz : bleu nuit, bleu électrique, argent métallique et cyan, bandeau métallique en haut et cartes rondes lumineuses', 'Default style in the iTech Ghz logo colours: midnight navy, electric blue, brushed silver and glowing cyan, a metallic strip on top and round glowing cards', '', 'dark'],
  mist: ['ضباب رمادي', 'Brume ardoise', 'Slate mist', 'رمادي أردوازي فاتح وعمود جانبي ملتصق بالحافة وبطاقات قوائم بشريط ملوّن', 'Ardoise clair, rail latéral collé au bord, tuiles en lignes à liseré coloré', 'Pale slate, edge-attached side rail, list-style tiles with a colour stripe', '', 'light'],
  glass: ['شفق زجاجي', 'Aurore de verre', 'Aurora glass', 'ألوان شفق وزجاج وشريط تنقل عائم أسفل الشاشة', 'Verre dépoli et barre flottante en bas', 'Frosted glass with a floating dock', '', 'dark'],
};
async function styleDialog() {
  const box = document.body.appendChild(document.createElement('div')); box.className = 'modal';
  const pickText = (k: UiStyle, i: number) => STYLE_INFO[k][ui === 'ar' ? i : ui === 'fr' ? i + 1 : i + 2];
  box.innerHTML = `<div role="dialog" style="max-width:640px;width:100%"><p><b>🎨 ${U('مظهر الواجهة', 'Style de l’interface', 'Interface style')}</b></p><div class="styles">${STYLES.map(k => `<button type="button" class="stylecard${k === uiStyle ? ' on' : ''}" data-s="${k}"><span class="sp ${k}"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></span><b>${STYLE_INFO[k][ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2]}</b><small>${STYLE_INFO[k][ui === 'ar' ? 3 : ui === 'fr' ? 4 : 5]}</small></button>`).join('')}</div><button class="outline" data-s="">${L('no')}</button></div>`;
  void pickText;
  box.addEventListener('click', async e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) { if (e.target === box) box.remove(); return; }
    box.remove(); const k = b.dataset.s as UiStyle | ''; if (!k || k === uiStyle) return;
    if (doc) { await flush(); if (dirty) return; }
    uiStyle = k; setPref('uiStyle', k); theme = STYLE_INFO[k][7]; setPref('theme', theme);
    focusOn = false; setPref('focus', focusOn ? '1' : '0');
    applyTheme(); if (doc) { freshFold = false; editor(); } else home();
  });
}

/* ---------- quick search (Ctrl+K): open a document or start a new one without leaving the keyboard ---------- */
function quickSearch() {
  if (document.querySelector('.qs')) return;
  const box = document.body.appendChild(document.createElement('div')); box.className = 'qs';
  box.innerHTML = `<div role="dialog" aria-label="${U('بحث سريع', 'Recherche rapide', 'Quick search')}"><input type="text" autocomplete="off" placeholder="${U('ابحث عن وثيقة أو اكتب نوع وثيقة جديدة…', 'Chercher un document ou un type de document à créer…', 'Find a document or type a kind to create…')}"><ul role="listbox"></ul><div class="qsfoot"><span>↑ ↓ ${U('تنقل', 'naviguer', 'move')}</span><span>Enter ${U('فتح', 'ouvrir', 'open')}</span><span>Esc ${U('إغلاق', 'fermer', 'close')}</span></div></div>`;
  const input = box.querySelector('input')!, list = box.querySelector('ul')!;
  type Hit = { name: string; hint: string; kind: string; run: () => void };
  let hits: Hit[] = [], at = 0;
  const close = () => box.remove();
  const go = async (fn: () => void) => { close(); if (doc) { await flush(); if (dirty) return; } fn(); };
  const render = () => {
    const q = input.value.trim().toLowerCase();
    const docsHit: Hit[] = [...resumes].sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? '')).filter(r => !q || `${docNameOf(r)} ${r.name} ${r.role} ${subjectOf(r)} ${kindName(kindOf(r))} ${tagsOf(r).join(' ')}`.toLowerCase().includes(q)).slice(0, q ? 10 : 5).map(r => ({ name: workTitle(r), hint: kindName(kindOf(r)), kind: kindOf(r), run: () => openEditor(r) }));
    const mk: Hit[] = Object.values(NEW_KIND).filter(k => !q || `${tileName(k)} ${kindName(k)}`.toLowerCase().includes(q) || U('جديد', 'nouveau', 'new').includes(q)).map(k => ({ name: `＋ ${tileName(k)}`, hint: U('وثيقة جديدة', 'nouveau', 'new'), kind: k, run: () => openEditor(undefined, k) }));
    const cmd = (name: string, act: string): Hit => ({ name, hint: U('أمر', 'commande', 'command'), kind: '', run: () => fire(act) });
    const cmds: Hit[] = [cmd(U('نسخة احتياطية الآن', 'Sauvegarder maintenant', 'Back up now'), 'backup'), cmd(U('تبديل الثيم (داكن / فاتح)', 'Changer de thème', 'Toggle theme'), 'theme'), cmd(U('قفل التطبيق', 'Verrouillage de l’application', 'App lock'), 'applock'), cmd(U('سجل الصادر', 'Registre des départs', 'Outgoing register'), 'outreg'), cmd(U('تغيير مظهر الواجهة', 'Changer le style', 'Change interface style'), 'styles'), cmd(U('المحذوفات', 'Corbeille', 'Trash'), 'trash'), cmd(U('وثائقي', 'Mes documents', 'My documents'), 'docs')]
      .concat(doc ? [cmd(U('وضع التركيز', 'Mode concentration', 'Focus mode'), 'focus'), cmd(U('حفظ كقالب', 'Enregistrer comme modèle', 'Save as template'), 'savetpl'), cmd(U('النسخ السابقة للوثيقة', 'Versions précédentes', 'Earlier versions'), 'hist')] : [])
      .filter(h => !q || h.name.toLowerCase().includes(q));
    hits = [...docsHit, ...mk, ...cmds]; at = Math.min(at, Math.max(0, hits.length - 1));
    const row = (h: Hit, i: number) => `<li role="option" data-i="${i}" class="${i === at ? 'on' : ''}" style="--c:${KIND_COLOR[h.kind] ?? '#5a7bf5'}"><i></i><b>${esc(h.name)}</b><small>${esc(h.hint)}</small></li>`;
    const cmdStart = docsHit.length + mk.length;
    list.innerHTML = (docsHit.length ? `<li class="h">${U('وثائقك', 'Vos documents', 'Your documents')}</li>` : '') + docsHit.map((h, i) => row(h, i)).join('') + (mk.length ? `<li class="h">${U('إنشاء', 'Créer', 'Create')}</li>` : '') + mk.map((h, i) => row(h, docsHit.length + i)).join('') + (cmds.length ? `<li class="h">${U('أوامر', 'Commandes', 'Commands')}</li>` : '') + cmds.map((h, i) => row(h, cmdStart + i)).join('') || `<li class="h">${U('لا نتائج', 'Aucun résultat', 'No results')}</li>`;
    list.querySelector('li.on')?.scrollIntoView({ block: 'nearest' });
  };
  input.addEventListener('input', () => { at = 0; render(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; render(); } }
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const h = hits[at]; if (h) void go(h.run); }
  });
  box.addEventListener('mousedown', e => { const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]'); if (li) { e.preventDefault(); void go(hits[+li.dataset.i!].run); } else if (e.target === box) close(); });
  render(); input.focus();
}

/* ---------- events ---------- */
app.addEventListener('focusin', e => { const el = e.target as HTMLInputElement; if (el.dataset?.sg) showSuggestions(el); });
// Keep focus (and the mobile keyboard) on the field while tapping a suggestion.
app.addEventListener('mousedown', e => { const el = e.target as HTMLElement; if (el.closest('#sg') && !el.matches('input')) e.preventDefault(); });
// Ctrl+Z outside a text box undoes the last structural change (inside a box the browser undoes the typing).
// On the document, because after a click rebuilds the form the focus is on the page body, outside the app container.
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); quickSearch(); return; }
  if (e.key === 'Escape') { const w = $('.work'); if (w?.getAttribute('data-only') === '1') { w.setAttribute('data-only', '0'); document.body.classList.remove('pvonly'); requestAnimationFrame(fit); return; } }
  if (e.key === 'Escape') { const w = $('.work'); if (w?.getAttribute('data-peek') === '1') { w.setAttribute('data-peek', '0'); return; } }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && doc && !document.querySelector('.modal') && !(e.target as HTMLElement)?.closest?.('input,textarea,select') && undoStack.length) { e.preventDefault(); undo(); }
});
app.addEventListener('keydown', e => {
  const el = e.target as HTMLInputElement;

  if (e.key === 'Enter' && el.classList.contains('minein') && !e.isComposing) { e.preventDefault(); saveMine(el.value); return; }
  if (e.key === 'Enter' && el.classList.contains('addinput') && !e.isComposing) { e.preventDefault(); addTag(sectionOf(el)!, el.value); return; }
  // Enter in a one-line box goes to the next box (Ctrl+Enter does the same from a long text), so the hands stay on the keyboard.
  if (e.key === 'Enter' && !e.isComposing && !e.shiftKey && !e.altKey && doc && el.closest?.('#form') && !el.closest('#sg')) {
    const line = el.tagName === 'INPUT' && !FIELD_SKIP.includes(el.type), long = el.tagName === 'TEXTAREA', mod = e.ctrlKey || e.metaKey;
    if ((line && !el.classList.contains('addinput')) || (long && mod)) { e.preventDefault(); gotoNext(el); }
  }
});
function onValue(e: Event) {
  const el = e.target as HTMLInputElement;
  if (el.id === 'uiLang') return;
  if (el.dataset.pick !== undefined) { updateBatch(); return; }
  if (el.id === 'search') { searchQ = el.value; applySearch(); return; }
  if (el.id === 'adText') { adText = el.value; const r = $('#adResult'); if (r) r.innerHTML = adResultHtml(); return; }
  if (!doc) return;
  if (el.id === 'padInp') { const t = el.value.trim(), n = Number(t); doc.cv.pgpad = t !== '' && Number.isFinite(n) ? String(Math.min(30, Math.max(0, n))) : ''; changed(); preview(); return; }
  if (el.classList.contains('addinput')) { showSuggestions(el); return; }
  if (el.dataset.bold) {
    const k = el.dataset.bold;
    if (el.checked === boldDef(doc.cv, k)) delete doc.cv.bold[k]; else doc.cv.bold[k] = el.checked;
    changed(); return;
  }
  const bind = el.dataset.bind; if (!bind) return;
  const [scope, key] = bind.split('.');
  let value = el.value;
  const cv = doc.cv;
  if (el.classList.contains('dateinp')) { const m = maskDate(value); if (m !== value) el.value = m; value = frToIso(m); el.classList.toggle('bad', m.length === 10 && !value); }
  if (el.classList.contains('dateinpy')) { const m = maskDateY(value); if (m !== value) el.value = m; value = ymdToIso(m); el.classList.toggle('bad', m.length === 10 && !value); }
  if (bind === 'lang') { doc.lang = value as Lang; setPref('cvLang', value); changed(); form(); return; }
  if (bind === 'titleFromJob') cv.titleFromJob = el.checked;
  else if (bind === 'title' || bind === 'text') { const s = sectionOf(el); if (s) s[bind] = value; }
  else if (bind === 'cvTitle') cv.cvTitle = value;
  else if (scope === 'p') cv.personal[key] = value;
  else if (scope === 'l') (cv.letter as any)[key] = value;
  else if (scope === 'k') {
    cv.talab[key] = key === 'header' ? (el.checked ? '1' : '') : key === 'hgap' ? (el.checked ? '' : '0') : /^(tobf|toaf|sbbf|sbaf|idon|idBirth|idAddr)$/.test(key) ? (el.checked ? '1' : '') : /^(hide|nolabel)_/.test(key) ? (el.checked ? '' : '1') : value;
    if (value) delete cv.talab['nf_' + key];
    const out = el.type === 'range' ? el.closest('label')?.querySelector('output') : null; if (out) out.textContent = value;
    // Keep the automatic text in step with the fields until the user edits it.
    const body = $<HTMLTextAreaElement>('#talab_body'); if (body && key !== 'body' && !cv.talab.body) body.value = talabBody(cv);
    const subj = $<HTMLInputElement>('[data-bind="k.subject"]'); if (subj) subj.placeholder = talabSubject(cv);
  }
  else if (scope === 'h') {
    // Header and frame are on unless switched off ('0'); everything else is stored as typed.
    cv.honor[key] = key === 'header' || key === 'border' || key === 'hgap' ? (el.checked ? '' : '0') : value;
    const out = el.type === 'range' ? el.closest('label')?.querySelector('output') : null; if (out) out.textContent = value;
  }
  else if (scope === 'x') {
    const ad = cv.admin;
    ad[key] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : value;
    if (key === 'text' && !value.trim()) delete ad.text;
    const out = el.type === 'range' ? el.closest('label')?.querySelector('output') : null; if (out) out.textContent = value;
    // The amount-in-words box shows the automatic words while it is empty.
    if (key === 'amount' || key === 'rent') { const w = $<HTMLInputElement>(`[data-bind="x.${key}Words"]`); if (w) w.placeholder = autoWords(cv, key) || L('adminWordsAuto'); }
    // The statement follows the fields until the user rewrites it.
    if (key !== 'text' && ad.text === undefined) { const box = $<HTMLTextAreaElement>('#admin_text'); if (box) box.value = adminDefaultText(cv); }
  }
  else if (scope === 'y') {
    // words / header are opt-in ('1'); signatures and footer are on unless switched off ('0').
    cv.pay[key] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : value;
    const out = el.type === 'range' ? el.closest('label')?.querySelector('output') : null; if (out) out.textContent = value;
    if (key === 'job' || key === 'company') for (const list of ['gains', 'deds', 'info'] as const) { const box = $(`#payIdeas_${list}`); if (box) box.innerHTML = payChips(list); }
  }
  else if (scope === 'yr') {
    const [, list, at, part] = bind.split('.') as ['yr', 'gains' | 'deds' | 'info', string, string];
    const rows: any[] = list === 'info' ? payInfo(cv.pay) : payRows(cv.pay, list);
    if (rows[+at]) { rows[+at][part] = value; savePayList(cv.pay, list, rows); }
    const sum = $('#paySum'); if (sum) sum.innerHTML = paySummary();
    if (list !== 'info') payTotals(cv.pay)[list].forEach((c, n) => $(`[data-bind="yr.${list}.${n}.a"]`)?.classList.toggle('bad', c.c === null));
  }
  else if (scope === 'v') {
    // Options are stored as '1' / '0'; everything else as typed. The tick of a field means "shown".
    if (key.startsWith('hide_')) setInvHidden(cv.inv, key.slice(5), !el.checked);
    else cv.inv[key] = el.type === 'checkbox' ? (el.checked ? '1' : '0') : value;
    const out = el.type === 'range' ? el.closest('label')?.querySelector('output') : null; if (out) out.textContent = value;
    // Picking an earlier client brings back its address.
    if (key === 'client' && !cv.inv.caddr?.trim()) {
      const old = pastInvoices().find(x => x.k.client?.split('\n')[0].trim() === value.trim() && x.k.caddr?.trim());
      if (old) { cv.inv.caddr = old.k.caddr; const a = $<HTMLInputElement>('[data-bind="v.caddr"]'); if (a) a.value = old.k.caddr; }
    }
    const sum = $('#invSum'); if (sum) sum.innerHTML = invSummary();
  }
  else if (scope === 'vg') {
    const [, i, j, r, part] = bind.split('.') as ['vg', string, string, string, string];
    const g = chkGroups(cv.inv), bc = g[+i], bl = bc?.bls[+j];
    // paths: vg.i.n | vg.i.d (B/C), vg.i.j.n | vg.i.j.d (B/L), vg.i.j.r.d|q|p (line)
    if (part !== undefined) { const row = bl?.rows[+r]; if (row) (row as any)[part] = value; }
    else if (r !== undefined) { if (bl) (bl as any)[r] = value; }
    else if (j !== undefined) { if (bc) (bc as any)[j] = value; }
    saveChk(cv.inv, g); chkRefresh(cv.inv);
  }
  else if (scope === 'vr') {
    const [, list, at, part] = bind.split('.') as ['vr', 'rows' | 'cinfo', string, string];
    const rows: any[] = list === 'cinfo' ? invInfo(cv.inv) : invRows(cv.inv);
    if (rows[+at]) { rows[+at][part] = value; saveInvList(cv.inv, list, rows); }
    const sum = $('#invSum'); if (sum) sum.innerHTML = invSummary();
    if (list === 'rows') invTotals(cv.inv).lines.forEach((c, n) => { $(`[data-bind="vr.rows.${n}.p"]`)?.classList.toggle('bad', c.p === null); $(`[data-bind="vr.rows.${n}.q"]`)?.classList.toggle('bad', c.q === null); });
  }
  else if (scope === 's') {
    cv.sale[key] = el.type === 'checkbox' ? (/^(hide|nolabel)_/.test(key) ? (el.checked ? '' : '1') : el.checked ? '' : '0') : value;
    const out = el.type === 'range' ? el.closest('label')?.querySelector('output') : null; if (out) out.textContent = value;
  }
  else if (scope === 'c') {
    const n = +(el.closest<HTMLElement>('[data-cert]')?.dataset.cert ?? -1), list = parseCerts(cv.talab.certs);
    if (list[n]) { (list[n] as any)[key] = key === 'on' ? el.checked : value; saveCerts(cv.talab, list); }
    const body = $<HTMLTextAreaElement>('#talab_body'); if (body && !cv.talab.body) body.value = talabBody(cv);
  }
  else if (scope === 'm') {
    const [, fid, r, c] = bind.split('.'), m = typeOf(cv.talab.type), f = fieldsOf(m.id, m.name).find(x => x.id === fid);
    if (f) setCell(cv.talab, f, +r, +c, value);
    const body = $<HTMLTextAreaElement>('#talab_body'); if (body && !cv.talab.body) body.value = talabBody(cv);
  }
  else if (scope === 'mp') {
    const [, fid, pl] = bind.split('.'), m = typeOf(cv.talab.type), list = fieldsOf(m.id, m.name), f = list.find(x => x.id === fid);
    if (f) {
      const next = el.checked ? [...f.places, pl as MPlace] : f.places.filter(x => x !== pl);
      // At least one place stays chosen: unticking the last one puts the tick back.
      if (!next.length) { form(); return; }
      f.places = fixPlaces(f.kind, next);
      saveFields(m.id, list);
      if (pl === 'block') { changed(); form(); return; }
    }
    const body = $<HTMLTextAreaElement>('#talab_body'); if (body && !cv.talab.body) body.value = talabBody(cv);
  }
  else if (scope === 'md') {
    const [, fid, fk] = bind.split('.'), m = typeOf(cv.talab.type), list = fieldsOf(m.id, m.name), f = list.find(x => x.id === fid) as any;
    if (f) {
      f[fk] = value;
      if (fk === 'kind') f.places = fixPlaces(f.kind, f.places);
      saveFields(m.id, list);
      if (fk === 'kind') { changed(); form(); return; }
    }
    const body = $<HTMLTextAreaElement>('#talab_body'); if (body && !cv.talab.body) body.value = talabBody(cv);
  }
  else if (scope === 'd') { const numeric = el.type === 'range'; (cv.design as any)[key] = numeric ? +value : value; const out = el.closest('label')?.querySelector('output'); if (out) out.textContent = value; if (key === 'font') { const smp = $('#fontSample'); if (smp) smp.style.fontFamily = fontStack(value); } }
  else if (scope === 'i') { const i = itemOf(el); if (i) (i as any)[key] = key === 'current' ? el.checked : key === 'level' ? +value : value; }
  changed();
  if (el.dataset.sg && el === document.activeElement) showSuggestions(el);
}
app.addEventListener('input', onValue);
app.addEventListener('change', async e => {
  const el = e.target as HTMLInputElement;
  if (el.id === 'uiLang') { ui = el.value as Lang; setPref('ui', ui); doc ? editor() : home(); return; }
  if (el.id === 'quickClient') { const person = getContacts().find(x => x.id === el.value); el.value = ''; if (person && doc) { pushUndo(structuredClone(doc.cv)); applyPerson(person); changed(); form(); toast(U('تمت التعبئة من السجل', 'Rempli depuis le carnet', 'Filled from the book')); } return; }
  if (el.id === 'paperSel') { if (doc && PAPERS[el.value]) { doc.cv.paper = el.value; setPref('paper', el.value); changed(); preview(); } return; }
  if (el.id === 'numSel') { if (doc) { doc.cv.pagenum = el.value === 'on' || el.value === 'off' ? el.value : ''; changed(); preview(); } return; }
  if (el.id === 'invFile') {
    const file = el.files?.[0], kind = el.dataset.kind === 'seal' ? 'seal' : el.dataset.kind === 'xlogo' ? 'xlogo' : 'logo'; el.value = '';
    if (!file || !doc) return;
    try { const url = await readImage(file, kind === 'seal' ? 420 : 480); pushUndo(structuredClone(doc.cv)); if (kind === 'xlogo') { doc.cv.admin.logo = url; setPref('adminLogo', url); } else doc.cv.inv[kind] = url; changed(); form(); preview(); } catch (err) { toast(String(err)); }
    return;
  }
  if (el.id === 'photo') {
    const file = el.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = () => { el.value = ''; openCrop(String(reader.result)); }; reader.readAsDataURL(file); return;
  }
  if (el.tagName === 'SELECT' || el.type === 'checkbox') onValue(e);
});
const move = <T>(list: T[], from: number, by: number) => { const to = from + by; if (to >= 0 && to < list.length) [list[from], list[to]] = [list[to], list[from]]; };

app.addEventListener('change', e => {
  const el = e.target as HTMLSelectElement;
  if (el.matches?.('[data-deffont]')) { setAutoFont(el.dataset.deffont ?? '', el.value); toast(L('autoSaved')); }
});
app.addEventListener('click', async e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]'); if (!b) return;
  const act = b.dataset.act!, v = b.dataset.v ?? '';
  const id = b.closest<HTMLElement>('[data-id]')?.dataset.id;
  const record = resumes.find(r => r.id === id), trec = trashed.find(r => r.id === id);
  try {
    if (act === 'qs') { quickSearch(); return; }
    if (act === 'fmtdef' && doc) { const [sc, key] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)]; saveFmtAuto(sc, key, doc.cv[baseOf(sc)]); b.classList.add('on'); toast(L('autoSaved')); return; }
    if (act === 'designdef' && doc) { saveDesignAuto(v, doc.cv[baseOf(v)]); form(); toast(L('autoSaved')); return; }
    if (act === 'designdefclear') { clearAuto(v); form(); toast(L('autoCleared')); return; }
    if (act === 'cloud') { cloudDialog(); return; }
    if (act === 'supa') { void store.openUrl('https://supabase.com/dashboard'); return; }
    if (act === 'styles') { await styleDialog(); return; }
    if (act === 'usetpl') { const tp = getTpls().find(x => x.id === v); if (tp) openEditor(undefined, tp.kind, tp.content); return; }
    if (act === 'deltpl') { if (await ask(U('حذف هذا القالب؟', 'Supprimer ce modèle ?', 'Delete this template?'))) { setTpls(getTpls().filter(x => x.id !== v)); home(); } return; }
    if (act === 'batchall') { app.querySelectorAll<HTMLInputElement>('.card:not([hidden]) [data-pick]').forEach(x => { x.checked = true; }); updateBatch(); return; }
    if (act === 'batchclear') { app.querySelectorAll<HTMLInputElement>('[data-pick]').forEach(x => { x.checked = false; }); updateBatch(); return; }
    if (act === 'batchdel') {
      const ids = [...app.querySelectorAll<HTMLInputElement>('[data-pick]:checked')].map(x => x.dataset.pick!);
      if (!ids.length || !(await ask(U(`نقل ${ids.length} وثيقة محددة إلى سلة المهملات؟ تبقى 10 أيام ويمكن استرجاعها.`, `Déplacer les ${ids.length} document(s) sélectionné(s) dans la corbeille ? Ils y restent 10 jours et peuvent être restaurés.`, `Move the ${ids.length} selected document(s) to the trash? They stay 10 days and can be restored.`)))) return;
      const now = new Date().toISOString(), moved: Resume[] = [];
      for (const r of resumes.filter(x => ids.includes(x.id))) { const m: Resume = { ...r, content: { ...r.content, deletedAt: now } }; await store.saveResume(m); moved.push(m); }
      resumes = resumes.filter(r => !ids.includes(r.id)); trashed = [...moved, ...trashed]; home();
      toast(U(`نُقلت ${moved.length} وثيقة إلى سلة المهملات`, `${moved.length} document(s) déplacé(s) dans la corbeille`, `${moved.length} document(s) moved to the trash`));
      return;
    }
    if (act === 'batchprint') { await batchPrint([...app.querySelectorAll<HTMLInputElement>('[data-pick]:checked')].map(x => x.dataset.pick!)); return; }
    if (act === 'rename' && record) {
      const now = typeof record.content?.docTitle === 'string' ? record.content.docTitle : '';
      const txt = await askText(U('عنوان الوثيقة في قائمتك (اتركه فارغا للعودة إلى الاسم المكتوب فيها)', 'Titre du document dans votre liste (vide = revenir au nom écrit dedans)', 'Document title in your list (empty = back to the name written in it)'), now || docNameOf(record));
      if (txt === null) return;
      const t = txt.trim().slice(0, 160), content: Record<string, unknown> = { ...record.content };
      if (t && t !== record.name) content.docTitle = t; else delete content.docTitle;
      const moved: Resume = { ...record, content }; await store.saveResume(moved); resumes = resumes.map(r => (r === record ? moved : r)); home(); return;
    }
    if (act === 'tags' && record) {
      const now = tagsOf(record).join('، '), txt = await askText(U('الوسوم (افصل بينها بفاصلة)', 'Étiquettes (séparées par une virgule)', 'Tags (separated by commas)'), now);
      if (txt === null) return;
      const tags = [...new Set(txt.split(/[,،]/).map(x => x.trim().replace(/^#/, '')).filter(Boolean))].slice(0, 8);
      const content: Record<string, unknown> = { ...record.content, tags }; if (!tags.length) delete content.tags;
      const moved: Resume = { ...record, content }; await store.saveResume(moved); resumes = resumes.map(r => (r === record ? moved : r)); if (typeFilter.startsWith('tag:') && !tags.includes(typeFilter.slice(4))) typeFilter = 'all'; home(); return;
    }
    if (act === 'back') { await goBack(); return; }
    if (act === 'wipe') {
      wipeDialog(U, async () => { download(`itech-pen-backup-${new Date().toLocaleDateString('en-CA')}.json`, await store.exportBackup(), 'application/json'); }, async () => {
        for (const r of await store.listResumes()) await store.deleteResume(r.id);
        for (const k of Object.keys(localStorage)) if (k === 'contacts' || k === 'priceList' || k.startsWith('plc:') || /^(itech-|templates|customModels|hiddenModels|modelFields|ownWordings|chkDesigns|chkDesignPrices|chkDesignsSeed|companyProfile|roleFiles|sgOff|lastBackup|talab|honor|sale|admin)/.test(k)) localStorage.removeItem(k);
        await Promise.all(['itech-pen-files', 'itech-pen-history'].map(n => new Promise<void>(ok => { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => ok(); })));
        location.reload();
      });
      return;
    }
    if (act === 'tgopen') {
      tgActive = Number(v);
      document.querySelectorAll<HTMLElement>('.tgbtn').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
      document.querySelectorAll<HTMLElement>('.tgpanel').forEach(p => { p.hidden = p.dataset.g !== v; });
      return;
    }
    if (act === 'draft' && doc) {
      doc.cv.draft = !doc.cv.draft; dirty = true; await flush();
      const bt = document.getElementById('draftBtn'); if (bt) bt.textContent = draftTxt(!!doc.cv.draft);
      toast(doc.cv.draft ? U('حُفظت كغير مكتملة — تجدها في وثائقي في قسم «غير مكتملة»', 'Enregistrée comme incomplète — dans Mes documents, rubrique « Incomplètes »', 'Saved as incomplete — see the "Incomplete" row in My documents') : U('أُزيلت علامة «غير مكتملة»', 'Mention « incomplète » retirée', 'Incomplete mark removed'));
      return;
    }
    // Leaving an open document: save it first, then go where the bar says.
    if (act === 'dctab') { dcTab = v === 'between' ? 'between' : 'add'; home(); return; }
    if (act === 'dcn') { const i = document.getElementById('dcN') as HTMLInputElement | null; if (i) { i.value = v; dcCalc(); } return; }
    if (act === 'fcnew' || act === 'fcedit') { const ps = getProfiles(), at = act === 'fcedit' ? Number(v) : -1, cur = at >= 0 ? ps[at] : {}; const r = await fileForm(act === 'fcnew' ? U('شركة جديدة', 'Nouvelle société', 'New company') : U('تعديل الشركة', 'Modifier la société', 'Edit the company'), COMPANY_FIELDS.map(([k, l]) => [k, l[ui === 'ar' ? 0 : ui === 'fr' ? 1 : 2]] as [string, string]), cur); if (!r) return; const next: Record<string, string> = { ...cur }; for (const [k, val] of Object.entries(r)) if (val) next[k] = val; else delete next[k]; if (!profName(next) || profName(next) === '—') { toast(U('اكتب اسم الشركة', 'Saisissez le nom', 'Enter the name')); return; } if (at >= 0) { if (sameProf(getProfile(), cur)) setPref('companyProfile', JSON.stringify(next)); ps[at] = next; } else ps.push(next); saveProfiles(ps); home(); return; }
    if (act === 'fcdel') { const ps = getProfiles(); if (!(await askDelete(profName(ps[Number(v)] ?? {})))) return; const gone = ps.splice(Number(v), 1)[0]; saveProfiles(ps); if (gone && sameProf(getProfile(), gone)) setPref('companyProfile', JSON.stringify(ps[0] ?? {})); home(); return; }
    if (act === 'fredit' || act === 'frdel') { const [sl, i] = v.split('|'), slot = decodeURIComponent(sl), list = getRoleFiles(slot), f = list[Number(i)]; if (!f) return; if (act === 'frdel') { if (!(await askDelete(f.name))) return; list.splice(Number(i), 1); setRoleFiles(slot, list); home(); return; } const r = await fileForm(roleTitle(roleCards().get(slot) ?? [slot, slot, slot]), roleFields(), f.data); if (!r) return; const data = { ...f.data }; for (const [k, val] of Object.entries(r)) if (val) data[k] = val; else delete data[k]; if (!(data.Name ?? '').trim()) { toast(U('اكتب الاسم', 'Saisissez le nom', 'Enter the name')); return; } list[Number(i)] = { name: data.Name.trim(), data }; setRoleFiles(slot, list); home(); return; }
    if (doc && (act === 'home' || act === 'docs' || act === 'files' || act === 'trash')) { await flush(); if (dirty) return; view = act; if (act === 'trash') await loadAll(); home(); return; }
    if (act === 'home' || act === 'docs' || act === 'files') { view = act; home(); return; }
    if (act === 'newchk') { openEditor(undefined, 'inv', undefined, c => { c.inv.type = 'chk'; c.inv.hide_sign = '1'; c.inv.tva = ''; }); return; }
    if (act in NEW_KIND) { openEditor(undefined, NEW_KIND[act]); return; }
    if (act === 'theme') { theme = theme === 'dark' ? 'light' : 'dark'; setPref('theme', theme); applyTheme(); return; }
    if (act === 'open') openEditor(record);
    else if (act === 'dup' && record) { const copy = { ...structuredClone(record), id: uid(), updated: new Date().toISOString() }; await store.saveResume(copy); resumes.unshift(copy); home(); }
    else if (act === 'filter') { typeFilter = v; home(); }
    else if (act === 'cdraft' && record) {
      const content = { ...record.content }; if (content.draft === true) delete content.draft; else content.draft = true;
      const moved: Resume = { ...record, content }; await store.saveResume(moved); resumes = resumes.map(r => (r === record ? moved : r)); home();
    }
    else if (act === 'pin' && record) {
      const content = { ...record.content }; if (content.pinned === true) delete content.pinned; else content.pinned = true;
      const moved: Resume = { ...record, content }; await store.saveResume(moved); resumes = resumes.map(r => (r === record ? moved : r)); home();
    }
    else if (act === 'del' && record) {
      if (await ask(L('confirmTrash'))) {
        const moved: Resume = { ...record, content: { ...record.content, deletedAt: new Date().toISOString() } };
        await store.saveResume(moved); resumes = resumes.filter(r => r !== record); trashed = [moved, ...trashed]; home();
      }
    }
    else if (act === 'trash' || act === 'closetrash') { view = act === 'trash' ? 'trash' : 'home'; if (view === 'trash') await loadAll(); home(); }
    else if (act === 'untrash' && trec) {
      const { deletedAt: _gone, ...content } = trec.content; const back: Resume = { ...trec, content };
      await store.saveResume(back); trashed = trashed.filter(r => r !== trec); resumes = [back, ...resumes]; home();
    }
    else if (act === 'purge' && trec) { if (await ask(L('confirmDelete'))) { await store.deleteResume(trec.id); trashed = trashed.filter(r => r !== trec); home(); } }
    else if (act === 'cfiles') { toggleFiles(); return; }
    else if (act === 'book') { if (doc) toggleBook(); else { view = 'book'; bookQuery = ''; home(); } return; }
    else if (act === 'bnew') { startEdit({ id: uid(), name: '', items: [], pl: curLang() }); return; }
    else if (act === 'bshow') { const person = getContacts().find(x => x.id === v); if (person) { if (!document.getElementById('cbook')) toggleBook(); bookShow = person; bookPrevL = useLang(); renderBook(); } return; }
    else if (act === 'bedit') { const person = getContacts().find(x => x.id === v); if (person) startEdit(structuredClone(person)); return; }
    else if (act === 'bdel') { if (await ask(U('حذف هذا الزبون من السجل؟', 'Supprimer ce client du carnet ?', 'Delete this client from the book?'))) { setContacts(getContacts().filter(x => x.id !== v)); void removeAllFiles(v ?? ''); cfCache.delete(v ?? ''); refreshBookPage(); } return; }
    else if (act === 'monthbatch') {
      if (!latestPayslips().length) return;
      const pick = await monthDialog(); if (!pick) return;
      let made = 0, skipped = 0;
      for (const id of pick.ids) {
        const from = resumes.find(r => r.id === id); if (!from) continue;
        const cv = normalize(from.content), key = `${(cv.pay.name ?? '').trim().toLowerCase()}|${(cv.pay.company ?? '').trim().toLowerCase()}`;
        // A slip of that worker for that month already exists: nothing new is made.
        if (resumes.some(r => { const c = normalize(r.content); return docKind(c) === 'pay' && `${(c.pay.name ?? '').trim().toLowerCase()}|${(c.pay.company ?? '').trim().toLowerCase()}` === key && periodKey(c.pay.period) === periodKey(pick.period); })) { skipped++; continue; }
        cv.pay.period = pick.period; delete cv.pay.payDate;
        if (pick.base) for (const list of ['gains', 'deds'] as const) savePayList(cv.pay, list, payRows(cv.pay, list).map((r, n) => (list === 'gains' && n === 0) || r.a.includes('%') ? r : { ...r, a: '' }));
        const copy: Resume = { ...structuredClone(from), id: uid(), updated: new Date().toISOString(), role: [t('tabPay', 'ar'), pick.period].filter(Boolean).join(' — '), content: cv as unknown as Record<string, unknown> };
        await store.saveResume(copy); resumes.unshift(copy); made++;
      }
      home(); toast(U(`أُنشئ ${made} كشف${skipped ? ` (وتُخطي ${skipped} لوجوده)` : ''}`, `${made} fiche(s) créée(s)${skipped ? `, ${skipped} déjà existante(s)` : ''}`, `${made} payslip(s) created${skipped ? `, ${skipped} already existed` : ''}`));
    }
    else if (priceAct(act, v)) home();
else if (act === 'emptytrash') { if (trashed.length && await ask(L('confirmEmptyTrash'))) { for (const r of trashed) await store.deleteResume(r.id); trashed = []; home(); } }
    else if (act === 'symdlg') symDialog();
    else if (act === 'sigdlg') sigDialog(exCtx());
    else if (act === 'numdlg') numberDialog(exCtx());
    else if (act === 'outreg') registerDialog(exCtx());
    else if (act === 'packs') openPacks();
    else if (act === 'applock') lockDialog(U, toast, () => { const b = document.getElementById('lockBtn'); if (b) b.textContent = hasLock() ? '🔒' : '🔓'; });
    else if (act === 'backup') {
      const pick = await backupDialog();
      if (!pick) return;
      // Documents (trash included, it lives in the same table), saved suggestions and the settings: only what was ticked.
      const data = JSON.parse(await store.exportBackup());
      const total = Array.isArray(data.resumes) ? data.resumes.length : 0;
      data.resumes = (data.resumes ?? []).filter((r: Resume) => pick.ids.has(r.id));
      data.scope = { docs: data.resumes.length === total ? 'all' : 'selected' };
      if (!pick.mine) delete data.suggestions;
      const models = pick.mine ? { customModels: pref('customModels', '[]'), hiddenModels: pref('hiddenModels', '[]'), priceList: pref('priceList', '[]'), modelFields: pref('modelFields', '{}'), ownWordings: pref('ownWordings', '[]'), chkDesigns: pref('chkDesigns', '[]'), chkDesignPrices: pref('chkDesignPrices', '{}') } : {};
      data.exportedAt = new Date().toISOString();
      const prefs: Record<string, string> = { ui, cvLang: pref('cvLang', 'fr'), theme, zoom: pref('zoom', '1'), companyProfile: pref('companyProfile', '{}'), templates: pref('templates', '[]'), uiStyle, sgOff: pref('sgOff', '[]') };
      data.prefs = Object.fromEntries(Object.entries(prefs).filter(([k]) => pick.prefs.has(k)));
      Object.assign(data.prefs, models);
      // Clients book: only the ticked people; a partial list is merged into the book on restore, a full one replaces it.
      const book = getContacts();
      if (book.length && pick.clients.size) { data.prefs.contacts = JSON.stringify(book.filter(c => pick.clients.has(c.id))); data.scope.contacts = pick.clients.size === book.length ? 'all' : 'selected'; }
      // Company files and the files of parties (doctor, employer, trader…): only the ticked ones; a partial list is merged on restore.
      const allComps = getProfiles();
      if (allComps.length && pick.comps.size) { data.prefs.companyProfiles = JSON.stringify(allComps.filter((_, i) => pick.comps.has(i))); data.scope.companies = pick.comps.size === allComps.length ? 'all' : 'selected'; }
      const rfOut: Record<string, RoleFile[]> = {}; let rfTotal = 0, rfPicked = 0;
      for (const [slot, list] of allRoleFiles()) list.forEach((f, i) => { rfTotal++; if (pick.roles.has(`${slot}|${i}`)) { (rfOut[slot] = rfOut[slot] ?? []).push(f); rfPicked++; } });
      if (rfPicked) { data.prefs.roleFiles = JSON.stringify(rfOut); data.scope.roles = rfPicked === rfTotal ? 'all' : 'selected'; }
      if (pick.adlogo && pref('adminLogo', '').startsWith('data:image/')) data.prefs.adminLogo = pref('adminLogo', '');
      download(`itech-pen-backup-${new Date().toLocaleDateString('en-CA')}.json`, JSON.stringify(data, null, 2), 'application/json');
      if (data.scope.docs === 'all') setPref('lastBackup', new Date().toISOString()); document.getElementById('bkremind')?.remove();
      toast(L('backupDone'));
      if (!doc && view !== 'trash') home();
    }
    else if (act === 'restore') {
      const file = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
      file.onchange = async () => {
        const f = file.files?.[0]; if (!f) return;
        try {
          const parsed = JSON.parse(await f.text());
          // A backup that holds only some documents (or none) is merged into what is here; a full one replaces it.
          const partial = parsed?.scope?.docs === 'selected' || !Array.isArray(parsed?.resumes);
          if (!partial && resumes.length && !(await ask(L('restoreAsk')))) return;
          if (partial) {
            const inc: Resume[] = Array.isArray(parsed.resumes) ? parsed.resumes : [];
            parsed.resumes = [...inc, ...[...resumes, ...trashed].filter(r => !inc.some(i => i?.id === r.id))];
            parsed.format = 'itech-pen-backup'; parsed.version = 1;
          }
          // Documents that were already past their 10 days in the file get a fresh 10 days instead of vanishing on restore.
          if (Array.isArray(parsed?.resumes)) for (const r of parsed.resumes) if (r?.content && deletedAt(r) !== undefined && Date.now() - deletedAt(r)! >= TRASH_DAYS * DAY) r.content.deletedAt = new Date().toISOString();
          toast(U('جارٍ الاستعادة… قد يستغرق الملف الكبير بعض الوقت', 'Restauration en cours… un gros fichier peut prendre un moment', 'Restoring… a large file can take a while'));
          await store.restoreBackup(JSON.stringify(parsed));
          const p = parsed.prefs ?? {};
          if (['ar', 'fr', 'en'].includes(p.ui)) { ui = p.ui; setPref('ui', ui); }
          if (['ar', 'fr', 'en'].includes(p.cvLang)) setPref('cvLang', p.cvLang);
          if (p.theme === 'dark' || p.theme === 'light') { theme = p.theme; setPref('theme', theme); }
          if (Number(p.zoom) >= 0.4 && Number(p.zoom) <= 4) setPref('zoom', String(Number(p.zoom)));
          if (typeof p.contacts === 'string') {
            try {
              const inc = JSON.parse(p.contacts);
              if (Array.isArray(inc)) {
                if (parsed?.scope?.contacts === 'selected') { // some people only: merged by id, the others stay as they are
                  const had = getContacts(), ids = new Set(inc.map((x: Person) => x?.id)); setPref('contacts', JSON.stringify([...inc, ...had.filter(x => !ids.has(x.id))]));
                } else setPref('contacts', p.contacts);
              }
            } catch { /* not a list */ }
          }
          for (const k of ['customModels', 'hiddenModels', 'priceList', 'modelFields', 'ownWordings', 'chkDesigns', 'chkDesignPrices']) if (typeof p[k] === 'string') setPref(k, p[k]);
      loadModels(); loadWordings();
      if (typeof p.sgOff === 'string') { try { if (Array.isArray(JSON.parse(p.sgOff))) setPref('sgOff', p.sgOff); } catch { /* not a list */ } }
          if ((STYLES as string[]).includes(p.uiStyle)) { uiStyle = p.uiStyle; setPref('uiStyle', uiStyle); }
          if (typeof p.templates === 'string') { try { if (Array.isArray(JSON.parse(p.templates))) setPref('templates', p.templates); } catch { /* not a list */ } }
          if (typeof p.roleFiles === 'string') {
            try {
              const o = JSON.parse(p.roleFiles);
              if (o && typeof o === 'object' && !Array.isArray(o)) {
                if (parsed?.scope?.roles === 'selected') { // some files only: merged by slot and name, the others stay as they are
                  for (const [slot, list] of Object.entries(o) as [string, RoleFile[]][]) {
                    const have = getRoleFiles(slot), add = (Array.isArray(list) ? list : []).filter(x => x && typeof x.name === 'string' && x.data && typeof x.data === 'object');
                    for (const f of add) { const at = have.findIndex(x => x.name.trim().toLowerCase() === f.name.trim().toLowerCase()); if (at >= 0) have[at] = f; else have.push(f); }
                    setRoleFiles(slot, have);
                  }
                } else setPref('roleFiles', p.roleFiles);
              }
            } catch { /* not a list */ }
          }
          if (typeof p.companyProfiles === 'string') {
            try {
              const inc = JSON.parse(p.companyProfiles);
              if (Array.isArray(inc)) {
                if (parsed?.scope?.companies === 'selected') { const have = getProfiles(); for (const c of inc) if (c && typeof c === 'object') { const at = have.findIndex(x => sameProf(x, c)); if (at >= 0) have[at] = c; else have.push(c); } saveProfiles(have); }
                else setPref('companyProfiles', p.companyProfiles);
              }
            } catch { /* not a list */ }
          }
          if (typeof p.adminLogo === 'string' && p.adminLogo.startsWith('data:image/')) setPref('adminLogo', p.adminLogo);
          if (typeof p.companyProfile === 'string') { try { const o = JSON.parse(p.companyProfile); if (o && typeof o === 'object' && !Array.isArray(o)) setPref('companyProfile', p.companyProfile); } catch { /* not a profile */ } }
          view = 'home'; await loadAll(); home(); toast(L('restoreDone'));
        } catch (err) { toast(String(err)); }
      };
      file.click();
    }
    if (!doc || act === 'open') return;
    const cv = doc.cv, s = sectionOf(b), n = +(b.closest<HTMLElement>('[data-item]')?.dataset.item ?? -1);
    if (act === 'use') { useSuggestion(v); return; }
    if (act === 'undo') { undo(); return; }
    if (act === 'today') {
      const inp = b.closest('label')?.querySelector('input'); if (!inp) return;
      const d = new Date(), p = (x: number) => String(x).padStart(2, '0');
      inp.value = inp.classList.contains('dateinpy') ? `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}` : `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
      inp.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (act === 'cbsave') { const p = personFromDoc(); if (!p || !p.name.trim()) { toast(U('اكتب الاسم أولا', 'Saisissez d’abord le nom', 'Type the name first')); return; } savePerson(p); toast(U('حُفظ في السجل', 'Enregistré dans le carnet', 'Saved in the book')); form(); if (document.getElementById('cbook')) renderBook(); return; }
    if (act === 'profsave') { const k = doc.cv.inv, p: Record<string, string> = {}; for (const key of PROFILE_KEYS) if (k[key]?.trim()) p[key] = k[key]; const ps = getProfiles(), at = ps.findIndex(x => sameProf(x, p)); if (at >= 0) ps[at] = p; else ps.push(p); saveProfiles(ps); setPref('companyProfile', JSON.stringify(p)); toast(U('حُفظ ملف الشركة', 'Profil de la société enregistré', 'Company profile saved')); form(); return; }
    if (act === 'rolesave') { const p = v as 'a' | 'b' | 'c' | 'd', k = doc.cv.admin, card = ADMIN[adminType(k)][p]?.card; if (!card) return; const data: Record<string, string> = {}; for (const suf of ROLE_SUF) if (k[p + suf]?.trim()) data[suf] = k[p + suf]; const name = (data.Name ?? '').trim(); if (!name) { toast(U('اكتب الاسم أولا', 'Saisissez d’abord le nom', 'Enter the name first')); return; } const list = getRoleFiles(card[0]), at = list.findIndex(x => x.name.toLowerCase() === name.toLowerCase()); if (at >= 0) list[at] = { name, data }; else list.push({ name, data }); setRoleFiles(card[0], list); toast(U('حُفظ في ', 'Enregistré dans ', 'Saved to ') + roleTitle(card)); form(); return; }
    if (act === 'roledel') { const [p, i] = v.split(':') as ['a' | 'b' | 'c' | 'd', string], card = ADMIN[adminType(doc.cv.admin)][p]?.card; if (!card) return; const list = getRoleFiles(card[0]); if (!(await askDelete(list[Number(i)]?.name ?? ''))) return; list.splice(Number(i), 1); setRoleFiles(card[0], list); form(); return; }
    if (act === 'profdel') { const ps = getProfiles(); if (!(await askDelete(profName(ps[Number(v)] ?? {})))) return; const gone = ps.splice(Number(v), 1)[0]; saveProfiles(ps); if (gone && sameProf(getProfile(), gone)) setPref('companyProfile', JSON.stringify(ps[0] ?? {})); toast(U('حُذف ملف الشركة', 'Profil de la société supprimé', 'Company profile removed')); form(); return; }
    if (act === 'invconvert') {
      await flush();
      const src = doc.cv, copy = structuredClone(src), k = copy.inv, l = invLang(src.inv), from = INV_TYPES[invType(src.inv)].name[l === 'fr' ? 1 : 0];
      const d = new Date(), iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const ref = src.inv.no?.trim() ? (l === 'ar' ? `حسب ${from} رقم ${src.inv.no.trim()}${src.inv.date ? ` بتاريخ ${invDateText(src.inv.date, l)}` : ''}` : `Suivant ${from.toLocaleLowerCase('fr')} N° ${src.inv.no.trim()}${src.inv.date ? ` du ${invDateText(src.inv.date, l)}` : ''}`) : '';
      k.type = 'invoice'; delete k.paid; delete k.paidAmt; k.date = iso; k.no = nextInvNoFor(k);
      if (ref && !(k.obj ?? '').includes(ref)) k.obj = [k.obj?.trim(), ref].filter(Boolean).join('\n');
      doc = { id: uid(), lang: doc.lang, cv: copy }; undoStack.length = 0; dirty = true; folded = new Set(); editor(); changed();
      toast(U('أُنشئت الفاتورة (والوثيقة الأصلية محفوظة)', 'Facture créée (la pièce d’origine est conservée)', 'Invoice created (the original is kept)')); return;
    }
    if (act === 'invimg') { const f = $<HTMLInputElement>('#invFile'); if (f) { f.dataset.kind = v === 'seal' ? 'seal' : 'logo'; f.click(); } return; }
    if (act === 'xlogo') { const f = $<HTMLInputElement>('#invFile'); if (f) { f.dataset.kind = 'xlogo'; f.click(); } return; }
    if (act === 'zoom') { setZoom(+v ? zoom * (+v > 0 ? 1.2 : 1 / 1.2) : 1); return; }
    if (act === 'sgtoggle') { if (sgField?.dataset.sg) { toggleSuggestions(sgField.dataset.sg); showSuggestions(sgField); } return; }
    if (act === 'savemine') { saveMine($<HTMLInputElement>('#sg .minein')?.value ?? ''); return; }
    if (act === 'savefield') { if (sgField) saveMine(sgField.value); return; }
    if (act === 'unsave') { if (sgField?.isConnected) { mine.remove(mineKey(sgField), v); showSuggestions(sgField); } return; }
    if ((act === 'pdf' || act === 'word') && !(await confirmPrint())) return;
    if (act === 'pdf') { toast(L('printHint')); printDoc(); document.title = fileBase(); window.print(); return; }
    if (act === 'word') {
      // Real .docx (offline `docx` library); the old HTML-as-.doc file stays as a fallback if the conversion fails.
      try { const { htmlToDocx } = await import('./docx-export'); downloadBlob(`${fileBase()}.docx`, await htmlToDocx(wordHtml())); }
      catch (e) { console.error(e); download(`${fileBase()}.doc`, wordHtml(), 'application/msword'); }
      return;
    }
    if (act === 'savetpl') {
      const name = await askText(U('اسم القالب', 'Nom du modèle', 'Template name'), tileName(editKind)); if (!name?.trim()) return;
      const content = structuredClone(doc.cv) as unknown as Record<string, unknown>; delete content.pinned; delete content.tags; delete content.draft; delete content.docTitle;
      setTpls([...getTpls(), { id: uid(), name: name.trim(), kind: editKind, content }]); toast(U('حُفظ القالب، تجده في الصفحة الرئيسية', 'Modèle enregistré (page d’accueil)', 'Template saved (on the home page)')); return;
    }
    if (act === 'gofield') {
      const el = $<HTMLElement>(`[data-bind="${v}"]`); if (!el) return;
      const blk = el.closest<HTMLElement>('.block'); if (blk?.hasAttribute('data-shut')) openBlock(blk, false);
      el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); return;
    }
    if (act === 'fz') { const z = Math.min(1.5, Math.max(0.8, Math.round((formZoom() + (+v) * 0.08) * 100) / 100)); setPref('formZoom', String(z)); applyFormZoom(); return; }
    if (act === 'hist') { await historyDialog(); return; }
    if (act === 'focus') {
      focusOn = !focusOn; setPref('focus', focusOn ? '1' : '0'); b.classList.toggle('on', focusOn); b.setAttribute('aria-pressed', String(focusOn));
      const w = $('.work'); if (w) { w.setAttribute('data-focus', focusOn ? 'on' : 'off'); w.removeAttribute('data-peek'); }
      requestAnimationFrame(preview); return;
    }
    if (act === 'only') { const w = $('.work'); if (!w) return; const on = w.getAttribute('data-only') !== '1'; w.setAttribute('data-only', on ? '1' : '0'); document.body.classList.toggle('pvonly', on); requestAnimationFrame(() => { fit(); window.scrollTo(0, 0); }); return; }
    if (act === 'peek') { const w = $('.work'); if (!w) return; w.setAttribute('data-peek', w.getAttribute('data-peek') === '1' ? '0' : '1'); requestAnimationFrame(fit); return; }
    if (act === 'next') { const cur = b.closest<HTMLElement>('.block'), list = stepBlocks(), i = cur ? list.indexOf(cur) : -1; if (i >= 0 && list[i + 1]) openBlock(list[i + 1]); return; }
    if (act === 'view') { mobileView = v; $('.work')!.setAttribute('data-view', v); form(); preview(); return; }
    if (act === 'tab') { tab = v; freshFold = true; mobileView = 'edit'; $('.work')!.setAttribute('data-view', 'edit'); form(); preview(); return; }
    if (act === 'fold') {
      // Hide / show one card in place (no rebuild, so nothing jumps and the other cards keep their state).
      const card = b.closest<HTMLElement>('[data-fold]'); if (!card) return;
      // Opening a card closes the others; closing one just closes it.
      if (card.hasAttribute('data-shut')) openBlock(card, false); else setShut(card, true);
      return;
    }
    if (act === 'foldall') { app.querySelectorAll<HTMLElement>('[data-fold]').forEach(x => { if (v === '1') folded.add(x.dataset.fold!); else folded.delete(x.dataset.fold!); }); form(); return; }
    if (act === 'crop') { openCrop(cv.personal.photoOrig || cv.personal.photo); return; }
    if (act === 'cvclient') { registerCvClient(); return; }
    if (act === 'personal') { openPersonal = !openPersonal; if (openPersonal) cv.sections.forEach(x => { x.open = false; }); }
    else if (act === 'toggle' && s) { s.open = !s.open; if (s.open) { openPersonal = false; cv.sections.forEach(x => { if (x !== s) x.open = false; }); } }
    else if (act === 'item' && s) openItem = openItem === `${s.id}:${n}` ? '' : `${s.id}:${n}`;
    else if (act === 'addtag' && s) { addTag(s, b.parentElement!.querySelector('input')!.value); return; }
    else {
      const before = UNDOABLE.has(act) ? structuredClone(cv) : null;
      if (act === 'nophoto') { cv.personal.photo = ''; cv.personal.photoOrig = ''; }
      else if (act === 'move' && s) move(cv.sections, cv.sections.indexOf(s), +v);
      else if (act === 'delsec' && s) { if ((s.text || s.items.length) && !(await ask(L('confirmSection')))) return; cv.sections.splice(cv.sections.indexOf(s), 1); }
      else if (act === 'addsec') { const x = newSection(v); x.open = true; cv.sections.push(x); }
      else if (act === 'additem' && s) { s.items.push(newItem()); openItem = `${s.id}:${s.items.length - 1}`; }
      else if (act === 'delitem' && s) { s.items.splice(n, 1); openItem = ''; }
      else if (act === 'moveitem' && s) { move(s.items, n, +v); openItem = ''; }
      else if (act === 'sort' && s) { const end = (i: Item) => (i.current ? 1e9 : (+i.ty || +i.fy) * 12 + (+i.tm || +i.fm)); s.items.sort((x, y) => end(y) - end(x)); openItem = ''; }
      else if (act === 'template') cv.design.template = +v;
      else if (act === 'resetcolor') cv.design.color = '';
      else if (act === 'resetcolor2') cv.design.color2 = '';
      else if (act === 'lfadd') addLine(cv.talab);
    else if (act === 'mfedit') mfEdit = !mfEdit;
    else if (act === 'mfadd' || act === 'mfup' || act === 'mfdn' || act === 'mfdel' || act === 'mfreset' || act === 'mfrowadd' || act === 'mfrowdel') {
      const m = typeOf(cv.talab.type), list = fieldsOf(m.id, m.name), id = v.split(':')[0], i = list.findIndex(x => x.id === id);
      if (act === 'mfadd') { list.push(newField()); saveFields(m.id, list); mfEdit = true; }
      else if ((act === 'mfup' || act === 'mfdn') && i >= 0) { const j = i + (act === 'mfup' ? -1 : 1); if (j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; saveFields(m.id, list); } }
      else if (act === 'mfdel' && i >= 0) { if (!(await ask(U('حذف هذا الحقل من النموذج؟', 'Supprimer ce champ du modèle ?', 'Delete this field from the model?')))) return; list.splice(i, 1); saveFields(m.id, list); clearValue(cv.talab, id); }
      else if (act === 'mfreset') { if (!(await ask(U('استرجاع الحقول الافتراضية لهذا النموذج؟ ستضيع تعديلاتك على حقوله.', 'Rétablir les champs par défaut de ce modèle ? Vos changements seront perdus.', 'Restore this model’s default fields? Your changes to its fields will be lost.')))) return; resetFields(m.id); }
      else if (act === 'mfrowadd' && i >= 0) addRow(cv.talab, list[i]);
      else if (act === 'mfrowdel' && i >= 0) delRow(cv.talab, list[i], +v.split(':')[1]);
    }
    else if (act === 'lfup' || act === 'lfdn') moveLine(cv.talab, v, act === 'lfup' ? -1 : 1);
    else if (act === 'lfdel') { if (!(await ask(U('حذف هذا الحقل؟', 'Supprimer ce champ ?', 'Delete this field?')))) return; removeLine(cv.talab, v); }
    else if (act === 'tadd') { const nid = await addModelDialog(v === '' ? undefined : +v); if (!nid) return; cv.talab.type = nid; cv.talab.body = ''; cv.talab.subject = ''; }
    else if (act === 'tdel') { if (!(await ask(U('حذف النموذج المختار من القائمة؟ يمكن استرجاعه لاحقا.', 'Retirer le modèle choisi de la liste ?', 'Remove the selected model from the list?')))) return; hideModel(cv.talab.type || 'job'); }
    else if (act === 'trestore') restoreModels();
    else if (act === 'tedit') { const nid = await addModelDialog(undefined, cv.talab.type); if (!nid) return; }
    else if (act === 'wadd' || act === 'wsave' || act === 'wedit') {
      const dl = docLang(cv.talab), cur = act === 'wedit' ? getWording(modelOf(cv.talab)) : undefined;
      if (act === 'wedit' && !cur) return;
      const id = await wordingDialog(act === 'wsave' ? { t: { [dl]: splitText(cv.talab.body || talabBody(cv)) } as Partial<Record<DLang, Part>> } : cur ?? {});
      if (!id) return;
      if (act === 'wsave') cv.talab.model = id; // the text is already the one written
      else if (!cv.talab.body || await ask(L('replaceAsk'))) { cv.talab.model = id; cv.talab.body = ''; } else cv.talab.model = id;
    }
    else if (act === 'wdel') {
      if (!(await ask(U('حذف هذه الصياغة؟', 'Supprimer cette formulation ?', 'Delete this wording?')))) return;
      removeWording(modelOf(cv.talab)); cv.talab.model = ''; if (cv.talab.body && await ask(L('replaceAsk'))) cv.talab.body = '';
    }
    else if (act === 'clearfold') { clearFold(cv.talab, v); toast(U('تم تفريغ حقول القسم — يمكنك التراجع ↩', 'Section vidée — vous pouvez annuler ↩', 'Section cleared — you can undo ↩')); }
    else if (act === 'talabtype') { if (cv.talab.body && !(await ask(L('replaceAsk')))) return; cv.talab.type = v; cv.talab.body = ''; cv.talab.subject = ''; }
      else if (act === 'doclang') {
        const [sc, x] = v.split(':'), store = sc === 'k' ? cv.talab : sc === 's' ? cv.sale : sc === 'x' ? cv.admin : cv.honor;
        if (docLang(store) === x) return;
        // The generated text (and anything typed in the old language) is replaced; the personal fields stay.
        // A sale declaration keeps the parties; only sentences and preset values written for the old language are reset.
        const preset = ['declare', 'certify', 'wilaya', 'daira', 'commune', 'aDocType', 'bDocType'];
        const typed = sc === 'k' ? [store.body, store.subject, store.recipient] : sc === 's' ? [store.declare, store.certify] : sc === 'x' ? [store.text, store.closing] : [store.body, store.closing];
        if (typed.some(Boolean) && !(await ask(L('replaceAsk')))) return;
        if (sc === 'k') { store.body = ''; store.subject = ''; store.recipient = ''; } else if (sc === 's') preset.forEach(key => delete store[key]); else if (sc === 'x') { delete store.text; delete store.closing; delete store.aDocType; delete store.bDocType; } else { store.body = ''; store.closing = ''; }
        store.lang = x === 'ar' ? '' : x;
      }
      else if (act === 'tfmt') { const [kind, key] = v.split(':'); toggleFmt(cv.talab, key, kind === 'b' ? 'b' : 'u'); }
      else if (act === 'hfmt') { const [kind, key] = v.split(':'); toggleFmt(cv.honor, key, kind === 'b' ? 'b' : 'u', HONOR_FMT); }
      else if (act === 'gender') {
        const [sc, x] = v.split(':'), store = sc === 'k' ? cv.talab : cv.honor, female = x === 'f', dl = docLang(store);
        store.gender = x;
        const ready = sc === 'h' ? honorLines(dl) : dl === 'ar' ? suggest('k.body', '', { cv, lang: 'ar', resumes: [] }) : LINES_L[dl];
        if (store.body) store.body = regender(store.body, ready, female, dl);
      }
      else if (act === 'admintype') { if (cv.admin.text && !(await ask(L('adminTypeAsk')))) return; const prevT = adminType(cv.admin); cv.admin.type = v; switchAutoType(cv.admin, prevT, v); delete cv.admin.text; delete cv.admin.closing; }
      else if (act === 'xregen') { delete cv.admin.text; }
      else if (act === 'xdesign') { if (v === 'classic') delete cv.admin.design; else cv.admin.design = v; }
      else if (act === 'xaccent') { delete cv.admin.accent; }
      else if (act === 'hpos') { const [sc, x] = v.split(':'), st = ({ k: cv.talab, h: cv.honor, s: cv.sale, x: cv.admin, y: cv.pay } as Record<string, Record<string, string>>)[sc]; if (st) { if (x === 'center') delete st.hpos; else st.hpos = x; } }
      else if (act === 'topos') { if (v === 'center') delete cv.talab.topos; else cv.talab.topos = v; }
      else if (act === 'tdesign') { if (v === 'classic') delete cv.talab.design; else cv.talab.design = v; }
      else if (act === 'xttlreset') { delete cv.admin[adminTitleKey(cv.admin)]; }
      else if (act === 'xtcolor') { delete cv.admin.titleColor; }
      else if (act === 'xlogodel') { delete cv.admin.logo; }
      else if (act === 'xlogolast') { const l = pref('adminLogo', ''); if (l.startsWith('data:image/')) cv.admin.logo = l; }
      else if (act === 'xlogopos') { if (v === 'left' || v === 'right') cv.admin.logoPos = v; else delete cv.admin.logoPos; }
      else if (act === 'xtalign') { if (v) cv.admin.talign = v; else delete cv.admin.talign; }
      else if (act === 'paylang') cv.pay.lang = v === 'ar' ? 'ar' : '';
      else if (act === 'paytpl') { const prevE = PAY_TEMPLATES[cv.pay.template]?.etype; cv.pay.template = v; delete cv.pay.color; const te = PAY_TEMPLATES[v]?.etype; if (te && (!cv.pay.etype || SHEET_ETYPES.includes(cv.pay.etype))) cv.pay.etype = te; if (prevE !== te) dropSheetDefaults(cv.pay); }
      else if (act === 'paycolor') delete cv.pay.color;
      else if (act === 'payset') {
        const [key, value] = v.split(':'); cv.pay[key] = value;
        // The employer type is the profile: a sheet made for another type goes, and the lines nobody filled go with it.
        if (key === 'etype') { const tp = PAY_TEMPLATES[cv.pay.template]; if (tp?.etype && tp.etype !== value) { delete cv.pay.template; delete cv.pay.color; } if (!PAY_TEMPLATES[cv.pay.template]?.sheet || PAY_TEMPLATES[cv.pay.template].etype !== value) dropSheetDefaults(cv.pay); }
      }
      else if (act === 'payline') {
        const name = v.slice(0, v.indexOf(':')) as 'gains' | 'deds', text = v.slice(v.indexOf(':') + 1);
        const rows = payRows(cv.pay, name);
        rows.push({ d: text, a: '' });
        savePayList(cv.pay, name, rows);
      }
      else if (act === 'paycopy') {
        const from = resumes.find(r => r.id === v); if (!from) return;
        if (payTotals(cv.pay).any && !(await ask(L('replaceAsk')))) return;
        const { period: _p, payDate: _d, notes: _n, ...rest } = normalize(from.content).pay;
        cv.pay = { ...rest, ...(cv.pay.period ? { period: cv.pay.period } : {}), ...(cv.pay.payDate ? { payDate: cv.pay.payDate } : {}) };
      }
      else if (act === 'payg') { const rows = payInfo(cv.pay), r = rows[+v]; if (r) { if (r.g === 'e') delete r.g; else r.g = 'e'; savePayList(cv.pay, 'info', rows); } }
      else if (act === 'payidea') savePayList(cv.pay, 'info', [...payInfo(cv.pay), { l: v, v: '', ...(isEmployerInfo(cv.pay, v) ? { g: 'e' } : {}) }]);
      else if (act === 'payadd' || act === 'paydel' || act === 'paymove') {
        const [name, at, by] = v.split(':') as ['gains' | 'deds' | 'info', string, string];
        const rows: any[] = name === 'info' ? payInfo(cv.pay) : payRows(cv.pay, name);
        if (act === 'payadd') rows.push(name === 'info' ? { l: '', v: '' } : { d: '', a: '' });
        else if (act === 'paymove') { if (name === 'info') { let j = +at + +by; while (rows[j] && (rows[j].g === 'e') !== (rows[+at].g === 'e')) j += +by; if (rows[j]) move(rows, +at, j - +at); } else move(rows, +at, +by); }
        else rows.splice(+at, 1);
        savePayList(cv.pay, name, rows);
      }
      else if (act === 'cbuse') { const person = getContacts().find(x => x.id === v); if (person) applyPerson(person); }
      else if (act === 'rolepick') { const [p, i] = v.split(':') as ['a' | 'b' | 'c' | 'd', string], k = cv.admin, card = ADMIN[adminType(k)][p]?.card, f = card ? getRoleFiles(card[0])[Number(i)] : undefined; if (f) for (const suf of ROLE_SUF) if (f.data[suf] !== undefined) k[p + suf] = f.data[suf]; }
      else if (act === 'profpick') { const p = getProfiles()[Number(v)]; if (p) { for (const key of PROFILE_KEYS) cv.inv[key] = typeof p[key] === 'string' ? p[key] : ''; setPref('companyProfile', JSON.stringify(p)); toast(U('اختيرت الشركة: ', 'Société choisie : ', 'Company chosen: ') + profName(p)); } }
      else if (act === 'profuse') { if (!applyProfile(cv.inv, true)) toast(U('لا يوجد ملف شركة محفوظ', 'Aucun profil enregistré', 'No saved profile')); }
      else if (act === 'profpay') { if (getProfile().company) cv.pay.company = getProfile().company; }
      else if (act === 'invlang') cv.inv.lang = v === 'ar' ? 'ar' : '';
      else if (act === 'invtype') {
        const was = cv.inv.type === 'chk';
        if (v === 'chk' && !was) { const rows = invRows(cv.inv); cv.inv.type = 'chk'; saveChk(cv.inv, [{ n: '', d: '', bls: [{ n: '', d: '', rows }] }]); }
        else if (v !== 'chk' && was) { const rows = invRows(cv.inv); cv.inv.type = v; saveInvList(cv.inv, 'rows', rows); }
        else cv.inv.type = v;
      }
      else if (act === 'invtpl') { cv.inv.template = v; delete cv.inv.color; }
      else if (act === 'invcolor') delete cv.inv.color;
      else if (act === 'invset') { const at = v.indexOf(':'); cv.inv[v.slice(0, at)] = v.slice(at + 1); }
      else if (act === 'invimgdel') { if (v === 'logo' || v === 'seal') delete cv.inv[v]; }
      else if (act === 'invidea') saveInvList(cv.inv, 'cinfo', [...invInfo(cv.inv), { l: v, v: '' }]);
      else if (act === 'invcopy') {
        const from = resumes.find(r => r.id === v); if (!from) return;
        if (hasInv(cv) && !(await ask(L('replaceAsk')))) return;
        const { no: _n, date: _d, ...rest } = normalize(from.content).inv;
        cv.inv = { ...rest, ...(cv.inv.no ? { no: cv.inv.no } : {}), ...(cv.inv.date ? { date: cv.inv.date } : {}) };
      }
      else if (act === 'chkadd' || act === 'chkdel' || act === 'chkmove' || act === 'chkdup' || act === 'chkpaste' || act === 'chkpasteok') {
        const g = chkGroups(cv.inv), p = v.split(':')[0].split('.');
        const [i, j, n] = [p[0], p[1], p[2]].map(x => (x === undefined || !/^\d+$/.test(x) ? -1 : +x));
        const by = +(v.split(':')[1] ?? 0), lvl = i < 0 ? 0 : j < 0 ? 1 : n < 0 ? 2 : 3;   // 1 = B/C, 2 = B/L, 3 = line
        if (act === 'chkpaste') { chkPaste = chkPaste === v ? '' : v; }
        else if (act === 'chkpasteok') {
          const rows = parseChkLines($<HTMLTextAreaElement>('#chkPasteTa')?.value ?? '');
          if (!rows.length) { toast(U('لا أسطر للإضافة', 'Aucune ligne à ajouter', 'No lines to add')); return; }
          const bl = g[i]?.bls[j]; if (!bl) return;
          if (bl.rows.length === 1 && !bl.rows[0].d.trim() && !bl.rows[0].p.trim()) bl.rows = rows; else bl.rows.push(...rows);
          chkPaste = '';
        }
        else if (act === 'chkadd') {
          const w = v.split('.');
          if (v === 'bc') g.push(newBc());
          else if (w[1] === 'bl') {
            const nb = chkCount(`chkn-b-${w[0]}`), nr = chkCount(`chkr-b-${w[0]}`);
            for (let q = 0; q < nb; q++) { const bl = newBl(); bl.rows = Array.from({ length: nr }, newRow); g[+w[0]]?.bls.push(bl); }
          }
          else if (w[2] === 'row') { const n = chkCount(`chkn-r-${w[0]}-${w[1]}`); for (let q = 0; q < n; q++) g[+w[0]]?.bls[+w[1]]?.rows.push(newRow()); }
        }
        else {
          const list: any[] | undefined = lvl === 1 ? g : lvl === 2 ? g[i]?.bls : lvl === 3 ? g[i]?.bls[j]?.rows : undefined, at = lvl === 1 ? i : lvl === 2 ? j : n;
          if (!list || !list[at]) return;
          if (act === 'chkmove') move(list, at, by);
          else if (act === 'chkdup') { const c = structuredClone(list[at]); if (lvl <= 2) { c.d = ''; if (lvl === 1) c.n = ''; else c.n = ''; } list.splice(at + 1, 0, c); }
          else if (list.length > 1) {
            const filled = lvl === 3 ? list[at].d.trim() || list[at].p.trim() : true;
            if (filled && !(await ask(`${L('delete')}?`))) return;
            list.splice(at, 1);
          } else if (lvl === 3) Object.assign(list[0], newRow());
          else return;
        }
        saveChk(cv.inv, g);
      }
      else if (act === 'invadd' || act === 'invdel' || act === 'invmove') {
        const [name, at, by] = v.split(':') as ['rows' | 'cinfo', string, string];
        const rows: any[] = name === 'cinfo' ? invInfo(cv.inv) : invRows(cv.inv);
        if (act === 'invadd') rows.push(name === 'cinfo' ? { l: '', v: '' } : { d: '', q: '1', p: '' });
        else if (act === 'invmove') move(rows, +at, +by);
        else rows.splice(+at, 1);
        saveInvList(cv.inv, name, rows);
      }
      else if (act === 'ifmt') { const [kind, key] = v.split(':'); if (kind === 'bl') cv.inv['fb_' + key + '_l'] = chkLabelBold(cv.inv, key) ? '0' : '1'; else toggleFmt(cv.inv, key, kind === 'b' ? 'b' : 'u', INV_FMT); }
      else if (act === 'xfmt') { const [kind, key] = v.split(':'); toggleFmt(cv.admin, key, kind === 'b' ? 'b' : 'u', ADMIN_FMT); }
      else if (act === 'sfmt') { const [kind, key] = v.split(':'); toggleFmt(cv.sale, key, kind === 'b' ? 'b' : 'u', saleDef(cv.sale, key)); }
      else if (act === 'addcert') { saveCerts(cv.talab, [...parseCerts(cv.talab.certs), emptyCert()]); }
      else if (act === 'delcert') {
        const list = parseCerts(cv.talab.certs), at = +(b.closest<HTMLElement>('[data-cert]')?.dataset.cert ?? -1), c = list[at];
        if (!c || ((c.d || c.s || c.i || c.y) && !(await ask(`${L('delete')}?`)))) return;
        list.splice(at, 1); saveCerts(cv.talab, list);
      }
      else if (act === 'movecert') { const list = parseCerts(cv.talab.certs); move(list, +(b.closest<HTMLElement>('[data-cert]')?.dataset.cert ?? -1), +v); saveCerts(cv.talab, list); }
      else if (act === 'importcert') {
        const i = cv.sections.filter(x => x.type === 'education').flatMap(x => x.items).filter(x => x.title.trim())[+v]; if (!i) return;
        saveCerts(cv.talab, [...parseCerts(cv.talab.certs), { d: i.title, s: '', i: i.org, y: i.ty || i.fy, on: true }]);
      }
      else if (act === 'tmodel') { if (cv.talab.body && !(await ask(L('replaceAsk')))) return; cv.talab.model = v; cv.talab.body = ''; }
      else if (act === 'rgender') {
        const was = isMadam(cv), st = cv.talab;
        st.rg = v;
        // A hand-written text keeps its own words; only the way the recipient is addressed follows.
        if (st.body && was !== (v === 'f')) st.body = v === 'f' ? st.body.replace(/(?<![\u0621-\u064A])سيدي(?![\u0621-\u064A])/g, 'سيدتي').replace(/Monsieur/g, 'Madame') : st.body.replace(/(?<![\u0621-\u064A])سيدتي(?![\u0621-\u064A])/g, 'سيدي').replace(/Madame/g, 'Monsieur');
        // A typed recipient is rewritten with the right titles too (السيد مدير ← → السيدة مديرة).
        if (st.recipient) st.recipient = genderRecipient(st.recipient, docLang(st), v === 'f');
      }
      else if (act === 'idtype') { cv.talab.idType = ID_TYPES[docLang(cv.talab)][Number(v)] ?? ''; }
      else if (act === 'talabregen') { if (cv.talab.body && !(await ask(L('replaceAsk')))) return; cv.talab.body = ''; }
      else if (act === 'resetdesign') cv.design = { ...normalize({ v: 2 }).design, template: cv.design.template, photoW: cv.design.photoW, photoH: cv.design.photoH };
      else if (act === 'draft') { const text = letterTexts(cv, doc.lang)[+v].text; if (cv.letter.body && cv.letter.body !== text && !(await ask(L('replaceAsk')))) return; cv.letter.body = text; }
      else return;
      changed();
      if (before) { pushUndo(before); if (DESTRUCTIVE.has(act)) toast(L('undoHint')); }
    }
    form();
  } catch (err) { toast(String(err)); }
});
addEventListener('afterprint', () => { document.title = 'iTech Pen'; });

/** Days since the last full backup (-1 when there never was one). */
const daysSinceBackup = () => { const last = pref('lastBackup', ''), t = last ? new Date(last).getTime() : NaN; return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / DAY)) : -1; };
/** The backup reminder: shown when there is something to lose and no backup for BACKUP_EVERY days (or never); "later" and ✕ ask again tomorrow. */
function backupReminder() {
  const bar = document.getElementById('bkremind'), days = daysSinceBackup();
  const due = (resumes.length > 0 || getContacts().length > 0) && (days < 0 || days >= BACKUP_EVERY), snoozed = Date.parse(pref('bkSnooze', '')) > Date.now();
  if (!due || snoozed) { bar?.remove(); return; }
  if (bar || document.getElementById('cbook')?.querySelector('.bkdlg')) return;
  const el = document.body.appendChild(document.createElement('div'));
  el.id = 'bkremind'; el.setAttribute('role', 'alert');
  el.innerHTML = `<span class="bkric" aria-hidden="true">⏰</span><div class="bkrt"><b>${U('تذكير بالنسخ الاحتياطي', 'Rappel de sauvegarde', 'Backup reminder')}</b><span>${days < 0 ? U('لم تأخذ أي نسخة احتياطية بعد. احفظ وثائقك وسجل زبائنك الآن.', 'Aucune sauvegarde pour l’instant. Protégez vos documents et votre carnet de clients.', 'No backup yet. Protect your documents and clients book now.') : U(`آخر نسخة احتياطية قبل ${days} يوماً.`, `Dernière sauvegarde il y a ${days} jours.`, `Last backup ${days} days ago.`)}</span></div><button type="button" class="primary" data-r="now">${U('نسخة احتياطية الآن', 'Sauvegarder maintenant', 'Back up now')}</button><button type="button" class="outline" data-r="later">${U('لاحقاً', 'Plus tard', 'Later')}</button>`;
  const snooze = () => { setPref('bkSnooze', new Date(Date.now() + DAY).toISOString()); el.remove(); };
  el.addEventListener('click', e => {
    const r = (e.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset.r; if (!r) return;
    if (r === 'later') { snooze(); return; }
    el.remove(); // opens the same window as the "Backup now" button of the home page
    const b = app.appendChild(Object.assign(document.createElement('button'), { type: 'button' })); b.dataset.act = 'backup'; b.click(); b.remove();
  });
}
async function start() {
  if (hasLock()) await lockNow(U);
  if (!cloud.signedIn() && localStorage.getItem('cloud-skip') !== '1') await authScreen(true);
  try { await loadAll(); } catch (e) { toast(String(e)); }
  home();
  if (cloud.signedIn()) cloud.startAuto();
  setTimeout(backupReminder, 1500);
  setInterval(backupReminder, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) backupReminder(); });
}
initFrenchDates();
start();
