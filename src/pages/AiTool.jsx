import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Languages, Sparkles, Trash2, LoaderCircle, WifiOff } from 'lucide-react';
import { detectLanguage } from '../../shared/speechText.js';
import { FEATURES } from '../features.js';
import { Button, PageHeading, LanguageSelect, Notice, MessageInput, ResultPanel } from '../components/ui.jsx';

export default function AiTool({ kind, draft, update, speech, online }) {
  const translation = kind === 'translate';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  function setField(field, value) {
    speech.stop();
    speech.clearError();
    setError('');
    update(current => ({ ...current, [field]: value, result: '', ...(translation ? {} : { readLanguage: 'auto' }) }));
  }
  async function submit(event) {
    event.preventDefault();
    if (!draft.text.trim() || loading || !online) return;
    if (translation && draft.source === draft.target) { setError('Choose different source and destination languages.'); return; }
    speech.stop();
    speech.clearError();
    setError('');
    update(current => ({ ...current, result: '' }));
    setLoading(true);
    const controller = new AbortController();
    request.current = controller;
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch('https://access-voice-navy.vercel.app/api/assist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify(translation
          ? { action: 'translate', text: draft.text, source: draft.source, target: draft.target }
          : { action: 'simplify', text: draft.text, language: draft.language }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.result !== 'string' || !data.result.trim()) {
        throw new Error(data.error || 'AI service is unavailable. Please try again or contact the site owner.');
      }
      if (request.current === controller) update(current => ({ ...current, result: data.result }));
    } catch (err) {
      if (request.current === controller) setError(err.name === 'AbortError'
        ? 'The request took too long. Please try again.'
        : err instanceof TypeError ? 'Could not connect to the AI service. Check your internet connection and try again.' : err.message);
    } finally {
      clearTimeout(timer);
      if (request.current === controller) { request.current = null; setLoading(false); }
    }
  }
  function swap() {
    if (draft.source === 'auto') return;
    speech.stop();
    speech.clearError();
    setError('');
    update(current => ({ ...current, source: current.target, target: current.source, text: current.result || current.text, result: '' }));
  }
  return <>
    <PageHeading feature={FEATURES[translation ? 2 : 3]}>{translation ? 'Translate a message into another language with the help of Gemini AI.' : 'Turn a difficult message into simple, clear words without changing its meaning.'}</PageHeading>
    {!online && <div className="offline-notice"><WifiOff size={21} aria-hidden="true"/> You're offline. Reconnect to use AI features. Your text stays here while you wait.</div>}
    <div className="workspace-grid ai-grid">
      <form className="panel" onSubmit={submit}>
        <div className="panel-heading"><h2>{translation ? 'Original message' : 'Your original message'}</h2><p>{translation ? 'Choose two languages and enter your message.' : 'Write or paste a sentence you want to make easier.'}</p></div>
        {translation ? <div className="language-pair">
          <LanguageSelect label="From" value={draft.source} auto disabled={loading} onChange={value => setField('source', value)}/>
          <button className="swap-button" type="button" disabled={loading || draft.source === 'auto'} aria-label="Swap source and destination languages" title="Swap languages" onClick={swap}><ArrowLeftRight size={21} aria-hidden="true"/></button>
          <LanguageSelect label="To" value={draft.target} disabled={loading} onChange={value => setField('target', value)}/>
        </div> : <LanguageSelect label="Message language" value={draft.language} auto disabled={loading} onChange={language => setField('language', language)}/>}
        <MessageInput id="ai-message" label={translation ? 'Text to translate' : 'Text to simplify'} value={draft.text} disabled={loading} onChange={text => setField('text', text)} placeholder={translation ? 'Enter a message to translate…' : 'Example: Please proceed to the designated location at your earliest convenience.'} rows={7}/>
        <div className="actions ai-actions">
          <button type="submit" className="button primary" disabled={loading || !online || !draft.text.trim()}>{loading ? <LoaderCircle size={19} className="spinner" aria-hidden="true"/> : translation ? <Languages size={19} aria-hidden="true"/> : <Sparkles size={19} aria-hidden="true"/>}{loading ? 'Working…' : translation ? 'Translate message' : 'Simplify message'}</button>
          <Button icon={Trash2} disabled={loading || !draft.text} onClick={() => setField('text', '')}>Clear</Button>
        </div>
        {error && <Notice error>{error}</Notice>}
        <p className="fine-print">Your message is sent to Google Gemini to generate a result. Avoid sensitive personal information.</p>
      </form>
      <ResultPanel title={translation ? 'Translated message' : 'Simplified message'} description="Review the result, then copy it or read it aloud." text={draft.result} loading={loading} empty={translation ? 'Ready to translate' : 'Ready to simplify'} language={translation ? draft.target : draft.readLanguage === 'auto' ? draft.language : draft.readLanguage} speech={speech}>
        {!translation && <LanguageSelect label="Read-aloud language" value={draft.readLanguage === 'auto' ? (draft.language === 'auto' ? detectLanguage(draft.result || draft.text) : draft.language) : draft.readLanguage} disabled={loading} onChange={readLanguage => { speech.stop(); speech.clearError(); update(current => ({ ...current, readLanguage })); }}/>}
        <p className="fine-print">AI can make mistakes. Review the message before sharing it, especially for important instructions.</p>
      </ResultPanel>
    </div>
  </>;
}
