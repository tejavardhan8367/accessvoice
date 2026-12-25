import { useCallback, useEffect, useRef, useState } from 'react';
import { chunkText, normalizeLang } from '../../shared/speechText.js';

export function useSpeech() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const synth = supported ? window.speechSynthesis : null;
  const [voices, setVoices] = useState([]);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const run = useRef(0);
  const current = useRef(null);

  const stop = useCallback(() => {
    run.current += 1;
    current.current = null;
    synth?.cancel();
    setState('idle');
  }, [synth]);

  useEffect(() => {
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

  const play = useCallback((text, locale, voiceURI) => {
    setError('');
    if (!synth) { setError('Read-aloud is not supported in this browser. Try Chrome, Edge or Safari.'); return; }
    if (!text.trim()) { setError('Enter a message to read aloud.'); return; }
    stop();
    const list = synth.getVoices();
    const wanted = normalizeLang(locale);
    const voice = list.find(item => item.voiceURI === voiceURI)
      || list.find(item => normalizeLang(item.lang) === wanted)
      || list.find(item => normalizeLang(item.lang).split('-')[0] === wanted.split('-')[0]);
    // If voices have loaded but none matches, avoid reading in a completely different language.
    if (list.length && !voice) {
      setError('No voice for this language is installed on your device. Choose another language or install a voice in device settings.');
      return;
    }
    current.current = { chunks: chunkText(text), index: 0, voice, locale };
    speakFrom(run.current);
  }, [synth, stop]);

  function speakFrom(id) {
    const job = current.current;
    if (!job || run.current !== id) return;
    if (job.index >= job.chunks.length) { current.current = null; setState('idle'); return; }
    const utterance = new SpeechSynthesisUtterance(job.chunks[job.index]);
    utterance.lang = job.voice?.lang.replace('_', '-') || job.locale;
    if (job.voice) utterance.voice = job.voice;
    job.utterance = utterance; // keep a strong reference until playback ends
    utterance.onend = () => {
      if (run.current !== id) return;
      job.index += 1;
      speakFrom(id);
    };
    utterance.onerror = event => {
      if (run.current !== id) return;
      current.current = null;
      setState('idle');
      if (!['canceled', 'interrupted'].includes(event.error)) setError('The device could not read this message aloud. Check your voice and sound settings, then try again.');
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
  }

  // Native pause() is unreliable on Android, so cancel and restart from the current sentence.
  function pause() {
    if (synth && state === 'playing') { run.current += 1; synth.cancel(); setState('paused'); }
  }
  function resume() {
    if (synth && state === 'paused') speakFrom(run.current);
  }
  return { supported, voices, state, error, play, pause, resume, stop, clearError: () => setError('') };
}
