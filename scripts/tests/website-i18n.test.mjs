import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = (p) => readFile(new URL(`../../website/${p}`, import.meta.url), 'utf8');

async function extra() {
  const ctx = { window: {} };
  vm.runInNewContext(await read('i18n-extra.js'), ctx);
  return ctx.window.JOBSHELL_I18N_EXTRA;
}

test('landing dictionaries have the same keys in IT, EN and ES', async () => {
  const d = await extra();
  const keys = Object.keys(d.it).sort();
  assert.deepEqual(Object.keys(d.en).sort(), keys);
  assert.deepEqual(Object.keys(d.es).sort(), keys);
});

test('every data-i18n key on the landing and /app nav exists in all languages', async () => {
  const d = await extra();
  const main = await read('i18n.js');
  for (const file of ['index.html', 'app/index.html']) {
    const html = await read(file);
    for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) {
      for (const lang of ['en', 'it', 'es']) {
        assert.ok(key in d[lang] || main.includes(`"${key}"`), `${file}: ${key} missing for ${lang}`);
      }
    }
  }
});

test('the landing HTML carries the Italian text, so it reads without JavaScript', async () => {
  const d = await extra();
  const html = await read('index.html');
  for (const [, key, text] of html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]+)</g)) {
    if (key in d.it && !d.it[key].includes('<')) assert.equal(text.trim(), d.it[key], key);
  }
});

test('the landing links to /app and /app links back home', async () => {
  assert.match(await read('index.html'), /href="\/app\/"/);
  assert.match(await read('app/index.html'), /href="\/" data-i18n="nav.home"/);
});
