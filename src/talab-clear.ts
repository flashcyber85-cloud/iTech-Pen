/** تفريغ حقول قسم من أقسام الطلب الخطي بضغطة زر. */
type K = Record<string, string>;
/** Fields the CV data fills in by itself: after a clear they stay empty (nf_<key>) until something is typed in them. */
export const AUTO_FILLED = ['name', 'birthDate', 'birthPlace', 'address', 'phone', 'email', 'city'];
const KEYS: Record<string, string[]> = {
  data: [...AUTO_FILLED, 'date'],
  job: ['recipient', 'org', 'position', 'reference', 'target', 'acct', 'eff', 'eff2', 'reason', 'experience', 'military'],
  identity: ['idType', 'idNo', 'idDate', 'idPlace', 'idBirth', 'idAddr'],
  body: ['subject', 'attach', 'body'],
  certs: ['certs'],
};
/** Sections that have a clear button. */
export const CLEARABLE = new Set(['data', 'job', 'identity', 'body', 'certs', 'mf']);
export function clearFold(k: K, fold: string) {
  if (fold === 'mf') { for (const key of Object.keys(k)) if (key.startsWith('mf_')) delete k[key]; return; }
  for (const key of KEYS[fold] ?? []) { delete k[key]; if (fold === 'data' && AUTO_FILLED.includes(key)) k['nf_' + key] = '1'; }
  // The applicant's own extra lines keep their titles; only their values go.
  if (fold === 'data') for (const key of Object.keys(k)) if (key.startsWith('xv_')) delete k[key];
}
