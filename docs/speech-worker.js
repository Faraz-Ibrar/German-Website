import { createEspeak, toFloat32 } from './vendor/spellophone/dist/browser.js';

let engine;
self.addEventListener('message', async ({ data: { id, text, rate } }) => {
  try {
    engine ??= createEspeak({
      dataUrl: new URL('./vendor/spellophone/espeak-ng-data/', import.meta.url),
      languages: ['de']
    });
    const espeak = await engine;
    const result = espeak.synthesize(text, { voice: 'de', rate: Math.round(rate * 175) });
    const samples = toFloat32(result.samples);
    self.postMessage({ id, samples, sampleRate: result.sampleRate }, [samples.buffer]);
  } catch {
    engine = null;
    self.postMessage({ id, error: true });
  }
});
