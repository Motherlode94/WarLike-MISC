// Rewrites _headers after a page's script changed: npm run headers
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {headers, root} from './pages.mjs';

writeFileSync(path.join(root, '_headers'), headers());
console.log('_headers updated');
