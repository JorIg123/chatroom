import React from 'react';
import './SplashScreen.css';

const bubbles = Array.from({ length: 26 }).map((_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  size: `${96 + Math.random() * 128}px`,
  delay: `${Math.random() * 0.7}s`,
  duration: `${4 + Math.random() * 3}s`,
}));

const sparks = Array.from({ length: 14 }).map((_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  top: `${2 + Math.random() * 14}vh`,
  size: `${4 + Math.random() * 6}px`,
  time: `${1.8 + Math.random() * 1.2}s`,
}));

function SplashScreen({ hide = false, fadeMs = 500, zoom = false }) {
  return (
    <div className={`splash-root${zoom ? ' splash-zoom' : ''}${hide ? ' splash-hide' : ''}`} role="img" aria-label="Loading Chat Básico" style={{ '--fadeMs': `${fadeMs}ms` }}>
      {/* Floating chat elements */}
      <div className="field" aria-hidden>
        {bubbles.map(b => (
          <div
            key={b.id}
            className="bubble"
            style={{ left: b.left, bottom: '-10vh', '--sz': b.size, '--dur': b.duration, animationDelay: b.delay }}
          >
            {b.id % 3 === 0 ? (
              <div className="typing-mini" aria-hidden>
                <i />
                <i />
                <i />
              </div>
            ) : (
              <div className="msg-lines" aria-hidden />
            )}
          </div>
        ))}
        {/* Top band with extra moving chips */}
        <div className="top-band">
          <div className="lane l1">
            {['💬 Chat','🔔 Alerts','📎 Attach','📷 Media','🛡️ Secure','🌐 Global','😀 Emojis','🔄 Sync','📝 Notes','🎧 Voice'].map((t, idx) => (
              <div className="chip" key={`l1-${idx}`}>
                <i>{t.split(' ')[0]}</i>
                <span>{t.split(' ')[1]}</span>
              </div>
            ))}
          </div>
          <div className="lane l2">
            {['🚀 Fast','📁 Files','🧑‍💻 Devs','🤝 Teams','🛰️ Live','🔒 Private','🗂️ Folders','🧩 Addons','🧭 Navigate','🕒 History'].map((t, idx) => (
              <div className="chip" key={`l2-${idx}`}>
                <i>{t.split(' ')[0]}</i>
                <span>{t.split(' ')[1]}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Middle band */}
        <div className="mid-band">
          <div className="lane m1">
            {['Channels','Replies','Groups','Mentions','Threads','Reactions','Pins','Invites','Search','Share'].map((word, idx) => (
              <div className="chip" key={`m1-${idx}`}>
                <i>💠</i>
                <span>{word}</span>
              </div>
            ))}
          </div>
          <div className="lane m2">
            {['Typing','Streaming','Online','Status','Presence','Uploads','Downloads','Linking','Preview','Profile'].map((word, idx) => (
              <div className="chip" key={`m2-${idx}`}>
                <i>💬</i>
                <span>{word}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Top sparkles */}
        <div className="sparks">
          {sparks.map(s => (
            <span
              key={s.id}
              className="spark"
              style={{ left: s.left, top: s.top, '--s': s.size, '--t': s.time }}
            />
          ))}
        </div>
      </div>

      {/* Center content */}
      <div className="splash-content">
        {/* Concentric orbits with glyphs to hint chat */}
        <div className="orbit" style={{ '--r': '300px', '--spd': '14s' }} aria-hidden>
          <div className="glyph" style={{ '--r': '140px', '--ang': '20deg' }}>🗨️</div>
          <div className="glyph" style={{ '--r': '140px', '--ang': '140deg' }}>📨</div>
          <div className="glyph" style={{ '--r': '140px', '--ang': '260deg' }}>📡</div>
        </div>
        <div className="orbit" style={{ '--r': '420px', '--spd': '16s' }} aria-hidden>
          <div className="glyph" style={{ '--r': '220px', '--ang': '0deg' }}>💬</div>
          <div className="glyph" style={{ '--r': '220px', '--ang': '120deg' }}>✨</div>
          <div className="glyph" style={{ '--r': '220px', '--ang': '240deg' }}>🔔</div>
        </div>
        <div className="orbit" style={{ '--r': '560px', '--spd': '22s' }} aria-hidden>
          <div className="glyph" style={{ '--r': '320px', '--ang': '60deg' }}>📎</div>
          <div className="glyph" style={{ '--r': '320px', '--ang': '180deg' }}>📷</div>
          <div className="glyph" style={{ '--r': '320px', '--ang': '300deg' }}>📁</div>
        </div>

        <h1 className="splash-title">Chat Básico</h1>
        <p className="splash-sub">Connecting people</p>
        <div className="typing" aria-hidden>
          <span className="dot" />
          <span className="dot" />
          <span className="dot" />
        </div>
      </div>
    </div>
  );
}

export default SplashScreen;

