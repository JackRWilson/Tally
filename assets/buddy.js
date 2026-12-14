/* Tally buddy: a small character standing on the bottom bar, above the version
   number. A different one each month. Grab it and it dangles from where you
   hold it (spin it and it swings out); throw it and it flies, bounces, flails,
   gets back up and walks home. Click it and it hops. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const G = 1500;           // gravity, px/s²
  const STEP = 1 / 120;     // physics step
  const HIP_Y = 12, LEG = 8, ARM = 10;

  // ---------- Characters ----------
  // Local coordinates: body centre at 0,0, feet at y = 20. Each gives its body
  // markup, where its face goes (x, y, scale), and where the arms and legs join.
  const petals = (cx, cy, r, d, n, fill, stroke) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return `<circle cx="${(cx + Math.cos(t) * d).toFixed(1)}" cy="${(cy + Math.sin(t) * d).toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
  }).join('');
  const rays = (cx, cy, r1, r2, n, fill) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, w = Math.PI / n * 0.55;
    const p = (a, r) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
    return `<path d="M${p(t - w, r1)} L${p(t, r2)} L${p(t + w, r1)}Z" fill="${fill}"/>`;
  }).join('');

  const CHARACTERS = [
    { // January: snowman
      name: 'Snowman', face: [0, -10, 0.8], shoulders: 9, shoulderY: -1, hips: 5, limb: '#7a5536',
      body: `<circle cx="0" cy="4" r="10" fill="#f4f6fa" stroke="#c3ccd8"/>
        <circle cx="0" cy="-10" r="7.5" fill="#f4f6fa" stroke="#c3ccd8"/>
        <path d="M-6.8 -4.6 Q0 -2 6.8 -4.6 L6.6 -1.8 Q0 0.8 -6.6 -1.8Z" fill="#d0675f"/>
        <path d="M2.5 -2.2 l1.6 7 l2.8 -0.8 l-1.4 -6.6z" fill="#b9534c"/>
        <rect x="-6.5" y="-18.5" width="13" height="2.2" rx="1" fill="#2c2c30"/>
        <rect x="-4.3" y="-25" width="8.6" height="7" rx="1.2" fill="#2c2c30"/>
        <rect x="-4.3" y="-20.4" width="8.6" height="1.5" fill="#d0675f"/>
        <circle cx="0" cy="3" r="1" fill="#3a3a3f"/><circle cx="0" cy="7.5" r="1" fill="#3a3a3f"/>`,
      extra: `<path d="M0 -9.4 l5.5 1.4 l-5.5 1.1z" fill="#f0913a"/>`,
    },
    { // February: heart
      name: 'Heart', face: [0, -3, 1], shoulders: 14, shoulderY: -3, hips: 3.5,
      body: `<path d="M0 14 C-5 9 -16 2 -16 -6 C-16 -13 -9 -16 -4 -14 C-2 -13 -1 -12 0 -10 C1 -12 2 -13 4 -14 C9 -16 16 -13 16 -6 C16 2 5 9 0 14Z" fill="#e8708a" stroke="#c9506b"/>
        <ellipse cx="-9" cy="-8" rx="3" ry="2" fill="#fff" opacity=".35" transform="rotate(-30 -9 -8)"/>`,
    },
    { // March: shamrock
      name: 'Shamrock', face: [0, -4, 0.9], shoulders: 13, shoulderY: -2, hips: 3, limb: '#3f7f47',
      body: `<path d="M0 2 Q1 8 3 13" stroke="#43894b" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="-7" cy="-2" r="7.5" fill="#62b06a" stroke="#43894b"/>
        <circle cx="7" cy="-2" r="7.5" fill="#62b06a" stroke="#43894b"/>
        <circle cx="0" cy="-11" r="7.5" fill="#62b06a" stroke="#43894b"/>
        <circle cx="0" cy="-4" r="7" fill="#62b06a"/>`,
    },
    { // April: raindrop
      name: 'Raindrop', face: [0, 2, 1], shoulders: 12.5, shoulderY: 1, hips: 5,
      body: `<path d="M0 -20 C5 -11 13 -6 13 1 A13 13 0 0 1 -13 1 C-13 -6 -5 -11 0 -20Z" fill="#7cb8e8" stroke="#4f8fc4"/>
        <ellipse cx="-6.5" cy="-3" rx="2" ry="3.5" fill="#fff" opacity=".45" transform="rotate(20 -6.5 -3)"/>`,
    },
    { // May: flower
      name: 'Flower', face: [0, -3, 0.82], shoulders: 13, shoulderY: 0, hips: 3, limb: '#4f8a46',
      body: `${petals(0, -3, 6, 9, 6, '#f3a6c8', '#d77fa6')}<circle cx="0" cy="-3" r="7.5" fill="#f6d55c" stroke="#d9b43a"/>`,
    },
    { // June: sun
      name: 'Sun', face: [0, -2, 1], shoulders: 11, shoulderY: 1, hips: 4,
      body: `${rays(0, -2, 11, 17, 10, '#f6a93b')}<circle cx="0" cy="-2" r="11.5" fill="#f9d34c" stroke="#e6b42e"/>
        <circle cx="-6.5" cy="1.5" r="1.8" fill="#f4a06b" opacity=".6"/><circle cx="6.5" cy="1.5" r="1.8" fill="#f4a06b" opacity=".6"/>`,
    },
    { // July: watermelon slice
      name: 'Watermelon', face: [0, 1, 0.95], shoulders: 14.5, shoulderY: -1, hips: 4,
      body: `<path d="M-16 -3 A16 16 0 0 0 16 -3Z" fill="#4f9d4f"/>
        <path d="M-14.3 -3 A14.3 14.3 0 0 0 14.3 -3Z" fill="#f2eec8"/>
        <path d="M-13 -3 A13 13 0 0 0 13 -3Z" fill="#ef5a64"/>
        <ellipse cx="-9" cy="1" rx=".9" ry="1.4" fill="#2b2b2b"/><ellipse cx="9" cy="1" rx=".9" ry="1.4" fill="#2b2b2b"/>
        <ellipse cx="-5" cy="7" rx=".9" ry="1.4" fill="#2b2b2b"/><ellipse cx="5" cy="7" rx=".9" ry="1.4" fill="#2b2b2b"/>`,
    },
    { // August: ice cream cone
      name: 'Ice cream', face: [0, -8, 0.9], shoulders: 10, shoulderY: -5, hips: 2.5, limb: '#a87a45',
      body: `<path d="M-8.5 -2 L8.5 -2 L0 14 Z" fill="#e2b071" stroke="#c08d4f" stroke-linejoin="round"/>
        <path d="M-5 -2 L3 11 M0 -2 L5.5 6 M5 -2 L-3 11 M0 -2 L-5.5 6" stroke="#c08d4f" stroke-width=".8"/>
        <circle cx="0" cy="-8" r="9.5" fill="#9fdcc8" stroke="#74bba5"/>
        <path d="M-9.4 -5 Q-7 -1 -4.5 -3.5 Q-2 0 1 -3 Q4 0.5 6 -3.2 Q8 -1 9.4 -5" fill="#9fdcc8" stroke="#74bba5"/>
        <circle cx="0" cy="-19" r="2.6" fill="#d9434f"/><path d="M0 -21.5 q1 -3 3 -4" stroke="#5c8a3a" stroke-width="1" fill="none"/>`,
    },
    { // September: apple
      name: 'Apple', face: [0, 0, 1], shoulders: 14.5, shoulderY: 0, hips: 4.5,
      body: `<path d="M0 -10 C-6 -15 -15 -12 -15 -1 C-15 9 -7 15 -2 13 C-1 12.6 1 12.6 2 13 C7 15 15 9 15 -1 C15 -12 6 -15 0 -10Z" fill="#e0524f" stroke="#b93c3a"/>
        <path d="M0 -10 q.5 -5 2.5 -7.5" stroke="#6b4a2b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path d="M2.5 -15 q5 -4 9 -1 q-4 4 -9 1z" fill="#6cb35f" stroke="#4f8f45" stroke-width=".8"/>
        <ellipse cx="-8" cy="-5" rx="2" ry="3.2" fill="#fff" opacity=".3" transform="rotate(25 -8 -5)"/>`,
    },
    { // October: pumpkin
      name: 'Pumpkin', face: [0, 1.5, 1], shoulders: 14.5, shoulderY: 0, hips: 5,
      body: `<path d="M-1 -10 q-1 -5 2 -7 l1.6 1.2 q-2 2 -1 5.8z" fill="#5f8a3a"/>
        <ellipse cx="-7.5" cy="1.5" rx="8" ry="11" fill="#f0913a" stroke="#cf7024"/>
        <ellipse cx="7.5" cy="1.5" rx="8" ry="11" fill="#f0913a" stroke="#cf7024"/>
        <ellipse cx="0" cy="1.5" rx="8" ry="11.5" fill="#f39c45" stroke="#cf7024"/>`,
    },
    { // November: acorn
      name: 'Acorn', face: [0, 3, 0.95], shoulders: 11.5, shoulderY: 0, hips: 4,
      body: `<path d="M-11 -4 L11 -4 C11 6 5 13 0 15 C-5 13 -11 6 -11 -4Z" fill="#c98a4b" stroke="#a86d33"/>
        <path d="M-13.5 -3 C-13.5 -14 13.5 -14 13.5 -3Z" fill="#7a5232" stroke="#5e3d23"/>
        <path d="M-9 -9 l4 5 M-4 -11 l5 7 M2 -11.5 l5 6.5 M7 -10 l3.5 4.5" stroke="#5e3d23" stroke-width=".8"/>
        <path d="M0 -11.5 l1.2 -5" stroke="#5e3d23" stroke-width="2" stroke-linecap="round"/>`,
    },
    { // December: Christmas tree
      name: 'Tree', face: [0, 3, 0.9], shoulders: 11.5, shoulderY: 3, hips: 2.5, limb: '#7a5536',
      body: `<rect x="-3" y="9" width="6" height="5" fill="#8a5a35"/>
        <path d="M0 -18 L10 -5 L-10 -5Z" fill="#3f9a5a" stroke="#2e7a44" stroke-linejoin="round"/>
        <path d="M0 -11 L13 2.5 L-13 2.5Z" fill="#3f9a5a" stroke="#2e7a44" stroke-linejoin="round"/>
        <path d="M0 -3 L15.5 11 L-15.5 11Z" fill="#3f9a5a" stroke="#2e7a44" stroke-linejoin="round"/>
        <path d="M0 -24.5 l1.6 3.4 3.7 .4 -2.8 2.5 .8 3.7 -3.3 -1.9 -3.3 1.9 .8 -3.7 -2.8 -2.5 3.7 -.4z" fill="#f6d55c" stroke="#d9b43a" stroke-width=".7"/>
        <circle cx="-10" cy="9" r="1.6" fill="#d9434f"/><circle cx="10" cy="9" r="1.6" fill="#f6d55c"/>
        <circle cx="-4.5" cy="-7.5" r="1.4" fill="#6fb3e0"/><circle cx="5" cy="-1" r="1.4" fill="#d9434f"/>`,
    },
  ];

  // Points used to find where the character touches the floor and walls.
  const HULL = [[-15, 0], [15, 0], [0, -19], [-5, 20], [5, 20], [-11, 13], [11, 13], [-11, -13], [11, -13]];

  // ---------- Faces ----------
  const FACES = {
    normal: `<g class="bd-eyes"><ellipse cx="-3.3" cy="-1" rx="1.3" ry="1.8"/><ellipse cx="3.3" cy="-1" rx="1.3" ry="1.8"/></g>
      <path d="M-2 2.4 Q0 4.2 2 2.4" class="bd-line"/>`,
    surprised: `<g class="bd-eyes"><circle cx="-3.3" cy="-1.2" r="1.9"/><circle cx="3.3" cy="-1.2" r="1.9"/></g>
      <ellipse cx="0" cy="3.6" rx="1.3" ry="1.7"/>`,
    happy: `<path d="M-4.6 -0.4 Q-3.3 -2.6 -2 -0.4 M2 -0.4 Q3.3 -2.6 4.6 -0.4" class="bd-line"/>
      <path d="M-2.8 1.8 Q0 5.4 2.8 1.8Z"/>`,
    dizzy: `<path d="M-4.5 -2.5 l2.4 2.4 m0 -2.4 l-2.4 2.4 M2.1 -2.5 l2.4 2.4 m0 -2.4 l-2.4 2.4" class="bd-line"/>
      <path d="M-2.5 3 q1.25 -1.2 2.5 0 t2.5 0" class="bd-line"/>`,
    oof: `<path d="M-4.6 -1.8 l2.6 1 M4.6 -1.8 l-2.6 1" class="bd-line"/><circle cx="-3.3" cy="0" r=".9"/><circle cx="3.3" cy="0" r=".9"/>
      <path d="M-2 3.6 Q0 2.2 2 3.6" class="bd-line"/>`,
  };

  // ---------- Build ----------
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'buddy');
  svg.setAttribute('viewBox', '-40 -40 80 80');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<g class="bd-root">
      <g class="bd-leg" data-i="0"><line class="bd-limb" x1="0" y1="0" x2="0" y2="${LEG - 1.5}"/><ellipse class="bd-hand" cx="0" cy="${LEG - 1}" rx="2.2" ry="1.3"/></g>
      <g class="bd-leg" data-i="1"><line class="bd-limb" x1="0" y1="0" x2="0" y2="${LEG - 1.5}"/><ellipse class="bd-hand" cx="0" cy="${LEG - 1}" rx="2.2" ry="1.3"/></g>
      <g class="bd-body"></g>
      <g class="bd-face"></g>
      <g class="bd-extra"></g>
      <g class="bd-arm" data-i="0"><line class="bd-limb" x1="0" y1="0" x2="0" y2="${ARM}"/><circle class="bd-hand" cx="0" cy="${ARM}" r="1.7"/></g>
      <g class="bd-arm" data-i="1"><line class="bd-limb" x1="0" y1="0" x2="0" y2="${ARM}"/><circle class="bd-hand" cx="0" cy="${ARM}" r="1.7"/></g>
      <circle class="bd-hit" cx="0" cy="0" r="17"/>
    </g>`;
  const $ = (s) => svg.querySelector(s);
  const root = $('.bd-root'), bodyG = $('.bd-body'), faceG = $('.bd-face'), extraG = $('.bd-extra');
  const arms = [...svg.querySelectorAll('.bd-arm')], legs = [...svg.querySelectorAll('.bd-leg')];

  let ch = null, month = -1;
  function setMonth(m) {
    if (m === month) return;
    const first = month === -1;
    month = m;
    ch = CHARACTERS[m];
    bodyG.innerHTML = ch.body;
    extraG.innerHTML = ch.extra || '';
    svg.style.setProperty('--bd-limb', ch.limb || '');
    shownFace = null;
    // A new face for a new month: a little hop to show it off.
    if (!first && mode === 'idle') { vy = -300; mode = 'air'; setFace('happy', 0.9); }
  }

  // ---------- State ----------
  let x = 0, y = 0, vx = 0, vy = 0, a = 0, w = 0;    // position, velocity, angle, spin
  let mode = 'idle';                                  // idle | held | air | ground | walk
  let homeX = 0, floor = 0, ready = false;
  let squash = 0, squashV = 0, flail = 0, t = 0, groundT = 0, walkPhase = 0;
  let accX = 0, accY = 0;                             // smoothed acceleration (for limbs)
  const limb = [0, 0, 0, 0], limbV = [0, 0, 0, 0];    // arm L, arm R, leg L, leg R
  let grab = null;                                    // { lx, ly, len, px, py, at, moved, spun }
  let face = 'normal', faceUntil = 0, shownFace = null, blinkAt = 2, dizzy = 0;
  let lookX = 0, lookY = 0, mouseX = -1, mouseY = -1;

  const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  function setFace(f, secs = 0) { face = f; faceUntil = secs ? t + secs : 0; }

  function measure() {
    const bar = document.querySelector('.statusbar'), ver = document.getElementById('app-version');
    if (!bar || !ver) return false;
    floor = bar.getBoundingClientRect().top;
    const r = ver.getBoundingClientRect();
    homeX = r.left + r.width / 2;
    return r.width > 0;
  }

  // Extents of the rotated character, relative to its centre.
  function extents() {
    const c = Math.cos(a), s = Math.sin(a);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const [lx, ly] of HULL) {
      const px = lx * c - ly * s, py = lx * s + ly * c;
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    return { minX, maxX, minY, maxY };
  }

  // ---------- Physics ----------
  function step(dt) {
    t += dt;
    const pvx = vx, pvy = vy;
    if (mode === 'held') {
      // A pendulum hanging from the cursor: gravity pulls the body, the grab point
      // holds it at a fixed distance. Swing and spin fall out of that.
      const ox = x, oy = y, oa = a;
      x += vx * dt; y += vy * dt + G * dt * dt;
      let dx = x - grab.px, dy = y - grab.py;
      const d = Math.hypot(dx, dy) || 1;
      x = grab.px + dx / d * grab.len; y = grab.py + dy / d * grab.len;
      vx = (x - ox) / dt * 0.996; vy = (y - oy) / dt * 0.996;
      // Body angle: the grab point sits where it was grabbed on the body.
      a = Math.atan2(grab.py - y, grab.px - x) - Math.atan2(grab.ly, grab.lx);
      w = wrap(a - oa) / dt;
      grab.spun += Math.abs(wrap(a - oa));
    } else {
      vy += G * dt;
      x += vx * dt; y += vy * dt; a += w * dt;
      vx *= 0.9995; w *= 0.999;
      const e = extents();
      const W = window.innerWidth;
      let onFloor = false;
      if (y + e.maxY >= floor) {
        y = floor - e.maxY;
        onFloor = true;
        if (vy > 260) {           // bounce
          const hit = vy;
          vy = -vy * 0.42; vx *= 0.78;
          w = w * 0.5 + vx / 30;
          squashV -= Math.min(9, hit / 260);
          flail = 1;
          if (hit > 900 && face !== 'dizzy') setFace('oof', 0.8);
        } else vy = 0;
      }
      if (x + e.minX < 0) { x = -e.minX; vx = Math.abs(vx) * 0.5; w *= -0.6; flail = Math.max(flail, 0.6); }
      if (x + e.maxX > W) { x = W - e.maxX; vx = -Math.abs(vx) * 0.5; w *= -0.6; flail = Math.max(flail, 0.6); }
      if (y + e.minY < 0) { y = -e.minY; vy = Math.abs(vy) * 0.4; }

      if (onFloor && vy === 0) {
        vx *= Math.exp(-6 * dt);
        if (mode === 'air') { mode = 'ground'; groundT = 0; }
      }
      if (mode === 'ground' || mode === 'idle' || mode === 'walk') {
        a = wrap(a);
        const lying = Math.abs(a) > 0.04 || Math.abs(w) > 0.4;
        groundT += dt;
        // Lie there a moment (longer if dizzy), then get back up.
        if (!lying || groundT > (dizzy > 0 ? 1.3 : 0.45)) w += (-70 * a - 11 * w) * dt;
        else w *= Math.exp(-8 * dt);
        if (mode === 'ground' && !lying && Math.abs(vx) < 15 && groundT > 0.6) {
          a = 0; w = 0;
          mode = Math.abs(x - homeX) > 3 ? 'walk' : 'idle';
        }
        if (mode === 'walk') {
          const dir = Math.sign(homeX - x);
          const dist = Math.abs(homeX - x), speed = Math.min(170, 45 + dist * 0.35); // hurries when far away
          x += dir * Math.min(dist, speed * dt);
          walkPhase += dt * (8 + speed / 15);
          if (Math.abs(homeX - x) < 1.5) { x = homeX; mode = 'idle'; walkPhase = 0; }
        }
      }
    }
    // Smoothed acceleration, for how the limbs swing.
    const ax = (vx - pvx) / dt, ay = (vy - pvy) / dt;
    accX += (Math.max(-6000, Math.min(6000, ax)) - accX) * 0.25;
    accY += (Math.max(-6000, Math.min(6000, ay)) - accY) * 0.25;
    if (mode !== 'held' && mode !== 'air') { accX *= 0.8; accY *= 0.8; }

    // Squash and stretch.
    squashV += (-320 * squash - 14 * squashV) * dt;
    squash += squashV * dt;
    flail = Math.max(0, flail - dt * 0.9);
    dizzy = Math.max(0, dizzy - dt);

    // Limbs hang along "felt" gravity (gravity minus acceleration): spin it
    // and they swing outward, throw it and they trail behind.
    const gx = -accX, gy = G - accY;
    const down = Math.atan2(-gx, gy) - a;
    const grounded = mode === 'idle' || mode === 'walk' || (mode === 'ground' && Math.abs(wrap(a)) < 0.3);
    for (let i = 0; i < 4; i++) {
      const isArm = i < 2, side = i % 2 === 0 ? 1 : -1;
      let target;
      if (isArm) target = wrap(down) + side * 0.3;
      else target = grounded ? 0 : Math.max(-1.3, Math.min(1.3, wrap(down))) + side * 0.15;
      if (mode === 'walk') target += (isArm ? -1 : 1) * Math.sin(walkPhase + (i % 2) * Math.PI) * (isArm ? 0.5 : 0.45);
      if (flail > 0) target += flail * Math.sin(t * (isArm ? 23 : 19) + i * 1.7) * (isArm ? 1.5 : 0.8);
      const k = isArm ? 220 : 420, c = isArm ? 9 : 18;
      limbV[i] += (k * wrap(target - limb[i]) - c * limbV[i]) * dt;
      limb[i] += limbV[i] * dt;
    }
  }

  // ---------- Drawing ----------
  function draw() {
    let f = face;
    if (faceUntil && t > faceUntil) { face = 'normal'; faceUntil = 0; f = 'normal'; }
    if (dizzy > 0) f = 'dizzy';
    else if (mode === 'held' || (mode === 'air' && !faceUntil)) f = 'surprised';
    if (f !== shownFace) {
      shownFace = f;
      faceG.innerHTML = FACES[f];
      faceG.setAttribute('transform', `translate(${ch.face[0]} ${ch.face[1]}) scale(${ch.face[2]})`);
    }
    // Blink now and then; look toward the cursor when standing.
    const eyes = faceG.querySelector('.bd-eyes');
    if (eyes) {
      if (t > blinkAt + 0.13) blinkAt = t + 2 + Math.random() * 4;
      const blink = t > blinkAt ? 0.12 : 1;
      if (mouseX >= 0 && mode === 'idle') {
        const dx = mouseX - x, dy = mouseY - y, d = Math.hypot(dx, dy) || 1;
        lookX += (dx / d * 1 - lookX) * 0.15; lookY += (dy / d * 0.8 - lookY) * 0.15;
      } else { lookX *= 0.85; lookY *= 0.85; }
      eyes.setAttribute('transform', `translate(${lookX.toFixed(2)} ${(lookY - 1).toFixed(2)}) scale(1 ${blink}) translate(0 1)`);
    }
    const breathe = mode === 'idle' ? Math.sin(t * 2.2) * 0.02 : 0;
    const bob = mode === 'walk' ? -Math.abs(Math.sin(walkPhase)) * 1.5 : 0;
    const sy = 1 + squash * 0.06 + breathe, sx = 1 - squash * 0.04 - breathe * 0.5;
    svg.style.transform = `translate(${(x - 40).toFixed(1)}px, ${(y - 40 + bob).toFixed(1)}px)`;
    root.setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(2)}) translate(0 20) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 -20)`);
    const deg = (v) => (v * 180 / Math.PI).toFixed(1);
    arms[0].setAttribute('transform', `translate(${-ch.shoulders} ${ch.shoulderY}) rotate(${deg(limb[0])})`);
    arms[1].setAttribute('transform', `translate(${ch.shoulders} ${ch.shoulderY}) rotate(${deg(limb[1])})`);
    legs[0].setAttribute('transform', `translate(${-ch.hips} ${HIP_Y}) rotate(${deg(limb[2])})`);
    legs[1].setAttribute('transform', `translate(${ch.hips} ${HIP_Y}) rotate(${deg(limb[3])})`);
  }

  // ---------- Loop ----------
  let last = 0, acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- Grabbing and throwing ----------
  $('.bd-hit').addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    $('.bd-hit').setPointerCapture(e.pointerId);
    // Where on the body it was grabbed, in the body's own coordinates.
    const dx = e.clientX - x, dy = e.clientY - y, c = Math.cos(-a), s = Math.sin(-a);
    let lx = dx * c - dy * s, ly = dx * s + dy * c;
    let len = Math.hypot(lx, ly);
    if (len < 12) { // grabbed near the middle: hold it from just above
      if (len < 1) { lx = 0; ly = -1; len = 1; }
      lx = lx / len * 12; ly = ly / len * 12; len = 12;
    }
    grab = { lx, ly, len, px: e.clientX, py: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now(), moved: false, spun: 0 };
    vx = 0; vy = 0; w = 0;
    mode = 'held';
    document.documentElement.classList.add('buddy-held');
  });
  $('.bd-hit').addEventListener('pointermove', (e) => {
    if (!grab) return;
    grab.px = e.clientX; grab.py = e.clientY;
    if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 5) grab.moved = true;
  });
  function release() {
    if (!grab) return;
    const click = !grab.moved && performance.now() - grab.at < 300;
    if (grab.spun > Math.PI * 6) dizzy = 2.6; // three turns or more
    grab = null;
    document.documentElement.classList.remove('buddy-held');
    mode = 'air';
    if (click) { vx = 0; vy = -380; w = 0; setFace('happy', 1.2); flail = 0.5; return; }
    const sp = Math.hypot(vx, vy), max = 2800;
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    flail = Math.min(1, 0.4 + sp / 1500);
  }
  $('.bd-hit').addEventListener('pointerup', release);
  $('.bd-hit').addEventListener('pointercancel', release);
  addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; }, { passive: true });

  addEventListener('resize', () => {
    measure();
    if (mode === 'idle') { x = homeX; y = floor - 20; }
    x = Math.min(Math.max(x, 16), window.innerWidth - 16);
  });

  function start() {
    if (ready) return;
    if (!measure()) { setTimeout(start, 300); return; }
    ready = true;
    if (month === -1) setMonth(new Date().getMonth());
    x = homeX; y = floor - 20;
    document.body.append(svg);
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // The bottom bar can move (window resized, fonts loaded): keep home in step.
  setInterval(() => { if (ready) { const ox = homeX; measure(); if (mode === 'idle' && Math.abs(ox - homeX) > 0.5) mode = 'walk'; } }, 1000);

  window.TallyBuddy = { setMonth };
})();
