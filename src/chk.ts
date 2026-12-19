// Sheet of the "Chakouri invoice": header, "Doit à", then the three-level table (B/C → B/L → lines) and the totals.
// Inline styles only, so the preview, the print and the Word export match (same approach as inv.ts).
import { CV, fontStack } from './model';
import { money, netWords } from './pay';
import { fmtOf } from './talab';
import { INV_FMT, INV_SIZE, INV_TYPES, invDateText, invDensity, invHidden, invInfo, invLang, invTotals, setChkRenderer } from './inv';
import { chkGroups, type ChkRow, type ChkBc, type ChkBl } from './chkdata';

/** Row numbers that start a page (measured in the preview); the table is closed before them and reopened with the same B/C and B/L. */
let breaks: number[] = [];
/** Fields that have a title and a content; each can be made bold separately (fb_KEY_l = title, fb_KEY = content). */
export const CHK_LABELED = ['title', 'dateline', 'rc', 'nif', 'nis', 'ai', 'rib', 'client', 'words', 'validity', 'payment', 'delay', 'totals'];
export const chkLabelBold = (k: Record<string, string>, key: string) => { const v = k['fb_' + key + '_l']; return v === '1' ? true : v === '0' ? false : fmtOf(k, key, INV_FMT).b; };
export const getChkBreaks = () => breaks;
export const setChkBreaks = (b: number[]) => { breaks = b; };

/** Amounts as in the sample (default): lines "2200.00", totals "474 115.00"; or French "474 115,00" / English "474,115.00" everywhere. */
export const chkMoney = (c: number, k: Record<string, string>, total: boolean) =>
  k.numfmt === 'space' ? money(c, 'space') : k.numfmt === 'comma' ? money(c, '') : total ? money(c, 'space').replace(',', '.') : (c / 100).toFixed(2);
const W = {
  fr: { bc: 'N° B/C et date', bl: 'N° B/L et date', des: 'Désignation', qty: 'Qté', pu: 'PU HT', mt: 'Montant', du: 'DU', ht: 'TOTAL H.T', disc: 'REMISE', nht: 'NET H.T', tva: 'TVA', ttc: 'T.T.C', stamp: 'DROIT DE TIMBRE', net: 'NET À PAYER', to: 'Doit à', rc: 'R.C.N°', nif: 'M.F.N°', nis: 'N.I.S N°', ai: 'ART N°', rib: 'N° Compte Bancaire', bank: 'Banque', le: 'le', colon: ' :', no: 'N°', dinars: 'Dinar Algérien' },
  ar: { bc: 'رقم سند الطلب وتاريخه', bl: 'رقم وصل التسليم وتاريخه', des: 'التعيين', qty: 'الكمية', pu: 'سعر الوحدة', mt: 'المبلغ', du: 'بتاريخ', ht: 'المجموع دون رسم', disc: 'التخفيض', nht: 'الصافي دون رسم', tva: 'الرسم على القيمة المضافة', ttc: 'المجموع بكل الرسوم', stamp: 'حق الطابع', net: 'الصافي للدفع', to: 'المستفيد', rc: 'رقم السجل التجاري', nif: 'رقم التعريف الجبائي', nis: 'رقم التعريف الإحصائي', ai: 'رقم المادة', rib: 'رقم الحساب البنكي', bank: 'البنك', le: 'في', colon: ':', no: 'رقم', dinars: 'دينار جزائري' },
};
const titleCase = (x: string) => x.replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('fr'));

export function renderChk(cv: CV, word = false): string {
  const k = cv.inv, l = invLang(k), t = W[l], ar = l === 'ar', ty = INV_TYPES.chk;
  const dir = ar ? 'rtl' : 'ltr', start = ar ? 'right' : 'left', end = ar ? 'left' : 'right';
  const e = (x: unknown) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  const br = (x: unknown) => e(x).replace(/\r?\n/g, '<br>');
  const ltr = (x: string) => `<span dir="ltr">${e(x)}</span>`;
  const hid = (key: string) => invHidden(k, key);
  const scale = invDensity(k) * (word ? 0.92 : 1), size = INV_SIZE * scale;
  const px = (n: number) => `${Math.round(n * scale * 10) / 10}px`;
  const stack = fontStack(k.font || 'arial').replace(/"/g, "'");
  const fx = (key: string) => { const f = fmtOf(k, key, INV_FMT); return `font-weight:${f.b ? 'bold' : 'normal'};${f.u ? 'text-decoration:underline;' : ''}${f.size ? `font-size:${px(f.size)};` : ''}`; };
  const lab = (key: string, html: string) => `<span style="font-weight:${chkLabelBold(k, key) ? 'bold' : 'normal'}">${html}</span>`;
  const P = (st: string, html: string, align = start) => `<p align="${align}" style="margin:0;line-height:1.45;text-align:${align};${st}">${html}</p>`;
  const tot = invTotals(k);
  const sum = (c: number, total = true) => (tot.bad ? '—' : tot.any ? `<span dir="ltr">${chkMoney(c, k, total)}</span>` : '&nbsp;');
  const fill = (bg: string) => `background:${bg};background-color:${bg};`;

  /* ----- header: name in a frame, place and date ----- */
  const d = invDateText(k.date, l), place = k.place?.trim() ?? '';
  const dateStr = hid('dateline') ? '' : d || place ? (place ? `${lab('dateline', `${e(place)} ${t.le},`)} ${d ? ltr(d) : '../../....'}` : ltr(d)) : '';
  const lpos = k.logoPos === 'left' || k.logoPos === 'center' || k.logoPos === 'right' ? k.logoPos : '';
  const logoH = Math.min(220, Math.max(30, Number(k.logoH) || 70));
  const name = !hid('company') && k.company?.trim()
    ? (k.logo?.startsWith('data:image/') ? `<img src="${k.logo}" alt="" style="max-height:${px(logoH)};max-width:${px(Math.max(230, logoH * 3.2))}">` : `<span style="font-size:${px(19)};${fx('company')}text-transform:uppercase">${e(k.company.trim())}</span>`) : '';
  const frame = name ? `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed"><tr><td align="center" style="border:${px(2)} solid #000;padding:${px(7)} ${px(10)};text-align:center">${name}</td></tr></table>` : '';
  const dateCell = (w: string, al: string) => `<td width="${w}" valign="top" align="${al}" style="border:0;padding:0;text-align:${al};font-size:${px(13)};${fx('dateline')}">${dateStr || '&nbsp;'}</td>`;
  const frameCell = (w: string) => `<td width="${w}" valign="middle" style="border:0;padding:0">${frame || '&nbsp;'}</td>`;
  const tbl = (rows: string) => `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed">${rows}</table>`;
  // Logo / name frame position: the first cell sits at the start side (right in Arabic, left in French); a chosen side swaps the cells, "centre" gets its own row.
  const top = lpos === 'center' ? `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed"><tr><td align="center" style="border:0;padding:0;text-align:center"><table width="46%" cellpadding="0" cellspacing="0" align="center" dir="${dir}" style="border-collapse:collapse;margin:0 auto;table-layout:fixed"><tr><td align="center" style="border:0;padding:0">${frame || '&nbsp;'}</td></tr></table></td></tr></table>${dateStr ? tbl(`<tr>${dateCell('100%', end)}</tr>`) : ''}`
    : lpos && lpos !== start ? tbl(`<tr>${dateCell('54%', start)}${frameCell('46%')}</tr>`)
      : tbl(`<tr>${frameCell('46%')}${dateCell('54%', end)}</tr>`);

  /* ----- seller lines; the title sits on the line of the bank account ----- */
  const no = k.no?.trim() ? ltr(k.no.trim()) : '........';
  const titleHtml = `${lab('title', `${e(ty.title[l])} ${e(t.no)}`)}${no}`;
  type Ln = [string, string];
  const lines: Ln[] = [];
  if (!hid('activity') && k.activity?.trim()) lines.push(['activity', br(k.activity.trim())]);
  for (const [key, lb, v] of [['rc', t.rc, k.rc], ['nif', t.nif, k.nif], ['nis', t.nis, k.nis], ['ai', t.ai, k.ai]] as [string, string, string][]) if (v?.trim() && !hid(key)) lines.push([key, `${lab(key, e(lb) + t.colon)} ${ltr(v.trim())}`]);
  const ribAt = lines.length;
  if (!hid('rib') && k.rib?.trim()) lines.push(['rib', `${lab('rib', e(t.rib) + t.colon)} ${ltr(k.rib.trim())}`]);
  if (!hid('rib') && k.bank?.trim()) lines.push(['rib', `${lab('rib', e(t.bank) + t.colon)} ${e(k.bank.trim())}`]);
  if (!hid('address') && k.address?.trim()) lines.push(['address', br(k.address.trim())]);
  const titleRow = Math.min(Math.max(lines.length - 1, 0), ribAt < lines.length ? ribAt : lines.length - 1);
  const rows = Math.max(lines.length, 1);
  const hdr = `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed;margin-top:${px(10)}">`
    + Array.from({ length: rows }, (_, i) => `<tr><td width="62%" valign="top" style="border:0;padding:0;text-align:${start};font-size:${px(13)}${lines[i] ? ';' + fx(lines[i][0]) : ''}">${lines[i]?.[1] ?? '&nbsp;'}</td><td width="38%" valign="top" style="border:0;padding:0;text-align:${start};font-size:${px(14)};${fx('title')}">${i === titleRow ? titleHtml : '&nbsp;'}</td></tr>`).join('') + '</table>';

  /* ----- client ----- */
  const extras = invInfo(k).filter(x => x.l.trim() || x.v.trim());
  const cl = hid('client') ? '' : P(`margin-top:${px(14)};font-size:${px(13)}`, `<u>${lab('client', e(t.to) + t.colon)}</u> <span style="${fx('client')}">${br(k.client?.trim() ?? '')}</span>`, 'center')
    + (k.caddr?.trim() && !hid('caddr') ? P(`font-size:${px(12)};${fx('caddr')}`, br(k.caddr.trim()), 'center') : '')
    + (hid('cinfo') ? '' : extras.map(x => P(`font-size:${px(12)};${fx('cinfo')}`, `${e(x.l.trim())}${x.l.trim() ? t.colon : ''} ${e(x.v.trim())}`, 'center')).join(''))
    + (k.obj?.trim() && !hid('obj') ? P(`font-size:${px(12)};margin-top:${px(4)};${fx('obj')}`, br(k.obj.trim()), 'center') : '');

  /* ----- the three-level table ----- */
  const line = '1px solid #000';
  const td = (html: string, st = '', attrs = '') => `<td ${attrs} style="border:${line};padding:${px(2)} ${px(6)};line-height:1.2;vertical-align:middle;text-align:center;font-size:${px(13)};${st}">${html}</td>`;
  const cols: [string, number][] = [['bc', 21], ['bl', 15.5], ['des', 25.5], ['qty', 8], ['pu', 12], ['mt', 18]];
  const colgroup = `<colgroup>${cols.map(([, w]) => `<col width="${w}%">`).join('')}</colgroup>`;
  const head = hid('thead') ? '' : `<thead><tr>${cols.map(([c, w]) => td(e(t[c as keyof typeof t]), `${fx('thead')}`, `width="${w}%" align="center"`)).join('')}</tr></thead>`;
  const withNo = (n: string, dt: string, sep: string) => [n.trim() ? ltr(n.trim()) : '', dt ? `${n.trim() ? e(t.du) + ' ' : ''}${ltr(dt)}` : ''].filter(Boolean).join(' ') || '&nbsp;';
  const bcDate = (x: string) => invDateText(x, l);
  const blDate = (x: string) => { const m = x.match(/^(\d{4})-(\d\d)-(\d\d)$/); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };
  // No rowspan: merged cells split badly across pages (the left columns jumped to the next page and the lines drifted).
  // Instead every row has its six cells; the B/C and B/L cells have no horizontal line inside their group (so they look merged)
  // and the label sits on the middle row. Rows therefore paginate on their own, in the preview, the print and Word.
  // In the Word export every part (already cut at the computed page breaks, and each page is its own table) is a real merged cell.
  const merged = (html: string, pos: number, n: number, st = '') => word
    ? (pos === 0 ? td(html, st, n > 1 ? `rowspan="${n}"` : '') : '')
    : td(pos === Math.floor((n - 1) / 2) ? html : '&nbsp;', `${pos > 0 ? 'border-top:0;' : ''}${pos < n - 1 ? 'border-bottom:0;' : ''}${st}`);
  // Page breaks (measured from the preview): the table is closed at the end of a page and a new one is opened on the next page
  // that repeats the same B/C and the same last B/L when they continue. So every group is cut into parts, one per page, each with its own label.
  const flat: { bc: number; bl: number; r: ChkRow; b: ChkBc; g: ChkBl }[] = [];
  chkGroups(k).forEach((b, bi) => b.bls.forEach((g, gi) => g.rows.forEach(r => flat.push({ bc: bi, bl: bi * 1000 + gi, r, b, g }))));
  const part = (key: 'bc' | 'bl', i: number) => {
    const same = (j: number) => flat[j] && flat[j][key] === flat[i][key];
    let a = i; while (a > 0 && same(a - 1) && !breaks.includes(a)) a--;
    let z = i; while (same(z + 1) && !breaks.includes(z + 1)) z++;
    return { pos: i - a, n: z - a + 1 };
  };
  let body = '';
  flat.forEach((f, i) => {
    const c = tot.lines[i] ?? { q: 0, p: 0, t: 0, typed: false };
    const has = !!f.r.p.trim(), pb = part('bc', i), pl = part('bl', i);
    body += `<tr data-chk="${i}"${breaks.includes(i) && i > 0 ? ' data-pg="1"' : ''} style="break-inside:avoid">`
      + merged(withNo(f.b.n, bcDate(f.b.d), ''), pb.pos, pb.n, `font-weight:bold;white-space:nowrap;${fx('bc')}`)
      + merged(withNo(f.g.n, blDate(f.g.d), ''), pl.pos, pl.n, `white-space:nowrap;${fx('bl')}`)
      + td(br(f.r.d.trim()) || '&nbsp;', fx('des')) + td(e(f.r.q.trim()) || '&nbsp;', fx('qty'))
      + td(!has ? '&nbsp;' : c.p === null ? '⚠' : `<span dir="ltr">${chkMoney(c.p, k, false)}</span>`, fx('pu'))
      + td(!has ? '&nbsp;' : c.t === null ? '⚠' : `<span dir="ltr">${chkMoney(c.t, k, false)}</span>`, fx('tot')) + '</tr>';
  });
  /* totals: a blank block on the left and the labels over the amount, as in the sample (TVA shows --- without a rate) */
  const tl: [string, string, boolean][] = [[t.ht, sum(tot.ht), false]];
  if (tot.hasDisc) tl.push([t.disc, tot.bad || !tot.any ? sum(0) : `<span dir="ltr">-${chkMoney(tot.disc, k, true)}</span>`, false], [t.nht, sum(tot.netHt), false]);
  tl.push([tot.hasTva ? `${t.tva} ${tot.rate}%` : t.tva, tot.hasTva ? sum(tot.tva) : '---', false], [t.ttc, sum(tot.ttc), false]);
  if (tot.hasStamp) tl.push([t.stamp, sum(tot.stamp), false], [t.net, sum(tot.net), true]);
  body += tl.map(([a, v, strong], i) => `<tr${i === 0 ? ` data-chk="${flat.length}"${breaks.includes(flat.length) ? ' data-pg="1"' : ''}` : ''} style="break-inside:avoid">${td('&nbsp;', `${i > 0 ? 'border-top:0;' : ''}${i < tl.length - 1 ? 'border-bottom:0;' : ''}`, 'colspan="3"')}${td(e(a), `${fx('totals')}font-weight:${chkLabelBold(k, 'totals') ? 'bold' : 'normal'};`, 'colspan="2"')}${td(v, `font-weight:${strong ? 'bold' : 'normal'};${fx('totals')}`)}</tr>`).join('');
  const table = `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed;margin-top:${px(8)}">${colgroup}${head}<tbody>${body}</tbody></table>`;

  /* ----- words, conditions, payment status, signatures, footer ----- */
  const base = tot.hasStamp ? tot.net : tot.ttc;
  const w = tot.bad || !tot.any ? '....................................' : e(titleCase(netWords(base, l) || '—'));
  const words = hid('words') ? '' : P(`margin-top:${px(12)};${fx('words')}`, lab('words', e(ty.words[l]))) + P(fx('words'), `"&nbsp;${w}&nbsp;"`);
  const terms = ([['validity', ar ? 'مدة الصلاحية' : 'Validité', k.validity], ['payment', ar ? 'طريقة الدفع' : 'Mode de règlement', k.payment], ['delay', ar ? 'أجل التسليم' : 'Délai de livraison', k.delay]] as [string, string, string][]).filter(x => x[2]?.trim() && !hid(x[0])).map(([key, a, v]) => P(`font-size:${px(12)};${fx(key)}`, `${lab(key, e(a) + t.colon)} ${br(v.trim())}`)).join('');
  const notes = k.notes?.trim() && !hid('notes') ? P(`font-size:${px(12)};margin-top:${px(4)};${fx('notes')}`, br(k.notes.trim())) : '';
  const seal = k.seal?.startsWith('data:image/') && !hid('seal') ? `<br><img src="${k.seal}" alt="" style="max-height:${px(92)};max-width:${px(200)}">` : '';
  const sign = hid('sign') ? '' : `<table width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="border-collapse:collapse;table-layout:fixed;margin-top:${px(18)};break-inside:avoid"><tr><td width="50%" style="border:0;padding:0">&nbsp;</td><td width="50%" valign="top" align="center" style="border:0;padding:0;text-align:center;height:${px(84)};${fx('sign')}">${ar ? 'الختم والإمضاء' : 'Cachet et signature'}${seal}</td></tr></table>`;
  const foot = (() => {
    const contact = [[ar ? 'الهاتف' : 'Tél', k.phone], [ar ? 'الفاكس' : 'Fax', k.fax], ['e-mail', k.email]].filter(x => x[1]?.trim()).map(([a, v]) => `${e(a)}${t.colon} ${ltr(v.trim())}`).join(' / ');
    const ls: [string, string][] = [['legal', k.legal?.trim() ? e(k.legal.trim()) : ''], ['seat', k.seat?.trim() ? `${ar ? 'المقر الاجتماعي' : 'Siège social'}${t.colon} ${e(k.seat.trim())}` : ''], ['contact', contact], ...(k.footer?.trim() ? k.footer.trim().split('\n').map(x => ['footer', e(x)] as [string, string]) : [])];
    const shown = ls.filter(x => x[1] && !hid(x[0]));
    return shown.length ? `<div style="margin-top:${px(14)};padding-top:${px(6)};border-top:1px solid #000">${shown.map(([key, x]) => P(`color:#333;font-size:${px(10.5)};${fx(key)}`, x, 'center')).join('')}</div>` : '';
  })();
  return `<div class="cvpage inv chk" dir="${dir}" lang="${l}" style="--mg:1mm;--fs:${size}px;--lh:1.4;--ff:${stack};color:#000;font-family:${stack};font-size:${size}px;line-height:1.4;padding:${word ? '0' : '11mm 14mm 0'}">${top}${hdr}${cl}${table}${words}${terms || notes ? `<div style="margin-top:${px(10)}">${terms}${notes}</div>` : ''}${sign}${foot}</div>`;
}
setChkRenderer(renderChk);
