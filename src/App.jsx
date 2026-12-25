import { useEffect, useRef, useState } from 'react';
import { Home, Download, Wifi, WifiOff, X, Smartphone, ShieldCheck } from 'lucide-react';
import Dashboard from './pages/Dashboard.jsx';
import SpeechToText from './pages/SpeechToText.jsx';
import TextToSpeech from './pages/TextToSpeech.jsx';
import AiTool from './pages/AiTool.jsx';
import { FEATURES } from './features.js';
import { Brand, Button } from './components/ui.jsx';
import { useSpeech } from './hooks/useSpeech.js';

const getRoute = () => {
  const value = window.location.hash.slice(1);
  return FEATURES.some(feature => feature.id === value) ? value : 'home';
};

function InstallButton() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
  const [showHelp, setShowHelp] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    const ready = event => { event.preventDefault(); setPrompt(event); };
    const done = () => { setInstalled(true); setPrompt(null); setShowHelp(false); };
    window.addEventListener('beforeinstallprompt', ready);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', ready); window.removeEventListener('appinstalled', done); };
  }, []);
  useEffect(() => {
    if (showHelp && !dialog.current.open) dialog.current.showModal();
    else if (!showHelp && dialog.current?.open) dialog.current.close();
  }, [showHelp]);
  async function install() {
    if (!prompt) { setShowHelp(true); return; }
    try { await prompt.prompt(); const result = await prompt.userChoice; if (result.outcome === 'accepted') setInstalled(true); }
    catch { setShowHelp(true); }
    finally { setPrompt(null); }
  }
  if (installed) return null;
  return <>
    <Button className="install-button" icon={Download} onClick={install}>Install app</Button>
    <dialog ref={dialog} onClose={() => setShowHelp(false)} onCancel={() => setShowHelp(false)} className="install-dialog" aria-labelledby="install-heading">
      <div className="dialog-head"><span className="feature-icon blue"><Smartphone size={25} aria-hidden="true"/></span><button type="button" className="icon-button" aria-label="Close installation instructions" onClick={() => setShowHelp(false)}><X size={22}/></button></div>
      <h2 id="install-heading">Install AccessVoice</h2><p>Keep your communication tools one tap away.</p>
      <ol><li><strong>Android / Chrome or Edge:</strong> open the browser menu and choose Install app or Add to Home screen.</li><li><strong>iPhone / Safari:</strong> tap Share, then Add to Home Screen.</li><li><strong>Desktop:</strong> look for an install option in your browser's address bar or menu.</li></ol>
      <p className="fine-print">Installation requires a supported browser and HTTPS (or localhost). AI tools need an internet connection.</p>
      <Button variant="primary" onClick={() => setShowHelp(false)}>Got it</Button>
    </dialog>
  </>;
}

export default function App() {
  const [route, setRoute] = useState(getRoute);
  const [online, setOnline] = useState(navigator.onLine);
  // Drafts remain in memory while navigating. No messages are saved on disk.
  const [stt, setStt] = useState({ language: 'en', text: '' });
  const [tts, setTts] = useState({ language: 'en', text: '', voice: '' });
  const [translator, setTranslator] = useState({ source: 'auto', target: 'te', text: '', result: '' });
  const [simplify, setSimplify] = useState({ language: 'auto', readLanguage: 'auto', text: '', result: '' });
  const speech = useSpeech();
  const previousRoute = useRef(route);
  const stop = speech.stop;
  useEffect(() => {
    const change = () => setRoute(getRoute());
    const network = () => setOnline(navigator.onLine);
    window.addEventListener('hashchange', change);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    return () => { window.removeEventListener('hashchange', change); window.removeEventListener('online', network); window.removeEventListener('offline', network); };
  }, []);
  useEffect(() => {
    const title = FEATURES.find(feature => feature.id === route)?.title;
    document.title = title ? title + ' | AccessVoice' : 'AccessVoice – Communication Without Barriers';
    if (previousRoute.current !== route) {
      stop();
      speech.clearError();
      window.scrollTo(0, 0);
      document.getElementById('page-title')?.focus({ preventScroll: true });
      previousRoute.current = route;
    }
  }, [route, stop]);
  return <>
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content').focus(); }}>Skip to main content</a>
    <header className="site-header">
      <div className="header-inner">
        <a href="#home" className="brand-link" aria-label="AccessVoice dashboard"><Brand/></a>
        <div className="header-actions">
          <div role="status" className={`network-status ${online ? '' : 'is-offline'}`}>{online ? <Wifi size={17} aria-hidden="true"/> : <WifiOff size={17} aria-hidden="true"/>}<span>{online ? 'Online' : 'Offline'}</span></div>
          <InstallButton/>
        </div>
      </div>
    </header>
    <nav className="navigation" aria-label="Communication tools">
      <div className="nav-inner">
        <a href="#home" aria-current={route === 'home' ? 'page' : undefined}><Home size={19} aria-hidden="true"/> Dashboard</a>
        {FEATURES.map(feature => { const Icon = feature.icon; return <a key={feature.id} href={'#' + feature.id} aria-current={route === feature.id ? 'page' : undefined}><Icon size={19} aria-hidden="true"/><span>{feature.title}</span></a>; })}
      </div>
    </nav>
    <main id="main-content" className="main-content" tabIndex={-1}>
      {route === 'home' && <Dashboard speech={speech}/>}
      {route === 'speech-to-text' && <SpeechToText draft={stt} update={setStt} speech={speech}/>}
      {route === 'text-to-speech' && <TextToSpeech draft={tts} update={setTts} speech={speech}/>}
      {route === 'translator' && <AiTool key="translate" kind="translate" draft={translator} update={setTranslator} speech={speech} online={online}/>}
      {route === 'simplify' && <AiTool key="simplify" kind="simplify" draft={simplify} update={setSimplify} speech={speech} online={online}/>}
    </main>
    <footer className="site-footer"><div className="footer-inner"><Brand small/><p>Built for inclusive communication.</p><span><ShieldCheck size={17} aria-hidden="true"/> No sign-in required</span></div></footer>
  </>;
}
