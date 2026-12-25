import { useEffect, useState, useId } from 'react';
import { ArrowLeft, AlertCircle, Check, Copy, Volume2, Square, LoaderCircle, AudioLines, Info } from 'lucide-react';
import { detectLanguage } from '../../shared/speechText.js';
import { LANGUAGES, MAX_TEXT_LENGTH, languageByCode } from '../../shared/languages.js';

export function Brand({ small = false }) {
  return <span className={`brand ${small ? 'brand-small' : ''}`}>
    <span className="brand-mark" aria-hidden="true"><AudioLines size={24} strokeWidth={2.4} /></span>
    <span className="brand-word">Access<span>Voice</span>{!small && <small>Communication Without Barriers</small>}</span>
  </span>;
}

export function Button({ icon: Icon, children, variant = 'secondary', className = '', ...props }) {
  return <button type="button" className={`button ${variant} ${className}`} {...props}>{Icon && <Icon size={19} aria-hidden="true" />}{children}</button>;
}

export function Notice({ children, error = false, id }) {
  return <div id={id} className={`notice ${error ? 'notice-error' : ''}`} role={error ? 'alert' : undefined}>
    {error ? <AlertCircle size={19} aria-hidden="true" /> : <Info size={19} aria-hidden="true" />}
    <span>{children}</span>
  </div>;
}
export function PageHeading({ feature, children }) {
  const Icon = feature.icon;
  return <>
    <a className="back-link" href="#home"><ArrowLeft size={19} aria-hidden="true" /> Back to dashboard</a>
    <header className="page-heading">
      <span className={`feature-icon ${feature.color}`} aria-hidden="true"><Icon size={29} strokeWidth={1.9} /></span>
      <div><h1 id="page-title" tabIndex={-1}>{feature.title}</h1><p>{children}</p></div>
    </header>
  </>;
}

export function LanguageSelect({ label, value, onChange, auto = false, disabled, id }) {
  const generated = useId();
  const selectId = id || generated;
  return <div className="field">
    <label htmlFor={selectId}>{label}</label>
    <select id={selectId} value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>
      {auto && <option value="auto">Detect language</option>}
      {LANGUAGES.map(language => <option key={language.code} value={language.code}>{language.name}{language.code !== 'en' ? ` · ${language.native}` : ''}</option>)}
    </select>
  </div>;
}
export function MessageInput({ id, label, value, onChange, placeholder, rows = 6, disabled = false }) {
  const generated = useId();
  const inputId = id || generated;
  return <div className="field message-field">
    <div className="field-heading"><label htmlFor={inputId}>{label}</label><span className="counter" id={inputId + '-count'}>{value.length.toLocaleString('en-IN')} / {MAX_TEXT_LENGTH.toLocaleString('en-IN')}</span></div>
    <textarea rows={rows} id={inputId} value={value} onChange={event => onChange(event.target.value)} maxLength={MAX_TEXT_LENGTH} placeholder={placeholder} disabled={disabled} aria-describedby={inputId + '-count'} />
  </div>;
}

async function copy(text) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* try fallback */ }
  const selection = document.activeElement;
  const input = document.createElement('textarea');
  input.value = text;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* unsupported */ }
  input.remove();
  selection?.focus();
  return ok;
}

export function CopyButton({ text }) {
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (!feedback) return undefined;
    const timeout = setTimeout(() => setFeedback(''), 3000);
    return () => clearTimeout(timeout);
  }, [feedback]);
  return <div className="copy-action">
    <Button icon={feedback === 'Copied' ? Check : Copy} disabled={!text.trim()} onClick={async () => setFeedback(await copy(text) ? 'Copied' : 'Copy unavailable — select the message and copy it manually.')}>{feedback === 'Copied' ? 'Copied' : 'Copy'}</Button>
    <span className={feedback === 'Copied' ? 'sr-only' : 'copy-feedback'} role="status">{feedback}</span>
  </div>;
}

export function ReadButton({ text, language, speech }) {
  const playing = speech.state !== 'idle';
  return <Button icon={playing ? Square : Volume2} disabled={!text.trim() || !speech.supported} onClick={() => playing ? speech.stop() : speech.play(text, languageByCode(language)?.locale || 'en-IN')}>{playing ? 'Stop reading' : 'Read aloud'}</Button>;
}

export function ResultPanel({ title, description, text, loading, empty, children, language, speech }) {
  return <section className="panel result-panel" aria-labelledby="result-heading">
    <div className="panel-heading"><h2 id="result-heading">{title}</h2><p>{description}</p></div>
    <div className={`result-box ${text ? 'has-result' : ''}`} aria-busy={loading}>
      {loading ? <div className="result-empty" role="status"><LoaderCircle className="spinner" size={35} aria-hidden="true"/><strong>Working on your message…</strong><span>Usually takes a few seconds.</span></div>
      : text ? <div className="result-text" role="status" lang={language === 'auto' ? detectLanguage(text) : language}>{text}</div>
      : <div className="result-empty"><span className="result-empty-icon" aria-hidden="true"><AudioLines size={25} /></span><strong>{empty}</strong><span>Your message will appear here.</span></div>}
    </div>
    {children}
    <div className="actions result-actions">
      <CopyButton text={loading ? '' : text}/>
      <ReadButton text={loading ? '' : text} language={language === 'auto' ? detectLanguage(text) : language} speech={speech}/>
    </div>
    {speech.error && <Notice error>{speech.error}</Notice>}
    {!speech.supported && <Notice>Read-aloud is not available in this browser.</Notice>}
  </section>;
}
