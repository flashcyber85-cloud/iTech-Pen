/** حقول صاحب الطلب الإضافية وترتيب أسطرها: كل شيء محفوظ داخل بيانات الطلب نفسه. */
type K = Record<string, string>;
const BASE = ['name', 'born', 'address', 'phone', 'email'];
export const isExtra = (id: string) => /^x\d+$/.test(id);
/** Fields of the chosen model that print in the applicant block (ids mf_<id>); set before the lines are listed or printed. */
let MF: string[] = [];
export const setBlockFields = (ids: string[]) => { MF = ids; };
export const isMf = (id: string) => /^mf_[A-Za-z0-9]+$/.test(id);
export function lineOrder(k: K): string[] {
  const saved = (k.lorder ?? '').split(',').filter(id => BASE.includes(id) || isExtra(id) || MF.includes(id));
  return [...new Set([...saved, ...BASE, ...MF])];
}
export function addLine(k: K) { k.lorder = [...lineOrder(k), `x${Date.now()}`].join(','); }
export function moveLine(k: K, id: string, step: number) {
  const o = lineOrder(k), i = o.indexOf(id), j = i + step;
  if (i < 0 || j < 0 || j >= o.length) return;
  [o[i], o[j]] = [o[j], o[i]]; k.lorder = o.join(',');
}
export function removeLine(k: K, id: string) {
  k.lorder = lineOrder(k).filter(x => x !== id).join(',');
  for (const p of ['xt_', 'xv_', 'hide_', 'nolabel_']) delete k[p + id];
}
