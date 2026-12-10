import { useEffect, useRef, useState } from 'react';
import './App.css';

const petalRandom = (index, seed) => {
  const value = Math.sin((index + 1) * 127.1 + seed * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const rosePetals = Array.from({ length: 10 }, (_, index) => {
  const delay = Math.round(petalRandom(index, 1) * 220) / 100;
  return {
    left: `${index * 10}%`,
    animationDelay: `${delay}s`,
    animationDuration: index % 2 === 0 ? '5s' : '10s',
    '--petal-drift': `${Math.round((petalRandom(index, 3) * 2 - 1) * 100)}px`,
    '--petal-sway': `${Math.round((petalRandom(index, 4) * 2 - 1) * 80)}px`,
    '--petal-spin': `${Math.round((petalRandom(index, 5) * 2 - 1) * 1080)}deg`,
    '--petal-size': `${Math.round(28 + petalRandom(index, 6) * 22)}px`,
  };
});

const sparkParticles = Array.from({ length: 24 }, (_, index) => {
  const duration = 4 + petalRandom(index, 8) * 3.5;
  return {
    left: `${(petalRandom(index, 9) * 100).toFixed(2)}%`,
    animationDelay: `${-(petalRandom(index, 10) * duration).toFixed(2)}s`,
    animationDuration: `${duration.toFixed(2)}s`,
    '--particle-drift': `${Math.round((petalRandom(index, 11) * 2 - 1) * 70)}px`,
    '--particle-sway': `${Math.round((petalRandom(index, 12) * 2 - 1) * 45)}px`,
    '--particle-size': `${Math.round(3 + petalRandom(index, 13) * 4)}px`,
  };
});

const instrumentalMelodies = [
  [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392],
  [587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 440],
  [523.25, 698.46, 783.99, 1046.5, 783.99, 698.46, 523.25, 392],
];

function App() {
  const [gateOpen, setGateOpen] = useState(false);
  const [gateHidden, setGateHidden] = useState(false);
  const [gateUnrolled, setGateUnrolled] = useState(false);
  const [petalsReleased, setPetalsReleased] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicError, setMusicError] = useState('');
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const audioContextRef = useRef(null);
  const musicGainRef = useRef(null);
  const musicTimerRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setGateUnrolled(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const target = new Date('2026-12-13T08:01:00+05:30').getTime();
    const update = () => {
      const distance = Math.max(0, target - Date.now());
      setCountdown({
        days: Math.floor(distance / 86400000),
        hours: Math.floor((distance / 3600000) % 24),
        mins: Math.floor((distance / 60000) % 60),
        secs: Math.floor((distance / 1000) % 60),
      });
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('locked', !gateOpen);
  }, [gateOpen]);

  useEffect(() => () => {
    window.clearInterval(musicTimerRef.current);
    const context = audioContextRef.current;
    if (context && context.state !== 'closed') {
      context.close().catch((error) => console.error('Could not close the invitation music.', error));
    }
  }, []);

  const toggleMusic = async () => {
    setMusicError('');

    if (musicPlaying && audioContextRef.current && musicGainRef.current) {
      const context = audioContextRef.current;
      musicGainRef.current.gain.setTargetAtTime(0, context.currentTime, 0.08);
      setMusicPlaying(false);
      return;
    }

    const existingContext = audioContextRef.current;
    if (existingContext && musicGainRef.current) {
      try {
        await existingContext.resume();
      } catch (error) {
        console.error('Could not resume the invitation music.', error);
        setMusicError('Music could not be resumed. Please try again.');
        return;
      }
      musicGainRef.current.gain.setTargetAtTime(0.18, existingContext.currentTime, 0.08);
      setMusicPlaying(true);
      return;
    }

    let context;
    try {
      context = new window.AudioContext();
      await context.resume();
    } catch (error) {
      console.error('Could not start the invitation music.', error);
      if (context && context.state !== 'closed') {
        context.close().catch((closeError) => console.error('Could not close the invitation music.', closeError));
      }
      setMusicError('Music could not start in this browser.');
      return;
    }

    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(0, context.currentTime);
    masterGain.gain.setTargetAtTime(0.18, context.currentTime, 0.08);
    masterGain.connect(context.destination);
    audioContextRef.current = context;
    musicGainRef.current = masterGain;

    const melody = instrumentalMelodies[Math.floor(Math.random() * instrumentalMelodies.length)];
    const bassNotes = [130.81, 146.83, 164.81, 196];
    let step = 0;
    const playNote = (frequency, startTime, duration, volume, type) => {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, startTime);
      envelope.gain.setValueAtTime(0.0001, startTime);
      envelope.gain.exponentialRampToValueAtTime(volume, startTime + 0.04);
      envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(startTime);
      oscillator.stop(startTime + duration + 0.05);
    };
    const playNextStep = () => {
      const startTime = context.currentTime + 0.02;
      playNote(melody[step % melody.length], startTime, 0.48, 0.045, 'sine');
      if (step % 4 === 0) {
        playNote(bassNotes[(step / 4) % bassNotes.length], startTime, 1.8, 0.012, 'triangle');
      }
      step += 1;
    };

    playNextStep();
    musicTimerRef.current = window.setInterval(playNextStep, 560);
    setMusicPlaying(true);
  };

  const openInvitation = () => {
    setGateOpen(true);
    setPetalsReleased(true);
    document.body.classList.add('open');
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 300);
    window.setTimeout(() => setGateHidden(true), 2200);
  };

  const shareInvite = async () => {
    const data = { title: 'Navya & Prudhvi Wedding', text: 'We invite you to celebrate with us!', url: window.location.href };
    if (navigator.share) {
      await navigator.share(data);
    } else {
      await navigator.clipboard?.writeText(window.location.href);
      window.alert('Invitation link copied');
    }
  };

  const calendarUrl = (title, start, end) =>
    `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${start}/${end}&location=${encodeURIComponent('Sri Conventions, Rajavolu, Rajahmundry')}`;

  return (
    <div className="App">
      <section id="gate" className={`${gateUnrolled ? 'unrolled' : ''} ${gateOpen ? 'open' : ''} ${gateHidden ? 'gone' : ''}`} aria-label="Open the invitation">
        <div className="door door-l"><span className="ring" /></div>
        <div className="door door-r"><span className="ring" /></div>
        <div className="gate-deco">
          <div className="g-thoranam" />
          {[1, 2, 3, 4].map((n) => <div key={n} className={`g-garland gg-${n}`} />)}
          <img className="g-parrot gp-l" src="/assets/img/parrot-down.webp" alt="" />
          <img className="g-parrot gp-r" src="/assets/img/parrot-down.webp" alt="" />
        </div>
        <div className="scroll">
          <span className="rod" />
          <div className="scroll-body">
            <div className="scroll-clip">
              <div className="scroll-paper">
                <p className="gate-sri"><span className="te">శుభలేఖ</span>Wedding Invitation</p>
                <div className="gate-names">
                  <span className="gn">Bride name </span>
                  <span className="amp">&amp;</span>
                  <span className="gn">Groom name</span>
                </div>
                <p className="gate-date">Date</p>
                <button id="openBtn" type="button" onClick={openInvitation}>Tap to Enter</button>
              </div>
            </div>
          </div>
          <span className="rod" />
        </div>
        <p className="sound-hint">Best with sound on</p>
      </section>

      {petalsReleased && (
        <div className="petal-burst" aria-hidden="true">
          {rosePetals.map((petal, index) => (
            <span className="rose-petal" key={index} style={petal} />
          ))}
          {sparkParticles.map((particle, index) => (
            <span className="spark-particle" key={`spark-${index}`} style={particle} />
          ))}
        </div>
      )}

      <main className="paper">
        <div className="thoranam" />
        <section className="hero">
          <p className="sri">|| శ్రీరస్తు || శుభమస్తు || అవిఘ్నమస్తు ||</p>
          <figure className="art hero-art reveal">
            <img src="/assets/img/jeelakarra.webp" alt="Bride and groom at jeelakarra-bellam" />
          </figure>
          <p className="lead">With the blessings of our elders,<br />we joyfully invite you<br />to the wedding of</p>
          <h1 className="names"><span className="n1">Bride name</span><span className="amp">&amp;</span><span className="n2">Groom name</span></h1>
          <p className="creds"><span>bride father</span><span>Groom father name</span></p>
          <p className="names-te">Bride name ❖ Groom name</p>
          <div className="date-badge">
            <span className="db-side">Sunday</span>
            <span className="db-mid"><b>07</b><i>December 2026</i></span>
            <span className="db-side">8:01 AM</span>
          </div>
          <p className="hashtag">#NavaVasantham</p>
        </section>

        <div className="divider"><span /></div>

        <section className="count">
          <p className="kicker">Counting down to the Muhurtham</p>
          <div className="cd">
            <div><b>{String(countdown.days).padStart(2, '0')}</b><span>Days</span></div>
            <div><b>{String(countdown.hours).padStart(2, '0')}</b><span>Hours</span></div>
            <div><b>{String(countdown.mins).padStart(2, '0')}</b><span>Mins</span></div>
            <div><b>{String(countdown.secs).padStart(2, '0')}</b><span>Secs</span></div>
          </div>
        </section>

        <div className="divider"><span /></div>

        <section className="events">
          <h2 className="sec-title"><span className="te">శుభ కార్యక్రమాలు</span>Wedding Celebrations</h2>
          <article className="ev">
            <figure className="art"><img src="/assets/img/haldi2.webp" alt="Haldi ceremony" loading="lazy" /></figure>
            <div className="ev-copy">
              <h3>Haldi <span className="te">హల్దీ</span></h3>
              <p className="ev-when"><b>day  </b><span>Complete date</span><i>7:00 AM onwards</i></p>
              <p className="ev-where"><b>Convention name</b><span>Address</span></p>
              <div className="btns"><a className="btn chip" href={calendarUrl('Haldi Ceremony', '20261212T013000Z', '20261212T033000Z')}>Add to Calendar</a></div>
            </div>
          </article>
          <article className="ev alt">
            <figure className="art"><img src="/assets/img/pellikuthuru.webp" alt="Pellikuthuru ceremony" loading="lazy" /></figure>
            <div className="ev-copy">
              <h3>Pellikuthuru <span className="te">పెళ్లికూతురు</span></h3>
              <p className="ev-when"><b>day  </b><span>Complete date</span><i>5:00 PM onwards</i></p>
              <p className="ev-where"><b>Convention name</b><span>Address </span></p>
              <div className="btns"><a className="btn chip" href={calendarUrl('Pellikuthuru', '20261212T113000Z', '20261212T133000Z')}>Add to Calendar</a></div>
            </div>
          </article>
          <article className="ev main">
            <span className="flag">The Wedding</span>
            <figure className="art"><img src="/assets/img/mangalya.webp" alt="Mangalyadharanam" loading="lazy" /></figure>
            <div className="ev-copy">
              <h3>Muhurtham <span className="te">శుభ ముహూర్తం</span></h3>
              <p className="ev-when"><b>day</b><span>Complete date</span><i>8:01 AM</i><em>Lunch follows</em></p>
              <p className="ev-where"><b>convention name</b><span>Address </span></p>
              <div className="btns"><a className="btn solid" href={calendarUrl('Navya & Prudhvi Wedding', '20261213T023100Z', '20261213T053100Z')}>Add to Calendar</a></div>
            </div>
          </article>
          <article className="ev">
            <figure className="art"><img src="/assets/img/gowripooja.webp" alt="Vratham pooja" loading="lazy" /></figure>
            <div className="ev-copy">
              <h3>Vratham <span className="te">వ్రతం</span></h3>
              <p className="ev-when"><b>day</b><span>Complete date</span></p>
              <p className="ev-where"><b>convention name</b><span>Address </span></p>
            </div>
          </article>
          <article className="ev alt">
            <figure className="art"><img src="/assets/img/varamala.webp" alt="Reception" loading="lazy" /></figure>
            <div className="ev-copy">
              <h3>Reception <span className="te">రిసెప్షన్</span></h3>
              <p className="ev-when"><b>day</b><span>Complete date</span><i>11:00 AM onwards</i><em>Lunch follows</em></p>
              <p className="ev-where"><b>convention name</b><span>Address     </span></p>
              <div className="btns two"><a className="btn chip" href={calendarUrl('Wedding Reception', '20261216T053000Z', '20261216T093000Z')}>Add to Calendar</a><a className="btn chip" href="https://www.google.com/maps/search/?api=1&query=Royal%20Conventions%20Parvathipuram">Directions</a></div>
            </div>
          </article>
        </section>

        <div className="divider"><span /></div>

        <section className="venue">
          <h2 className="sec-title"><span className="te">కళ్యాణ వేదిక</span>Wedding Venue</h2>
          <div className="venue-card">
            <p className="v-name"> Convention name</p>
            <p className="v-addr">adress,<span>village – address</span><span>distict and state </span></p>
            <div className="btns center"><a className="btn solid" href="https://www.google.com/maps/search/?api=1&query=Sri%20Conventions%20Rajavolu%20Rajahmundry">Get Directions</a></div>
          </div>
        </section>

        <div className="divider"><span /></div>

        <section className="rituals">
          <h2 className="sec-title"><span className="te">పెళ్లి వేడుకలు</span>The Wedding Rituals</h2>
          <div className="strip">
            {[['samavartana.webp', 'సమావర్తనం', 'Samavartanam'], ['edurukolu.webp', 'ఎదురుకోలు', 'Edurukolu'], ['kanyadanam.webp', 'కన్యాదానం', 'Kanyadanam'], ['saptapadi.webp', 'సప్తపది', 'Saptapadi']].map(([file, te, en]) => (
              <figure className="rit" key={file}><img src={`/assets/img/${file}`} alt={en} loading="lazy" /><figcaption><span className="te">{te}</span>{en}</figcaption></figure>
            ))}
          </div>
          <div className="strip-nav"><p className="sn-hint">Swipe</p></div>
        </section>

        <div className="divider"><span /></div>

        <section className="families">
          <p className="fam-kicker">With love and blessings from</p>
          <div className="fam-list">
            <p className="fam-pair"><span>blessing one</span><span><i>&amp;</i> blessing two</span></p>
            <p className="fam-pair"><span>blessing three</span><span><i>&amp;</i> blessing four</span></p>
            <p className="fam-pair"><span>blessing five</span><span><i>&amp;</i> blessing six</span></p>
          </div>
          <p className="fam-kids-label">Little hearts waiting to celebrate</p>
          <p className="fam-kids">Ishaanvi &amp; Shanmukh Mayaank</p>
        </section>

        <div className="divider"><span /></div>

        <section className="closing">
          <figure className="art close-art"><img src="/assets/img/talambralu.webp" alt="The couple" loading="lazy" /></figure>
          <p className="bless"><span>సకుటుంబ సపరివార సమేతంగా విచ్చేసి,</span><span>వధూవరులను ఆశీర్వదించవలసిందిగా ప్రార్థన.</span></p>
          <p className="bless-en">Your presence and blessings will make our celebration complete.</p>
          <p className="sign"><span>bride name</span><span className="amp">&amp;</span><span>groom name</span></p>
          <p className="hashtag end">#NavaVasantham</p>
          <button className="btn share" type="button" onClick={shareInvite}>Share this invite</button>
        </section>
        <div className="foot-band" />
      </main>
      <button
        className={`music ${musicPlaying ? 'playing' : 'muted'}`}
        type="button"
        onClick={toggleMusic}
        hidden={!gateOpen}
        aria-label={musicPlaying ? 'Mute music' : 'Play music'}
        aria-pressed={musicPlaying}
      >
        <img
          className="music-symbol"
          src="/assets/img/music-symbol.jpg"
          alt=""
          draggable="false"
          style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            objectFit: 'cover',
            mixBlendMode: 'screen',
            animation: musicPlaying ? 'beat 1.6s ease-in-out infinite' : 'none',
          }}
        />
        <span className="m-off" />
      </button>
      {musicError && (
        <p
          role="status"
          style={{
            position: 'fixed',
            left: 14,
            bottom: 'calc(68px + env(safe-area-inset-bottom))',
            zIndex: 40,
            maxWidth: 'calc(100vw - 28px)',
            padding: '8px 12px',
            borderRadius: 8,
            background: 'var(--maroon)',
            color: '#f7e7c4',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
            font: '500 11px/1.4 var(--caps)',
          }}
        >
          {musicError}
        </p>
      )}
    </div>
  );
}

export default App;
