export interface ReportTable {
  title: string;
  headers: string[];
  rows: string[][];
  /** Index of the first right-aligned column. */
  numericFrom: number;
}

export interface Report {
  title: string;
  subtitle: string;
  figures: { label: string; value: string }[];
  tables: ReportTable[];
  footer: string;
}

export const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const reportHtml = (report: Report, language: string): string => {
  const e = escapeHtml;
  const table = (t: ReportTable) => `<h2>${e(t.title)}</h2><table><thead><tr>${t.headers.map((h, i) => `<th${i >= t.numericFrom ? ' class="n"' : ''}>${e(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((c, i) => `<td${i >= t.numericFrom ? ' class="n"' : ''}>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return `<!DOCTYPE html><html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>
@page{margin:16mm 14mm}
body{font-family:sans-serif;color:#0c0a0c;font-size:11px;line-height:1.45;margin:0}
h1{font-size:22px;margin:0;color:#6a3a6c}
h2{font-size:14px;margin:22px 0 6px;page-break-after:avoid}
.sub{color:#6b666b;margin:2px 0 16px}
.figures{display:flex;flex-wrap:wrap;gap:8px}
.figure{border:1px solid #ddd7de;border-radius:8px;padding:8px 12px;min-width:120px}
.figure b{display:block;font-size:15px}
table{width:100%;border-collapse:collapse}
th,td{text-align:start;padding:5px 6px;border-bottom:1px solid #ddd7de;vertical-align:top;overflow-wrap:anywhere}
th{background:#f1ebf2}
.n{text-align:end;white-space:nowrap}
tr{page-break-inside:avoid}
thead{display:table-header-group}
footer{margin-top:20px;color:#6b666b}
</style></head><body><h1>${e(report.title)}</h1><p class="sub">${e(report.subtitle)}</p><div class="figures">${report.figures.map((f) => `<div class="figure">${e(f.label)}<b>${e(f.value)}</b></div>`).join('')}</div>${report.tables.filter((t) => t.rows.length).map(table).join('')}<footer>${e(report.footer)}</footer></body></html>`;
};
