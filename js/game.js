/* ============================================================
   G0002 - COLOR VAULT | Neon Security Puzzle
   ============================================================ */

(function () {
  'use strict';

  const GAME_ID = 'G0002';
  const W = 960;
  const H = 580;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const audio = new window.GameHub.GameAudio();

  const hudLevel = document.getElementById('hudLevel');
  const hudAttempts = document.getElementById('hudAttempts');
  const hudTimer = document.getElementById('hudTimer');
  const hudHints = document.getElementById('hudHints');
  const hudScore = document.getElementById('hudScore');

  const menuOverlay = document.getElementById('menuOverlay');
  const instrOverlay = document.getElementById('instrOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const endOverlay = document.getElementById('endOverlay');
  const endTitle = document.getElementById('endTitle');
  const endMessage = document.getElementById('endMessage');
  const endScore = document.getElementById('endScore');
  const endBest = document.getElementById('endBest');
  const nextLevelBtn = document.getElementById('nextLevelBtn');

  window.GameHub.bindSoundButton(document.getElementById('soundBtn'), audio);

  const PALETTE = [
    { name: 'CYAN', hex: '#00f0ff' },
    { name: 'MAGENTA', hex: '#ec4899' },
    { name: 'AMBER', hex: '#f59e0b' },
    { name: 'EMERALD', hex: '#10b981' },
    { name: 'VIOLET', hex: '#a855f7' },
    { name: 'CRIMSON', hex: '#f43f5e' },
    { name: 'COBALT', hex: '#3b82f6' },
    { name: 'LIME', hex: '#84cc16' }
  ];

  // 10 progressively challenging levels
  const LEVELS = [
    { seqLen: 3, keyCount: 4, shifting: 0, shiftRate: 3.5, time: 45, attempts: 5 },
    { seqLen: 3, keyCount: 4, shifting: 1, shiftRate: 3.2, time: 45, attempts: 5 },
    { seqLen: 4, keyCount: 5, shifting: 1, shiftRate: 3.0, time: 50, attempts: 5 },
    { seqLen: 4, keyCount: 5, shifting: 2, shiftRate: 2.8, time: 50, attempts: 5 },
    { seqLen: 4, keyCount: 6, shifting: 2, shiftRate: 2.6, time: 55, attempts: 4 },
    { seqLen: 5, keyCount: 6, shifting: 2, shiftRate: 2.4, time: 60, attempts: 4 },
    { seqLen: 5, keyCount: 6, shifting: 3, shiftRate: 2.2, time: 60, attempts: 4 },
    { seqLen: 5, keyCount: 7, shifting: 3, shiftRate: 2.0, time: 65, attempts: 4 },
    { seqLen: 6, keyCount: 7, shifting: 4, shiftRate: 1.9, time: 70, attempts: 4 },
    { seqLen: 6, keyCount: 8, shifting: 4, shiftRate: 1.7, time: 75, attempts: 3 }
  ];

  const state = {
    mode: 'menu',
    levelIdx: 0,
    score: 0,
    hintsLeft: 3,
    timeLeft: 45,
    attemptsLeft: 5,
    targetSeq: [],
    selectedSeq: [],
    keys: [],
    particles: [],
    feedbackText: '',
    feedbackColor: '#00f0ff',
    feedbackTimer: 0,
    doorOpenAnim: 0,
    unlockTimeout: null,
    submitBtnRect: { x: 370, y: 495, w: 220, h: 48 }
  };

  function generateLevel(idx, keepScore = false) {
    if (state.unlockTimeout) {
      clearTimeout(state.unlockTimeout);
      state.unlockTimeout = null;
    }
    state.levelIdx = idx;
    if (!keepScore) {
      state.score = 0;
      state.hintsLeft = 3;
    }
    window.GameHub.GameStorage.recordPlayed(GAME_ID);
    window.GameHub.GameStorage.setProgress(GAME_ID, idx + 1, LEVELS.length);
    const cfg = LEVELS[idx];
    state.timeLeft = cfg.time;
    state.attemptsLeft = cfg.attempts;
    state.selectedSeq = [];
    state.doorOpenAnim = 0;
    state.feedbackTimer = 0;

    // Build keys
    const available = PALETTE.slice(0, cfg.keyCount);
    state.keys = [];
    const cols = Math.min(4, cfg.keyCount);
    const rows = Math.ceil(cfg.keyCount / cols);
    const spacingX = 135;
    const spacingY = 82;
    const startX = W / 2 - ((cols - 1) * spacingX) / 2;
    const startY = 335;

    for (let i = 0; i < cfg.keyCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const isShifting = i < cfg.shifting;
      const cycleColors = isShifting
        ? [available[i], available[(i + 1) % cfg.keyCount], available[(i + 2) % cfg.keyCount]]
        : [available[i]];

      state.keys.push({
        x: startX + col * spacingX,
        y: startY + row * spacingY - (rows === 1 ? 0 : 12),
        r: 30,
        shifting: isShifting,
        cycleColors,
        cycleIdx: 0,
        shiftTimer: cfg.shiftRate,
        shiftRate: cfg.shiftRate,
        pulse: 0
      });
    }

    // Build guaranteed solvable target sequence from available palette
    state.targetSeq = [];
    for (let i = 0; i < cfg.seqLen; i++) {
      const pick = available[Math.floor(Math.random() * available.length)];
      state.targetSeq.push(pick);
    }

    updateHUD();
  }

  function spawnParticles(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 160;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 1.0,
        color,
        r: 2.5 + Math.random() * 3
      });
    }
  }

  function showFeedback(text, color) {
    state.feedbackText = text;
    state.feedbackColor = color;
    state.feedbackTimer = 1.6;
  }

  function confirmCombination() {
    if (state.mode !== 'playing') return;
    if (state.selectedSeq.length < state.targetSeq.length) {
      showFeedback('SELECT FULL SEQUENCE FIRST', '#fbbf24');
      audio.alert();
      return;
    }

    const match = state.targetSeq.every((c, idx) => state.selectedSeq[idx] && state.selectedSeq[idx].name === c.name);
    if (match) {
      audio.victory();
      if (state.attemptsLeft === LEVELS[state.levelIdx].attempts) state.score += 50;
      state.doorOpenAnim = 1;
      state.score += 200 + Math.round(state.timeLeft * 4) + state.attemptsLeft * 25;
      window.GameHub.GameStorage.setHighScore(GAME_ID, state.score);
      spawnParticles(W / 2, 170, '#10b981', 36);
      showFeedback('VAULT UNLOCKED!', '#10b981');

      state.mode = 'victory';
      state.unlockTimeout = setTimeout(() => {
        state.unlockTimeout = null;
        if (state.mode !== 'victory') return;
        if (state.levelIdx >= LEVELS.length - 1) {
          endTitle.textContent = 'MASTER VAULT BREAKER';
          endMessage.textContent = 'All 10 neon security vaults cracked!';
          nextLevelBtn.style.display = 'none';
        } else {
          endTitle.textContent = `VAULT ${state.levelIdx + 1} UNLOCKED`;
          endMessage.textContent = 'Security tumblers aligned.';
          nextLevelBtn.style.display = 'inline-flex';
        }
        endScore.textContent = state.score;
        endBest.textContent = window.GameHub.GameStorage.getHighScore(GAME_ID);
        endOverlay.classList.remove('hidden');
      }, 450);
    } else {
      state.attemptsLeft -= 1;
      state.timeLeft = Math.max(0, state.timeLeft - 4);
      state.selectedSeq = [];
      audio.fail();
      spawnParticles(W / 2, 235, '#f43f5e', 18);
      showFeedback('INCORRECT SEQUENCE (-4s)', '#f43f5e');

      if (state.attemptsLeft <= 0) {
        triggerGameOver('Security lockdown! No attempts remaining.');
      }
    }
    updateHUD();
  }

  function useHint() {
    if (state.mode !== 'playing' || state.hintsLeft <= 0) return;
    const nextPos = state.selectedSeq.length;
    if (nextPos >= state.targetSeq.length) return;
    state.hintsLeft -= 1;
    const needed = state.targetSeq[nextPos];
    state.selectedSeq.push(needed);
    audio.success();
    showFeedback(`HINT: ADDED ${needed.name}`, needed.hex);
    updateHUD();
  }

  function triggerGameOver(reason) {
    state.mode = 'gameover';
    window.GameHub.GameStorage.setHighScore(GAME_ID, state.score);
    audio.fail();
    endTitle.textContent = 'VAULT LOCKDOWN';
    endMessage.textContent = reason;
    nextLevelBtn.style.display = 'none';
    endScore.textContent = state.score;
    endBest.textContent = window.GameHub.GameStorage.getHighScore(GAME_ID);
    endOverlay.classList.remove('hidden');
  }

  function updateHUD() {
    hudLevel.textContent = `${state.levelIdx + 1} / ${LEVELS.length}`;
    hudAttempts.textContent = state.attemptsLeft;
    hudTimer.textContent = window.GameHub.formatTime(state.timeLeft);
    hudHints.textContent = state.hintsLeft;
    hudScore.textContent = state.score;
  }

  function update(dt) {
    if (state.mode !== 'playing') return;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      triggerGameOver('Security countdown expired!');
      return;
    }

    if (state.feedbackTimer > 0) state.feedbackTimer -= dt;

    // Update shifting keys
    state.keys.forEach(k => {
      if (k.pulse > 0) k.pulse = Math.max(0, k.pulse - dt * 3);
      if (k.shifting) {
        k.shiftTimer -= dt;
        if (k.shiftTimer <= 0) {
          k.shiftTimer = k.shiftRate;
          k.cycleIdx = (k.cycleIdx + 1) % k.cycleColors.length;
        }
      }
    });

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    updateHUD();
  }

  function drawSlotRow(seq, y, label, isTarget) {
    const count = state.targetSeq.length;
    const slotW = 54;
    const gap = 14;
    const totalW = count * slotW + (count - 1) * gap;
    const startX = W / 2 - totalW / 2;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, W / 2, y - 16);

    for (let i = 0; i < count; i++) {
      const x = startX + i * (slotW + gap);
      const item = seq[i];
      ctx.save();
      ctx.fillStyle = item ? item.hex : 'rgba(15, 23, 48, 0.9)';
      ctx.strokeStyle = item ? '#ffffff' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      if (item && isTarget) {
        ctx.shadowColor = item.hex;
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      ctx.roundRect(x, y, slotW, 44, 10);
      ctx.fill();
      ctx.stroke();

      if (item) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#060913';
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(item.name.slice(0, 4), x + slotW / 2, y + 26);
      }
      ctx.restore();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Neon vault background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#120824');
    bg.addColorStop(1, '#050814');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Vault Door Frame
    ctx.save();
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(110, 24, W - 220, 250);
    ctx.fillStyle = 'rgba(18, 16, 40, 0.72)';
    ctx.fillRect(110, 24, W - 220, 250);

    // Vault tumbler lock progress bar
    const seqPct = state.targetSeq.length > 0 ? state.selectedSeq.length / state.targetSeq.length : 0;
    ctx.fillStyle = 'rgba(236, 72, 153, 0.18)';
    ctx.fillRect(110, 24, W - 220, 5);
    ctx.fillStyle = seqPct >= 1 ? '#10b981' : '#00f0ff';
    ctx.fillRect(110, 24, (W - 220) * seqPct, 5);
    ctx.restore();

    // Target and Selected Sequences
    drawSlotRow(state.targetSeq, 66, 'TARGET VAULT COMBINATION', true);
    drawSlotRow(state.selectedSeq, 178, 'YOUR SELECTED SEQUENCE', false);

    const remKeys = Math.max(0, state.targetSeq.length - state.selectedSeq.length);
    ctx.fillStyle = remKeys === 0 ? '#34d399' : '#94a3b8';
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(remKeys === 0 ? 'SEQUENCE FULL — PRESS ENTER OR SPACE' : `SELECT ${remKeys} MORE COLOR${remKeys > 1 ? 'S' : ''}`, W / 2, 240);

    // Feedback banner
    if (state.feedbackTimer > 0) {
      ctx.fillStyle = state.feedbackColor;
      ctx.font = 'bold 15px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.feedbackText, W / 2, 258);
    }

    // Color Keys
    state.keys.forEach(k => {
      const activeColor = k.cycleColors[k.cycleIdx];
      ctx.save();
      ctx.shadowColor = activeColor.hex;
      ctx.shadowBlur = 16 + k.pulse * 12;

      ctx.beginPath();
      ctx.arc(k.x, k.y, k.r + k.pulse * 4, 0, Math.PI * 2);
      ctx.fillStyle = activeColor.hex;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Shifting key indicator arc
      if (k.shifting) {
        const pct = k.shiftTimer / k.shiftRate;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(k.x, k.y, k.r + 7, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#060913';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeColor.name, k.x, k.y);
      ctx.restore();
    });

    // Submit / Unlock Door Button on Canvas
    const b = state.submitBtnRect;
    ctx.save();
    const ready = state.selectedSeq.length === state.targetSeq.length;
    ctx.fillStyle = ready ? '#10b981' : 'rgba(59, 130, 246, 0.35)';
    ctx.strokeStyle = ready ? '#6ee7b7' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UNLOCK DOOR (ENTER)', b.x + b.w / 2, b.y + b.h / 2);
    ctx.restore();

    // Particles
    state.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('click', e => {
    if (state.mode !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    const my = ((e.clientY - rect.top) / rect.height) * H;

    // Check submit button
    const b = state.submitBtnRect;
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      confirmCombination();
      return;
    }

    // Check color keys
    for (const k of state.keys) {
      if (Math.hypot(mx - k.x, my - k.y) <= k.r + 6) {
        if (state.selectedSeq.length < state.targetSeq.length) {
          const picked = k.cycleColors[k.cycleIdx];
          state.selectedSeq.push(picked);
          k.pulse = 1;
          audio.click();
          spawnParticles(k.x, k.y, picked.hex, 8);
        }
        break;
      }
    }
  });

  window.addEventListener('keydown', e => {
    if (state.mode !== 'playing' || e.repeat) return;
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      confirmCombination();
    } else if (e.code === 'Backspace') {
      e.preventDefault();
      if (state.selectedSeq.length > 0) {
        state.selectedSeq.pop();
        audio.click();
      }
    } else if (e.code.startsWith('Digit')) {
      const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
      const k = state.keys[idx];
      if (k && state.selectedSeq.length < state.targetSeq.length) {
        const picked = k.cycleColors[k.cycleIdx];
        state.selectedSeq.push(picked);
        k.pulse = 1;
        audio.click();
        spawnParticles(k.x, k.y, picked.hex, 8);
      }
    }
  });

  document.getElementById('hintBtn').addEventListener('click', useHint);
  document.getElementById('resetPuzzleBtn').addEventListener('click', () => {
    if (state.mode === 'playing') {
      state.selectedSeq = [];
      audio.click();
    }
  });

  document.getElementById('startBtn').addEventListener('click', () => {
    audio.click();
    menuOverlay.classList.add('hidden');
    window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  generateLevel(0, false);
    state.mode = 'playing';
  });

  document.getElementById('menuInstrBtn').addEventListener('click', () => {
    audio.click();
    instrOverlay.classList.remove('hidden');
  });

  document.getElementById('instructionsBtn').addEventListener('click', () => {
    audio.click();
    if (state.mode === 'playing') state.mode = 'paused';
    instrOverlay.classList.remove('hidden');
  });

  document.getElementById('closeInstrBtn').addEventListener('click', () => {
    audio.click();
    instrOverlay.classList.add('hidden');
    if (menuOverlay.classList.contains('hidden') && pauseOverlay.classList.contains('hidden') && endOverlay.classList.contains('hidden')) {
      state.mode = 'playing';
    }
  });

  document.getElementById('pauseBtn').addEventListener('click', () => {
    if (state.mode === 'playing') {
      audio.click();
      state.mode = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      audio.click();
      pauseOverlay.classList.add('hidden');
      state.mode = 'playing';
    }
  });

  document.getElementById('resumeBtn').addEventListener('click', () => {
    audio.click();
    pauseOverlay.classList.add('hidden');
    state.mode = 'playing';
  });

  document.getElementById('restartBtn').addEventListener('click', () => {
    audio.click();
    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    endOverlay.classList.add('hidden');
    generateLevel(state.levelIdx, false);
    state.mode = 'playing';
  });

  document.getElementById('pauseRestartBtn').addEventListener('click', () => {
    audio.click();
    pauseOverlay.classList.add('hidden');
    generateLevel(state.levelIdx, false);
    state.mode = 'playing';
  });

  document.getElementById('pauseMenuBtn').addEventListener('click', () => {
    audio.click();
    pauseOverlay.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    state.mode = 'menu';
  });

  nextLevelBtn.addEventListener('click', () => {
    audio.click();
    endOverlay.classList.add('hidden');
    generateLevel(state.levelIdx + 1, true);
    state.mode = 'playing';
  });

  document.getElementById('retryBtn').addEventListener('click', () => {
    audio.click();
    endOverlay.classList.add('hidden');
    window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  generateLevel(0, false);
    state.mode = 'playing';
  });

  const welcomeBestEl = document.getElementById('welcomeBestScore');
  if (welcomeBestEl) {
    welcomeBestEl.textContent = `Best: ${window.GameHub.GameStorage.getHighScore(GAME_ID)}`;
  }

  window.addEventListener('blur', () => {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      pauseOverlay.classList.remove('hidden');
    }
  });

  window.GameHub.initStandaloneShell({
    audio,
    onPlay: () => {
      audio.click();
      menuOverlay.classList.add('hidden');
      pauseOverlay.classList.add('hidden');
      endOverlay.classList.add('hidden');
      window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  generateLevel(0, false);
      state.mode = 'playing';
    },
    onReturnWelcome: () => {
      pauseOverlay.classList.add('hidden');
      endOverlay.classList.add('hidden');
      state.mode = 'menu';
    }
  });

  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (state.mode === 'playing' || state.mode === 'paused')) {
      document.getElementById('pauseBtn').click();
    }
  });

  generateLevel(0, false);
  requestAnimationFrame(loop);
})();
