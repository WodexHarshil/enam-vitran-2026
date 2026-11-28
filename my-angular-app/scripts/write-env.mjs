import fs from 'node:fs';
import path from 'node:path';

const apiBaseUrl = (process.env.API_BASE_URL || '').trim().replace(/\/+$/, '');
const target = path.resolve(process.cwd(), 'public', 'env.js');

const content = `window.__ENAM_CONFIG__ = {
  apiBaseUrl: ${JSON.stringify(apiBaseUrl)}
};
`;

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, content, 'utf8');
console.log(`[write-env] Configured apiBaseUrl=${apiBaseUrl || '(same-origin / dev default)'}`);
