import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

console.log('docs:crop is no longer needed — documentation screenshots are saved at full section height.');
console.log('Regenerate with: npm run docs:hd');
console.log(`Output folder: ${path.join(root, 'images/docs-hd')}`);
