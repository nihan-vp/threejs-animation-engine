/**
 * ComicOverlay — @codebruhh-grade viral Shorts typography & HUD layer.
 * Uses installed chunky rounded display font ('Baloo', 'Archivo Black') for titles/counters
 * and clean crisp 'DM Sans' for compact lower-center subtitles.
 */
export class ComicOverlay {
  constructor(container) {
    this.root = document.createElement('div');
    this.root.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      font-family: 'Baloo', 'Archivo Black', 'Arial Rounded MT Bold', sans-serif;
      user-select: none;
    `;
    container.appendChild(this.root);

    this.rewindScan = document.createElement('div');
    this.rewindScan.style.cssText = `
      position: absolute;
      inset: 0;
      display: none;
      background: repeating-linear-gradient(
        0deg,
        rgba(255,255,255,0.05) 0px,
        rgba(255,255,255,0.05) 3px,
        rgba(0,0,0,0.035) 3px,
        rgba(0,0,0,0.035) 7px
      );
    `;
    this.root.appendChild(this.rewindScan);

    // Legacy single-word center-lower caption
    this.wordEl = document.createElement('div');
    this.wordEl.style.cssText = `
      position: absolute;
      left: 50%;
      top: 63%;
      transform: translate(-50%, -50%);
      font-size: 92px;
      font-weight: 900;
      color: #FFFFFF;
      letter-spacing: -1px;
      text-align: center;
      white-space: nowrap;
      -webkit-text-stroke: 14px #14161B;
      paint-order: stroke fill;
      filter: drop-shadow(0 6px 0 #14161B);
      line-height: 1.0;
      display: none;
    `;
    this.root.appendChild(this.wordEl);

    // @codebruh compact lower-center subtitle (1-3 words, clean sentence-case)
    this.subtitleEl = document.createElement('div');
    this.subtitleEl.style.cssText = `
      position: absolute;
      left: 50%;
      top: 76%;
      transform: translate(-50%, -50%);
      font-family: 'DM Sans', 'Baloo', sans-serif;
      font-size: 50px;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: 0.2px;
      text-align: center;
      white-space: nowrap;
      -webkit-text-stroke: 9px #14161B;
      paint-order: stroke fill;
      filter: drop-shadow(0 3px 0 rgba(20,22,27,0.88));
      line-height: 1.1;
      display: none;
    `;
    this.root.appendChild(this.subtitleEl);

    this.kineticWrap = document.createElement('div');
    this.kineticWrap.style.cssText = `
      position: absolute;
      left: 50%;
      top: 19%;
      transform: translate(-50%, -50%);
      display: none;
      white-space: nowrap;
      text-align: center;
    `;
    this.root.appendChild(this.kineticWrap);

    this.counterWrap = document.createElement('div');
    this.counterWrap.style.cssText = `
      position: absolute;
      left: 50%;
      top: 29%;
      transform: translate(-50%, -50%);
      display: none;
      text-align: center;
      line-height: 0.88;
    `;
    this.root.appendChild(this.counterWrap);

    this.rewindBadge = document.createElement('div');
    this.rewindBadge.style.cssText = `
      position: absolute;
      left: 50%;
      top: 22%;
      transform: translate(-50%, -50%);
      display: none;
    `;
    this.rewindBadge.innerHTML = `
      <svg width="190" height="92" viewBox="0 0 190 92" fill="none">
        <polygon points="90,12 18,46 90,80" fill="#FFFDF7" stroke="#14161B" stroke-width="8.5" stroke-linejoin="round"/>
        <polygon points="172,12 100,46 172,80" fill="#FFFDF7" stroke="#14161B" stroke-width="8.5" stroke-linejoin="round"/>
      </svg>
    `;
    this.root.appendChild(this.rewindBadge);

    this.badgesWrap = document.createElement('div');
    this.badgesWrap.style.cssText = 'position:absolute; inset:0; pointer-events:none;';
    this.root.appendChild(this.badgesWrap);

    this.labelsWrap = document.createElement('div');
    this.labelsWrap.style.cssText = 'position:absolute; inset:0; pointer-events:none;';
    this.root.appendChild(this.labelsWrap);
  }

  _springPop(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  update(word = '', labels = []) {
    this.subtitleEl.style.display = 'none';
    this.kineticWrap.style.display = 'none';
    this.counterWrap.style.display = 'none';
    this.rewindBadge.style.display = 'none';
    this.rewindScan.style.display = 'none';
    this.badgesWrap.innerHTML = '';

    this.wordEl.textContent = word || '';
    this.wordEl.style.display = word ? 'block' : 'none';
    this._renderLabels(labels);
  }

  _renderLabels(labels = []) {
    this.labelsWrap.innerHTML = '';
    for (const lbl of labels) {
      const el = document.createElement('div');
      const rot = lbl.rotateDeg !== undefined ? lbl.rotateDeg : -3.5;
      const col = lbl.color || '#FFD43B';
      el.textContent = lbl.text;
      el.style.cssText = `
        position: absolute;
        left: ${lbl.xPct}%;
        top: ${lbl.yPct}%;
        transform: translate(-50%, -50%) rotate(${rot}deg);
        font-size: ${lbl.sizePx || 74}px;
        font-weight: 900;
        color: ${col};
        -webkit-text-stroke: 12px #14161B;
        paint-order: stroke fill;
        filter: drop-shadow(0 5px 0 #14161B);
        white-space: nowrap;
      `;
      this.labelsWrap.appendChild(el);
    }
  }

  updateRich(spec = {}) {
    this.wordEl.style.display = 'none';

    if (spec.subtitle) {
      this.subtitleEl.textContent = spec.subtitle;
      this.subtitleEl.style.top = `${spec.subtitleYPct !== undefined ? spec.subtitleYPct : 76}%`;
      this.subtitleEl.style.display = 'block';
    } else {
      this.subtitleEl.style.display = 'none';
    }

    if (spec.kineticTitle && spec.kineticTitle.text) {
      const kt = spec.kineticTitle;
      const elapsed = Math.max(0, (kt.t || 0) - (kt.startTime || 0));
      const stagger = kt.staggerSec !== undefined ? kt.staggerSec : 0.032;
      const popDur = kt.popDurSec !== undefined ? kt.popDurSec : 0.16;
      const sizePx = kt.sizePx || 124;
      const strokePx = Math.max(12, Math.round(sizePx * 0.145));
      const color = kt.color || '#FFD43B';

      this.kineticWrap.style.left = `${kt.xPct !== undefined ? kt.xPct : 50}%`;
      this.kineticWrap.style.top = `${kt.yPct !== undefined ? kt.yPct : 16}%`;
      this.kineticWrap.style.display = 'block';
      this.kineticWrap.innerHTML = '';

      const chars = Array.from(kt.text);
      chars.forEach((ch, idx) => {
        const span = document.createElement('span');
        if (ch === ' ') {
          span.innerHTML = '&nbsp;';
          span.style.display = 'inline-block';
          span.style.width = `${Math.round(sizePx * 0.28)}px`;
        } else {
          const u = Math.max(0, Math.min(1, (elapsed - idx * stagger) / popDur));
          const sc = this._springPop(u);
          const dy = (1 - Math.min(1, u)) * 22;
          span.textContent = ch;
          span.style.cssText = `
            display: inline-block;
            font-family: 'Baloo', 'Archivo Black', sans-serif;
            font-size: ${sizePx}px;
            font-weight: 800;
            color: ${color};
            letter-spacing: 1px;
            -webkit-text-stroke: ${strokePx}px #14161B;
            paint-order: stroke fill;
            filter: drop-shadow(0 6px 0 #14161B);
            transform: translateY(${dy.toFixed(1)}px) scale(${sc.toFixed(3)});
            opacity: ${u > 0.01 ? 1 : 0};
          `;
        }
        this.kineticWrap.appendChild(span);
      });
    } else {
      this.kineticWrap.style.display = 'none';
    }

    if (spec.counter) {
      const c = spec.counter;
      const numVal = typeof c.value === 'number'
        ? c.value.toLocaleString('en-US', {
            minimumFractionDigits: c.decimals || 0,
            maximumFractionDigits: c.decimals || 0
          })
        : String(c.value);
      const sizePx = c.sizePx || 126;
      const subSizePx = c.subSizePx || Math.round(sizePx * 0.44);
      const col = c.color || '#FF5A36';

      this.counterWrap.style.left = `${c.xPct !== undefined ? c.xPct : 50}%`;
      this.counterWrap.style.top = `${c.yPct !== undefined ? c.yPct : 28}%`;
      this.counterWrap.style.display = 'block';
      this.counterWrap.innerHTML = `
        <div style="
          font-family: 'Baloo', 'Archivo Black', sans-serif;
          font-size:${sizePx}px; font-weight:800; color:${col};
          -webkit-text-stroke:${Math.round(sizePx * 0.145)}px #14161B;
          paint-order:stroke fill; filter:drop-shadow(0 6px 0 #14161B);
          letter-spacing:-1px;
        ">${c.prefix || ''}${numVal}</div>
        ${c.suffix ? `<div style="
          font-family: 'Baloo', 'Archivo Black', sans-serif;
          font-size:${subSizePx}px; font-weight:800; color:#FFFDF7;
          -webkit-text-stroke:${Math.round(subSizePx * 0.20)}px #14161B;
          paint-order:stroke fill; filter:drop-shadow(0 4px 0 #14161B);
          margin-top:-10px;
        ">${c.suffix}</div>` : ''}
      `;
    } else {
      this.counterWrap.style.display = 'none';
    }

    const rwActive = typeof spec.rewind === 'boolean' ? spec.rewind : Boolean(spec.rewind && spec.rewind.active);
    if (rwActive) {
      const rwY = (typeof spec.rewind === 'object' && spec.rewind.yPct !== undefined) ? spec.rewind.yPct : 22;
      this.rewindBadge.style.top = `${rwY}%`;
      this.rewindBadge.style.display = 'block';
      this.rewindScan.style.display = 'block';
    } else {
      this.rewindBadge.style.display = 'none';
      this.rewindScan.style.display = 'none';
    }

    this.badgesWrap.innerHTML = '';
    if (Array.isArray(spec.badges)) {
      for (const b of spec.badges) {
        const el = document.createElement('div');
        const sc = b.scale !== undefined ? b.scale : 1.0;
        const rot = b.rotateDeg || 0;
        el.style.cssText = `
          position: absolute;
          left: ${b.xPct !== undefined ? b.xPct : 50}%;
          top: ${b.yPct !== undefined ? b.yPct : 45}%;
          transform: translate(-50%, -50%) rotate(${rot}deg) scale(${sc});
        `;
        if (b.type === 'x') {
          const sz = b.sizePx || 320;
          el.innerHTML = `
            <svg width="${sz}" height="${sz}" viewBox="0 0 120 120">
              <path d="M22,12 L60,50 L98,12 L108,22 L70,60 L108,98 L98,108 L60,70 L22,108 L12,98 L50,60 L12,22 Z"
                fill="${b.color || '#E63935'}" stroke="#14161B" stroke-width="6.5" stroke-linejoin="round"/>
            </svg>
          `;
        } else if (b.type === 'question') {
          const sz = b.sizePx || 210;
          el.innerHTML = `
            <div style="
              font-family: 'Baloo', 'Archivo Black', sans-serif;
              font-size:${sz}px; font-weight:800; color:${b.color || '#E63935'};
              -webkit-text-stroke:${Math.round(sz * 0.125)}px #14161B;
              paint-order:stroke fill; filter:drop-shadow(0 6px 0 #14161B);
              line-height:1;
            ">?</div>
          `;
        }
        this.badgesWrap.appendChild(el);
      }
    }

    this._renderLabels(spec.labels || []);
  }
}
