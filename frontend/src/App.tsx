import { useEffect, useState } from 'react';
import { Settings, MessageCircle, RotateCw, X, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import { Countdown } from './components/Countdown';
import { CelebrationScreen } from './components/CelebrationScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { AdminDashboard } from './components/AdminDashboard';
import { useVisitorIdentity } from './hooks/useVisitorIdentity';
import { useServerTime } from './hooks/useServerTime';
import { useCountdown } from './hooks/useCountdown';
import { api } from './api';
import type { MidnightEvent, Quote } from './types';
import './App.css';

const fallbackEvent: MidnightEvent = {
  title: 'New Year 2027',
  slug: 'new-year-2027',
  target: '2027-01-01T00:00:00+03:00',
  timezone: 'Africa/Nairobi',
  theme: 'cinematic',
  celebration: { fireworks: true, sound: true },
};

function CountdownExperience() {
  const visitorId = useVisitorIdentity();
  const { offset, connected } = useServerTime();
  const [event, setEvent] = useState<MidnightEvent>(fallbackEvent);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hour24, setHour24] = useState(() => localStorage.getItem('midnight.clock') !== '12');
  const [sound, setSound] = useState(() => localStorage.getItem('midnight.sound') === 'on');
  const [fireworks, setFireworks] = useState(() => localStorage.getItem('midnight.fireworks') !== 'off');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [demoPromptOpen, setDemoPromptOpen] = useState(() => !sessionStorage.getItem('midnight.demo.prompted'));
  const [demoActive, setDemoActive] = useState(false);
  const [demoComplete, setDemoComplete] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [demoStarting, setDemoStarting] = useState(false);
  const [demoSeconds, setDemoSeconds] = useState(5);
  const [orientationNoteDismissed, setOrientationNoteDismissed] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(
    () => window.matchMedia('(orientation: portrait) and (max-width: 720px)').matches
  );
  const countdown = useCountdown(new Date(event.target), offset);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(orientation: portrait) and (max-width: 720px)');
    const updateOrientation = () => setIsPortraitMobile(mediaQuery.matches);
    updateOrientation();
    mediaQuery.addEventListener('change', updateOrientation);
    return () => mediaQuery.removeEventListener('change', updateOrientation);
  }, []);

  useEffect(() => {
    if (!demoActive) return;
    setDemoSeconds(5);
    setDemoComplete(false);
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, 5 - Math.floor((Date.now() - startedAt) / 1000));
      setDemoSeconds(remaining);
      if (remaining === 0) {
        window.clearInterval(timer);
        setDemoActive(false);
        setDemoComplete(true);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [demoActive]);

  useEffect(() => {
    if (!demoStarting) return;
    const timer = window.setTimeout(() => {
      setDemoStarting(false);
      setDemoActive(true);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [demoStarting]);

  useEffect(() => {
    api.events().then((response) => {
      const current = response.events.find((item) => item.slug === 'new-year-2027') || response.events[0];
      if (current) setEvent(current);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!countdown.complete && !demoComplete) return;
    let cancelled = false;
    api.claim(event.slug, visitorId).then((response) => {
      if (!cancelled) setQuote(response.quote);
    }).catch(() => {
      if (!cancelled) setQuote({
        id: 'fallback',
        text: 'May this new season meet you with courage, hope, and the confidence to begin again.',
      });
    });
    return () => { cancelled = true; };
  }, [countdown.complete, demoComplete, event.slug, visitorId]);

  useEffect(() => localStorage.setItem('midnight.clock', hour24 ? '24' : '12'), [hour24]);
  useEffect(() => localStorage.setItem('midnight.sound', sound ? 'on' : 'off'), [sound]);
  useEffect(() => localStorage.setItem('midnight.fireworks', fireworks ? 'on' : 'off'), [fireworks]);

  if (countdown.complete || demoComplete) {
    const titleYear = event.title.match(/\b20\d{2}\b/)?.[0];
    const eventYear = titleYear ? Number(titleYear) : 2027;
    return (
      <CelebrationScreen
        year={eventYear}
        quote={quote}
        fireworks={fireworks}
        onExitDemo={demoMode ? () => {
          setDemoMode(false);
          setDemoActive(false);
          setDemoComplete(false);
        } : undefined}
      />
    );
  }

  const startDemo = () => {
    sessionStorage.setItem('midnight.demo.prompted', 'true');
    setDemoPromptOpen(false);
    setDemoMode(true);
    setDemoComplete(false);
    setDemoActive(false);
    setDemoStarting(true);
  };

  const closeDemoPrompt = () => {
    sessionStorage.setItem('midnight.demo.prompted', 'true');
    setDemoPromptOpen(false);
  };

  const launchDemo = () => {
    sessionStorage.setItem('midnight.demo.prompted', 'true');
    setDemoPromptOpen(false);
    setDemoComplete(false);
    setDemoMode(true);
    setDemoActive(false);
    setDemoStarting(true);
  };

  const exitDemo = () => {
    setDemoMode(false);
    setDemoStarting(false);
    setDemoActive(false);
    setDemoComplete(false);
  };

  if (demoPromptOpen) {
    return (
      <main className="countdown-experience">
        <div className="stars" />
        <div className="demo-backdrop" role="presentation">
          <section className="demo-modal" role="dialog" aria-modal="true" aria-labelledby="demo-title">
            <p className="eyebrow">MIDNIGHT PREVIEW</p>
            <h2 id="demo-title">Experience midnight before midnight?</h2>
            <p>Watch a 5-second preview of the countdown and celebration.</p>
            <div className="demo-actions">
              <button className="demo-secondary" type="button" onClick={closeDemoPrompt}>Maybe later</button>
              <button className="demo-primary" type="button" onClick={startDemo}>Watch 5-second demo</button>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (demoStarting) {
    return (
      <main className="demo-opening" role="status" aria-live="polite">
        <motion.div
          className="demo-opening-line"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.7 }}
        />
        <motion.p
          initial={{ letterSpacing: '0.8em', opacity: 0, filter: 'blur(8px)' }}
          animate={{ letterSpacing: '0.42em', opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1, ease: 'easeOut' }}
        >
          STARTING DEMO
        </motion.p>
        <motion.div
          className="demo-opening-line"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
        />
      </main>
    );
  }

  const progress = Math.max(0, Math.min(100, 100 - (countdown.remaining / (365 * 24 * 60 * 60 * 1000)) * 100));

  return (
    <main className="countdown-experience">
      <div className="stars" />
      <header className="topbar">
        <motion.div className="brand" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <span>M</span><b>MIDNIGHT</b>
        </motion.div>
        <div className="topbar-actions">
          {demoActive ? (
            <button className="demo-button exit" onClick={exitDemo} aria-label="Exit midnight demo">
              <X size={15} /><span>Exit demo</span>
            </button>
          ) : (
            <button className="demo-button" onClick={launchDemo} aria-label="Start 5-second midnight demo">
              <Play size={15} fill="currentColor" /><span>Demo</span>
            </button>
          )}
          <button className="settings-button" onClick={() => setSettingsOpen(true)} aria-label="Open settings"><Settings size={18} /><span>Settings</span></button>
        </div>
      </header>
      <section className="countdown-stage">
        <motion.p className="event-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>THE MOMENT WE'VE BEEN WAITING FOR</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>{event.title}</motion.h1>
        <Countdown values={demoActive ? { days: 0, hours: 0, minutes: 0, seconds: demoSeconds } : countdown} hour24={hour24} />
        <div className="progress-wrap">
          <div className="progress-track"><motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} /></div>
          <p>{event.title.toUpperCase()} &nbsp; <span>•</span> &nbsp; {event.timezone}</p>
        </div>
      </section>
      {!connected && <div className="connection-warning">Using your local clock while reconnecting</div>}
      <a className="contact-button" href="https://wa.me/254797740617" target="_blank" rel="noreferrer">
        <MessageCircle size={17} /> Contact us
      </a>
      {isPortraitMobile && !orientationNoteDismissed && (
        <aside className="orientation-note" role="note" aria-live="polite">
          <RotateCw size={22} />
          <div>
            <b>Enable auto-rotate</b>
            <span>Turn your phone sideways for the best MIDNIGHT experience.</span>
          </div>
          <button type="button" onClick={() => setOrientationNoteDismissed(true)} aria-label="Dismiss orientation note">
            <X size={18} />
          </button>
        </aside>
      )}
      <footer className="signature">Made by <b>Evans</b></footer>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} timezone={event.timezone}
        hour24={hour24} setHour24={setHour24} sound={sound} setSound={setSound} fireworks={fireworks} setFireworks={setFireworks} />
    </main>
  );
}

export default function App() {
  return window.location.pathname === '/admin' ? <AdminDashboard /> : <CountdownExperience />;
}
