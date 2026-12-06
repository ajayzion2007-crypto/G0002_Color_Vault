/* ============================================================
   GAMEHUB - TEAM T113 | Shared Utilities (Audio, Storage, UI)
   ============================================================ */

(function (global) {
  'use strict';

  const STORAGE_PREFIX = 'gamehub_t113_';

  /* ---------- LocalStorage Persistence ---------- */
  const GameStorage = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + key);
        return raw !== null ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      } catch {
        // Ignore quota/storage restrictions
      }
    },
    getHighScore(gameId) {
      return Number(this.get(`highscore_${gameId}`, 0)) || 0;
    },
    setHighScore(gameId, score) {
      const prev = this.getHighScore(gameId);
      if (score > prev) {
        this.set(`highscore_${gameId}`, score);
        return true;
      }
      return false;
    },
    getProgress(gameId) {
      return this.get(`progress_${gameId}`, { current: 0, total: 0 });
    },
    setProgress(gameId, current, total) {
      const prev = this.getProgress(gameId);
      const bestCurrent = Math.max(prev.current || 0, current);
      this.set(`progress_${gameId}`, { current: bestCurrent, total });
    },
    recordPlayed(gameId) {
      const list = this.get('recent_games', []);
      const filtered = list.filter(id => id !== gameId);
      filtered.unshift(gameId);
      this.set('recent_games', filtered.slice(0, 4));
    },
    getRecentlyPlayed() {
      return this.get('recent_games', []);
    }
  };

  /* ---------- Procedural Web Audio Synthesizer ---------- */
  class GameAudio {
    constructor() {
      this.muted = Boolean(GameStorage.get('muted', false));
      this.ctx = null;
    }

    _ensureCtx() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    isMuted() {
      return this.muted;
    }

    toggleMute() {
      this.muted = !this.muted;
      GameStorage.set('muted', this.muted);
      return this.muted;
    }

    playTone(freq = 440, duration = 0.1, type = 'sine', volume = 0.12, slideTo = null) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    click() {
      this.playTone(620, 0.06, 'triangle', 0.08, 420);
    }

    dash() {
      this.playTone(280, 0.16, 'sawtooth', 0.09, 680);
    }

    success() {
      this.playTone(523.25, 0.1, 'sine', 0.12);
      setTimeout(() => this.playTone(659.25, 0.12, 'sine', 0.12), 70);
      setTimeout(() => this.playTone(783.99, 0.18, 'sine', 0.14), 140);
    }

    fail() {
      this.playTone(300, 0.18, 'sawtooth', 0.12, 110);
      setTimeout(() => this.playTone(180, 0.25, 'sawtooth', 0.12, 80), 120);
    }

    alert() {
      this.playTone(880, 0.09, 'square', 0.08, 660);
    }

    tick() {
      this.playTone(950, 0.03, 'sine', 0.04);
    }

    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.14), idx * 110);
      });
    }
  }

  /* ---------- Common Sound Button Binder ---------- */
  function bindSoundButton(btn, audio) {
    if (!btn || !audio) return;
    const syncText = () => {
      btn.textContent = audio.isMuted() ? 'Sound: OFF' : 'Sound: ON';
    };
    syncText();
    btn.addEventListener('click', () => {
      audio.toggleMute();
      syncText();
      if (!audio.isMuted()) audio.click();
    });
  }

  /* ---------- Canvas DPR Resize Helper ---------- */
  function fitCanvasToContainer(canvas, logicalWidth, logicalHeight) {
    if (!canvas) return;
    canvas.width = logicalWidth;
    canvas.height = logicalHeight;
  }

  /* ---------- Math & Safe Canvas Helpers ---------- */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function safeCanvasContext(canvas) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    return canvas.getContext('2d');
  }

  function debounce(fn, wait = 150) {
    let t = null;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function safeStorageAvailable() {
    try {
      const k = '__gh_test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Time Formatter ---------- */
  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  /* ---------- Standalone Welcome <-> Gameplay Shell Helper ---------- */
  function initStandaloneShell(options) {
    const welcomePage = document.getElementById('welcomePage');
    const gameShell = document.getElementById('gameShell');
    const playBtn = document.getElementById('welcomePlayBtn');
    const welcomeInstrBtn = document.getElementById('welcomeInstrBtn');
    const welcomeInstrModal = document.getElementById('welcomeInstrModal');
    const closeWelcomeInstrBtn = document.getElementById('closeWelcomeInstrBtn');
    const backToWelcomeBtns = document.querySelectorAll('.back-to-welcome-btn');
    const welcomeSoundBtn = document.getElementById('welcomeSoundBtn');
    const gameSoundBtn = document.getElementById('soundBtn');

    if (welcomeSoundBtn && options && options.audio) {
      bindSoundButton(welcomeSoundBtn, options.audio);
      welcomeSoundBtn.addEventListener('click', () => {
        if (gameSoundBtn) {
          gameSoundBtn.textContent = options.audio.isMuted() ? 'Sound: OFF' : 'Sound: ON';
        }
      });
    }

    if (gameSoundBtn && welcomeSoundBtn && options && options.audio) {
      gameSoundBtn.addEventListener('click', () => {
        welcomeSoundBtn.textContent = options.audio.isMuted() ? 'Sound: OFF' : 'Sound: ON';
      });
    }

    if (playBtn && welcomePage && gameShell) {
      playBtn.addEventListener('click', () => {
        welcomePage.classList.add('hidden');
        gameShell.classList.remove('hidden');
        if (options && typeof options.onPlay === 'function') {
          options.onPlay();
        }
      });
    }

    if (welcomeInstrBtn && welcomeInstrModal) {
      welcomeInstrBtn.addEventListener('click', () => {
        if (options && options.audio) options.audio.click();
        welcomeInstrModal.classList.remove('hidden');
      });
    }

    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && welcomeInstrModal && !welcomeInstrModal.classList.contains('hidden')) {
        welcomeInstrModal.classList.add('hidden');
      }
    });

    if (closeWelcomeInstrBtn && welcomeInstrModal) {
      closeWelcomeInstrBtn.addEventListener('click', () => {
        if (options && options.audio) options.audio.click();
        welcomeInstrModal.classList.add('hidden');
      });
    }

    backToWelcomeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (options && options.audio) options.audio.click();
        if (gameShell) gameShell.classList.add('hidden');
        if (welcomePage) welcomePage.classList.remove('hidden');
        if (options && typeof options.onReturnWelcome === 'function') {
          options.onReturnWelcome();
        }
      });
    });
  }

  global.GameHub = {
    GameStorage,
    GameAudio,
    bindSoundButton,
    fitCanvasToContainer,
    clamp,
    lerp,
    distance,
    safeCanvasContext,
    debounce,
    safeStorageAvailable,
    formatTime,
    initStandaloneShell
  };
})(window);
