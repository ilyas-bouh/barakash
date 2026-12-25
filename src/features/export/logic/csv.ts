const BOM = '\uFEFF';

/** Spreadsheets run cells that start with these characters as formulas. */
const FORMULA = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

const cell = (value: string): string => {
  const safe = FORMULA.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** The mark at the start makes Excel read Arabic and accents correctly. */
export const toCsv = (rows: string[][]): string => BOM + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
