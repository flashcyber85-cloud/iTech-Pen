// Real Word (.docx) export. The document HTML that the app already builds for Word is laid out in a hidden frame,
// then walked with its computed styles and rebuilt with the `docx` library (offline): right-to-left paragraphs and
// tables, complex-script fonts and sizes, borders / frames, column widths measured from the layout, images.
import { AlignmentType, BorderStyle, Document, Footer, ImageRun, PageNumber, LevelFormat, LineRuleType, Packer, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TextRun, UnderlineType, VerticalAlign, VerticalMergeType, WidthType, HeightRule } from 'docx';

type Block = Paragraph | Table;
type Piece = { t: 'text'; text: string; o: Record<string, any> } | { t: 'br' } | { t: 'img'; run: ImageRun };
type Inh = { u: boolean };

const PX = 15; // 1 CSS px = 15 twips (96 dpi)
const MM = 56.7; // 1 mm in twips
const A4 = { w: 11906, h: 16838 };
/** Page size from `@page{size:210mm 297mm}` of the Word HTML (A4 when absent). */
function pageSize(html: string) {
  const m = /@page\s*\{[^}]*size:\s*([\d.]+)mm\s+([\d.]+)mm/.exec(html);
  return m ? { w: Math.round(Number(m[1]) * MM), h: Math.round(Number(m[2]) * MM) } : A4;
}
const ARABIC = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const BORDER_NONE = { style: BorderStyle.NONE, size: 0, color: 'auto' };

const num = (v: string) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const pos = (v: string) => Math.max(0, num(v));
function hex(c: string): string | undefined {
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (!m) return undefined;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  if (p.length > 3 && p[3] === 0) return undefined;
  return p.slice(0, 3).map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
}
function fontName(stack: string): string {
  const first = stack.split(',')[0].trim().replace(/^["']|["']$/g, '');
  const generic: Record<string, string> = { serif: 'Times New Roman', 'sans-serif': 'Arial', monospace: 'Courier New', 'system-ui': 'Segoe UI' };
  return generic[first.toLowerCase()] ?? first;
}
/** Page margins from the `@page{...margin:...}` rule of the Word HTML (mm; 1, 2 or 4 values). */
function pageMargins(html: string) {
  const m = /@page\s*\{[^}]*margin:\s*([^;}]+)/.exec(html);
  const v = (m ? m[1] : '18mm').trim().split(/\s+/).map(x => num(x) * MM);
  const [t, r = t, b = t, l = r] = v.length ? v : [18 * MM];
  return { top: Math.round(t), right: Math.round(r), bottom: Math.round(b), left: Math.round(l) };
}
function dataImage(src: string): { data: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp' } | null {
  const m = /^data:image\/(png|jpe?g|gif|bmp);base64,(.+)$/i.exec(src);
  if (!m) return null;
  const bin = atob(m[2]);
  const data = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
  const t = m[1].toLowerCase();
  return { data, type: t === 'jpeg' || t === 'jpg' ? 'jpg' : (t as 'png' | 'gif' | 'bmp') };
}

export async function htmlToDocx(html: string): Promise<Blob> {
  const margin = pageMargins(html);
  const pn = /<meta\s+name="pagenum"\s+content="(ar|fr|en)"/.exec(html)?.[1], pageSz = pageSize(html), contentTw = pageSz.w - margin.left - margin.right;
  const frame = document.createElement('iframe');
  frame.style.cssText = `position:fixed;left:-20000px;top:0;border:0;width:${Math.round(contentTw / PX)}px;height:1400px`;
  document.body.appendChild(frame);
  try {
    await new Promise<void>(res => {
      frame.onload = () => res();
      frame.srcdoc = html.replace('</head>', '<style>html,body{margin:0;padding:0}</style></head>');
    });
    await new Promise(r => setTimeout(r, 50));
    const doc = frame.contentDocument!, win = frame.contentWindow!;
    const cs = (el: Element) => win.getComputedStyle(el);
    let listId = 0;

    const side = (s: CSSStyleDeclaration, k: 'Top' | 'Right' | 'Bottom' | 'Left') => {
      const w = num((s as any)[`border${k}Width`]), st = (s as any)[`border${k}Style`];
      if (!w || st === 'none' || st === 'hidden') return null;
      const style = st === 'dotted' ? BorderStyle.DOTTED : st === 'dashed' ? BorderStyle.DASHED : st === 'double' ? BorderStyle.DOUBLE : BorderStyle.SINGLE;
      return { style, size: Math.max(2, Math.round(w * 6)), color: hex((s as any)[`border${k}Color`]) ?? '000000', space: 1 };
    };

    // ---------- inline content ----------
    function pieces(nodes: Node[], inh: Inh, out: Piece[]) {
      for (const n of nodes) {
        if (n.nodeType === 3) {
          const parent = n.parentElement!, s = cs(parent);
          let text = n.textContent ?? '';
          const pre = /^pre/.test(s.whiteSpace);
          if (!pre) text = text.replace(/[ \t\r\n\f]+/g, ' ');
          if (!text) continue;
          const f = fontName(s.fontFamily), size = Math.max(2, Math.round(num(s.fontSize) * 1.5));
          const bold = (parseInt(s.fontWeight, 10) || (s.fontWeight === 'bold' ? 700 : 400)) >= 600;
          const o: Record<string, any> = {
            font: { ascii: f, hAnsi: f, cs: f, eastAsia: f }, size, sizeComplexScript: size,
            bold, boldComplexScript: bold, italics: s.fontStyle === 'italic', italicsComplexScript: s.fontStyle === 'italic',
            color: hex(s.color) ?? '000000',
          };
          if (inh.u || /underline/.test(s.textDecorationLine)) o.underline = { type: UnderlineType.SINGLE };
          if (/line-through/.test(s.textDecorationLine)) o.strike = true;
          if (s.verticalAlign === 'super') o.superScript = true;
          if (s.verticalAlign === 'sub') o.subScript = true;
          if (pre) {
            text.split('\n').forEach((line, i) => { if (i) out.push({ t: 'br' }); if (line) out.push({ t: 'text', text: line, o }); });
          } else out.push({ t: 'text', text, o });
          continue;
        }
        if (n.nodeType !== 1) continue;
        const el = n as HTMLElement, tag = el.tagName.toLowerCase();
        const s = cs(el);
        if (s.display === 'none') continue;
        if (tag === 'br') { out.push({ t: 'br' }); continue; }
        if (tag === 'img') {
          const img = dataImage((el as HTMLImageElement).getAttribute('src') ?? '');
          const r = el.getBoundingClientRect();
          if (img && r.width && r.height) out.push({ t: 'img', run: new ImageRun({ type: img.type, data: img.data, transformation: { width: Math.round(r.width), height: Math.round(r.height) } }) });
          continue;
        }
        pieces(Array.from(el.childNodes), { u: inh.u || /underline/.test(s.textDecorationLine) }, out);
      }
    }
    /** Collapses spaces across pieces and builds the runs; returns null when nothing visible is left. */
    function runs(list: Piece[]): (TextRun | ImageRun)[] | null {
      const res: (TextRun | ImageRun)[] = [];
      let atStart = true, visible = false;
      list.forEach((p, i) => {
        if (p.t === 'br') { res.push(new TextRun({ break: 1 })); atStart = true; visible = true; return; }
        if (p.t === 'img') { res.push(p.run); atStart = false; visible = true; return; }
        let text = p.text;
        if (atStart) text = text.replace(/^ +/, '');
        const next = list.slice(i + 1).find(x => x.t !== 'text' || x.text.trim() !== '' || x.text.includes('\u00a0'));
        if (!next || next.t === 'br') text = text.replace(/ +$/, '');
        if (!text) return;
        atStart = text.endsWith(' ');
        if (text.trim() || text.includes('\u00a0')) visible = true;
        // Grouped numbers (2 500) get their own left-to-right run so that Arabic text does not reverse the groups.
        text.split(/(\d+(?:\u00a0\d{3})+)/).forEach((part, k) => {
          if (!part) return;
          res.push(new TextRun({ ...p.o, text: part, rightToLeft: k % 2 ? false : ARABIC.test(part) } as any));
        });
      });
      return visible ? res : null;
    }

    // ---------- paragraphs ----------
    function paraOpts(el: Element, extra: Record<string, any> = {}) {
      const s = cs(el), rtl = s.direction === 'rtl';
      const ta = s.textAlign;
      const alignment = /center/.test(ta) ? AlignmentType.CENTER : /justify/.test(ta) ? AlignmentType.JUSTIFIED
        : ta === 'right' || ta === '-webkit-right' ? (rtl ? AlignmentType.START : AlignmentType.END)
        : ta === 'left' || ta === '-webkit-left' ? (rtl ? AlignmentType.END : AlignmentType.START) : AlignmentType.START;
      const fs = num(s.fontSize) || 16, lh = s.lineHeight === 'normal' ? 1.25 : num(s.lineHeight) / fs;
      const prev = el.previousElementSibling;
      const prevMb = prev && cs(prev).display !== 'inline' ? num(cs(prev).marginBottom) : 0;
      const border = { top: side(s, 'Top'), bottom: side(s, 'Bottom'), left: side(s, 'Left'), right: side(s, 'Right') };
      const o: Record<string, any> = {
        bidirectional: rtl, alignment,
        spacing: { before: Math.round(Math.max(0, num(s.marginTop) - prevMb) * PX), after: Math.round(pos(s.marginBottom) * PX), line: Math.round(Math.max(0.8, lh) * 240), lineRule: LineRuleType.AUTO },
        ...extra,
      };
      const isCell = el.tagName === 'TD' || el.tagName === 'TH'; // a cell's border is already on the cell
      if (!isCell && (border.top || border.bottom || border.left || border.right)) o.border = Object.fromEntries(Object.entries(border).filter(([, v]) => v));
      if (/^h[1-6]$/i.test(el.tagName)) o.keepNext = true;
      // Indents: the margin / padding on the start and end side and the first-line indent (text-indent) of the paragraph.
      if (!isCell && !extra.numbering) {
        const sd = rtl ? 'Right' : 'Left', ed = rtl ? 'Left' : 'Right';
        const st = Math.round((pos((s as any)[`margin${sd}`]) + pos((s as any)[`padding${sd}`])) * PX), en = Math.round((pos((s as any)[`margin${ed}`]) + pos((s as any)[`padding${ed}`])) * PX);
        const ti = Math.round(num(s.textIndent) * PX), ind: Record<string, number> = {};
        if (st) ind.start = st;
        if (en) ind.end = en;
        if (ti > 0) ind.firstLine = ti; else if (ti < 0) ind.hanging = -ti;
        if (Object.keys(ind).length) o.indent = ind;
      }
      return o;
    }
    const isInline = (n: Node) => {
      if (n.nodeType === 3) return true;
      if (n.nodeType !== 1) return false;
      const el = n as HTMLElement, d = cs(el).display;
      return d === 'inline' || d === 'inline-block' || el.tagName === 'BR' || el.tagName === 'IMG';
    };
    const spacer = (px: number) => new Paragraph({ spacing: { before: 0, after: 0, line: Math.round(px * PX), lineRule: LineRuleType.EXACT }, children: [new TextRun({ text: '', size: 2 })] });

    /** Block children of an element: runs of inline nodes become paragraphs, block children are converted in order. */
    function flow(el: Element, extra: Record<string, any> = {}): Block[] {
      const out: Block[] = [];
      let buf: Node[] = [];
      const flush = () => {
        if (!buf.length) return;
        const list: Piece[] = [];
        pieces(buf, { u: /underline/.test(cs(el).textDecorationLine) }, list);
        const r = runs(list);
        buf = [];
        if (r) out.push(new Paragraph({ ...paraOpts(el, extra), children: r } as any));
      };
      for (const n of Array.from(el.childNodes)) {
        if (isInline(n)) { buf.push(n); continue; }
        if (n.nodeType !== 1) continue;
        flush();
        out.push(...block(n as HTMLElement));
      }
      flush();
      return out;
    }
    function block(el: HTMLElement): Block[] {
      const s = cs(el), tag = el.tagName.toLowerCase();
      if (s.display === 'none') return [];
      if (tag === 'table') return table(el as HTMLTableElement);
      if (tag === 'ul' || tag === 'ol') {
        const inst = ++listId;
        const items: Block[] = [];
        for (const li of Array.from(el.children)) {
          if (li.tagName !== 'LI') continue;
          items.push(...flow(li, { numbering: { reference: tag === 'ul' ? 'bul' : 'num', level: 0, instance: inst } }));
        }
        return items;
      }
      if (tag === 'li') return flow(el, { numbering: { reference: 'bul', level: 0 } });
      const kids = flow(el);
      // A bordered block that holds a single paragraph already carries its border; an empty sized block keeps its height.
      return kids;
    }

    // ---------- tables ----------
    function table(el: HTMLTableElement): Block[] {
      const ts = cs(el), rtl = ts.direction === 'rtl';
      const tr = el.getBoundingClientRect();
      const rows = Array.from(el.rows);
      if (!rows.length || !tr.width) return [];
      const rel = (r: DOMRect) => [Math.round((r.left - tr.left) * 2) / 2, Math.round((r.right - tr.left) * 2) / 2] as const;
      const edges = new Set<number>([0, Math.round(tr.width * 2) / 2]);
      rows.forEach(r => Array.from(r.cells).forEach(c => { const [a, b] = rel(c.getBoundingClientRect()); edges.add(a); edges.add(b); }));
      const sorted = Array.from(edges).sort((a, b) => a - b).filter((x, i, arr) => i === 0 || x - arr[i - 1] > 1);
      const widthPx = sorted.slice(1).map((x, i) => x - sorted[i]);
      const full = tr.width >= contentTw / PX * 0.97;
      // A table inside a cell is kept a hair narrower than the cell: Word clips the outer line of a nested table that touches the cell edge (the right side of the name frame).
      const nestedIn = !!el.parentElement?.closest('td,th');
      const totalTw = (full ? contentTw : Math.round(tr.width * PX)) - (nestedIn ? 45 : 0);
      const idx = (x: number) => sorted.findIndex(e => Math.abs(e - x) < 1.1);
      const wsum = widthPx.reduce((x, y) => x + y, 0) || 1;
      const colsLtr = widthPx.map(w => Math.max(60, Math.round((w / wsum) * totalTw)));
      const over = colsLtr.reduce((x, y) => x + y, 0) - totalTw;
      if (over !== 0) { const k = colsLtr.indexOf(Math.max(...colsLtr)); colsLtr[k] = Math.max(60, colsLtr[k] - over); }
      // A no-wrap cell keeps its text on one line even when Word's font is a little wider than the one used here.
      rows.forEach(row => Array.from(row.cells).forEach(c => {
        if (cs(c).whiteSpace !== 'nowrap') return;
        const [a0, b0] = rel(c.getBoundingClientRect()), i0 = Math.max(0, idx(a0)), i1 = Math.max(i0 + 1, idx(b0));
        if (i1 - i0 !== 1) return;
        const want = Math.round(c.scrollWidth * 1.3 * (totalTw / wsum)) + 120, need = want - colsLtr[i0];
        if (need <= 0) return;
        const k = colsLtr.reduce((m, w, j) => (j !== i0 && w > colsLtr[m] ? j : m), i0 === 0 ? 1 : 0);
        if (k === i0 || colsLtr[k] - need < 600) return;
        colsLtr[i0] += need; colsLtr[k] -= need;
      }));
      const cols = rtl ? [...colsLtr].reverse() : colsLtr;

      // Collapsed borders: a line drawn by the neighbouring cell (or by the table itself) counts for this cell too, and
      // both cells of a shared edge get the same border, so Word never hides a line because one side says "none".
      type Bs = { top: any; bottom: any; left: any; right: any };
      const all = rows.flatMap(row => Array.from(row.cells).map(c => { const r = c.getBoundingClientRect(), st = cs(c); return { c, r, bs: { top: side(st, 'Top'), bottom: side(st, 'Bottom'), left: side(st, 'Left'), right: side(st, 'Right') } as Bs }; }));
      const wd = (b: any) => (b ? b.size : 0);
      const near = (x: number, y: number) => Math.abs(x - y) < 1.5, ovl = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0) > 2;
      const tbs: Bs = { top: side(ts, 'Top'), bottom: side(ts, 'Bottom'), left: side(ts, 'Left'), right: side(ts, 'Right') };
      const resolved = new Map<Element, Bs>();
      for (const me of all) {
        const o: Bs = { ...me.bs };
        for (const ot of all) {
          if (ot === me) continue;
          if (ovl(me.r.top, me.r.bottom, ot.r.top, ot.r.bottom)) {
            if (near(me.r.right, ot.r.left) && wd(ot.bs.left) > wd(o.right)) o.right = ot.bs.left;
            if (near(me.r.left, ot.r.right) && wd(ot.bs.right) > wd(o.left)) o.left = ot.bs.right;
          }
          if (ovl(me.r.left, me.r.right, ot.r.left, ot.r.right)) {
            if (near(me.r.bottom, ot.r.top) && wd(ot.bs.top) > wd(o.bottom)) o.bottom = ot.bs.top;
            if (near(me.r.top, ot.r.bottom) && wd(ot.bs.bottom) > wd(o.top)) o.top = ot.bs.bottom;
          }
        }
        if (near(me.r.top, tr.top) && wd(tbs.top) > wd(o.top)) o.top = tbs.top;
        if (near(me.r.bottom, tr.bottom) && wd(tbs.bottom) > wd(o.bottom)) o.bottom = tbs.bottom;
        if (near(me.r.left, tr.left) && wd(tbs.left) > wd(o.left)) o.left = tbs.left;
        if (near(me.r.right, tr.right) && wd(tbs.right) > wd(o.right)) o.right = tbs.right;
        resolved.set(me.c, o);
      }
      // The table's own outer frame: a side that every cell touching it draws is also set on the table, so Word keeps it at the edge.
      const edgeSide = (k: keyof Bs, hit: (r: DOMRect) => boolean) => { const cs0 = all.filter(x => hit(x.r)); return cs0.length && cs0.every(x => resolved.get(x.c)![k]) ? resolved.get(cs0[0].c)![k] : null; };
      const frameB = {
        top: edgeSide('top', r => near(r.top, tr.top)), bottom: edgeSide('bottom', r => near(r.bottom, tr.bottom)),
        left: edgeSide('left', r => near(r.left, tr.left)), right: edgeSide('right', r => near(r.right, tr.right)),
      };
      const pending: { order: number; left: number; opts: any }[] = [];
      const trs = rows.map(row => {
        const tr0exact = (row as HTMLElement).dataset?.chk !== undefined && row.getBoundingClientRect().height < 24;
        const cells = Array.from(row.cells).map(c => {
          const r = c.getBoundingClientRect(), [a, b] = rel(r);
          const i0 = Math.max(0, idx(a)), i1 = Math.max(i0 + 1, idx(b));
          const span = Math.max(1, i1 - i0);
          const lo = rtl ? colsLtr.length - i1 : i0;
          const w = cols.slice(lo, lo + span).reduce((x, y) => x + y, 0);
          const s = cs(c);
          const va = s.verticalAlign === 'top' ? VerticalAlign.TOP : s.verticalAlign === 'bottom' ? VerticalAlign.BOTTOM : VerticalAlign.CENTER;
          const kids = flow(c);
          const fill = hex(s.backgroundColor);
          const bs = resolved.get(c) ?? { top: side(s, 'Top'), bottom: side(s, 'Bottom'), left: side(s, 'Left'), right: side(s, 'Right') };
          const bd = (x: any) => x ?? BORDER_NONE;
          const opts: any = {
            width: { size: w, type: WidthType.DXA }, columnSpan: span > 1 ? span : undefined, verticalAlign: va,
            margins: { top: Math.round(pos(s.paddingTop) * PX * (tr0exact ? 0 : 1)), bottom: Math.round(pos(s.paddingBottom) * PX * (tr0exact ? 0 : 1)), left: Math.round(pos(s.paddingLeft) * PX), right: Math.round(pos(s.paddingRight) * PX) },
            borders: { top: bd(bs.top), bottom: bd(bs.bottom), left: bd(bs.left), right: bd(bs.right) },
            shading: fill ? { type: ShadingType.CLEAR, fill, color: 'auto' } : undefined,
          };
          const rs = Math.max(1, (c as HTMLTableCellElement).rowSpan || 1);
          return { order: lo, opts, kids: kids.length ? kids : [new Paragraph({ bidirectional: rtl, children: [] })], rs, empty: !(c.textContent ?? '').replace(/[\s\u00a0]/g, ''), h: r.height };
        });
        const own = cells.filter(c => c.rs === 1), hs = own.length ? own : cells;
        const emptyRow = cells.length > 0 && cells.every(c => c.empty);
        const height = emptyRow ? Math.max(...hs.map(c => c.h)) : 0;
        // Table rows that carry data-chk keep exactly the height they have in the preview (single line), so Word breaks pages where we computed.
        const fixed = (row as HTMLElement).dataset?.chk !== undefined ? Math.max(...hs.map(c => c.h)) : 0;
        const exact = fixed > 0 && fixed < 24;
        // Cells that span several rows: the first row restarts the merge, the covered rows get a "continue" cell
        // (with the same borders, so Word draws the vertical lines through the merged cell).
        const out: { order: number; cell: TableCell }[] = [];
        for (const p of pending) if (p.left > 0) { out.push({ order: p.order, cell: new TableCell({ ...p.opts, verticalMerge: VerticalMergeType.CONTINUE, children: [new Paragraph({ bidirectional: rtl, children: [] })] }) }); p.left--; }
        for (const c of cells) {
          if (c.rs > 1) { pending.push({ order: c.order, left: c.rs - 1, opts: c.opts }); out.push({ order: c.order, cell: new TableCell({ ...c.opts, verticalMerge: VerticalMergeType.RESTART, children: c.kids }) }); }
          else out.push({ order: c.order, cell: new TableCell({ ...c.opts, children: c.kids }) });
        }
        out.sort((x, y) => x.order - y.order);
        return Object.assign(new TableRow({ cantSplit: true, height: exact ? { value: Math.round(fixed * PX), rule: HeightRule.EXACT } : fixed > 0 ? { value: Math.round(fixed * PX), rule: HeightRule.ATLEAST } : height > 12 ? { value: Math.round(height * PX), rule: HeightRule.ATLEAST } : undefined, children: out.map(c => c.cell) }), { pgStart: (row as HTMLElement).dataset?.pg === '1' });
      });
      const centered = !full && Math.abs(tr.left + tr.width / 2 - (doc.documentElement.clientWidth || contentTw / PX) / 2) < 6;
      const mkTable = (rs: any[]) => new Table({
        width: { size: totalTw, type: WidthType.DXA }, columnWidths: cols, layout: TableLayoutType.FIXED, visuallyRightToLeft: rtl,
        alignment: centered ? AlignmentType.CENTER : undefined,
        borders: { top: frameB.top ?? BORDER_NONE, bottom: frameB.bottom ?? BORDER_NONE, left: frameB.left ?? BORDER_NONE, right: frameB.right ?? BORDER_NONE, insideHorizontal: BORDER_NONE, insideVertical: BORDER_NONE },
        rows: rs,
      } as any);
      const out: Block[] = [];
      const mt = pos(ts.marginTop), mb = pos(ts.marginBottom);
      if (mt > 3) out.push(spacer(mt));
      // Rows flagged data-pg start a new page in the preview: close the table there and open a new one on a new page.
      const chunks: any[][] = [[]];
      trs.forEach((r: any) => { if (r.pgStart && chunks[chunks.length - 1].length) chunks.push([]); chunks[chunks.length - 1].push(r); });
      chunks.forEach((rs, ci) => {
        if (ci) out.push(new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: 'exact' }, pageBreakBefore: true, children: [] } as any));
        out.push(mkTable(rs));
      });
      out.push(spacer(mb > 3 ? mb : 3)); // Word needs a paragraph after a table; also keeps neighbouring tables apart
      return out;
    }

    const body = doc.body, bs = cs(body);
    const children = flow(body);
    if (!children.length) children.push(new Paragraph({ children: [] }));
    const pg0 = doc.querySelector('.cvpage') as HTMLElement | null, fs0 = pg0 ? cs(pg0) : bs;
    const f = fontName(fs0.fontFamily), size = Math.round(num(fs0.fontSize) * 1.5) || 24;
    const d = new Document({
      creator: 'iTech Pen', title: 'iTech Pen',
      styles: { default: { document: { run: { font: { ascii: f, hAnsi: f, cs: f, eastAsia: f }, size, sizeComplexScript: size, language: { value: 'en-US', bidirectional: 'ar-SA' } } } } },
      numbering: { config: [
        { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.START, style: { paragraph: { indent: { start: 720, hanging: 360 } } } }] },
        { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.START, style: { paragraph: { indent: { start: 720, hanging: 360 } } } }] },
      ] },
      sections: [{ ...(pn ? { footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [pn === 'ar' ? 'صفحة ' : 'Page ', PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 18, color: '555555', rightToLeft: pn === 'ar' })] })] }) } } : {}), properties: { page: { size: { width: pageSz.w, height: pageSz.h }, margin: { top: margin.top, right: margin.right, bottom: margin.bottom, left: margin.left } } }, children }],
    } as any);
    return await Packer.toBlob(d);
  } finally {
    frame.remove();
  }
}
