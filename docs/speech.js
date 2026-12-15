(function () {
  'use strict';
  const builtIn = 'deutsch-daily-built-in';
  const voices = () => window.speechSynthesis?.getVoices().filter(item => /^de(?:[-_]|$)/i.test(item.lang)) ?? [];
  let context, source, worker, pending, timer;
  let token = 0;

  function localSpeech(id, text, rate, report) {
    if (id !== token) return;
    if (location.protocol === 'file:') {
      report('Open the local preview or hosted site to use the built-in German voice.');
      return;
    }
    try {
      const Audio = window.AudioContext ?? window.webkitAudioContext;
      context ??= new Audio();
      pending = { id, report, ready: context.resume() };
      if (!worker) {
        worker = new Worker('./speech-worker.js', { type: 'module' });
        worker.onmessage = async ({ data }) => {
          const job = pending;
          if (!job || data.id !== job.id || job.id !== token) return;
          clearTimeout(timer);
          try {
            if (data.error || !data.samples?.length) throw new Error('Empty German speech');
            await job.ready;
            if (job.id !== token) return;
            const buffer = context.createBuffer(1, data.samples.length, data.sampleRate);
            buffer.copyToChannel(data.samples, 0);
            source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(context.destination);
            source.onended = event => {
              if (source === event.target) source = null;
              event.target.disconnect();
            };
            source.start();
          } catch {
            job.report('German audio could not play. Try the normal playback button again.');
          }
        };
        worker.onerror = () => {
          clearTimeout(timer);
          pending?.report('The built-in German voice could not load. Reload the page and try again.');
          worker?.terminate();
          worker = null;
        };
      }
      timer = setTimeout(() => report('German speech is taking too long. Try playback again.'), 10000);
      worker.postMessage({ id, text, rate });
    } catch {
      report('German playback is unavailable in this browser.');
    }
  }

  function play(text, options, report) {
    if (!text) return;
    const id = ++token;
    const { rate, voice: preferred } = options;
    clearTimeout(timer);
    pending = null;
    if (source) {
      source.stop();
      source = null;
    }
    window.speechSynthesis?.cancel();
    const germanVoices = voices();
    const voice = germanVoices.find(item => item.voiceURI === preferred) ??
      germanVoices.find(item => item.localService && item.lang.toLowerCase() === 'de-de') ??
      germanVoices.find(item => item.lang.toLowerCase() === 'de-de') ?? germanVoices[0];
    if (preferred === builtIn || !voice || !window.SpeechSynthesisUtterance) {
      localSpeech(id, text, rate, report);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.voice = voice;
    utterance.onerror = event => {
      if (!['canceled', 'interrupted'].includes(event.error)) localSpeech(id, text, rate, report);
    };
    window.speechSynthesis.speak(utterance);
  }
  globalThis.DD_SPEECH = { play, voices, builtIn };
})();
