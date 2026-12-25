import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { chunkText, normalizeLang } from '../../shared/speechText.js';

const isNative = Capacitor.isNativePlatform();

export function useSpeech() {
  const browserSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const supported = isNative || browserSupported;
  const synth = !isNative && browserSupported ? window.speechSynthesis : null;

  const [voices, setVoices] = useState([]);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const run = useRef(0);
  const current = useRef(null);

  const stop = useCallback(() => {
    run.current += 1;
    current.current = null;
    if (isNative) {
      TextToSpeech.stop().catch(() => {});
    } else {
      synth?.cancel();
    }
    setState('idle');
  }, [synth]);

  useEffect(() => {
    if (isNative) {
      TextToSpeech.getSupportedVoices()
        .then(({ voices: list }) => setVoices(list || []))
        .catch(() => setVoices([]));
      return () => {
        run.current += 1;
        TextToSpeech.stop().catch(() => {});
      };
    }
    if (!synth) return undefined;
    const refresh = () => setVoices(synth.getVoices());
    refresh();
    synth.addEventListener?.('voiceschanged', refresh);
    return () => {
      synth.removeEventListener?.('voiceschanged', refresh);
      run.current += 1;
      synth.cancel();
    };
  }, [synth]);

  const speakNative = useCallback(async (id) => {
    const job = current.current;
    if (!job || run.current !== id) return;
    if (job.index >= job.chunks.length) {
      current.current = null;
      setState('idle');
      return;
    }
    setState('playing');
    try {
      await TextToSpeech.speak({
        text: job.chunks[job.index],
        lang: job.locale,
        rate: 1.0,
        pitch: 1.0,
        volume: 1.0,
        category: 'ambient',
      });
      if (run.current !== id) return;
      job.index += 1;
      speakNative(id);
    } catch {
      if (run.current !== id) return;
      current.current = null;
      setState('idle');
      setError('The device could not read this message aloud. Check your Text-to-Speech settings on your phone.');
    }
  }, []);

  const speakFrom = useCallback((id) => {
    if (isNative) {
      speakNative(id);
      return;
    }
    const job = current.current;
    if (!job || run.current !== id) return;
    if (job.index >= job.chunks.length) {
      current.current = null;
      setState('idle');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(job.chunks[job.index]);
    utterance.lang = job.voice?.lang.replace('_', '-') || job.locale;
    if (job.voice) utterance.voice = job.voice;
    job.utterance = utterance;
    utterance.onend = () => {
      if (run.current !== id) return;
      job.index += 1;
      speakFrom(id);
    };
    utterance.onerror = event => {
      if (run.current !== id) return;
      current.current = null;
      setState('idle');
      if (!['canceled', 'interrupted'].includes(event.error)) {
        setError('The device could not read this message aloud. Check your voice and sound settings, then try again.');
      }
    };
    try {
      if (synth.paused) synth.resume();
      setState('playing');
      synth.speak(utterance);
    } catch {
      current.current = null;
      setError('Read-aloud could not start. Please try again.');
      setState('idle');
    }
  }, [synth, speakNative]);

  const play = useCallback((text, locale, voiceURI) => {
    setError('');
    if (!supported) {
      setError('Read-aloud is not supported in this browser. Try Chrome, Edge or Safari.');
      return;
    }
    if (!text.trim()) {
      setError('Enter a message to read aloud.');
      return;
    }
    stop();

    if (isNative) {
      current.current = { chunks: chunkText(text), index: 0, locale };
      speakNative(run.current);
      return;
    }

    const list = synth.getVoices();
    const wanted = normalizeLang(locale);
    const voice = list.find(item => item.voiceURI === voiceURI)
      || list.find(item => normalizeLang(item.lang) === wanted)
      || list.find(item => normalizeLang(item.lang).split('-')[0] === wanted.split('-')[0]);
    if (list.length && !voice) {
      setError('No voice for this language is installed on your device. Choose another language or install a voice in device settings.');
      return;
    }
    current.current = { chunks: chunkText(text), index: 0, voice, locale };
    speakFrom(run.current);
  }, [supported, synth, stop, speakFrom, speakNative]);

  function pause() {
    if (isNative && state === 'playing') {
      run.current += 1;
      TextToSpeech.stop().catch(() => {});
      setState('paused');
    } else if (synth && state === 'playing') {
      run.current += 1;
      synth.cancel();
      setState('paused');
    }
  }

  function resume() {
    if (state === 'paused') speakFrom(run.current);
  }

  return { supported, voices, state, error, play, pause, resume, stop, clearError: () => setError('') };
}