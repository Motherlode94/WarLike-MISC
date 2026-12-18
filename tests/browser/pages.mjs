// Drives the five pages in Chromium, served with the policy of _headers, with a simulated
// microphone playing a 440 Hz tone for the tuner and the coach.
//
//   npm install --no-save playwright && npx playwright install chromium
//   npm run test:browser
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';
import {policy, root} from '../../scripts/pages.mjs';

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'misc-browser-'));

// Ten seconds of A4 for the simulated microphone: 48 kHz, mono, 16-bit WAV.
const rate = 48000, samples = rate * 10, wav = Buffer.alloc(44 + samples * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples * 2, 40);
for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(0.5 * 32767 * Math.sin(2 * Math.PI * 440 * i / rate)), 44 + i * 2);
fs.writeFileSync(path.join(work, 'a4.wav'), wav);

const types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css'};
const server = http.createServer((request, response) => {
  const name = decodeURIComponent(new URL(request.url, 'http://x').pathname), file = path.join(root, name === '/' ? 'index.html' : name);
  if (!file.startsWith(root) || !types[path.extname(file)] || !fs.existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, {'Content-Type': types[path.extname(file)], 'Content-Security-Policy': policy()}).end(fs.readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
  `--use-file-for-fake-audio-capture=${path.join(work, 'a4.wav')}`, '--autoplay-policy=no-user-gesture-required']});

async function open(name) {
  const context = await browser.newContext({acceptDownloads: true, permissions: ['microphone'], viewport: {width: 1280, height: 900}});
  await context.addInitScript(() => {
    window.__violations = [];
    document.addEventListener('securitypolicyviolation', event => window.__violations.push(event.violatedDirective + ' ' + event.blockedURI));
  });
  const page = await context.newPage(), problems = [];
  page.on('pageerror', error => problems.push('pageerror ' + error.message));
  page.on('console', message => { if (message.type() === 'error') problems.push('console ' + message.text()); });
  await page.goto(origin + '/' + name);
  const text = selector => page.locator(selector).textContent();
  const until = (selector, pattern, timeout = 15000) => page.waitForFunction(([selector, source]) => new RegExp(source).test(document.querySelector(selector).textContent), [selector, pattern.source], {timeout});
  const clean = async () => {
    assert.deepEqual(await page.evaluate(() => window.__violations), [], name + ': Content-Security-Policy violations');
    assert.deepEqual(problems, [], name + ': page errors');
    await context.close();
  };
  return {page, text, until, clean};
}

try {
  { // Main page: piano, keyboard, lessons, guitar, metronome, tuner.
    const {page, text, until, clean} = await open('');
    await page.click('[data-page=piano]');
    await page.locator('#keyboard [data-m="60"]').dispatchEvent('pointerdown');
    assert.equal(await text('#piano-status'), 'Note jouée : C4');
    await page.keyboard.press('KeyW');
    assert.equal(await text('#piano-status'), 'Note jouée : C♯4', 'physical key W plays C sharp');
    // An AZERTY keyboard sends the letter "q" for the physical key A: it must still be the first key.
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyA', key: 'q', bubbles: true})));
    assert.equal(await text('#piano-status'), 'Note jouée : C4');
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keyup', {code: 'KeyA', key: 'q', bubbles: true})));

    await page.click('[data-page=lessons]');
    await page.click('#start-lesson');
    assert.equal(await page.locator('#page-piano').isVisible(), true, 'starting a piano lesson opens the piano');
    for (const midi of [60, 61, 62, 64]) await page.locator(`#keyboard [data-m="${midi}"]`).dispatchEvent('pointerdown');   // one wrong note on the way
    await page.click('[data-page=lessons]');
    assert.match(await text('#lesson-result'), /Exercice réussi/);
    await page.click('#finish-lesson');
    await page.click('[data-page=home]');
    assert.equal(await text('#stat-lessons'), '1 / 6');
    await page.reload();
    assert.equal(await text('#stat-lessons'), '1 / 6', 'progress survives a reload');
    assert.equal(await text('#stat-notes'), '7');

    await page.click('[data-page=guitar]');
    await page.locator('#fretboard .string').nth(5).locator('.fret').nth(3).click();
    assert.equal(await text('#guitar-status'), 'Note jouée : G2');

    await page.click('[data-page=tools]');
    await page.click('#toggle-metro');
    await until('#beat-status', /^Temps [1-4] \/ 4$/);
    await page.click('#toggle-metro');
    assert.equal(await text('#beat-status'), 'En attente');

    await page.click('#toggle-mic');
    await until('#tune-note', /^A4$/);
    await until('#tune-status', /Note juste/);
    // The reading must hold still, not only pass through the right value.
    let reading;
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(100);
      reading = (await text('#tune-frequency')).match(/([\d.]+) Hz · ([+-]?\d+) cents/);
      assert.ok(reading && Math.abs(Number(reading[1]) - 440) <= 0.5 && Math.abs(Number(reading[2])) <= 2, 'tuner on a 440 Hz microphone, reading ' + i + ': ' + await text('#tune-frequency'));
    }
    await page.click('#toggle-mic');
    assert.equal(await text('#toggle-mic'), 'Activer le microphone');
    await clean();
    console.log('PASS index — piano, physical keys, lesson, progress, guitar, metronome, tuner reads', reading[0]);
  }
  { // Practice lab.
    const {page, text, until, clean} = await open('practice.html');
    assert.match(await text('#extensionLessonStatus'), /Installe et active un parcours/);
    await page.click('#play-sequence');
    await page.click('[data-tab=rhythm]');
    await page.click('#rhythm-start');
    for (let i = 0; i < 4; i++) { await page.click('#rhythm-tap'); await page.waitForTimeout(120); }
    assert.ok(Number(await text('#tap-count')) >= 1, 'taps are counted');
    await page.click('#rhythm-stop');
    await page.click('[data-tab=ear]');
    await page.click('#ear-next');
    assert.ok(await page.locator('#ear-answers button').count() >= 2, 'the ear trainer offers answers');
    await clean();
    console.log('PASS practice — scales, rhythm taps, ear training');
  }
  { // Coach: demonstration, then the microphone.
    const {page, text, until, clean} = await open('coach.html');
    await page.click('#start');
    await page.click('#demo');
    assert.equal(await text('#correct'), '1');
    await page.click('#mic-start');
    await until('#note', /^La4$/).catch(async error => { throw Error(`coach microphone: note "${await text('#note')}", "${await text('#frequency')}", "${await text('#connection-status')}", "${await text('#tuning')}"`); });
    await until('#tuning', /Bonne justesse/);
    await page.click('#stop-input');
    await clean();
    console.log('PASS coach — exercise, demonstration, microphone reads La4');
  }
  { // Beat lab: example, playback, MIDI export.
    const {page, text, until, clean} = await open('beat-lab.html');
    await page.click('#example');
    assert.ok(await page.locator('#sequence .step.active').count() > 0, 'the example fills the grid');
    await page.click('#play');
    await page.waitForTimeout(600);
    await page.click('#stop');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
    const midi = fs.readFileSync(await download.path());
    assert.equal(midi.subarray(0, 4).toString('latin1'), 'MThd', 'the export is a MIDI file');
    // A melodic step raised to the octave (the eighth degree) must survive a reload with the rest of the project.
    await page.click('#clear');
    const lead = page.locator('#sequence [data-row="5"][data-col="0"]');
    for (let i = 0; i < 8; i++) await page.locator('#sequence [data-row="5"][data-col="0"]').click();
    await page.locator('#sequence [data-row="0"][data-col="4"]').click();
    const before = await page.locator('#sequence .step.active').count();
    assert.equal(before, 2);
    await page.reload();
    assert.equal(await page.locator('#sequence .step.active').count(), 2, 'the project is kept, octave step included');
    assert.ok((await lead.textContent()).trim() !== '·');
    await clean();
    console.log('PASS beat lab — example, playback, MIDI export of', midi.length, 'bytes');
  }
  { // Extensions.
    const {text, clean} = await open('extensions.html');
    assert.equal(await text('#status'), 'Aucune extension installée.');
    await clean();
    console.log('PASS extensions — empty list');
  }
} finally {
  await browser.close();
  server.close();
  fs.rmSync(work, {recursive: true, force: true});
}
