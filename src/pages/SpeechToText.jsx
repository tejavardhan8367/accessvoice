import { Mic, Square, Trash2, Volume2 } from 'lucide-react';
import { FEATURES } from '../features.js';
import { languageByCode, MAX_TEXT_LENGTH } from '../../shared/languages.js';
import { Button, PageHeading, LanguageSelect, Notice, MessageInput, CopyButton } from '../components/ui.jsx';
import { useRecognition } from '../hooks/useRecognition.js';

export default function SpeechToText({ draft, update, speech }) {
  const recognition = useRecognition(newText => update(current => ({
    ...current, text: [current.text.trimEnd(), newText].filter(Boolean).join(' ').slice(0, MAX_TEXT_LENGTH),
  })));
  const active = recognition.status !== 'idle';
  const status = { idle: 'Ready to listen', starting: 'Starting microphone…', listening: 'Listening…', stopping: 'Finishing transcription…' }[recognition.status];
  return <>
    <PageHeading feature={FEATURES[0]}>Speak into your microphone and turn your words into editable text.</PageHeading>
    <div className="workspace-grid">
      <section className="panel recording-panel">
        <div className="panel-heading"><h2>Speak your message</h2><p>Choose a language, then select Start listening.</p></div>
        <LanguageSelect label="Speaking language" value={draft.language} disabled={active} onChange={language => { recognition.clear(); speech.stop(); speech.clearError(); update(current => ({ ...current, language })); }}/>
        <div className={`recording-display ${active ? 'recording-active' : ''}`}>
          <span className="mic-ring"><Mic size={35} strokeWidth={1.8} aria-hidden="true"/></span>
          <strong role="status">{recognition.supported ? status : 'Microphone unavailable'}</strong>
          <p>{active ? 'Speak naturally, at your own pace.' : 'Your words will appear in the transcript.'}</p>
        </div>
        <div className="actions recording-actions">
          <Button icon={Mic} variant="primary" disabled={!recognition.supported || active} onClick={() => { speech.stop(); recognition.start(languageByCode(draft.language).locale); }}>Start listening</Button>
          <Button icon={Square} disabled={!active || recognition.status === 'stopping'} onClick={recognition.stop}>Stop</Button>
        </div>
        {!recognition.supported && <Notice>This browser does not support speech recognition. Type in the transcript instead.</Notice>}
        {recognition.error && <Notice error>{recognition.error}</Notice>}
        <p className="fine-print">Speech recognition may use your browser's speech service and require internet access.</p>
      </section>
      <section className="panel">
        <div className="panel-heading"><h2>Live transcript</h2><p>Edit your words, type manually, or copy your message.</p></div>
        <MessageInput id="transcript" label="Your transcript" value={draft.text} onChange={text => update(current => ({ ...current, text }))} placeholder="Your spoken words will appear here. You can also type a message…" rows={9}/>
        {recognition.interim && <div className="interim"><span>Listening: </span>{recognition.interim}</div>}
        {draft.text.length >= MAX_TEXT_LENGTH && <Notice>Transcript limit reached. Copy or clear your message before recording more.</Notice>}
        <div className="actions">
          <CopyButton text={draft.text}/>
          <Button icon={speech.state === 'idle' ? Volume2 : Square} disabled={!draft.text.trim() || !speech.supported || active} onClick={() => speech.state === 'idle' ? speech.play(draft.text, languageByCode(draft.language).locale) : speech.stop()}>{speech.state === 'idle' ? 'Read aloud' : 'Stop reading'}</Button>
          <Button icon={Trash2} disabled={!draft.text && !active} onClick={() => { recognition.clear(); speech.stop(); update(current => ({ ...current, text: '' })); }}>Clear</Button>
        </div>
        {speech.error && <Notice error>{speech.error}</Notice>}
      </section>
    </div>
  </>;
}
