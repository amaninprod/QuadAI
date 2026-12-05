import { useCallback, useEffect, useRef, useState } from 'react';

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission was denied. Allow microphone access in the browser address bar and try again.',
  'service-not-allowed': 'Speech recognition is blocked in this browser. Try Google Chrome.',
  'audio-capture': 'No microphone was found. Connect a microphone and try again.',
  network: 'The speech service could not be reached. Check your internet connection.',
  'language-not-supported': 'This language is not supported for live transcription.',
};

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/**
 * Continuous speech-to-text using the browser's Web Speech API.
 * Chrome stops recognition after silences, so it restarts automatically while active.
 * Results are ignored while `ignoreRef.current` is true (e.g. while the AI voice is speaking).
 */
export function useSpeechRecognition({ lang = 'en-IN', onFinal, ignoreRef }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const recRef = useRef(null);
  const wantRef = useRef(false);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const start = useCallback(() => {
    if (!Recognition) return;
    setError('');
    const rec = new Recognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = lang;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      if (ignoreRef?.current) {
        setInterim('');
        return;
      }
      let pending = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (result.isFinal) {
          if (text) onFinalRef.current?.(text);
        } else {
          pending += `${text} `;
        }
      }
      setInterim(pending.trim());
    };

    rec.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      wantRef.current = false;
      setError(ERROR_MESSAGES[event.error] || 'Live transcription stopped unexpectedly. Please start again.');
    };

    rec.onend = () => {
      setInterim('');
      if (wantRef.current) {
        try {
          rec.start();
          return;
        } catch {
          /* fall through to stopped state */
        }
      }
      setListening(false);
    };

    recRef.current = rec;
    wantRef.current = true;
    try {
      rec.start();
      setListening(true);
    } catch {
      wantRef.current = false;
      setError('Could not start the microphone. Please try again.');
    }
  }, [lang, ignoreRef]);

  const stop = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop();
    setListening(false);
    setInterim('');
  }, []);

  useEffect(
    () => () => {
      wantRef.current = false;
      recRef.current?.abort();
    },
    [],
  );

  return { supported: Boolean(Recognition), listening, interim, error, start, stop };
}

export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(lang, preferLowPitch) {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.split('-')[0];
  const matches = voices.filter((v) => v.lang === lang || v.lang?.replace('_', '-') === lang);
  const fallback = voices.filter((v) => v.lang?.startsWith(base));
  const pool = matches.length ? matches : fallback;
  if (!pool.length) return null;
  if (preferLowPitch) return pool.find((v) => /rishi|male|daniel|alex/i.test(v.name)) || pool[pool.length - 1];
  return pool.find((v) => /veena|lekha|female|samantha|google/i.test(v.name)) || pool[0];
}

/** Speaks text aloud through the device speaker. Resolves when speech ends. */
export function speak(text, { lang = 'en-IN', rate = 0.95, pitch = 1, caller = false } = {}) {
  return new Promise((resolve) => {
    if (!ttsSupported || !text) {
      resolve(false);
      return;
    }
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;
    const voice = pickVoice(lang, caller);
    if (voice) utterance.voice = voice;
    // Safety net: some browsers never fire onend.
    const timer = setTimeout(() => resolve(true), Math.max(2500, text.split(/\s+/).length * 450));
    utterance.onend = () => {
      clearTimeout(timer);
      resolve(true);
    };
    utterance.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    synth.speak(utterance);
  });
}

export function stopSpeaking() {
  if (ttsSupported) window.speechSynthesis.cancel();
}
