// The tuner's pitch detection, taken from index.html as it ships and run on synthesised notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {extractFunction, inlineScripts, read} from '../scripts/pages.mjs';

const script = inlineScripts(read('index.html'))[0], coach = inlineScripts(read('coach.html'))[0];
const detectPitch = new Function('return ' + extractFunction(script, 'detectPitch'))();
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const cents = (measured, expected) => 1200 * Math.log2(measured / expected);
const SIZE = 4096;   // the analyser's window in the page

// harmonics: amplitude of each partial, starting with the fundamental.
function note(frequency, sampleRate, harmonics = [1], phase = 0.3) {
  const total = harmonics.reduce((sum, a) => sum + Math.abs(a), 0);
  return Float32Array.from({length: SIZE}, (_, i) => harmonics.reduce((sum, a, k) => sum + a * Math.sin(2 * Math.PI * frequency * (k + 1) * i / sampleRate + phase * (k + 1)), 0) * 0.5 / total);
}

test('every note from guitar low E to piano C6 is found within 2 cents', () => {
  for (const sampleRate of [44100, 48000]) for (let midi = 40; midi <= 84; midi++) {
    const found = detectPitch(note(hz(midi), sampleRate), sampleRate);
    assert.ok(found, `midi ${midi} at ${sampleRate} Hz not detected`);
    assert.ok(Math.abs(cents(found, hz(midi))) < 2, `midi ${midi} at ${sampleRate} Hz: ${cents(found, hz(midi)).toFixed(2)} cents`);
  }
});

test('a perfectly tuned A5 is not reported sharp, flat or in another octave', () => {
  // A steady tone correlates just as well with itself two or more periods later: the previous
  // detection kept whichever lag scored highest and answered three octaves too low here. And the
  // true period falls between two samples: rounding it would be up to 17 cents off at this pitch.
  for (const sampleRate of [44100, 48000]) assert.ok(Math.abs(cents(detectPitch(note(880, sampleRate), sampleRate), 880)) < 1);
});

test('the reading does not depend on where in its cycle the note is caught', () => {
  // A window never holds a whole number of periods; measured on one period alone, that
  // moved the reading by several cents from one frame to the next.
  let worst = 0;
  for (const sampleRate of [44100, 48000]) for (const midi of [40, 52, 57, 64, 69, 76, 81, 84]) for (let phase = 0; phase < 6.28; phase += 0.37)
    worst = Math.max(worst, Math.abs(cents(detectPitch(note(hz(midi), sampleRate, [1], phase), sampleRate), hz(midi))));
  assert.ok(worst < 0.5, `worst error over phases: ${worst.toFixed(3)} cents`);
});

test('detuned notes are measured, not snapped to the nearest note', () => {
  for (const offset of [-30, -10, -4, 4, 10, 30]) {
    const frequency = 329.63 * 2 ** (offset / 1200), found = detectPitch(note(frequency, 48000), 48000);
    assert.ok(Math.abs(cents(found, 329.63) - offset) < 1.5, `${offset} cents read as ${cents(found, 329.63).toFixed(2)}`);
  }
});

test('rich and weak-fundamental tones keep their octave', () => {
  const shapes = {'sawtooth-like': [1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6], 'plucked string': [0.4, 1, 0.7, 0.3, 0.2], 'odd harmonics': [1, 0, 1 / 3, 0, 1 / 5]};
  for (const [label, harmonics] of Object.entries(shapes)) for (const midi of [40, 45, 52, 60, 64, 72]) {
    const found = detectPitch(note(hz(midi), 48000, harmonics), 48000);
    assert.ok(found && Math.abs(cents(found, hz(midi))) < 3, `${label}, midi ${midi}: ${found && cents(found, hz(midi)).toFixed(1)} cents`);
  }
});

test('silence, a faint signal and noise give no note', () => {
  assert.equal(detectPitch(new Float32Array(SIZE), 48000), null);
  assert.equal(detectPitch(note(440, 48000).map(v => v * 0.01), 48000), null);
  let seed = 7;
  const noise = Float32Array.from({length: SIZE}, () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 1073741824 - 1) * 0.5);
  assert.equal(detectPitch(noise, 48000), null);
});

test('the displayed value is the median of recent frames, and restarts after silence', () => {
  const steady = new Function('let recent=[];' + extractFunction(script, 'steady') + ';return steady')();
  assert.equal(steady(440), null);
  assert.equal(steady(440.2), null, 'two frames are not enough to show a note');
  assert.equal(steady(439.9), 440);
  assert.equal(steady(612), 440.2, 'one stray frame does not move the display');
  assert.equal(steady(440.1), 440.1);
  assert.equal(steady(null), null);
  assert.equal(steady(330), null, 'after silence the history starts again');
});

test('the coach hears notes with the same detection as the tuner', () => {
  assert.equal(extractFunction(coach, 'detectPitch'), extractFunction(script, 'detectPitch'), 'index.html and coach.html must carry the same detectPitch');
  // yinPitch wraps it with the input meter; give it the one page element it touches.
  const meter = {value: 0};
  const hear = new Function('$', extractFunction(coach, 'detectPitch') + ';' + extractFunction(coach, 'yinPitch') + ';return yinPitch')(() => meter);
  // Every note of the coach's exercises that a microphone can carry: none may be heard as its neighbour.
  for (const midi of [40, 42, 43, 45, 47, 48, 50, 52, 55, 59, 60, 62, 64, 65, 67, 69, 71, 72]) {
    const found = hear(note(hz(midi), 44100), 44100);
    assert.ok(found && Math.abs(cents(found, hz(midi))) < 2, `midi ${midi}: ${found && cents(found, hz(midi)).toFixed(1)} cents`);
  }
  assert.ok(meter.value > 0, 'the input meter moves');
  assert.equal(hear(new Float32Array(SIZE), 44100), null);
  assert.equal(hear(note(hz(28), 44100), 44100), null, 'bass E1 is below the microphone range: MIDI is advised for it');
});
