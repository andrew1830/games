import { readdirSync, statSync, readFileSync, writeFileSync } from 'fs';
import { join, relative } from 'path';
const dist = 'dist'; const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push('./' + relative(dist, p).replace(/\\/g, '/')); });
walk(dist);
const list = files.filter((f) => f !== './sw.js'); list.unshift('./');
const sw = readFileSync(join(dist, 'sw.js'), 'utf8').replace('__BUILD__', Date.now().toString(36)).replace('__FILES__', JSON.stringify(list));
writeFileSync(join(dist, 'sw.js'), sw); console.log('precache', list.length, 'files');
