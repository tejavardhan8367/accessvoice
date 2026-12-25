import { ArrowRight, ShieldCheck, HeartHandshake } from 'lucide-react';
import { FEATURES } from '../features.js';
import { LANGUAGES } from '../../shared/languages.js';
import { Notice } from '../components/ui.jsx';

const GREETINGS = { en: 'Hello', hi: 'नमस्ते', te: 'నమస్కారం', ta: 'வணக்கம்', kn: 'ನಮಸ್ಕಾರ', ml: 'നമസ്കാരം' };

function GreetingBoard({ speech }) {
  return <div className="board">
    <p>Tap a greeting to hear it</p>
    <div className="board-grid">{LANGUAGES.map(language => <button type="button" key={language.code} onClick={() => speech.play(GREETINGS[language.code], language.locale)} aria-label={`Say hello in ${language.name}`}>
      <strong lang={language.code}>{GREETINGS[language.code]}</strong><span>{language.name}</span></button>)}</div>
    {speech.error && <Notice error>{speech.error}</Notice>}
  </div>;
}

export default function Dashboard({ speech }) {
  return <div className="dashboard">
    <section className="hero">
      <div className="hero-copy">
        <div className="hero-kicker"><span></span> Accessible communication for everyone</div>
        <h1 id="page-title" tabIndex={-1}>Your Voice. Your Words.<br className="desktop-break"/><span> Your Connection.</span></h1>
        <p>Break communication barriers with tools that help you speak, listen, translate, and express yourself with confidence.</p>
        <a href="#tools" className="hero-link" onClick={event => { event.preventDefault(); document.getElementById('tools').scrollIntoView({ behavior: 'instant' }); document.getElementById('tools-title').focus(); }}>Explore communication tools <ArrowRight size={19} aria-hidden="true"/></a>
      </div>
      <GreetingBoard speech={speech}/>
    </section>
    <section id="tools" aria-labelledby="tools-title" className="tools-section">
      <div className="section-heading"><div><h2 id="tools-title" tabIndex={-1}>How would you like to communicate?</h2><p>Choose a tool to get started.</p></div></div>
      <div className="feature-grid">
        {FEATURES.map(feature => {
          const Icon = feature.icon;
          return <a key={feature.id} href={'#' + feature.id} className={`feature-card card-${feature.color}`}>
            <span className={`feature-icon ${feature.color}`}><Icon size={27} strokeWidth={2} aria-hidden="true"/></span>
            <div className="feature-body"><h3>{feature.title}</h3><p>{feature.description}</p><span className="feature-action">{feature.action}<ArrowRight size={18} aria-hidden="true"/></span></div>
            <span className="card-arrow" aria-hidden="true"><ArrowRight size={21}/></span>
          </a>;
        })}
      </div>
    </section>
    <section className="help-strip" aria-label="About AccessVoice">
      <div className="help-icon"><HeartHandshake size={25} aria-hidden="true" /></div>
      <div><h2>Communication is for everyone.</h2><p>Designed for people with speech, hearing, language, and communication difficulties. Use the tools at your own pace.</p></div>
      <div className="help-privacy"><ShieldCheck size={21} aria-hidden="true"/> No account needed</div>
    </section>
  </div>;
}
