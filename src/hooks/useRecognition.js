import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

const isNative = Capacitor.isNativePlatform();

const messages = {
  'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser settings, or type your message below.',
  'service-not-allowed': 'Speech recognition is not allowed on this device. You can still type your message.',
  'audio-capture': 'No microphone was found. Connect one or type your message instead.',
  'no-speech': 'No speech was detected. Try again and speak clearly, or type your message.',
  network: 'Speech recognition needs a working connection on this browser. Try again when online.',
  'language-not-supported': 'This speech language is not supported on your device. Choose another language or type your message.',
};

export function useRecognition(onText) {
  const Recognition = !isNative && typeof window !== 'undefined'
    ? (window.SpeechRecognition || window.webkitSpeechRecognition)
    : null;
  const [supported, setSupported] = useState(!isNative ? Boolean(Recognition) : false);
  const [status, setStatus] = useState('idle');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const active = useRef(null);
  const listenersAttached = useRef(false);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  const abort = useCallback(() => {
    const recognition = active.current;
    active.current = null;

    if (isNative) {
      if (recognition === 'native') {
        SpeechRecognition.stop().catch(() => {});
      }
      setStatus('idle');
      setInterim('');
      return;
    }

    if (recognition) {
      recognition.onend = recognition.onresult = recognition.onerror = recognition.onstart = null;
      try { recognition.abort(); } catch { /* already stopped */ }
    }
  }, []);

  useEffect(() => {
    if (!isNative) return undefined;

    let cancelled = false;
    SpeechRecognition.available()
      .then(({ available }) => {
        if (!cancelled) setSupported(Boolean(available));
      })
      .catch(() => {
        if (!cancelled) setSupported(true);
      });

    return () => {
      cancelled = true;
      abort();
      SpeechRecognition.removeAllListeners().catch(() => {});
      listenersAttached.current = false;
    };
  }, [abort]);

  useEffect(() => () => abort(), [abort]);

  async function startNative(locale) {
    if (active.current) return;
    setError('');
    setStatus('starting');
    setInterim('');

    try {
      const perms = await SpeechRecognition.checkPermissions();
      let speechStatus = perms?.speechRecognition;
      if (speechStatus !== 'granted') {
        const req = await SpeechRecognition.requestPermissions();
        speechStatus = req?.speechRecognition;
      }
      if (speechStatus !== 'granted') {
        setStatus('idle');
        setError(messages['not-allowed']);
        return;
      }

      if (!listenersAttached.current) {
        listenersAttached.current = true;
        await SpeechRecognition.addListener('partialResults', (data) => {
          const matches = data?.matches || data?.value || [];
          const text = Array.isArray(matches) ? matches[0] : '';
          if (active.current === 'native' && text) {
            setInterim(String(text).trim());
          }
        });
        await SpeechRecognition.addListener('listeningState', (data) => {
          if (data?.status === 'started' && active.current === 'native') {
            setStatus('listening');
          } else if (data?.status === 'stopped' && active.current === 'native') {
            active.current = null;
            setStatus('idle');
            setInterim('');
          }
        });
      }

      active.current = 'native';
      setStatus('listening');

      const result = await SpeechRecognition.start({
        language: locale || 'en-US',
        maxResults: 3,
        prompt: 'Speak now',
        partialResults: true,
        popup: true,
      });

      const matches = result?.matches || result?.value || [];
      const spoken = Array.isArray(matches) ? String(matches[0] || '').trim() : '';
      if (spoken) onTextRef.current(spoken);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('permission') || msg.includes('denied')) {
        setError(messages['not-allowed']);
      } else if (!msg.includes('cancel') && !msg.includes('stop')) {
        setError('Microphone could not start. Check your permissions and try again.');
      }
    } finally {
      active.current = null;
      setStatus('idle');
      setInterim('');
    }
  }

  function start(locale) {
    setError('');
    if (isNative) {
      startNative(locale);
      return;
    }
    if (!Recognition) return;
    if (!window.isSecureContext) {
      setError('Microphone access requires HTTPS or localhost. You can type your message instead.');
      return;
    }
    if (active.current) return;

    const recognition = new Recognition();
    active.current = recognition;
    recognition.lang = locale;
    recognition.continuous = true;
    recognition.interimResults = true;
    let committed = 0;
    const android = /Android/i.test(navigator.userAgent);

    recognition.onstart = () => { if (active.current === recognition) setStatus('listening'); };
    recognition.onresult = event => {
      if (active.current !== recognition) return;
      let final = '';
      let draft = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          if (i >= committed && !(android && result[0].confidence === 0)) final += result[0].transcript + ' ';
          committed = Math.max(committed, i + 1);
        } else {
          draft += result[0].transcript + ' ';
        }
      }
      if (final.trim()) onTextRef.current(final.trim());
      setInterim(draft.trim());
    };
    recognition.onerror = event => {
      if (active.current !== recognition) return;
      setInterim('');
      if (event.error !== 'aborted') {
        setError(messages[event.error] || 'Speech recognition stopped unexpectedly. Please try again or type your message.');
      }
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
    catch {
      abort();
      setStatus('idle');
      setError('Microphone could not start. Check your permissions and try again.');
    }
  }

  function stop() {
    if (!active.current) return;
    setStatus('stopping');
    if (isNative) {
      SpeechRecognition.stop()
        .catch(() => {})
        .finally(() => {
          active.current = null;
          setStatus('idle');
          setInterim('');
        });
      return;
    }
    try { active.current.stop(); } catch { abort(); setStatus('idle'); setInterim(''); }
  }

  function clear() {
    abort();
    setStatus('idle');
    setInterim('');
    setError('');
  }

  return { supported, status, interim, error, start, stop, clear };
}