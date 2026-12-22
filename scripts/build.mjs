import {readFile,writeFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
const source = await readFile(new URL('../src/puzzles.ts',import.meta.url),'utf8');
await writeFile(new URL('../dist/puzzles.js',import.meta.url),stripTypeScriptTypes(source,{mode:'strip'}));
console.log('TypeScript puzzle module built.');
