import { getLetterCategory, LETTER_POINTS } from './words.js?v=33';

const PALETTES = {
  vowel: { top: '#ffea00', bot: '#ff9100', border: '#ffff8d', text: '#111827', glow: '#ffea00' },
  consonant: { top: '#00f5ff', bot: '#0077ff', border: '#b3ffff', text: '#04101f', glow: '#00f5ff' },
  rare: { top: '#ff2aff', bot: '#9d00ff', border: '#ffb3ff', text: '#ffffff', glow: '#ff2aff' }
};

export class Renderer {
  constructor(canvas, size = 6) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = size;
    this.particles = [];
    this.popups = [];
    this.shockwaves = [];
    this.lasers = [];
    this.shake = 0;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(160, Math.floor(rect.width));
    this.height = Math.max(160, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cellSize = this.width / this.size;
  }

  triggerShake(intensity = 7) {
    this.shake = Math.max(this.shake, intensity);
  }

  spawnParticles(gridR, gridC, letter, count = 16) {
    const cat = getLetterCategory(letter);
    const pal = PALETTES[cat] || PALETTES.consonant;
    const cx = (gridC + 0.5) * this.cellSize;
    const cy = (gridR + 0.5) * this.cellSize;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 5.2;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.3,
        size: 3.5 + Math.random() * 5.5,
        color: i % 2 === 0 ? pal.top : pal.border,
        alpha: 1,
        decay: 0.022 + Math.random() * 0.025,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.28
      });
    }
  }

  spawnIceParticles(gridR, gridC, count = 16) {
    const cx = (gridC + 0.5) * this.cellSize;
    const cy = (gridR + 0.5) * this.cellSize;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.8;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        size: 4 + Math.random() * 5.5,
        color: i % 2 === 0 ? '#a5f3fc' : '#ffffff',
        alpha: 1,
        decay: 0.022 + Math.random() * 0.02,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.35
      });
    }
  }

  spawnStoneParticles(gridR, gridC, count = 16) {
    const cx = (gridC + 0.5) * this.cellSize;
    const cy = (gridR + 0.5) * this.cellSize;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.4;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 4.5 + Math.random() * 5.5,
        color: i % 2 === 0 ? '#94a3b8' : '#475569',
        alpha: 1,
        decay: 0.024 + Math.random() * 0.02,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.3
      });
    }
  }

  spawnShockwave(gridR, gridC, color = '#ff2a55') {
    this.shockwaves.push({
      x: (gridC + 0.5) * this.cellSize,
      y: (gridR + 0.5) * this.cellSize,
      radius: this.cellSize * 0.28,
      maxRadius: this.cellSize * 2.4,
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

  spawnPopup(text, gridR, gridC, color = '#ffea00', scale = 1) {
    const x = Math.min(Math.max((gridC + 0.5) * this.cellSize, 76), this.width - 76);
    const y = Math.max((gridR + 0.3) * this.cellSize, 28);
    this.popups.push({
      text,
      x,
      y,
      vy: -1.15,
      alpha: 1,
      color,
      scale,
      life: 1
    });
  }

  updateEffects() {
    if (this.shake > 0.2) this.shake *= 0.84;
    else this.shake = 0;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.rot += p.vrot;
      p.alpha -= p.decay;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.radius += (s.maxRadius - s.radius) * 0.18;
      s.alpha -= 0.045;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      this.lasers[i].alpha -= 0.055;
      if (this.lasers[i].alpha <= 0) this.lasers.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy;
      pop.life -= 0.017;
      pop.alpha = Math.min(1, pop.life * 1.6);
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  // Met à jour la gravité physique avec rebond léger à l'atterrissage
  updateGridPhysics(grid) {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const cell = grid[r][c];
        if (!cell) continue;

        if (cell.y === undefined) cell.y = r;
        if (cell.vy === undefined) cell.vy = 0;
        if (cell.scale === undefined) cell.scale = 1;

        if (cell.y < r || cell.vy !== 0) {
          cell.vy += 0.045;
          cell.y += cell.vy;
          if (cell.y >= r) {
            if (Math.abs(cell.vy) > 0.14) {
              cell.y = r;
              cell.vy = -cell.vy * 0.28;
            } else {
              cell.y = r;
              cell.vy = 0;
            }
          }
        }

        if (cell.scale < 1) {
          cell.scale = Math.min(1, cell.scale + 0.09);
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

    let totalScale = cell.scale ?? 1;
    if (clearingProgress > 0) {
      totalScale *= 1 + Math.sin(clearingProgress * Math.PI) * 0.22;
      ctx.globalAlpha = Math.max(0.15, 1 - clearingProgress * 0.7);
    } else if (selected) {
      totalScale *= 1.07;
    } else if (cell.power) {
      totalScale *= 1 + Math.sin(now * 0.007) * 0.035;
    }

    if (totalScale !== 1) {
      ctx.translate(cx, cy);
      ctx.scale(totalScale, totalScale);
      ctx.translate(-cx, -cy);
    }

    const rx = x + pad;
    const ry = y + pad;

    // Tuile Pierre 🪨 (obstacle destructible par mot adjacent ou explosion)
    if (cell.stone) {
      ctx.shadowColor = '#020617';
      ctx.shadowBlur = 8;
      const stoneGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
      stoneGrad.addColorStop(0, '#475569');
      stoneGrad.addColorStop(1, '#1e293b');
      this.drawRoundedRect(ctx, rx, ry, rw, rh, radius);
      ctx.fillStyle = stoneGrad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#64748b';
      ctx.stroke();

      // Fissures sombres
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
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

    // Aura fluo selon état (sélectionné, mot valide, alerte timer, glace, bonus ou indice)
    if (clearingProgress > 0) {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 24;
    } else if (selected) {
      ctx.shadowColor = wordValid ? '#00ff88' : '#00f5ff';
      ctx.shadowBlur = 20;
    } else if (hinted) {
      ctx.shadowColor = '#ffea00';
      ctx.shadowBlur = 16 + Math.sin(now * 0.01) * 6;
    } else if (hasTimer) {
      ctx.shadowColor = '#ff2a55';
      ctx.shadowBlur = cell.timer <= 2 ? 18 + Math.sin(now * 0.018) * 6 : 14;
    } else if (iceLevel > 0) {
      ctx.shadowColor = iceLevel >= 2 ? '#38bdf8' : '#e0f2fe';
      ctx.shadowBlur = 15;
    } else if (cell.power) {
      ctx.shadowColor = cell.power === 'bomb' ? '#ff2a55' : cell.power === 'lightning' ? '#00f5ff' : '#ff2aff';
      ctx.shadowBlur = 16;
    } else {
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = fever ? 12 : 7;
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
    ctx.shadowBlur = 0;
    this.drawRoundedRect(ctx, rx + 2, ry + 2, rw - 4, rh * 0.36, Math.max(4, radius - 2));
    ctx.fillStyle = iceLevel > 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.32)';
    ctx.fill();

    // Bordure néon (ou cadre givré épais / alerte rouge timer)
    this.drawRoundedRect(ctx, rx, ry, rw, rh, radius);
    ctx.lineWidth = selected ? 3 : (hinted ? 2.8 : (hasTimer ? 3 : (iceLevel >= 2 ? 3.8 : iceLevel === 1 ? 3.2 : 1.6)));
    ctx.strokeStyle = clearingProgress > 0
      ? '#ffffff'
      : selected
        ? (wordValid ? '#00ff88' : '#ffffff')
        : hinted
          ? '#ffea00'
          : hasTimer
            ? '#ff2a55'
            : iceLevel > 0
              ? '#ffffff'
              : (cell.power === 'bomb' ? '#ff2a55' : cell.power === 'supernova' ? '#ff2aff' : pal.border);
    ctx.stroke();

    // Facettes cristallines si la tuile est gelée (simple ou double)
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

    // Lettre principale (bleu nuit très foncé sur glace pour un contraste maximal)
    ctx.fillStyle = iceLevel > 0 ? '#0f172a' : pal.text;
    ctx.font = `900 ${Math.floor(rh * 0.58)}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cell.letter, cx, cy + 1);

    // Badge points en bas à droite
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

    // Badge multiplicateur ×2 / ×3 en haut à gauche
    if (cell.mult > 1) {
      const badgeW = Math.max(20, rw * 0.42);
      const badgeH = Math.max(14, rh * 0.26);
      this.drawRoundedRect(ctx, rx + 3, ry + 3, badgeW, badgeH, 5);
      ctx.fillStyle = cell.mult === 3 ? '#ff2aff' : '#00e5ff';
      ctx.fill();
      ctx.fillStyle = cell.mult === 3 ? '#ffffff' : '#04101f';
      ctx.font = `900 ${Math.max(9, Math.floor(badgeH * 0.74))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`×${cell.mult}`, rx + 3 + badgeW / 2, ry + 3 + badgeH / 2 + 0.5);
    }

    // Badge Compte à rebours ⏳N en haut à gauche (ou droite si mult présent)
    if (hasTimer) {
      const tW = Math.max(25, rw * 0.52);
      const tH = Math.max(15, rh * 0.28);
      const tx = cell.mult > 1 ? rx + rw - tW - 3 : rx + 3;
      const ty = ry + 3;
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

    // Icône bonus 💣 / ⚡ / 🌈 en haut à droite
    if (cell.power && !(hasTimer && cell.mult > 1)) {
      const icon = cell.power === 'bomb' ? '💣' : cell.power === 'lightning' ? '⚡' : '🌈';
      ctx.font = `${Math.max(11, Math.floor(rh * 0.28))}px Outfit, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(icon, rx + rw - 3, ry + 2);
    }

    // Pastille glace ❄️ ou ❄️×2 en bas à gauche si gelé
    if (iceLevel > 0) {
      const pillW = iceLevel >= 2 ? Math.max(28, Math.floor(rh * 0.56)) : Math.max(16, Math.floor(rh * 0.34));
      const pillH = Math.max(16, Math.floor(rh * 0.34));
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

  drawRibbon(ctx, path, cs, color, glow) {
    if (!path || path.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
    ctx.lineWidth = Math.max(7, cs * 0.16);
    ctx.globalAlpha = 0.78;

    ctx.beginPath();
    path.forEach(([r, c], idx) => {
      const x = (c + 0.5) * cs;
      const y = (r + 0.5) * cs;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Cœur blanc lumineux du ruban
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2.5, cs * 0.055);
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  render(state, now) {
    const ctx = this.ctx;
    const cs = this.cellSize;
    this.updateGridPhysics(state.grid);

    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Fond du plateau
    ctx.fillStyle = state.feverActive ? '#140a2c' : '#090e1f';
    ctx.fillRect(0, 0, this.width, this.height);

    // Damier subtil 6×6
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const pad = 2.5;
        this.drawRoundedRect(ctx, c * cs + pad, r * cs + pad, cs - pad * 2, cs - pad * 2, 10);
        ctx.fillStyle = (r + c) % 2 === 0
          ? 'rgba(255, 255, 255, 0.025)'
          : 'rgba(255, 255, 255, 0.045)';
        ctx.fill();
      }
    }

    const selectedSet = new Set(state.tracePath.map(([r, c]) => `${r},${c}`));
    const hintSet = new Set((state.hintPath || []).map(([r, c]) => `${r},${c}`));
    const clearingSet = state.clearingSet;

    // Ruban néon de l'indice s'il est actif
    if (state.hintPath && state.hintPath.length >= 2) {
      this.drawRibbon(ctx, state.hintPath, cs, '#ffea00', '#ffea00');
    }

    // Ruban néon du tracé joueur (sous les tuiles pour garder les lettres lisibles)
    if (state.tracePath.length >= 2) {
      const ribbonColor = state.traceValid ? '#00ff88' : (state.feverActive ? '#ffea00' : '#00f5ff');
      this.drawRibbon(ctx, state.tracePath, cs, ribbonColor, ribbonColor);
    }

    // Dessin des tuiles 6×6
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

    // Lasers Éclair / Supernova
    for (const l of this.lasers) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, l.alpha);
      ctx.fillStyle = l.color;
      ctx.shadowColor = l.color;
      ctx.shadowBlur = 22;
      const thickness = cs * 0.45 * l.alpha;
      if (l.horizontal) {
        ctx.fillRect(0, (l.r + 0.5) * cs - thickness / 2, this.width, thickness);
      }
      if (l.vertical) {
        ctx.fillRect((l.c + 0.5) * cs - thickness / 2, 0, thickness, this.height);
      }
      ctx.restore();
    }

    // Ondes de choc Bombes
    for (const s of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.lineWidth = 6 * s.alpha;
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.restore();
    }

    // Particules néon / éclats de glace
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }

    // Popups de score flottants
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.alpha);
      ctx.font = `900 ${Math.floor(20 * pop.scale)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = pop.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(8, 12, 26, 0.92)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }
}
