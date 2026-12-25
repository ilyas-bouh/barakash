export const BACKUP_FORMAT = 1;

export type Row = Record<string, unknown>;

export interface BackupFile {
  app: 'barakash';
  kind: 'backup';
  format: number;
  /** Number of database migrations the data was written with. */
  schema: number;
  createdAt: string;
  checksum: string;
  tables: Record<string, Row[]>;
}

export interface ColumnRule {
  type: 'number' | 'string' | 'boolean';
  required: boolean;
}
export type TableRules = Record<string, Record<string, ColumnRule>>;

export type BackupProblem = 'notJson' | 'notBackup' | 'newer' | 'damaged' | 'invalidData';

export type BackupCheck = { ok: true; file: BackupFile } | { ok: false; problem: BackupProblem };

const isObject = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Checks a backup completely before anything on the device is touched. */
export const checkBackup = async (
  text: string, rules: TableRules, schema: number, hash: (text: string) => Promise<string>,
): Promise<BackupCheck> => {
  const fail = (problem: BackupProblem): BackupCheck => ({ ok: false, problem });
  let file: unknown;
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return fail('notJson');
  }
  if (!isObject(file) || (file.app !== 'barakash' && file.app !== 'budgeter') || file.kind !== 'backup' || !isObject(file.tables)) return fail('notBackup');
  if (typeof file.format !== 'number' || typeof file.schema !== 'number' || typeof file.createdAt !== 'string') return fail('notBackup');
  if (file.format > BACKUP_FORMAT || file.schema > schema) return fail('newer');
  if ((await hash(JSON.stringify(file.tables))) !== file.checksum) return fail('damaged');
  const tables = file.tables;
  if (!Array.isArray(tables.settings) || tables.settings.length !== 1) return fail('invalidData');
  for (const [name, rows] of Object.entries(tables)) {
    const columns = rules[name];
    if (!columns || !Array.isArray(rows)) return fail('invalidData');
    for (const row of rows) {
      if (!isObject(row) || Object.keys(row).some((key) => !columns[key])) return fail('invalidData');
      for (const [key, rule] of Object.entries(columns)) {
        const value = row[key];
        if (value === null || value === undefined) {
          if (rule.required) return fail('invalidData');
        } else if (typeof value !== rule.type || (rule.type === 'number' && !Number.isSafeInteger(value))) {
          return fail('invalidData');
        }
      }
    }
  }
  return { ok: true, file: file as unknown as BackupFile };
};
