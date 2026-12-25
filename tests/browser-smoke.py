"""Chromium UI smoke tests. Start npm run preview first.
Requires Python playwright and a Chromium installation. Mocked speech and
Gemini responses exercise controls only; real devices and a real key are separate tests.
"""
from playwright.sync_api import sync_playwright, expect
import os

BASE = os.environ.get("ACCESSVOICE_URL", "http://127.0.0.1:4173")
CHROMIUM = os.environ.get("CHROMIUM_PATH")
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROMIUM, headless=True, args=['--no-sandbox'])
    context = browser.new_context(viewport={"width": 1440, "height": 1000}, permissions=['clipboard-read', 'clipboard-write'], service_workers="allow")
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE)
    expect(page.get_by_role('heading', name='Your Voice. Your Words. Your Connection.')).to_be_visible()
    page.screenshot(path='/tmp/accessvoice-dashboard.png', full_page=True)
    page.get_by_role('link', name='Speech to Text', exact=False).last.click()
    expect(page.get_by_role('heading', name='Speech to Text', exact=True)).to_be_visible()
    page.get_by_label('Your transcript').fill('Hello, this is my typed message.')
    page.get_by_role('button', name='Copy', exact=True).click()
    expect(page.get_by_role('button', name='Copied')).to_be_visible()
    assert page.evaluate('navigator.clipboard.readText()') == 'Hello, this is my typed message.'
    page.get_by_role('button', name='Clear', exact=True).click()
    expect(page.get_by_label('Your transcript')).to_have_value('')
    page.get_by_role('link', name='Text to Speech', exact=True).click()
    page.get_by_role('button', name='Thank you!', exact=True).click()
    expect(page.get_by_label('Message to read aloud')).to_have_value('Thank you!')
    page.get_by_role('link', name='AI Translator', exact=True).click()
    page.get_by_label('Text to translate').fill('Good morning')
    page.get_by_role('button', name='Translate message').click()
    expect(page.get_by_role('alert')).to_contain_text('GEMINI_API_KEY')
    page.screenshot(path='/tmp/accessvoice-translator.png', full_page=True)
    # Intercept only in the test harness, never in application code.
    page.route('**/api/assist', lambda route: route.fulfill(status=200, json={'result':'శుభోదయం'}))
    page.get_by_role('button', name='Translate message').click()
    expect(page.get_by_text('శుభోదయం', exact=True)).to_be_visible()
    page.get_by_label('From', exact=True).select_option('en')
    page.get_by_label('To', exact=True).select_option('hi')
    expect(page.get_by_text('శుభోదయం', exact=True)).to_have_count(0)
    page.get_by_role('button', name='Swap source and destination languages').click()
    expect(page.get_by_label('From', exact=True)).to_have_value('hi')
    expect(page.get_by_label('To', exact=True)).to_have_value('en')
    page.unroute('**/api/assist')
    page.get_by_role('link', name='Simplify My Message', exact=True).click()
    page.get_by_label('Text to simplify').fill('Please proceed to the designated location.')
    page.route('**/api/assist', lambda route: route.fulfill(status=200, json={'result':'Please go to the assigned place.'}))
    page.get_by_role('button', name='Simplify message').click()
    expect(page.get_by_text('Please go to the assigned place.', exact=True)).to_be_visible()
    page.unroute('**/api/assist')
    # Offline cache check (reload with network disabled).
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    context.set_offline(True)
    page.reload(wait_until='load')
    expect(page.get_by_text("You're offline.", exact=False)).to_be_visible()
    page.get_by_label('Text to simplify').fill('Offline draft')
    expect(page.get_by_role('button', name='Simplify message')).to_be_disabled()
    context.set_offline(False)
    expect(page.get_by_role('button', name='Simplify message')).to_be_enabled()
    assert not errors, errors
    print('PASS: real UI, clipboard, language swap, AI missing-key error, mocked AI success, offline PWA, offline gating.')
    context.close()
    # Test speech UI with controlled browser API test doubles.
    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    context.add_init_script("""
      class TestRecognition {
        start(){ window.testRecognition=this; this.onstart?.(); }
        stop(){ this.onend?.(); }
        abort(){}
      }
      window.SpeechRecognition=TestRecognition;
      const synth={
        getVoices:()=>[{voiceURI:'test',name:'Test voice',lang:'en-IN'}],
        addEventListener(){},removeEventListener(){},cancel(){},speak(utterance){window.testUtterance=utterance;},
        pause(){this.paused=true;},resume(){this.paused=false;},paused:false
      };
      Object.defineProperty(window,'speechSynthesis',{value:synth});
      window.SpeechSynthesisUtterance=class { constructor(text){this.text=text;} };
    """)
    page = context.new_page()
    page.goto(BASE)
    page.screenshot(path='/tmp/accessvoice-mobile.png', full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.get_by_role('link', name='Speech to Text', exact=False).last.click()
    page.get_by_role('button', name='Start listening').click()
    expect(page.get_by_text('Listening…', exact=True)).to_be_visible()
    page.evaluate("""window.testRecognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'Hello'}],{isFinal:false})]})""")
    expect(page.get_by_text('Listening: Hello')).to_be_visible()
    page.evaluate("""window.testRecognition.onresult({resultIndex:0,results:[Object.assign([{transcript:'Hello there'}],{isFinal:true})]})""")
    expect(page.get_by_label('Your transcript')).to_have_value('Hello there')
    page.get_by_role('button', name='Stop', exact=True).click()
    expect(page.get_by_text('Ready to listen')).to_be_visible()
    page.get_by_role('button', name='Start listening').click()
    page.evaluate("""window.testRecognition.onerror({error:'not-allowed'}); window.testRecognition.onend()""")
    expect(page.get_by_role('alert')).to_contain_text('Microphone permission was denied')
    page.get_by_role('link', name='Text to Speech', exact=True).click()
    page.get_by_label('Message to read aloud').fill('Testing voice playback')
    page.get_by_role('button', name='Play message').click()
    assert page.evaluate('window.testUtterance.text') == 'Testing voice playback'
    page.get_by_role('button', name='Pause').click()
    expect(page.get_by_text('Playback paused')).to_be_visible()
    page.get_by_role('button', name='Resume').click()
    page.get_by_role('button', name='Stop', exact=True).click()
    expect(page.get_by_text('Ready to read')).to_be_visible()
    page.screenshot(path='/tmp/accessvoice-mobile-tts.png', full_page=True)
    for route in ['speech-to-text','text-to-speech','translator','simplify']:
        page.goto(BASE+'/#'+route)
        expect(page.locator('h1')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), route
    print('PASS: mobile layouts, interim/final speech, microphone permission error, playback pause/resume/stop (browser API test doubles).')
    context.close()
    # Explicit unsupported browser fallback.
    context = browser.new_context()
    context.add_init_script("Object.defineProperty(window,'SpeechRecognition',{value:undefined}); Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined});")
    page=context.new_page()
    page.goto(BASE+'/#speech-to-text')
    expect(page.get_by_role('button', name='Start listening')).to_be_disabled()
    page.get_by_label('Your transcript').fill('Manual fallback')
    expect(page.get_by_label('Your transcript')).to_have_value('Manual fallback')
    print('PASS: unsupported speech recognition fallback.')
    browser.close()
