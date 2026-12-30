import { getLetterCategory, LETTER_POINTS } from './words.js?v=58';

const PALETTES = {
  vowel: { top: '#ffea00', bot: '#ff9100', border: '#ffff8d', text: '#111827', glow: '#ffea00' },
  consonant: { top: '#00f5ff', bot: '#0077ff', border: '#b3ffff', text: '#04101f', glow: '#00f5ff' },
  rare: { top: '#ff2aff', bot: '#9d00ff', border: '#ffb3ff', text: '#ffffff', glow: '#ff2aff' }
};

const MAX_PARTICLES = 90;
const POWER_PULSE_PERIOD = 10000;
const POWER_PULSE_WINDOW = 450;

export class Renderer {
  constructor(canvas, size = 6) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.size = size;
    this.dpr = 1;
    this.bgCanvas = document.createElement('canvas');
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.lasers = [];
    this.celebrations = [];
    this.shake = 0;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(160, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, w >= 480 ? 1.5 : 1.75);

    if (w === this.width && h === this.height && dpr === this.dpr) return;

    this.dpr = dpr;
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cellSize = this.width / this.size;
    this.rebuildBackgroundCache();
  }

  rebuildBackgroundCache() {
    const cs = this.cellSize;
    this.bgCanvas.width = this.canvas.width;
    this.bgCanvas.height = this.canvas.height;
    const bctx = this.bgCanvas.getContext('2d');
    bctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    bctx.fillStyle = '#090e1f';
    bctx.fillRect(0, 0, this.width, this.height);

    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const pad = 2.5;
        this.drawRoundedRect(bctx, c * cs + pad, r * cs + pad, cs - pad * 2, cs - pad * 2, 10);
        bctx.fillStyle = (r + c) % 2 === 0
          ? 'rgba(255, 255, 255, 0.025)'
          : 'rgba(255, 255, 255, 0.048)';
        bctx.fill();
      }
    }
  }

  triggerShake(intensity = 7) {
    this.shake = Math.max(this.shake, intensity);
  }

  pushParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  spawnParticles(gridR, gridC, letter, count = 10) {
    const cat = getLetterCategory(letter);
    const pal = PALETTES[cat] || PALETTES.consonant;
    const cx = (gridC + 0.5) * this.cellSize;
    const cy = (gridR + 0.5) * this.cellSize;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 5.0;
      this.pushParticle({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed * 0.88,
        vy: Math.sin(angle) * speed * 0.88 - 1.0,
        size: 4.5 + Math.random() * 6.0,
        color: i % 2 === 0 ? pal.top : pal.border,
        alpha: 1,
        decay: 0.015 + Math.random() * 0.014,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.18
      });
    }
  }

  spawnIceParticles(gridR, gridC, count = 10) {
    const cx = (gridC + 0.5) * this.cellSize;
    const cy = (gridR + 0.5) * this.cellSize;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.6;
      this.pushParticle({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed * 0.88,
        vy: Math.sin(angle) * speed * 0.88 - 1.1,
        size: 5 + Math.random() * 6.0,
        color: i % 2 === 0 ? '#a5f3fc' : '#ffffff',
        alpha: 1,
        decay: 0.015 + Math.random() * 0.014,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.22
      });
    }
  }

  spawnStoneParticles(gridR, gridC, count = 10) {
    const cx = (gridC + 0.5) * this.cellSize;
    const cy = (gridR + 0.5) * this.cellSize;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.2;
      this.pushParticle({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed * 0.88,
        vy: Math.sin(angle) * speed * 0.88 - 1.0,
        size: 5.5 + Math.random() * 6.0,
        color: i % 2 === 0 ? '#94a3b8' : '#475569',
        alpha: 1,
        decay: 0.016 + Math.random() * 0.014,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.2
      });
    }
  }

  spawnShockwave(gridR, gridC, color = '#ff2a55') {
    this.shockwaves.push({
      x: (gridC + 0.5) * this.cellSize,
      y: (gridR + 0.5) * this.cellSize,
      radius: this.cellSize * 0.3,
      maxRadius: this.cellSize * 2.9,
      color,
      alpha: 1
    });
  }

  spawnLaser(gridR, gridC, horizontal = true, vertical = false, color = '#00f5ff') {
    this.lasers.push({
      r: gridR,
      c: gridC,
      horizontal,
      vertical,
      color,
      alpha: 1
    });
  }

  spawnRecordCelebration(path) {
    const cs = this.cellSize || 64;
    let sumR = 0;
    let sumC = 0;
    for (const [r, c] of path) {
      sumR += r;
      sumC += c;
      const px = (c + 0.5) * cs;
      const py = (r + 0.5) * cs;
      for (let i = 0; i < 4; i++) {
        const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.6;
        const speed = 2.0 + Math.random() * 3.8;
        this.pushParticle({
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          size: 5 + Math.random() * 4.5,
          color: i % 2 === 0 ? '#ffea00' : (i === 1 ? '#ffffff' : '#ff2aff'),
          alpha: 1,
          decay: 0.022 + Math.random() * 0.012,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.25,
          star: true
        });
      }
    }
    const len = Math.max(1, path.length);
    const cx = (sumC / len + 0.5) * cs;
    const cy = (sumR / len + 0.5) * cs;
    this.celebrations.push({
      x: cx,
      y: cy,
      radius: cs * 0.35,
      maxRadius: Math.max(this.width, this.height) * 0.68,
      rot: 0,
      life: 1
    });
  }

  spawnPopup(text, gridR, gridC, color = '#ffea00', scale = 1) {
    const cs = this.cellSize || 64;
    const x = Math.min(Math.max((gridC + 0.5) * cs, 48), Math.max(48, this.width - 48));
    let y = Math.min(Math.max((gridR + 0.35) * cs, 28), Math.max(28, this.height - 24));

    // Éviter le chevauchement vertical avec les popups actifs à proximité
    for (let pass = 0; pass < 6; pass++) {
      let collided = false;
      for (const p of this.popups) {
        if (Math.abs(p.x - x) < 135 && Math.abs(p.y - y) < 30) {
          const upY = y - 32;
          y = upY >= 24 ? upY : Math.min(this.height - 20, y + 32);
          collided = true;
          break;
        }
      }
      if (!collided) break;
    }

    this.popups.push({
      text,
      x,
      y,
      vy: -0.78,
      alpha: 1,
      color,
      scale,
      life: 1
    });
  }

  hasActiveAnimations(grid) {
    if (
      this.shake > 0 ||
      this.particles.length > 0 ||
      this.popups.length > 0 ||
      this.shockwaves.length > 0 ||
      this.lasers.length > 0 ||
      this.celebrations.length > 0
    ) {
      return true;
    }
    if (!grid) return false;
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = grid[r]?.[c];
        if (!cell) continue;
        if (cell.y !== r || cell.vy !== 0 || (cell.scale !== undefined && cell.scale < 1)) {
          return true;
        }
      }
    }
    return false;
  }

  getPowerPulse(now) {
    const phase = now % POWER_PULSE_PERIOD;
    return phase < POWER_PULSE_WINDOW
      ? Math.sin((phase / POWER_PULSE_WINDOW) * Math.PI)
      : 0;
  }

  isInPowerPulseWindow(now) {
    return (now % POWER_PULSE_PERIOD) < POWER_PULSE_WINDOW;
  }

  hasIdlePulseTiles(grid) {
    if (!grid) return false;
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = grid[r]?.[c];
        if (cell && (cell.power || cell.flame || cell.extraMove || cell.extraHint || cell.extraShuffle)) return true;
      }
    }
    return false;
  }

  updateEffects(dtScale = 1) {
    if (this.shake > 0.2) this.shake *= Math.pow(0.84, dtScale);
    else this.shake = 0;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dtScale;
      p.y += p.vy * dtScale;
      p.vy += 0.11 * dtScale;
      p.rot += p.vrot * dtScale;
      p.alpha -= p.decay * dtScale;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * Math.min(0.55, 0.22 * dtScale);
      s.alpha -= 0.048 * dtScale;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].alpha -= 0.055 * dtScale;
      if (this.lasers[i].alpha <= 0) this.lasers.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy * dtScale;
      pop.life -= 0.015 * dtScale;
      pop.alpha = Math.min(1, pop.life * 2.4);
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    for (let i = this.celebrations.length - 1; i >= 0; i--) {
      const cel = this.celebrations[i];
      cel.radius += (cel.maxRadius - cel.radius) * Math.min(0.45, 0.16 * dtScale);
      cel.rot += 0.045 * dtScale;
      cel.life -= 0.024 * dtScale;
      if (cel.life <= 0) this.celebrations.splice(i, 1);
    }
  }

  // Met à jour la gravité physique indépendante du framerate (fluide à 30 ou 60 FPS)
  updateGridPhysics(grid, dtScale = 1) {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = grid[r][c];
        if (!cell) continue;

        if (cell.y === undefined) cell.y = r;
        if (cell.vy === undefined) cell.vy = 0;
        if (cell.scale === undefined) cell.scale = 1;

        if (cell.y < r || cell.vy !== 0) {
          cell.vy += 0.052 * dtScale;
          cell.y += cell.vy * dtScale;
          if (cell.y >= r) {
            if (Math.abs(cell.vy) > 0.12) {
              cell.y = r;
              cell.vy = -cell.vy * 0.25;
            } else {
              cell.y = r;
              cell.vy = 0;
            }
          }
        }

        if (cell.scale < 1) {
          cell.scale = Math.min(1, cell.scale + 0.11 * dtScale);
        }
      }
    }
  }

  drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  drawTile(ctx, x, y, size, cell, opts = {}, now = 0) {
    const {
      selected = false,
      wordValid = false,
      clearingProgress = 0,
      fever = false,
      hinted = false
    } = opts;

    const pad = Math.max(2.5, size * 0.075);
    const rw = size - pad * 2;
    const rh = size - pad * 2;
    const radius = Math.max(8, rw * 0.24);
    const cx = x + size / 2;
    const cy = y + size / 2;

    ctx.save();

    const pPulse = (cell.power || cell.flame || cell.extraMove) ? this.getPowerPulse(now) : 0;

    let totalScale = cell.scale ?? 1;
    if (clearingProgress > 0) {
      totalScale *= 1 + Math.sin(clearingProgress * Math.PI) * 0.22;
      ctx.globalAlpha = Math.max(0.15, 1 - clearingProgress * 0.7);
    } else if (selected) {
      totalScale *= 1.07;
    }

    if (totalScale !== 1) {
      ctx.translate(cx, cy);
      ctx.scale(totalScale, totalScale);
      ctx.translate(-cx, -cy);
    }

    const rx = x + pad;
    const ry = y + pad;

    // Tuile Pierre 🪨
    if (cell.stone) {
      const stoneGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
      stoneGrad.addColorStop(0, '#475569');
      stoneGrad.addColorStop(1, '#1e293b');
      this.drawRoundedRect(ctx, rx, ry, rw, rh, radius);
      ctx.fillStyle = stoneGrad;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.2, ry + rh * 0.25);
      ctx.lineTo(rx + rw * 0.45, ry + rh * 0.48);
      ctx.lineTo(rx + rw * 0.35, ry + rh * 0.75);
      ctx.moveTo(rx + rw * 0.78, ry + rh * 0.2);
      ctx.lineTo(rx + rw * 0.6, ry + rh * 0.45);
      ctx.stroke();

      ctx.font = `${Math.floor(rh * 0.52)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🪨', cx, cy + 1);
      ctx.restore();
      return;
    }

    const iceLevel = cell.ice || 0;
    const hasTimer = (cell.timer || 0) > 0;
    const cat = getLetterCategory(cell.letter);
    const pal = (fever && cat === 'vowel')
      ? { top: '#fde047', bot: '#f59e0b', border: '#ffffff', text: '#111827', glow: '#fde047' }
      : (PALETTES[cat] || PALETTES.consonant);

    // Halo néon rapide sans shadowBlur (zéro flou gaussien coûteux sur vieilles tablettes)
    const haloColor = clearingProgress > 0
      ? 'rgba(255, 255, 255, 0.55)'
      : selected
        ? (wordValid ? 'rgba(0, 255, 136, 0.45)' : 'rgba(0, 245, 255, 0.4)')
        : hinted
          ? 'rgba(255, 234, 0, 0.48)'
          : hasTimer
            ? 'rgba(255, 42, 85, 0.42)'
            : cell.power
              ? (cell.power === 'bomb' ? 'rgba(255, 42, 85, 0.38)' : cell.power === 'lightning' ? 'rgba(0, 245, 255, 0.38)' : 'rgba(255, 42, 255, 0.38)')
              : null;

    if (haloColor) {
      this.drawRoundedRect(ctx, rx - 2.5, ry - 2.5, rw + 5, rh + 5, radius + 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = haloColor;
      ctx.stroke();
    }

    const grad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
    if (iceLevel >= 2) {
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.5, '#7dd3fc');
      grad.addColorStop(1, '#38bdf8');
    } else if (iceLevel === 1) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#e0f2fe');
      grad.addColorStop(1, '#cbd5e1');
    } else {
      grad.addColorStop(0, pal.top);
      grad.addColorStop(1, pal.bot);
    }

    this.drawRoundedRect(ctx, rx, ry, rw, rh, radius);
    ctx.fillStyle = grad;
    ctx.fill();

    // Reflet glossy supérieur
    this.drawRoundedRect(ctx, rx + 2, ry + 2, rw - 4, rh * 0.36, Math.max(4, radius - 2));
    ctx.fillStyle = iceLevel > 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.32)';
    ctx.fill();

    // Bordure néon (ou cadre verrou 🔒)
    this.drawRoundedRect(ctx, rx, ry, rw, rh, radius);
    ctx.lineWidth = selected ? 3 : (hinted ? 2.8 : (hasTimer ? 3 : (cell.locked ? 3 : (iceLevel >= 2 ? 3.8 : iceLevel === 1 ? 3.2 : 1.6))));
    ctx.strokeStyle = clearingProgress > 0
      ? '#ffffff'
      : selected
        ? (wordValid ? '#00ff88' : '#ffffff')
        : hinted
          ? '#ffea00'
          : hasTimer
            ? '#ff2a55'
            : cell.locked
              ? '#f59e0b'
              : iceLevel > 0
                ? '#ffffff'
                : (cell.power === 'bomb'
                  ? '#ff2a55'
                  : cell.power === 'lightning'
                    ? '#ffea00'
                    : (cell.power === 'prism' || cell.power === 'supernova')
                      ? '#ff2aff'
                      : pal.border);
    if (cell.locked && !selected && !clearingProgress) {
      ctx.save();
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.stroke();
    }

    // Facettes cristallines si la tuile est gelée
    if (iceLevel > 0) {
      this.drawRoundedRect(ctx, rx + 3, ry + 3, rw - 6, rh - 6, Math.max(4, radius - 3));
      ctx.lineWidth = iceLevel >= 2 ? 2.2 : 1.6;
      ctx.strokeStyle = iceLevel >= 2 ? '#0284c7' : '#38bdf8';
      ctx.stroke();

      ctx.save();
      this.drawRoundedRect(ctx, rx, ry, rw, rh, radius);
      ctx.clip();
      ctx.fillStyle = iceLevel >= 2 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.moveTo(rx, ry + rh);
      ctx.lineTo(rx + rw * 0.62, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.lineTo(rx + rw * 0.38, ry + rh);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = iceLevel >= 2 ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.14, ry + rh * 0.86);
      ctx.lineTo(rx + rw * 0.86, ry + rh * 0.14);
      if (iceLevel >= 2) {
        ctx.moveTo(rx + rw * 0.14, ry + rh * 0.14);
        ctx.lineTo(rx + rw * 0.86, ry + rh * 0.86);
      } else {
        ctx.moveTo(rx + rw * 0.08, ry + rh * 0.48);
        ctx.lineTo(rx + rw * 0.48, ry + rh * 0.08);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Lettre principale (ajustée si des badges occupent le haut ou le bas)
    const hasTopBadge = Boolean(cell.power || cell.mult > 1 || hasTimer || cell.flame || cell.extraMove || cell.extraHint || cell.extraShuffle);
    let letterScale = 0.58;
    let letterY = cy + 1;
    if (hasTopBadge && iceLevel > 0) {
      letterScale = 0.49;
      letterY = cy + 1;
    } else if (hasTopBadge) {
      letterScale = 0.52;
      letterY = cy + rh * 0.06;
    } else if (iceLevel > 0) {
      letterScale = 0.54;
      letterY = cy - rh * 0.03;
    }

    ctx.fillStyle = iceLevel > 0 ? '#0f172a' : pal.text;
    ctx.font = `900 ${Math.floor(rh * letterScale)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cell.letter, cx, letterY);

    // Badge points en bas à droite & Verrou 🔒 en bas à gauche
    const pts = LETTER_POINTS[cell.letter];
    if (pts && rw >= 36) {
      ctx.fillStyle = iceLevel > 0
        ? 'rgba(15, 23, 42, 0.72)'
        : (cat === 'vowel' ? 'rgba(17, 24, 39, 0.65)' : 'rgba(255, 255, 255, 0.82)');
      ctx.font = `700 ${Math.max(8, Math.floor(rh * 0.21))}px Outfit, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(pts), rx + rw - 5, ry + rh - 3);
    }

    if (cell.locked) {
      ctx.fillStyle = '#0f172a';
      this.drawRoundedRect(ctx, rx + 2, ry + rh - Math.max(15, rh * 0.27) - 2, Math.max(15, rw * 0.28), Math.max(15, rh * 0.27), 5);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#f59e0b';
      ctx.stroke();
      ctx.font = `${Math.max(9, Math.floor(rh * 0.19))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔒', rx + 2 + Math.max(15, rw * 0.28) / 2, ry + rh - Math.max(15, rh * 0.27) / 2 - 1.5);
    }

    // Badge multiplicateur ×2 / ×3 (serré dans le coin haut-gauche)
    if (cell.mult > 1) {
      const badgeW = Math.max(18, rw * 0.36);
      const badgeH = Math.max(13, rh * 0.23);
      this.drawRoundedRect(ctx, rx + 2, ry + 2, badgeW, badgeH, 5);
      ctx.fillStyle = cell.mult === 3 ? '#ff2aff' : '#00e5ff';
      ctx.fill();
      ctx.fillStyle = cell.mult === 3 ? '#ffffff' : '#04101f';
      ctx.font = `900 ${Math.max(9, Math.floor(badgeH * 0.74))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`×${cell.mult}`, rx + 2 + badgeW / 2, ry + 2 + badgeH / 2 + 0.5);
    }

    // Badge Compte à rebours ⏳N (serré dans le coin haut)
    if (hasTimer) {
      const tW = Math.max(23, rw * 0.46);
      const tH = Math.max(14, rh * 0.24);
      const tx = cell.mult > 1 ? rx + rw - tW - 2 : rx + 2;
      const ty = ry + 2;
      this.drawRoundedRect(ctx, tx, ty, tW, tH, 6);
      ctx.fillStyle = cell.timer <= 2 ? '#dc2626' : '#991b1b';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#fecdd3';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(9, Math.floor(tH * 0.72))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⏳${cell.timer}`, tx + tW / 2, ty + tH / 2 + 0.5);
    }

    // Badge bonus haute visibilité 💣 / ⚡ / 🌈 / 🔥 / +1↺ / 💡 / 🔀 (coin haut-droit, reflet discret toutes les 10 s)
    const badgeKind = cell.power
      || (cell.flame
        ? 'flame'
        : cell.extraMove
          ? 'extraMove'
          : cell.extraHint
            ? 'extraHint'
            : cell.extraShuffle
              ? 'extraShuffle'
              : null);
    if (badgeKind && !(hasTimer && cell.mult > 1)) {
      const badgeSize = Math.max(16, Math.floor(rh * 0.3));
      const bx = rx + rw - badgeSize * 0.42;
      const by = ry + badgeSize * 0.42;
      const pulseColor = badgeKind === 'bomb'
        ? '#ff2a55'
        : badgeKind === 'lightning'
          ? '#ffea00'
          : badgeKind === 'flame'
            ? '#ff8a00'
            : badgeKind === 'extraMove'
              ? '#00ff88'
              : badgeKind === 'extraHint'
                ? '#ffea00'
                : badgeKind === 'extraShuffle'
                  ? '#2dd4bf'
                  : '#ff2aff';
      const strokeColor = badgeKind === 'bomb'
        ? '#ff2a55'
        : badgeKind === 'lightning'
          ? '#00f5ff'
          : badgeKind === 'flame'
            ? '#ff8a00'
            : badgeKind === 'extraMove'
              ? '#00ff88'
              : badgeKind === 'extraHint'
                ? '#ffea00'
                : badgeKind === 'extraShuffle'
                  ? '#2dd4bf'
                  : '#ff2aff';

      if (pPulse > 0) {
        ctx.save();
        ctx.globalAlpha = pPulse * 0.62;
        ctx.beginPath();
        ctx.arc(bx, by, badgeSize * (0.52 + pPulse * 0.2), 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = pulseColor;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      if (pPulse > 0) {
        ctx.translate(bx, by);
        const s = 1 + pPulse * 0.08;
        ctx.scale(s, s);
        ctx.translate(-bx, -by);
      }

      ctx.beginPath();
      ctx.arc(bx, by, badgeSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(7, 11, 24, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.6 + pPulse * 0.8;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      if (badgeKind === 'lightning') {
        const s = badgeSize * 0.34;
        ctx.beginPath();
        ctx.moveTo(bx + s * 0.18, by - s * 1.05);
        ctx.lineTo(bx - s * 0.52, by + s * 0.08);
        ctx.lineTo(bx + s * 0.02, by + s * 0.08);
        ctx.lineTo(bx - s * 0.22, by + s * 1.05);
        ctx.lineTo(bx + s * 0.56, by - s * 0.12);
        ctx.lineTo(bx + s * 0.02, by - s * 0.12);
        ctx.closePath();
        ctx.fillStyle = '#ffea00';
        ctx.fill();
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      } else if (badgeKind === 'extraMove') {
        ctx.fillStyle = '#00ff88';
        ctx.font = `900 ${Math.max(8, Math.floor(badgeSize * 0.42))}px Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+1↺', bx, by + 0.5);
      } else {
        const icon = badgeKind === 'bomb'
          ? '💣'
          : badgeKind === 'flame'
            ? '🔥'
            : badgeKind === 'extraHint'
              ? '💡'
              : badgeKind === 'extraShuffle'
                ? '🔀'
                : '🌈';
        ctx.font = `${Math.max(10, Math.floor(badgeSize * 0.6))}px Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, bx, by + 0.5);
      }
      ctx.restore();
    }

    // Pastille glace ❄️ ou ❄️×2 (coin bas-gauche dégagé)
    if (iceLevel > 0) {
      const pillH = Math.max(14, Math.floor(rh * 0.29));
      const pillW = iceLevel >= 2 ? Math.max(26, Math.floor(rh * 0.5)) : pillH;
      this.drawRoundedRect(ctx, rx + 2, ry + rh - pillH - 2, pillW, pillH, 6);
      ctx.fillStyle = iceLevel >= 2 ? 'rgba(3, 105, 161, 0.92)' : 'rgba(15, 23, 42, 0.8)';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.max(9, Math.floor(pillH * 0.66))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(iceLevel >= 2 ? '❄️×2' : '❄️', rx + 2 + pillW / 2, ry + rh - pillH / 2 - 1.5);
    }

    ctx.restore();
  }

  drawRibbon(ctx, path, cs, color) {
    if (!path || path.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(8, cs * 0.18);
    ctx.globalAlpha = 0.65;

    ctx.beginPath();
    path.forEach(([r, c], idx) => {
      const x = (c + 0.5) * cs;
      const y = (r + 0.5) * cs;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2.5, cs * 0.055);
    ctx.globalAlpha = 0.88;
    ctx.stroke();
    ctx.restore();
  }

  drawHintOverlay(ctx, state, now) {
    const path = state.hintPath;
    if (!path || path.length < 2) return;
    const cs = this.cellSize;
    const len = path.length;
    const elapsed = Math.max(0, now - (state.hintStart || now));

    // Animation vive et lisible case par case (420 ms/lettre) + pause (1100 ms)
    const stepMs = 420;
    const holdMs = 1100;
    const cycleMs = Math.max(1, (len - 1) * stepMs) + holdMs;
    const tCycle = elapsed % cycleMs;
    const prog = Math.min(len - 1, tCycle / stepMs);

    const segIdx = Math.min(len - 2, Math.floor(prog));
    const segFrac = prog - segIdx;
    const [r0, c0] = path[segIdx];
    const [r1, c1] = path[segIdx + 1];
    const tipX = (c0 + (c1 - c0) * segFrac + 0.5) * cs;
    const tipY = (r0 + (r1 - r0) * segFrac + 0.5) * cs;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Tracé doré progressif semi-transparent pour garder les lettres lisibles
    ctx.beginPath();
    ctx.moveTo((path[0][1] + 0.5) * cs, (path[0][0] + 0.5) * cs);
    for (let i = 1; i <= segIdx; i++) {
      ctx.lineTo((path[i][1] + 0.5) * cs, (path[i][0] + 0.5) * cs);
    }
    ctx.lineTo(tipX, tipY);

    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#ffea00';
    ctx.lineWidth = Math.max(8, cs * 0.17);
    ctx.stroke();

    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Point lumineux qui parcourt le tracé
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(tipX, tipY, Math.max(8, cs * 0.17), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffea00';
    ctx.stroke();

    // Pastille "1" + anneau pulsant doux sur la lettre de départ
    const sx = (path[0][1] + 0.5) * cs;
    const sy = (path[0][0] + 0.5) * cs;
    const startPulse = 0.5 + 0.5 * Math.sin(elapsed * 0.004);
    ctx.save();
    ctx.globalAlpha = 0.5 + startPulse * 0.4;
    ctx.beginPath();
    ctx.arc(sx, sy, cs * (0.42 + startPulse * 0.07), 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ffea00';
    ctx.stroke();
    ctx.restore();

    const pad = Math.max(2.5, cs * 0.075);
    const badgeR = Math.max(10, cs * 0.16);
    const bx = path[0][1] * cs + pad + badgeR * 0.7;
    const by = path[0][0] * cs + pad + badgeR * 0.7;
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = '#070b18';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffea00';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(11, Math.floor(badgeR * 1.25))}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', bx, by + 0.5);

    // Grande bannière du mot indice (masquée dès que le joueur commence à tracer)
    if (!state.isTracing && state.hintWord) {
      const avgRow = path.reduce((acc, [r]) => acc + r, 0) / len;
      const bannerY = avgRow >= 2.5 ? cs * 0.58 : this.height - cs * 0.58;

      const fadeIn = Math.min(1, elapsed / 300);
      const remaining = (state.hintDurationMs || 13000) - elapsed;
      const fadeOut = remaining < 900 ? Math.max(0, remaining / 900) : 1;
      const alpha = Math.min(fadeIn, fadeOut);

      if (alpha > 0.02) {
        const icon = state.hintIcon || (state.hintHitsIce ? '💡❄️' : '💡');
        const label = `${icon} ${state.hintWord}`;
        let fontSize = Math.max(20, Math.floor(cs * 0.38));
        const maxPillW = this.width - 16;

        ctx.font = `900 ${fontSize}px Outfit, sans-serif`;
        let textW = ctx.measureText(label).width;
        while (textW + 30 > maxPillW && fontSize > 15) {
          fontSize -= 2;
          ctx.font = `900 ${fontSize}px Outfit, sans-serif`;
          textW = ctx.measureText(label).width;
        }

        const pillW = Math.min(maxPillW, textW + 30);
        const pillH = Math.max(36, fontSize * 1.48);
        const px = (this.width - pillW) / 2;
        const py = bannerY - pillH / 2;

        ctx.globalAlpha = alpha;
        this.drawRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
        ctx.fillStyle = 'rgba(7, 11, 24, 0.94)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffea00';
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#070b18';
        ctx.strokeText(label, this.width / 2, bannerY + 1);
        ctx.fillStyle = '#ffea00';
        ctx.fillText(label, this.width / 2, bannerY + 1);
      }
    }

    ctx.restore();
  }

  render(state, now) {
    const ctx = this.ctx;
    const cs = this.cellSize;

    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Blit du fond 6×6 pré-rendu en 1 opération
    ctx.drawImage(this.bgCanvas, 0, 0, this.width, this.height);
    if (state.feverActive) {
      ctx.fillStyle = 'rgba(130, 0, 255, 0.12)';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    const selectedSet = new Set(state.tracePath.map(([r, c]) => `${r},${c}`));
    const hintSet = new Set((state.hintPath || []).map(([r, c]) => `${r},${c}`));
    const clearingSet = state.clearingSet;

    if (state.hintPath && state.hintPath.length >= 2) {
      this.drawRibbon(ctx, state.hintPath, cs, 'rgba(255, 234, 0, 0.35)');
    }

    if (state.tracePath.length >= 2) {
      const ribbonColor = state.traceValid ? '#00ff88' : (state.feverActive ? '#ffea00' : '#00f5ff');
      this.drawRibbon(ctx, state.tracePath, cs, ribbonColor);
    }

    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = state.grid[r][c];
        if (!cell) continue;
        const key = `${r},${c}`;
        const drawY = (cell.y !== undefined ? cell.y : r) * cs;

        this.drawTile(ctx, c * cs, drawY, cs, cell, {
          selected: selectedSet.has(key),
          wordValid: state.traceValid,
          clearingProgress: clearingSet && clearingSet.has(key) ? state.clearingProgress : 0,
          fever: state.feverActive,
          hinted: hintSet.has(key)
        }, now);
      }
    }

    if (state.hintPath && state.hintPath.length >= 2) {
      this.drawHintOverlay(ctx, state, now);
    }

    for (const l of this.lasers) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, l.alpha);
      ctx.fillStyle = l.color;
      const thickness = cs * 0.55 * l.alpha;
      if (l.horizontal) {
        ctx.fillRect(0, (l.r + 0.5) * cs - thickness / 2, this.width, thickness);
      }
      if (l.vertical) {
        ctx.fillRect((l.c + 0.5) * cs - thickness / 2, 0, thickness, this.height);
      }
      ctx.restore();
    }

    for (const s of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.lineWidth = 7.5 * s.alpha;
      ctx.strokeStyle = s.color;
      ctx.stroke();
      ctx.restore();
    }

    for (const cel of this.celebrations) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, cel.life);
      ctx.translate(cel.x, cel.y);
      ctx.rotate(cel.rot);

      const rays = 12;
      ctx.lineWidth = 3 * cel.life;
      ctx.strokeStyle = '#ffea00';
      for (let i = 0; i < rays; i++) {
        const a = (Math.PI * 2 * i) / rays;
        const rIn = cel.radius * 0.45;
        const rOut = cel.radius * 0.95;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, cel.radius * 0.72, 0, Math.PI * 2);
      ctx.lineWidth = 4 * cel.life;
      ctx.strokeStyle = '#ff2aff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, cel.radius, 0, Math.PI * 2);
      ctx.lineWidth = 3 * cel.life;
      ctx.strokeStyle = '#ffea00';
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.star) {
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.28, -s * 0.28);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.28, s * 0.28);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.28, s * 0.28);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.28, -s * 0.28);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }

    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.alpha);
      const basePx = Math.max(16, Math.floor(cs * 0.27));
      let fontSize = Math.floor(basePx * pop.scale);
      const maxW = this.width - 16;
      ctx.font = `900 ${fontSize}px Outfit, sans-serif`;
      let tw = ctx.measureText(pop.text).width;
      while (tw > maxW && fontSize > 13) {
        fontSize -= 2;
        ctx.font = `900 ${fontSize}px Outfit, sans-serif`;
        tw = ctx.measureText(pop.text).width;
      }
      const drawX = Math.min(Math.max(pop.x, tw / 2 + 8), this.width - tw / 2 - 8);
      const drawY = Math.max(fontSize * 0.72, pop.y);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(7, 11, 24, 0.95)';
      ctx.strokeText(pop.text, drawX, drawY);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, drawX, drawY);
      ctx.restore();
    }

    ctx.restore();
  }
}
