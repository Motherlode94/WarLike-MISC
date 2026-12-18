import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {headers, inlineScripts, PAGES, policy, read, root, scriptHash} from '../scripts/pages.mjs';

const version = JSON.parse(read('package.json')).version;

test('every page script compiles', () => {
  for (const page of PAGES) {
    const scripts = inlineScripts(read(page));
    assert.equal(scripts.length, 1, page + ' has one inline script');
    assert.doesNotThrow(() => new vm.Script(scripts[0], {filename: page}), page);
  }
});

test('local links and stylesheets point at files that exist, and every page can be reached', () => {
  const linked = new Set(['index.html']);
  for (const page of PAGES) for (const [, target] of read(page).matchAll(/(?:href|src)="(\.\/[^"#?]*)(?:[?#][^"]*)?"/g)) {
    const file = target === './' ? 'index.html' : target.slice(2);
    assert.ok(existsSync(path.join(root, file)), `${page} links to missing ${target}`);
    linked.add(file);
  }
  for (const page of PAGES) assert.ok(linked.has(page), page + ' is not linked from any page');
});

test('pages load nothing from another origin', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.doesNotMatch(html, /<(?:script|link|img|audio|video|iframe|source)[^>]+(?:src|href)="(?:https?:)?\/\//i, page);
    assert.doesNotMatch(html, /@import|url\(\s*['"]?https?:/i, page);
    assert.doesNotMatch(html, /\beval\(|new Function\(/, page);
  }
});

test('inline event handlers are not used: the policy would block them', () => {
  for (const page of PAGES) assert.doesNotMatch(read(page), /<[^>]+\son[a-z]+\s*=\s*["']/i, page);
});

test('_headers carries the policy for the pages as they are', () => {
  assert.equal(read('_headers'), headers(), 'run: npm run headers');
  const current = policy();
  for (const page of PAGES) assert.ok(current.includes(scriptHash(inlineScripts(read(page))[0])), page);
  assert.match(current, /script-src (?:'sha256-[A-Za-z0-9+\/=]+' ?){5};/);
  assert.doesNotMatch(current.split(';').find(part => part.includes('script-src')), /unsafe|\*|https?:/);
});

test('version is the same in package.json, the footer and the README', () => {
  assert.match(read('index.html'), new RegExp(`WarLike MISC ${version.replaceAll('.', '\\.')} ·`));
  assert.match(read('README.md'), new RegExp(`Version ${version.replaceAll('.', '\\.')}\\b`));
});

test('the piano is played with physical keys, whatever the keyboard layout', () => {
  const script = inlineScripts(read('index.html'))[0];
  assert.match(script, /keys\.indexOf\(e\.code\)/);
  assert.match(script, /'KeyA','KeyW','KeyS'/);
});
