import { useCallback, useEffect, useRef, useState } from 'react';

const messages = {
  'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser settings, or type your message below.',
  'service-not-allowed': 'Speech recognition is not allowed on this device. You can still type your message.',
  'audio-capture': 'No microphone was found. Connect one or type your message instead.',
  'no-speech': 'No speech was detected. Try again and speak clearly, or type your message.',
  network: 'Speech recognition needs a working connection on this browser. Try again when online.',
  'language-not-supported': 'This speech language is not supported on your device. Choose another language or type your message.',
};
export function useRecognition(onText) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [status, setStatus] = useState('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const active = useRef(null);

  const abort = useCallback(() => {
    const recognition = active.current;
    active.current = null;
    if (recognition) {
      recognition.onend = recognition.onresult = recognition.onerror = recognition.onstart = null;
      try { recognition.abort(); } catch { /* already stopped */ }
    }
  }, []);
  useEffect(() => () => abort(), [abort]);

  function start(locale) {
    setError('');
    if (!Recognition) return;
    if (!window.isSecureContext) { setError('Microphone access requires HTTPS or localhost. You can type your message instead.'); return; }
    if (active.current) return;
    const recognition = new Recognition();
    active.current = recognition;
    recognition.lang = locale;
    recognition.continuous = true;
    recognition.interimResults = true;
    let committed = 0; // results already added to the transcript
    const android = /Android/i.test(navigator.userAgent);
    recognition.onstart = () => { if (active.current === recognition) setStatus('listening'); };
    recognition.onresult = event => {
      if (active.current !== recognition) return;
      let final = '';
      let draft = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          // Android Chrome can repeat finals, often as zero-confidence copies.
          if (i >= committed && !(android && result[0].confidence === 0)) final += result[0].transcript + ' ';
          committed = Math.max(committed, i + 1);
        }
        else draft += result[0].transcript + ' ';
      }
      if (final.trim()) onText(final.trim());
      setInterim(draft.trim());
    };
    recognition.onerror = event => {
      if (active.current !== recognition) return;
      setInterim('');
      if (event.error !== 'aborted') setError(messages[event.error] || 'Speech recognition stopped unexpectedly. Please try again or type your message.');
    };
    recognition.onend = () => {
      if (active.current !== recognition) return;
      active.current = null;
      setStatus('idle');
      setInterim('');
    };
    setStatus('starting');
    setInterim('');
    try { recognition.start(); }
    catch { abort(); setStatus('idle'); setError('Microphone could not start. Check your permissions and try again.'); }
  }
  function stop() {
    if (!active.current) return;
    setStatus('stopping');
    try { active.current.stop(); } catch { abort(); setStatus('idle'); setInterim(''); }
  }
  function clear() { abort(); setStatus('idle'); setInterim(''); setError(''); }
  return { supported: Boolean(Recognition), status, interim, error, start, stop, clear };
}
