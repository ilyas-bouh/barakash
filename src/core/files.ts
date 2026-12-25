import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const MIME = {
  csv: ['text/csv', 'public.comma-separated-values-text'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'org.openxmlformats.spreadsheetml.sheet'],
  pdf: ['application/pdf', 'com.adobe.pdf'],
  json: ['application/json', 'public.json'],
} as const;

export type FileType = keyof typeof MIME;

/** Writes a temporary file. The system clears this folder when it needs space. */
export const writeTemporary = (name: string, content: string | Uint8Array): File => {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  return file;
};

export const share = async (file: File, type: FileType, title: string) => {
  const [mimeType, UTI] = MIME[type];
  await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle: title });
};
