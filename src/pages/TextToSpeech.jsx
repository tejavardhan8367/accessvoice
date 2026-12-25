import { Play, Pause, Square, Trash2, Volume2 } from 'lucide-react';
import { FEATURES } from '../features.js';
import { normalizeLang } from '../../shared/speechText.js';
import { languageByCode } from '../../shared/languages.js';
import { Button, PageHeading, LanguageSelect, Notice, MessageInput } from '../components/ui.jsx';

const quickMessages = [
  'Hello, nice to meet you.', 'Can you please help me?', 'Thank you!',
  'Could you say that again?', 'I need a moment.',
];

export default function TextToSpeech({ draft, update, speech }) {
  const locale = languageByCode(draft.language).locale;
  const voices = speech.voices.filter(voice => normalizeLang(voice.lang).split('-')[0] === locale.split('-')[0]);
  const playing = speech.state === 'playing';
  const paused = speech.state === 'paused';
  function setField(field, value) {
    if (speech.state !== 'idle') speech.stop();
    speech.clearError();
    update(current => ({ ...current, [field]: value, ...(field === 'language' ? { voice: '' } : {}) }));
  }
  return <>
    <PageHeading feature={FEATURES[1]}>Type what you'd like to say and let AccessVoice speak it aloud.</PageHeading>
    <div className="workspace-grid tts-grid">
      <section className="panel">
        <div className="panel-heading"><h2>Write your message</h2><p>Enter text or choose a quick phrase below.</p></div>
        <MessageInput id="tts-message" label="Message to read aloud" value={draft.text} onChange={text => setField('text', text)} placeholder="Type your message here…" rows={8}/>
        <div className="actions"><Button icon={Trash2} disabled={!draft.text} onClick={() => setField('text', '')}>Clear</Button></div>
        <div className="quick-phrases"><h3>Quick phrases in English</h3><div className="phrase-list">{quickMessages.map(message => <button type="button" className="phrase" key={message} onClick={() => { speech.stop(); speech.clearError(); update(current => ({ ...current, text: message, language: 'en', voice: '' })); }}>{message}</button>)}</div></div>
      </section>
      <section className="panel">
        <div className="panel-heading"><h2>Voice & playback</h2><p>Select how you want your message spoken.</p></div>
        <LanguageSelect label="Speech language" value={draft.language} onChange={language => setField('language', language)} />
        <div className="field"><label htmlFor="voice">Voice</label><select id="voice" value={voices.some(v => v.voiceURI === draft.voice) ? draft.voice : ''} onChange={event => setField('voice', event.target.value)}>
          <option value="">Automatic · best available voice</option>
          {voices.map((voice, index) => <option key={voice.voiceURI + index} value={voice.voiceURI}>{voice.name} ({voice.lang})</option>)}
        </select></div>
        {speech.voices.length > 0 && voices.length === 0 && <Notice>No installed voice matches this language. Check your device's speech settings.</Notice>}
        {!speech.voices.length && speech.supported && <p className="fine-print">Voice list isn't available yet. Your device may still provide a default voice.</p>}
        <div className={`recording-display playback-display ${playing ? 'recording-active' : ''}`}>
          <span className="mic-ring"><Volume2 size={35} strokeWidth={1.8} aria-hidden="true"/></span>
          <strong role="status">{playing ? 'Reading your message…' : paused ? 'Playback paused' : 'Ready to read'}</strong>
          <p>Use the controls to play, pause or stop.</p>
        </div>
        <div className="actions playback-actions">
          <Button icon={Play} variant="primary" disabled={!speech.supported || !draft.text.trim() || playing} onClick={() => paused ? speech.resume() : speech.play(draft.text, locale, draft.voice)}>{paused ? 'Resume' : 'Play message'}</Button>
          <Button icon={Pause} disabled={!playing} onClick={speech.pause}>Pause</Button>
          <Button icon={Square} disabled={!playing && !paused} onClick={speech.stop}>Stop</Button>
        </div>
        {speech.error && <Notice error>{speech.error}</Notice>}
        {!speech.supported && <Notice error>Text-to-speech is unavailable in this browser. Try Chrome, Edge or Safari. You can still display your message on screen.</Notice>}
        <p className="fine-print">Available voices and offline playback depend on your device.</p>
      </section>
    </div>
  </>;
}
