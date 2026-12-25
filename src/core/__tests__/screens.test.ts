import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

test('every screen is protected until onboarding is done', () => {
  const root = join(__dirname, '../../app');
  const layout = readFileSync(join(root, '_layout.tsx'), 'utf8');
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !f.name.startsWith('_') && !f.parentPath.includes('(tabs)'))
    .map((f) => join(f.parentPath, f.name).slice(root.length + 1, -4).replace(/\\/g, '/'));
  expect(files.length).toBeGreaterThan(20);
  expect(files.filter((name) => !layout.includes(`'${name}'`) && !layout.includes(`"${name}"`))).toEqual([]);
});
