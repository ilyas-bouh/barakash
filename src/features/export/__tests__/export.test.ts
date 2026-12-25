import { strFromU8, unzipSync } from 'fflate';
import { toCsv } from '../logic/csv';
import { reportHtml } from '../logic/report';
import { buildXlsx, columnName } from '../logic/xlsx';

test('CSV quotes special characters and starts with a byte order mark', () => {
  expect(toCsv([['a,b', 'say "hi"', 'x\ny'], ['قهوة', '-12.50', '']])).toBe('\uFEFF"a,b","say ""hi""","x\ny"\r\nقهوة,-12.50,\r\n');
});

test('CSV cells cannot run as formulas, but negative amounts stay numbers', () => {
  expect(toCsv([['=1+1', '@x', '+2', '-5.00', '-cmd']])).toBe("\uFEFF'=1+1,'@x,'+2,-5.00,'-cmd\r\n");
});

test('Excel files hold exact numbers, escaped text and RTL sheets', () => {
  const files = unzipSync(buildXlsx([{ name: 'A/B: [x]', widths: [10, 10], rows: [['Name', 'Amount'], ['Tea & <milk>', { number: '1234567.89' }]] }], true));
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
  expect(sheet).toContain('<v>1234567.89</v>');
  expect(sheet).toContain('Tea &amp; &lt;milk&gt;');
  expect(sheet).toContain('rightToLeft="1"');
  expect(strFromU8(files['xl/workbook.xml'])).not.toMatch(/name="[^"]*[[\]:/][^"]*"/);
  expect(columnName(0) + columnName(25) + columnName(26) + columnName(701)).toBe('AZAAZZ');
});

test('notes cannot inject markup into the PDF report', () => {
  const html = reportHtml({ title: 'T', subtitle: '', figures: [], footer: '', tables: [{ title: 'x', headers: ['a'], rows: [['<script>alert(1)</script>']], numericFrom: 1 }] }, 'ar');
  expect(html).not.toContain('<script>');
  expect(html).toContain('dir="rtl"');
});
