// Without internet the app only has the files named in sw.js, so none may be missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const www = new URL('../www/', import.meta.url), list = JSON.parse(readFileSync(new URL('sw.js', www), 'utf8').match(/const FILES = (\[[^\]]*\])/)[1].replaceAll("'", '"'));
test('every script is available offline and every listed file exists', () => {
  for (const f of readdirSync(new URL('js/', www))) assert.ok(list.includes('js/' + f), f + ' is missing in sw.js');
  for (const f of list) assert.ok(existsSync(new URL(f, www)), f + ' does not exist');
});
