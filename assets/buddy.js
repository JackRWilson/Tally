/* Tally buddy: a small character sitting on the bottom bar, above the version
   number. A different one each month. It keeps itself busy with little routines
   (strolls along the bar with stops, waves, scratches its head, stretches, swings
   its legs, turns to look at the tasks) plus a few month specials (June's beach
   ball puts on sunglasses; July's firework lights up; every month has one).
   It has coffee in the morning, a night cap at night, dozes off when you're
   away, cheers when today's tasks are all done, and holds a sticky note on the
   Notes page. Grab it and it dangles
   from where you hold it (spin it and it swings out); throw it and it flies,
   bounces, flails and gets back up. Click it and it hops. Settings can turn it off. */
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

  const fan = (cx, cy, d, n, from, to, colors) => Array.from({ length: n }, (_, i) => {
    const deg = from + (to - from) * i / (n - 1), t = deg * Math.PI / 180;
    const fx = (cx + Math.cos(t) * d).toFixed(1), fy = (cy + Math.sin(t) * d).toFixed(1);
    return `<ellipse cx="${fx}" cy="${fy}" rx="3.6" ry="8.5" transform="rotate(${(deg + 90).toFixed(0)} ${fx} ${fy})" fill="${colors[i % colors.length]}" stroke="#7a4a26" stroke-width=".6"/>`;
  }).join('');

  const CHARACTERS = [
    { // January: snowman
      name: 'Snowman', face: [0, -10, 0.8], shoulders: 9, shoulderY: -1, hips: 5, limb: '#7a5536', special: ['sneeze'],
      hat: `<rect x="-6.5" y="-18.5" width="13" height="2.2" rx="1" fill="#2c2c30"/>
        <rect x="-4.3" y="-25" width="8.6" height="7" rx="1.2" fill="#2c2c30"/>
        <rect x="-4.3" y="-20.4" width="8.6" height="1.5" fill="#d0675f"/>`,
      body: `<circle cx="0" cy="4" r="10" fill="#f4f6fa" stroke="#c3ccd8"/>
        <circle cx="0" cy="-10" r="7.5" fill="#f4f6fa" stroke="#c3ccd8"/>
        <path d="M-6.8 -4.6 Q0 -2 6.8 -4.6 L6.6 -1.8 Q0 0.8 -6.6 -1.8Z" fill="#d0675f"/>
        <path d="M2.5 -2.2 l1.6 7 l2.8 -0.8 l-1.4 -6.6z" fill="#b9534c"/>
        <circle cx="0" cy="3" r="1" fill="#3a3a3f"/><circle cx="0" cy="7.5" r="1" fill="#3a3a3f"/>`,
      extra: `<path d="M0 -9.4 l5.5 1.4 l-5.5 1.1z" fill="#f0913a"/>`,
    },
    { // February: heart
      name: 'Heart', face: [0, -3, 1], shoulders: 14, shoulderY: -3, hips: 3.5, special: ['hearts'],
      body: `<path d="M0 14 C-5 9 -16 2 -16 -6 C-16 -13 -9 -16 -4 -14 C-2 -13 -1 -12 0 -10 C1 -12 2 -13 4 -14 C9 -16 16 -13 16 -6 C16 2 5 9 0 14Z" fill="#e8708a" stroke="#c9506b"/>
        <ellipse cx="-9" cy="-8" rx="3" ry="2" fill="#fff" opacity=".35" transform="rotate(-30 -9 -8)"/>`,
    },
    { // March: four-leaf clover
      name: 'Clover', face: [0, -3, 0.85], shoulders: 13, shoulderY: -1, hips: 3, limb: '#3f7f47', special: ['lucky'],
      body: `<path d="M0 3 Q1 9 3.5 13" stroke="#43894b" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="-6.5" cy="-9.5" r="7" fill="#62b06a" stroke="#43894b"/>
        <circle cx="6.5" cy="-9.5" r="7" fill="#62b06a" stroke="#43894b"/>
        <circle cx="-6.5" cy="3.5" r="7" fill="#62b06a" stroke="#43894b"/>
        <circle cx="6.5" cy="3.5" r="7" fill="#62b06a" stroke="#43894b"/>
        <circle cx="0" cy="-3" r="7.5" fill="#62b06a"/>
        <path d="M-10.5 -13.5 l3 3 M10.5 -13.5 l-3 3 M-10.5 7.5 l3 -3 M10.5 7.5 l-3 -3" stroke="#43894b" stroke-width=".9" stroke-linecap="round"/>`,
    },
    { // April: raindrop
      name: 'Raindrop', face: [0, 2, 1], shoulders: 12.5, shoulderY: 1, hips: 5, special: ['puddle'],
      body: `<path d="M0 -20 C5 -11 13 -6 13 1 A13 13 0 0 1 -13 1 C-13 -6 -5 -11 0 -20Z" fill="#7cb8e8" stroke="#4f8fc4"/>
        <ellipse cx="-6.5" cy="-3" rx="2" ry="3.5" fill="#fff" opacity=".45" transform="rotate(20 -6.5 -3)"/>`,
    },
    { // May: flower
      name: 'Flower', face: [0, -3, 0.82], shoulders: 13, shoulderY: 0, hips: 3, limb: '#4f8a46', special: ['butterfly'],
      body: `${petals(0, -3, 6, 9, 6, '#f3a6c8', '#d77fa6')}<circle cx="0" cy="-3" r="7.5" fill="#f6d55c" stroke="#d9b43a"/>`,
    },
    { // June: beach ball
      name: 'Beach ball', face: [0, 0, 0.95], shoulders: 12.5, shoulderY: 1, hips: 4.5, special: ['shades'],
      body: `<clipPath id="bd-ball"><circle cx="0" cy="-1" r="13.5"/></clipPath>
        <circle cx="0" cy="-1" r="13.5" fill="#f6d55c"/>
        <g clip-path="url(#bd-ball)">
          <ellipse cx="-12" cy="-1" rx="7.5" ry="16" fill="#e0524f"/>
          <ellipse cx="12" cy="-1" rx="7.5" ry="16" fill="#4f8fd6"/>
        </g>
        <circle cx="0" cy="-1" r="13.5" fill="none" stroke="#00000030"/>
        <circle cx="0" cy="-13.4" r="2" fill="#fbfbf7" stroke="#00000030" stroke-width=".6"/>
        <ellipse cx="-7" cy="-8" rx="2.4" ry="1.4" fill="#fff" opacity=".5" transform="rotate(-35 -7 -8)"/>`,
    },
    { // July: firework
      name: 'Firework', face: [0, 1.5, 0.9], shoulders: 8.5, shoulderY: -1, hips: 4, special: ['fuse', 'launch'], wick: [12.5, 16],
      body: `<path d="M6 11 q5 0 6.5 5" stroke="#6b4a2b" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <rect x="-8.5" y="-11" width="17" height="24" rx="2.5" fill="#d9434f" stroke="#a92f3a"/>
        <rect x="-8.5" y="-7.5" width="17" height="2.2" fill="#f6d55c"/>
        <rect x="-8.5" y="8.5" width="17" height="2.2" fill="#f6d55c"/>
        <path d="M-9.5 -10.5 L0 -23 L9.5 -10.5Z" fill="#b8323e" stroke="#a92f3a" stroke-linejoin="round"/>
        <path d="M-2.5 -19.7 L0 -23 L2.5 -19.7Z" fill="#f6d55c"/>
        <ellipse cx="-5" cy="0" rx="1.3" ry="5" fill="#fff" opacity=".25"/>`,
    },
    { // August: ice cream cone
      name: 'Ice cream', face: [0, -8, 0.9], shoulders: 10, shoulderY: -5, hips: 2.5, limb: '#a87a45', special: ['melt'],
      body: `<path d="M-8.5 -2 L8.5 -2 L0 14 Z" fill="#e2b071" stroke="#c08d4f" stroke-linejoin="round"/>
        <path d="M-5 -2 L3 11 M0 -2 L5.5 6 M5 -2 L-3 11 M0 -2 L-5.5 6" stroke="#c08d4f" stroke-width=".8"/>
        <circle cx="0" cy="-8" r="9.5" fill="#f7f0da" stroke="#d8c99b"/>
        <path d="M-9.4 -5 Q-7 -1 -4.5 -3.5 Q-2 0 1 -3 Q4 0.5 6 -3.2 Q8 -1 9.4 -5" fill="#f7f0da" stroke="#d8c99b"/>
        <circle cx="-4" cy="-11" r=".5" fill="#3b2a1e"/><circle cx="3.5" cy="-13" r=".5" fill="#3b2a1e"/><circle cx="5" cy="-7.5" r=".5" fill="#3b2a1e"/>
        <circle cx="0" cy="-19" r="2.6" fill="#d9434f"/><path d="M0 -21.5 q1 -3 3 -4" stroke="#5c8a3a" stroke-width="1" fill="none"/>`,
    },
    { // September: maple leaf (broad, with big lower lobes)
      name: 'Maple leaf', face: [0, -4, 0.85], shoulders: 10.5, shoulderY: -1, hips: 2.5, limb: '#a8451c', special: ['gust'],
      body: `<path d="M0 8 L0 14.5" stroke="#a8451c" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M0 -21 L2 -17.5 L4.2 -18.6 L3.6 -12.5 L8 -15.6 L8.4 -12.6 L13.2 -14.6 L12 -10 L16.8 -8.6 L13.6 -6 L15 -3.4 L9.6 -1.6 L14.4 1.4 L12.6 3.6 L14 7.4 L8.2 6.2 L7.2 9.4 L3.2 7.6 L1 8.8 L-1 8.8 L-3.2 7.6 L-7.2 9.4 L-8.2 6.2 L-14 7.4 L-12.6 3.6 L-14.4 1.4 L-9.6 -1.6 L-15 -3.4 L-13.6 -6 L-16.8 -8.6 L-12 -10 L-13.2 -14.6 L-8.4 -12.6 L-8 -15.6 L-3.6 -12.5 L-4.2 -18.6 L-2 -17.5Z" fill="#e8692f" stroke="#b94a1a" stroke-linejoin="round"/>
        <path d="M0 8.5 V1.5 M0 -10.5 V-17.5 M4.2 -2 L15 -8 M-4.2 -2 L-15 -8 M3.2 2.5 L12.6 6.4 M-3.2 2.5 L-12.6 6.4 M8.8 -5 L11.8 -12 M-8.8 -5 L-11.8 -12" stroke="#b94a1a" stroke-width=".8" stroke-linecap="round" fill="none"/>`,
    },
    { // October: pumpkin
      name: 'Pumpkin', face: [0, 1.5, 1], shoulders: 14.5, shoulderY: 0, hips: 5, special: ['glow'], glowsAtNight: true,
      body: `<path d="M-1 -10 q-1 -5 2 -7 l1.6 1.2 q-2 2 -1 5.8z" fill="#5f8a3a"/>
        <ellipse cx="-7.5" cy="1.5" rx="8" ry="11" fill="#f0913a" stroke="#cf7024"/>
        <ellipse cx="7.5" cy="1.5" rx="8" ry="11" fill="#f0913a" stroke="#cf7024"/>
        <ellipse cx="0" cy="1.5" rx="8" ry="11.5" fill="#f39c45" stroke="#cf7024"/>`,
    },
    { // November: turkey
      name: 'Turkey', face: [0, -1, 0.95], shoulders: 10, shoulderY: 2, hips: 4, limb: '#d98a3a', special: ['gobble'],
      back: fan(0, 1, 12, 7, -170, -10, ['#c0392b', '#e67e22', '#f1c40f', '#a0522d']),
      body: `<circle cx="0" cy="1" r="10.5" fill="#8b5a33" stroke="#6b4325"/>
        <path d="M-6 6 q6 5 12 0" stroke="#6b4325" stroke-width=".8" fill="none"/>`,
      extra: `<path d="M-1.8 1 L1.8 1 L0 4.2Z" fill="#f0a23a" stroke="#c97f1f" stroke-width=".5" stroke-linejoin="round"/>
        <path d="M1.2 2.4 q2.6 2.4 .6 5.2 q-1.6 -1.4 -.6 -5.2z" fill="#d9434f"/>`,
    },
    { // December: Christmas tree
      name: 'Tree', face: [0, 3, 0.9], shoulders: 11.5, shoulderY: 3, hips: 2.5, limb: '#7a5536', special: ['twinkle'],
      body: `<rect x="-3" y="9" width="6" height="5" fill="#8a5a35"/>
        <path d="M0 -18 L10 -5 L-10 -5Z" fill="#3f9a5a" stroke="#2e7a44" stroke-linejoin="round"/>
        <path d="M0 -11 L13 2.5 L-13 2.5Z" fill="#3f9a5a" stroke="#2e7a44" stroke-linejoin="round"/>
        <path d="M0 -3 L15.5 11 L-15.5 11Z" fill="#3f9a5a" stroke="#2e7a44" stroke-linejoin="round"/>
        <path class="bd-star" d="M0 -24.5 l1.6 3.4 3.7 .4 -2.8 2.5 .8 3.7 -3.3 -1.9 -3.3 1.9 .8 -3.7 -2.8 -2.5 3.7 -.4z" fill="#f6d55c" stroke="#d9b43a" stroke-width=".7"/>
        <circle class="bd-orn" cx="-10" cy="9" r="1.6" fill="#d9434f"/><circle class="bd-orn" cx="10" cy="9" r="1.6" fill="#f6d55c"/>
        <circle class="bd-orn" cx="-4.5" cy="-7.5" r="1.4" fill="#6fb3e0"/><circle class="bd-orn" cx="5" cy="-1" r="1.4" fill="#d9434f"/>`,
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
    sleep: `<path d="M-4.6 -0.6 Q-3.3 0.8 -2 -0.6 M2 -0.6 Q3.3 0.8 4.6 -0.6" class="bd-line"/><path d="M-1.2 3 h2.4" class="bd-line"/>`,
    yawn: `<path d="M-4.6 -1 h2.6 M2 -1 h2.6" class="bd-line"/><ellipse cx="0" cy="3.4" rx="1.8" ry="2.4"/>`,
    oof: `<path d="M-4.6 -1.8 l2.6 1 M4.6 -1.8 l-2.6 1" class="bd-line"/><circle cx="-3.3" cy="0" r=".9"/><circle cx="3.3" cy="0" r=".9"/>
      <path d="M-2 3.6 Q0 2.2 2 3.6" class="bd-line"/>`,
  };


  // ---------- Build ----------
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'buddy');
  svg.setAttribute('viewBox', '-40 -40 80 80');
  svg.setAttribute('aria-hidden', 'true');
  const LEG_SVG = `<g class="bd-leg-in"><line class="bd-limb" x1="0" y1="0" x2="0" y2="${LEG - 1.5}"/><ellipse class="bd-hand" cx="0" cy="${LEG - 1}" rx="2.2" ry="1.3"/></g>`;
  const ARM_SVG = `<line class="bd-limb" x1="0" y1="0" x2="0" y2="${ARM}"/><circle class="bd-hand" cx="0" cy="${ARM}" r="1.7"/>`;
  // Things it can hold: a coffee mug or a sticky note in the right hand. On the
  // Notes page in the morning the sticky takes the right hand and the mug moves
  // to the left one.
  const MUG_SVG = (cls) => `<g class="bd-prop ${cls}"><rect x="-2.7" y="-1" width="5.4" height="6" rx=".9" fill="#f4f1ea" stroke="#b9b2a6" stroke-width=".6"/>
      <path d="M2.7 .4 q2.3 0 2.3 1.9 q0 1.9 -2.3 1.9" stroke="#b9b2a6" stroke-width="1" fill="none"/><rect x="-2.2" y="-.6" width="4.4" height="1.1" fill="#6b4a2b"/></g>`;
  const PROPS_SVG = `${MUG_SVG('bd-mug')}
    <g class="bd-prop bd-sticky"><rect x="-3.4" y="-1.6" width="6.8" height="6.8" rx=".6" fill="#f6e27a" stroke="#d9c04f" stroke-width=".5"/>
      <path d="M-2.2 .6 h4.4 M-2.2 2.3 h3.4" stroke="#b89f3a" stroke-width=".5"/></g>`;
  svg.innerHTML = `<g class="bd-root">
      <g class="bd-back"></g>
      <g class="bd-leg">${LEG_SVG}</g><g class="bd-leg">${LEG_SVG}</g>
      <g class="bd-body"></g>
      <g class="bd-hat"></g>
      <g class="bd-face"></g>
      <g class="bd-extra"></g>
      <g class="bd-shades"><path d="M-6.4 -2.8 h5.2 v1.2 q0 2.8 -2.6 2.8 q-2.6 0 -2.6 -2.8z M1.2 -2.8 h5.2 v1.2 q0 2.8 -2.6 2.8 q-2.6 0 -2.6 -2.8z" fill="#1d1d22"/>
        <path d="M-1.4 -2.3 h2.8" stroke="#1d1d22" stroke-width="1"/><path d="M-5.4 -2 h1.6 M2.2 -2 h1.6" stroke="#fff" stroke-width=".6" opacity=".55"/></g>
      <g class="bd-cap"><path d="M-7 0 Q-6 -9 4 -12 Q9 -13 11 -7.5 Q6 -9 7 0Z" fill="#5b6fd0" stroke="#3f4fa8" stroke-width=".6"/>
        <path d="M-3.5 -5.5 Q1 -8.5 5.5 -9.6" stroke="#8fa0ea" stroke-width="1.2" fill="none"/>
        <rect x="-7.6" y="-1.6" width="15.2" height="3.2" rx="1.6" fill="#f4f1ea"/><circle cx="11" cy="-7.5" r="2.1" fill="#f4f1ea"/></g>
      <g class="bd-arm">${ARM_SVG}<g class="bd-props-l">${MUG_SVG('bd-mug-l')}</g></g><g class="bd-arm">${ARM_SVG}<g class="bd-props">${PROPS_SVG}</g></g>
      <circle class="bd-hit" cx="0" cy="-1" r="24"/>
    </g>`;
  const $ = (s) => svg.querySelector(s);
  const root = $('.bd-root'), bodyG = $('.bd-body'), backG = $('.bd-back'), hatG = $('.bd-hat'), faceG = $('.bd-face');
  const extraG = $('.bd-extra'), shadesG = $('.bd-shades'), capG = $('.bd-cap'), propsG = $('.bd-props'), hit = $('.bd-hit');
  const mugG = $('.bd-mug'), stickyG = $('.bd-sticky'), propsLG = $('.bd-props-l'), mugLG = $('.bd-mug-l');
  const arms = [...svg.querySelectorAll('.bd-arm')], legs = [...svg.querySelectorAll('.bd-leg')];
  const legsIn = [...svg.querySelectorAll('.bd-leg-in')];
  // Sparks, smoke, hearts, puddles and butterflies live on their own layer over the page.
  const fxLayer = document.createElementNS(NS, 'svg');
  fxLayer.setAttribute('class', 'buddy-fx');
  fxLayer.setAttribute('aria-hidden', 'true');
  fxLayer.innerHTML = `<ellipse class="bd-puddle" rx="0" ry="0" fill="#7cb8e8" opacity="0"/>
    <g class="bd-fly" style="display:none"><ellipse class="bd-wing" cx="-2.6" cy="0" rx="2.8" ry="3.6" fill="#f2a1c8" stroke="#c76f9c" stroke-width=".5"/>
      <ellipse class="bd-wing" cx="2.6" cy="0" rx="2.8" ry="3.6" fill="#f2a1c8" stroke="#c76f9c" stroke-width=".5"/>
      <ellipse cx="0" cy=".5" rx=".7" ry="3" fill="#5b3b2a"/></g>`;
  const puddleEl = fxLayer.querySelector('.bd-puddle'), flyEl = fxLayer.querySelector('.bd-fly');
  const wings = [...fxLayer.querySelectorAll('.bd-wing')];

  // How the night cap sits on each character: x, y (where the brim goes), tilt, size.
  const CAP = [
    [0, -15.5, -8, 0.95],  // snowman (the top hat comes off for it)
    [0, -12.5, -6, 1.2],   // heart: across both bumps
    [0, -13.5, -6, 1.25],  // clover
    [0, -12, -5, 1.1],     // raindrop: over the tip
    [0, -14.5, -8, 1.05],  // flower: on the top petal
    [0, -11.5, -8, 1.3],   // beach ball
    [0, -14, -5, 1],       // firework: over the cone
    [0, -14.5, -8, 1.05],  // ice cream: over the cherry
    [0, -13.5, -6, 0.95],  // maple leaf: on the top lobe
    [0, -7.5, -6, 1.3],    // pumpkin: over the stem
    [0, -7, -6, 1.05],     // turkey
    [0, -11.5, -5, 1.1],   // tree (the star comes off for it)
  ];

  let ch = CHARACTERS[new Date().getMonth()], month = -1;
  function setMonth(m) {
    if (m === month) return;
    const first = month === -1;
    month = m;
    ch = CHARACTERS[m];
    bodyG.innerHTML = ch.body;
    backG.innerHTML = ch.back || '';
    hatG.innerHTML = ch.hat || '';
    extraG.innerHTML = ch.extra || '';
    svg.style.setProperty('--bd-limb', ch.limb || '');
    const [cx, cy, ct, cs] = CAP[m];
    capG.setAttribute('transform', `translate(${cx} ${cy}) rotate(${ct}) scale(${cs})`);
    shownFace = null;
    shadesGoal = 0; shadesAmt = 0;
    if (!first) {
      squashV -= 5; setFace('happy', 1); // a new face for a new month
      if (mode === 'calm' && SPECIALS.includes(act)) { plan = []; advance(); }
    }
  }

  // ---------- State ----------
  let x = 0, y = 0, vx = 0, vy = 0, a = 0, w = 0;    // position, velocity, angle, spin
  let mode = 'calm';                                  // calm | held | air | ground | rocket
  let homeX = 0, floor = 0, ready = false, enabled = true;
  let squash = 0, squashV = 0, flail = 0, t = 0, groundT = 0;
  let accX = 0, accY = 0;                             // smoothed acceleration (for limbs)
  const limb = [0, 0, 0, 0], limbV = [0, 0, 0, 0];    // arm L, arm R, leg L, leg R
  let grab = null, played = false;
  let face = 'normal', faceUntil = 0, shownFace = null, blinkAt = 2, dizzy = 0, charUntil = 0;
  let lookX = 0, lookY = 0, mouseX = -1, mouseY = -1;
  // Calm life on the bar: a plan of small steps (walk, pause, wave, sit…).
  let plan = [], act = 'sit', actT = 0, actDur = 6;
  let sit = 1, sitGoal = 1, lean = -0.22, leanGoal = -0.22;
  let walking = false, targetX = 0, walkPhase = 0, hopY = 0;
  let swing = 0, swingUntil = 0, swingPhase = 0, turn = 0, twirl = 0, wasNear = false, nearLeftAt = -99;
  let shadesAmt = 0, shadesGoal = 0, shadesUntil = 0;
  let rocketT = 0, rocketDir = 1;
  let hatY = 0, hatVy = 0, hatR = 0, hatW = 0, tail = 0, tailGoal = 0, emitT = 0;
  // prop: what the right hand holds ('mug' | 'sticky' | null); propL: the left hand
  // ('mug' | null); capOn: wearing the night cap. Kept apart so going to the Notes
  // page (sticky) never takes away the cap or the coffee.
  let prop = null, propL = null, capOn = false, lastActive = performance.now();

  const SPECIALS = ['sneeze', 'hearts', 'lucky', 'puddle', 'butterfly', 'shades', 'unshades', 'fuse', 'launch', 'melt', 'gust', 'glow', 'gobble', 'twinkle'];
  const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function setFace(f, secs = 0) { face = f; faceUntil = secs ? t + secs : 0; }
  /** A point on the body (local coordinates) in page coordinates. */
  const toWorld = (lx, ly) => [x + lx * Math.cos(a) - ly * Math.sin(a), y + lx * Math.sin(a) + ly * Math.cos(a)];
  /** Arm angle that points from a shoulder at (sx, sy) toward (px, py). */
  const aim = (sx, sy, px, py) => Math.atan2(-(px - sx), py - sy);
  /** The right hand, in page coordinates. */
  const rightHand = () => toWorld(ch.shoulders - Math.sin(limb[1]) * ARM, ch.shoulderY + Math.cos(limb[1]) * ARM);
  const leftHand = () => toWorld(-ch.shoulders - Math.sin(limb[0]) * ARM, ch.shoulderY + Math.cos(limb[0]) * ARM);
  /** Height of hops at time tt for a list of [start, duration, height]. */
  const hops = (tt, list) => { for (const [s, d, h] of list) if (tt >= s && tt < s + d) { const p = (tt - s) / d; return 4 * h * p * (1 - p); } return 0; };
  const hour = () => new Date().getHours();
  const isNight = () => { const h = hour(); return h >= 21 || h < 5; };
  const isMorning = () => { const h = hour(); return h >= 5 && h < 10; };
  const idleSecs = () => (performance.now() - lastActive) / 1000;
  const base = () => floor;   // what it's standing on: the bar

  // A page can give it somewhere else to stand (the phone page does):
  // window.TallyBuddyHost = { floor() -> y, home() -> x, page() -> 'notes' | 'calendar' }.
  const host = () => window.TallyBuddyHost || null;
  function measure() {
    const h = host();
    if (h) { floor = h.floor(); homeX = h.home(); return floor > 0; }
    const bar = document.querySelector('.statusbar'), ver = document.getElementById('app-version');
    if (!bar || !ver) return false;
    floor = bar.getBoundingClientRect().top;
    const r = ver.getBoundingClientRect();
    homeX = r.left + r.width / 2;
    return r.width > 0;
  }

  /** Stretches of the bar with no buttons under them, so sitting there blocks nothing. */
  function freeSpans() {
    const bar = document.querySelector('.statusbar'), W = window.innerWidth;
    const blocks = host() ? [] : [...bar.querySelectorAll('button, input, select, a')]
      .map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0)
      .map((r) => [r.left - 26, r.right + 26]);
    blocks.push([-1e9, 30], [W - 30, 1e9]);
    blocks.sort((p, q) => p[0] - q[0]);
    const free = [];
    let cur = -1e9;
    for (const [l, r] of blocks) { if (l > cur) free.push([cur, l]); cur = Math.max(cur, r); }
    return free.filter(([l, r]) => r - l > 4);
  }
  /** Anywhere free along the whole bar. */
  function randomFree() {
    const spans = freeSpans(), total = spans.reduce((n, [l, r]) => n + r - l, 0);
    let k = Math.random() * total;
    for (const [l, r] of spans) { if (k <= r - l) return l + k; k -= r - l; }
    return homeX;
  }
  function nearestFree(x0) {
    let best = homeX, bestD = Math.abs(x0 - homeX);
    for (const [l, r] of freeSpans()) {
      const c = Math.min(Math.max(x0, l + 2), r - 2), d = Math.abs(c - x0);
      if (d < bestD) { best = c; bestD = d; }
    }
    return best;
  }
  /** A free spot a good stroll away (150–650px), or anywhere free if none. */
  function strollSpot(from) {
    for (let i = 0; i < 12; i++) {
      const c = from + (Math.random() < 0.5 ? -1 : 1) * rand(150, 650);
      const f = nearestFree(c);
      if (Math.abs(f - c) < 2 && Math.abs(f - from) > 40) return f;
    }
    return nearestFree(from + rand(-300, 300));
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

  /** What it holds or wears right now: depends on the page, the time and the day. */
  let propOverride;
  function timeProp() {
    const h = hour(), weekend = [0, 6].includes(new Date().getDay());
    if (isNight()) return 'cap';
    if (isMorning()) return weekend && h < 9 ? 'cap' : 'mug'; // sleeping in on weekends
    return null;
  }
  function chooseProps() {
    let time = propOverride !== undefined ? propOverride : timeProp();
    const notes = (host() ? host().page() : document.body.dataset.page) === 'notes' || time === 'sticky';
    if (time === 'sticky') time = null;
    capOn = time === 'cap';
    prop = notes ? 'sticky' : time === 'mug' ? 'mug' : null;
    propL = notes && time === 'mug' ? 'mug' : null;
  }
  const hasMug = () => prop === 'mug' || propL === 'mug';

  // ---------- Particles ----------
  const SHAPES = {
    heart: 'M0 1.7 C-.7 1.1 -2 .3 -2 -.6 C-2 -1.6 -.8 -1.9 0 -.9 C.8 -1.9 2 -1.6 2 -.6 C2 .3 .7 1.1 0 1.7Z',
    twinkle: 'M0 -2 L.45 -.45 L2 0 L.45 .45 L0 2 L-.45 .45 L-2 0 L-.45 -.45Z',
    leaf: 'M-2 0 Q0 -1.5 2 0 Q0 1.5 -2 0Z',
    confetti: 'M-1 -.6 h2 v1.2 h-2z',
  };
  const parts = [];
  function emit(px, py, pvx, pvy, life, r, color, kind = 'spark') {
    if (parts.length > 300) return;
    let n;
    if (SHAPES[kind]) { n = document.createElementNS(NS, 'path'); n.setAttribute('d', SHAPES[kind]); }
    else if (kind === 'z') { n = document.createElementNS(NS, 'text'); n.textContent = 'z'; n.setAttribute('class', 'bd-z'); }
    else n = document.createElementNS(NS, 'circle');
    n.setAttribute('fill', color);
    fxLayer.append(n);
    parts.push({ n, x: px, y: py, vx: pvx, vy: pvy, life, max: life, r, kind, rot: rand(0, 360), spin: rand(-400, 400) });
  }
  function stepParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { p.n.remove(); parts.splice(i, 1); continue; }
      switch (p.kind) {
        case 'smoke': p.vy -= 25 * dt; p.vx *= 0.98; p.r += 7 * dt; break;
        case 'flash': p.r += 260 * dt; break;
        case 'heart': case 'z': p.vx = Math.sin((p.max - p.life) * 4 + p.rot) * 12 + (p.kind === 'z' ? 10 : 0); p.r += dt * 0.6; break;
        case 'twinkle': p.vx = 0; p.vy = 0; break;
        case 'leaf': p.vy += 60 * dt; p.rot += p.spin * dt; break;
        case 'confetti': p.vy += 380 * dt; p.vx *= 0.97; p.vy *= 0.985; p.rot += p.spin * dt; break;
        default: p.vy += 500 * dt; p.vx *= 0.99;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }
  function drawParts() {
    for (const p of parts) {
      let fade = Math.min(1, p.life / p.max * 1.6);
      if (p.kind === 'smoke') fade *= 0.45; else if (p.kind === 'flash') fade *= 0.5;
      if (p.kind === 'twinkle') fade *= Math.abs(Math.sin((p.max - p.life) * 9));
      if (p.n.tagName === 'circle') {
        p.n.setAttribute('cx', p.x.toFixed(1)); p.n.setAttribute('cy', p.y.toFixed(1)); p.n.setAttribute('r', p.r.toFixed(2));
      } else {
        const rot = p.kind === 'leaf' || p.kind === 'confetti' ? ` rotate(${p.rot.toFixed(0)})` : '';
        p.n.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.r.toFixed(2)})${rot}`);
      }
      p.n.setAttribute('opacity', fade.toFixed(2));
    }
  }
  const SPARK = ['#ffd34d', '#ff9a3c', '#fff3b0'];
  const PARTY = ['#ff4d4d', '#ffd34d', '#4fc3ff', '#7dff8a', '#ff7ad9', '#ffffff', '#ff9a3c'];
  const every = (dt, perSec) => Math.random() < dt * perSec;
  function sparks(dt) { // from the firework's lit wick
    if (!ch.wick || !every(dt, 70)) return;
    const [px, py] = toWorld(...ch.wick);
    emit(px, py, rand(-90, 90), rand(-170, -40), rand(0.2, 0.45), rand(0.6, 1.4), pick(SPARK));
  }
  function puff(px, py, n = 8, color = '#9a9a9a') {
    for (let i = 0; i < n; i++) emit(px + rand(-3, 3), py + rand(-3, 3), rand(-25, 25), rand(-40, -10), rand(0.6, 1.1), rand(1.5, 3), color, 'smoke');
  }
  function boom(px, py) {
    emit(px, py, 0, 0, 0.25, 6, '#fff7d6', 'flash');
    for (let i = 0; i < 70; i++) {
      const ang = Math.random() * Math.PI * 2, sp = rand(140, 560);
      emit(px, py, Math.cos(ang) * sp, Math.sin(ang) * sp, rand(0.6, 1.3), rand(1, 2.3), pick(PARTY));
    }
    puff(px, py, 12);
  }
  function confetti(px, py, n = 30) {
    for (let i = 0; i < n; i++) emit(px, py, rand(-220, 220), rand(-420, -160), rand(1, 1.8), rand(1.1, 1.8), pick(PARTY), 'confetti');
  }
  function splash(px, py) {
    for (let i = 0; i < 9; i++) emit(px + rand(-8, 8), py, rand(-90, 90), rand(-200, -90), rand(0.3, 0.6), rand(0.8, 1.4), '#7cb8e8', 'drop');
  }

  // ---------- Things to do ----------
  const sitFor = () => ({ do: 'sit', d: rand(25, 55) }); // mostly it just sits
  /** A little routine of a few steps, e.g. walk, pause, wave, walk, sit. */
  function routine() {
    const r = [];
    if (ch.special && Math.random() < 0.2) {
      const s = pick(ch.special);
      if (!(s === 'shades' && shadesGoal)) { r.push({ do: s }, sitFor()); return r; }
    }
    if (hasMug() && Math.random() < 0.3) { r.push({ do: 'sip' }, sitFor()); return r; }
    if (prop === 'sticky' && !propL && Math.random() < 0.3) { r.push({ do: 'scribble' }, sitFor()); return r; } // needs both hands
    if ((isNight() || isMorning()) && Math.random() < 0.15) { r.push({ do: 'yawn' }, sitFor()); return r; }
    if (Math.abs(x - homeX) > 300 && Math.random() < 0.2) { r.push({ do: 'walk', x: homeX }, sitFor()); return r; }
    const roll = Math.random();
    if (roll < 0.45) { // a stroll in one or two legs, stopping in between
      const n = Math.random() < 0.6 ? 1 : 2;
      let px = x;
      for (let i = 0; i < n; i++) {
        px = Math.random() < 0.3 ? randomFree() : strollSpot(px);
        r.push({ do: 'walk', x: px });
        if (i < n - 1) r.push(Math.random() < 0.3 ? { do: pick(['look', 'scratch', 'stretch']) } : { do: 'pause', d: rand(0.8, 2) });
      }
    } else if (roll < 0.6) r.push({ do: 'turn' });
    else if (roll < 0.85) r.push({ do: pick(['scratch', 'look', 'look', 'stretch', 'wave']) });
    else r.push({ do: 'swing', d: rand(3, 6) });
    r.push(sitFor());
    return r;
  }
  function advance() {
    if (!plan.length) plan = routine();
    begin(plan.shift());
  }
  function begin(step) {
    // Month specials only for the character that has them.
    if (SPECIALS.includes(step.do) && !(ch.special || []).includes(step.do === 'unshades' ? 'shades' : step.do)) step = sitFor();
    act = step.do; actT = 0; turn = 0; twirl = 0; hopY = 0; emitT = 0;
    actDur = step.d || 2;
    svg.classList.remove('bd-glow', 'bd-twinkle');
    const stand = () => { sitGoal = 0; leanGoal = 0; };
    switch (act) {
      case 'sit':
        sitGoal = 1; leanGoal = (Math.random() < 0.5 ? -1 : 1) * rand(0.18, 0.26);
        break;
      case 'swing':
        sitGoal = 1; leanGoal = (Math.random() < 0.5 ? -1 : 1) * rand(0.1, 0.2);
        actDur = step.d || rand(3, 6); swingUntil = t + actDur;
        break;
      case 'walk': targetX = step.x; walking = true; stand(); break;
      case 'pause': stand(); break;
      case 'wave': stand(); actDur = 1.9; setFace('happy', 1.8); break;
      case 'scratch': leanGoal = 0; actDur = 2.4; break;
      case 'stretch': stand(); actDur = 1.8; setFace('happy', 1.6); break;
      case 'look': actDur = 2.8; break;
      case 'turn': stand(); actDur = rand(3, 4.5); break; // turn round, look up at the tasks
      case 'yawn': actDur = 2.4; setFace('yawn', 1.6); break;
      case 'sleep': sitGoal = 1; leanGoal = (Math.random() < 0.5 ? -1 : 1) * 0.3; actDur = 1e9; setFace('sleep'); break;
      case 'cheer': stand(); actDur = 2.4; setFace('happy', 2.4); confetti(...toWorld(0, -10), 40); break;
      case 'sip': actDur = 2.8; break;
      case 'scribble': actDur = 2.8; break;
      // Month specials
      case 'sneeze': actDur = 2.6; setFace('oof', 0.9); break;                         // Jan: hat pops off
      case 'hearts': actDur = 2.8; setFace('happy', 2.6); break;                       // Feb
      case 'lucky': stand(); actDur = 3; setFace('happy', 2.8); break;                 // Mar: twirl and sparkle
      case 'puddle': stand(); actDur = 3.4; setFace('happy', 3); break;                // Apr: splash in a puddle
      case 'butterfly': actDur = 7; break;                                              // May: a butterfly visits
      case 'shades': actDur = 1.3; break;                                               // Jun: sunglasses on
      case 'unshades': actDur = 1.1; break;
      case 'fuse': stand(); actDur = 3.4; setFace('surprised', 1.5); break;            // Jul: lit; pat it out
      case 'launch': stand(); actDur = 1.3; setFace('surprised'); break;               // Jul: lit; off it goes
      case 'melt': actDur = 3; setFace('surprised', 1.8); break;                       // Aug: drips
      case 'gust': actDur = 0.6; break;                                                 // Sep: blown away
      case 'glow': actDur = 4.5; svg.classList.add('bd-glow'); break;                  // Oct: jack-o'-lantern
      case 'gobble': stand(); actDur = 2.4; break;                                      // Nov: tail fans out
      case 'twinkle': actDur = 4; svg.classList.add('bd-twinkle'); setFace('happy', 3.8); break; // Dec
    }
  }
  /** After a tumble: get off any buttons (or head home now and then), then sit. */
  function settle() {
    mode = 'calm'; sit = 0; lean = 0; walking = false;
    const to = Math.abs(x - homeX) > 300 && Math.random() < 0.5 ? homeX : nearestFree(x);
    plan = Math.abs(to - x) > 2 ? [{ do: 'walk', x: to }, sitFor()] : [sitFor()];
    advance();
  }
  function wake() {
    setFace('surprised', 0.9);
    squashV -= 7; flail = 0.5;
    plan = [{ do: 'sit', d: rand(4, 8) }];
    advance();
  }

  function calmStep(dt) {
    actT += dt;
    emitT += dt;
    const once = (at) => actT >= at && actT - dt < at; // true on the step that passes time `at`
    switch (act) {
      case 'walk':
        if (sit < 0.2) {
          const dist = Math.abs(targetX - x), speed = Math.min(170, 45 + dist * 0.35); // hurries when far away
          x += Math.sign(targetX - x) * Math.min(dist, speed * dt);
          walkPhase += dt * (8 + speed / 15);
          if (Math.abs(targetX - x) < 0.5) { walking = false; walkPhase = 0; advance(); }
        }
        break;
      case 'turn':
        turn = Math.min(1, actT / 0.35) * Math.min(1, Math.max(0, (actDur - actT) / 0.35));
        if (actT > actDur) { turn = 0; advance(); }
        break;
      case 'sit': case 'swing': {
        // Now and then, swing the legs for a bit; doze off if left alone a while.
        if (act === 'sit' && t > swingUntil && swing < 0.05 && every(dt, 1 / 25)) swingUntil = t + rand(2.5, 5);
        if (idleSecs() > (isNight() ? 60 : 180)) { plan = []; begin({ do: 'sleep' }); break; }
        if (actT > actDur) advance();
        break;
      }
      case 'sleep':
        if (emitT > 1.2) { emitT = 0; const [px, py] = toWorld(6, -16); emit(px, py, 0, -18, 2.2, rand(0.55, 0.8), 'currentColor', 'z'); }
        break;
      case 'cheer':
        hopY = hops(actT, [[0.05, 0.5, 14], [0.65, 0.5, 14], [1.25, 0.5, 14]]);
        if (once(0.65) || once(1.25)) confetti(...toWorld(0, -10), 18);
        if (actT > actDur) advance();
        break;
      case 'sip':
        if (actT > 0.6 && actT < 2 && every(dt, 6)) { const [px, py] = prop === 'mug' ? rightHand() : leftHand(); emit(px, py - 4, rand(-6, 6), -20, 0.9, rand(0.8, 1.3), '#c9c9c9', 'smoke'); }
        if (once(0.7)) setFace('happy', 1.4);
        if (actT > actDur) advance();
        break;
      case 'shades':
        if (actT > 0.55) { shadesGoal = 1; shadesUntil = t + rand(25, 50); }
        if (actT > actDur) advance();
        break;
      case 'unshades':
        if (actT > 0.5) shadesGoal = 0;
        if (actT > actDur) advance();
        break;
      case 'sneeze':
        if (actT < 0.9) squash = -0.15 * (actT / 0.9);                    // ah… ah…
        if (once(0.9)) { squashV += 10; hatVy = -210; hatW = rand(-9, 9); setFace('surprised', 0.8); puff(...toWorld(0, -6), 4, '#e8eef6'); } // choo!
        if (once(1.8)) setFace('happy', 0.8);
        if (actT > actDur) advance();
        break;
      case 'hearts':
        if (emitT > 0.28 && actT < 2.4) { emitT = 0; const [px, py] = toWorld(rand(-8, 8), -14); emit(px, py, 0, rand(-45, -30), 1.6, rand(1.6, 2.4), pick(['#e8708a', '#f29bb0', '#d9435f']), 'heart'); }
        if (actT > actDur) advance();
        break;
      case 'lucky':
        twirl = actT < 0.8 ? actT / 0.8 : 0;
        if (actT > 0.6 && actT < 2.6 && every(dt, 9)) { const [px, py] = toWorld(rand(-20, 20), rand(-24, 12)); emit(px, py, 0, 0, rand(0.5, 0.9), rand(0.9, 1.5), pick(['#ffd34d', '#fff3b0', '#9be39f']), 'twinkle'); }
        if (actT > actDur) advance();
        break;
      case 'puddle': {
        hopY = hops(actT, [[0.5, 0.45, 10], [1.15, 0.45, 10]]);
        if (once(0.95) || once(1.6)) splash(x, base() - 1);
        break;
      }
      case 'butterfly': break;
      case 'fuse':
        if (actT < 2.6) sparks(dt);
        if (actT < 1.3) flail = Math.max(flail, 0.45); // panic first, then pat it out
        if (once(2.6)) { puff(...toWorld(...ch.wick)); setFace('happy', 1.2); }
        if (actT > actDur) advance();
        break;
      case 'launch':
        sparks(dt);
        if (actT > actDur) { // off it goes, toward the nearer wall
          rocketDir = x > window.innerWidth / 2 ? 1 : -1;
          mode = 'rocket'; rocketT = 0; walking = false;
          a = rocketDir * 0.12; w = rocketDir * 1.6; vx = 0; vy = -120;
          return;
        }
        break;
      case 'melt':
        if (actT < 2.2 && every(dt, 5)) { const [px, py] = toWorld(rand(-8, 8), -2); emit(px, py, 0, 20, 0.8, rand(0.9, 1.4), '#f7f0da', 'drop'); }
        if (once(2.2)) setFace('happy', 0.8);
        if (actT > actDur) advance();
        break;
      case 'gust': {
        const dir = x > window.innerWidth / 2 ? -1 : 1; // blown away from the nearer wall
        if (every(dt, 40)) emit(dir > 0 ? -10 : window.innerWidth + 10, base() - rand(5, 60), dir * rand(350, 550), rand(-40, 20), 2, rand(1.6, 2.6), pick(['#e8873a', '#c4661f', '#d9a441']), 'leaf');
        if (actT > 0.45) { mode = 'air'; vx = dir * 380; vy = -260; w = dir * 8; flail = 0.8; setFace('surprised'); return; }
        break;
      }
      case 'gobble':
        tailGoal = actT < 1.9 ? 1 : 0;
        if (actT > 0.3 && actT < 1.6) face = Math.sin(actT * 40) > 0 ? 'surprised' : 'normal'; // gobble gobble
        else if (actT >= 1.6 && face !== 'happy') setFace('happy', 0.7);
        if (actT > actDur) advance();
        break;
      case 'twinkle':
        if (every(dt, 4)) { const [px, py] = toWorld(rand(-4, 4), -23); emit(px, py, 0, 0, 0.6, rand(0.9, 1.4), '#ffe680', 'twinkle'); }
        if (actT > actDur) advance();
        break;
      default:
        if (actT > actDur) advance();
    }
    if (mode !== 'calm') return; // it just got blown away or took off
    if (act === 'puddle' && actT > actDur) advance();
    if (act === 'butterfly' && actT > actDur) advance();
    // Sunglasses come off after a while.
    if (shadesGoal && t > shadesUntil && (act === 'sit' || act === 'pause')) { plan.unshift({ do: 'unshades' }); advance(); }

    // Wave when the cursor comes by after being away a while.
    if (mouseX >= 0) {
      const near = Math.hypot(mouseX - x, mouseY - y) < 70;
      if (near && !wasNear && act === 'sit' && t - nearLeftAt > 90 && Math.random() < 0.15) {
        plan.unshift({ do: 'wave' }, sitFor());
        advance();
      }
      if (!near && wasNear) nearLeftAt = t;
      wasNear = near;
    }

    const k = 1 - Math.exp(-dt * 6);
    sit += (sitGoal - sit) * k;
    lean += (leanGoal - lean) * k;
    swing += ((t < swingUntil && (act === 'sit' || act === 'swing') && sit > 0.8 ? 1 : 0) - swing) * k;
    swingPhase += dt * 6;
    a = lean * sit;
    y = base() - 20 + 7 * sit - hopY;
    vx = 0; vy = 0; w = 0;
  }

  /** Where each limb wants to point while calm (radians, 0 = straight down). */
  function calmTargets() {
    let aL = -a + 0.3, aR = -a - 0.3, lL = -a * sit, lR = -a * sit;
    const sh = ch.shoulders, sy = ch.shoulderY, [fx, fy] = ch.face;
    // Sitting and leaning: prop up on the arm it leans toward.
    if (lean < -0.04) aL += (0.85 - aL) * sit; else if (lean > 0.04) aR += (-0.85 - aR) * sit;
    if (prop) aR = -0.35 - a; // holding something out a little
    if (propL) aL = 0.35 - a;
    if (walking && sit < 0.2) {
      const s = Math.sin(walkPhase);
      lL = s * 0.45; lR = -s * 0.45; aL = propL ? 0.4 : -s * 0.5 + 0.2; aR = prop ? -0.4 : s * 0.5 - 0.2;
    }
    if (swing > 0.01) { lL += Math.sin(swingPhase) * 0.25 * swing; lR -= Math.sin(swingPhase) * 0.25 * swing; }
    const up = 2.75;
    switch (act) {
      case 'wave': aR = -2.5 + Math.sin(t * 11) * 0.38; break;
      case 'scratch': aR = aim(sh, sy, fx + 2, fy - 9) + Math.sin(t * 17) * 0.16; break;
      case 'stretch': aL = up + Math.sin(t * 3) * 0.1; aR = -up - Math.sin(t * 3) * 0.1; break;
      case 'yawn': if (actT < 1.6) { aL = up; aR = -up; } break;
      case 'turn': aL = 0.45; aR = -0.45; break;
      case 'cheer': aL = up + Math.sin(t * 14) * 0.3; aR = -up - Math.sin(t * 14) * 0.3; break;
      case 'sleep': aL = 0.15; aR = -0.15; lL = 0; lR = 0; break;
      case 'sip':
        if (actT > 0.4 && actT < 2.1) {
          if (prop === 'mug') aR = aim(sh, sy, fx + 1.5, fy + 2); else aL = aim(-sh, sy, fx - 1.5, fy + 2);
        }
        break;
      case 'scribble': aR = aim(sh, sy, 3, 7); aL = aim(-sh, sy, 3, 6) + Math.sin(t * 34) * 0.12; break;
      case 'shades': case 'unshades':
        if (actT < 0.9) { aL = aim(-sh, sy, fx - 4, fy - 1); aR = aim(sh, sy, fx + 4, fy - 1); }
        break;
      case 'sneeze': if (actT > 0.4 && actT < 1.1) { aL = aim(-sh, sy, fx - 2, fy + 2); aR = aim(sh, sy, fx + 2, fy + 2); } break;
      case 'hearts': aL = aim(-sh, sy, fx - 7, fy); aR = aim(sh, sy, fx + 7, fy); break; // hands on cheeks
      case 'lucky': aL = 2.2; aR = -2.2; break;
      case 'puddle': aL = 1.3 + Math.sin(t * 12) * 0.3; aR = -1.3 - Math.sin(t * 12) * 0.3; break;
      case 'fuse':
        if (actT > 1.3 && actT < 2.8) aR = aim(sh, sy, ch.wick[0], ch.wick[1]) + Math.sin(actT * 24) * 0.25; // pat, pat
        break;
      case 'launch': aL = 0.9 + Math.sin(t * 30) * 0.2; aR = -0.9 - Math.sin(t * 30) * 0.2; break;
      case 'melt': aL = aim(-sh, sy, -8, -3) + Math.sin(t * 9) * 0.2; aR = aim(sh, sy, 8, -3) - Math.sin(t * 9) * 0.2; break;
      case 'gobble': lL = Math.sin(t * 16) * 0.2; lR = -lL; break;
      case 'butterfly': if (actT > 2.2 && actT < 4.4) aR = aim(sh, sy, 3, -22); break; // offers a hand
    }
    return [aL, aR, lL, lR];
  }

  // The visiting butterfly (May): flutters in, rests on its head, flutters off.
  function drawButterfly() {
    if (!(mode === 'calm' && act === 'butterfly')) { flyEl.style.display = 'none'; return; }
    const from = x + (x > window.innerWidth / 2 ? -260 : 260), top = toWorld(0, -19);
    let bx, by;
    if (actT < 2.4) { const p = actT / 2.4, e = 1 - (1 - p) * (1 - p); bx = from + (top[0] - from) * e; by = base() - 140 + (top[1] - 4 - (base() - 140)) * e + Math.sin(actT * 7) * 8 * (1 - p); }
    else if (actT < 4.6) { bx = top[0]; by = top[1] - 4; }
    else { const p = (actT - 4.6) / 2.4; bx = top[0] + (from - top[0]) * p * 0.8; by = top[1] - 4 - p * 220 + Math.sin(actT * 7) * 6; }
    const flap = actT > 2.4 && actT < 4.6 ? 0.55 + 0.45 * Math.abs(Math.sin(actT * 3)) : 0.25 + 0.75 * Math.abs(Math.sin(actT * 26));
    flyEl.style.display = '';
    flyEl.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
    wings[0].setAttribute('transform', `translate(-0.3 0) scale(${flap.toFixed(2)} 1) translate(0.3 0)`);
    wings[1].setAttribute('transform', `translate(0.3 0) scale(${flap.toFixed(2)} 1) translate(-0.3 0)`);
    lookX = (bx - x) / Math.max(30, Math.abs(bx - x)); lookY = Math.max(-1, Math.min(1, (by - y) / 40));
  }
  function drawPuddle() {
    const on = mode === 'calm' && act === 'puddle';
    const p = on ? Math.min(1, actT / 0.3) * Math.min(1, Math.max(0, (actDur - actT) / 0.8)) : 0;
    puddleEl.setAttribute('cx', x.toFixed(1)); puddleEl.setAttribute('cy', (base() + 0.5).toFixed(1));
    puddleEl.setAttribute('rx', (22 * p).toFixed(1)); puddleEl.setAttribute('ry', (3.2 * p).toFixed(1));
    puddleEl.setAttribute('opacity', (0.55 * p).toFixed(2));
  }

  // ---------- Physics ----------
  function step(dt) {
    t += dt;
    const pvx = vx, pvy = vy;
    if (mode === 'held') {
      // Follow the cursor smoothly (mouse events arrive unevenly), then hang from it
      // like a pendulum: gravity pulls the body, the grab point holds it. Swing
      // and spin fall out of that.
      const f = 1 - Math.exp(-dt * 40);
      grab.px += (grab.tx - grab.px) * f; grab.py += (grab.ty - grab.py) * f;
      const ox = x, oy = y, oa = a;
      x += vx * dt; y += vy * dt + G * dt * dt;
      const dx = x - grab.px, dy = y - grab.py, d = Math.hypot(dx, dy) || 1;
      x = grab.px + dx / d * grab.len; y = grab.py + dy / d * grab.len;
      const damp = Math.exp(-dt * 0.8);
      vx = (x - ox) / dt * damp; vy = (y - oy) / dt * damp;
      a = Math.atan2(grab.py - y, grab.px - x) - Math.atan2(grab.ly, grab.lx);
      w = wrap(a - oa) / dt;
      grab.spun += Math.abs(wrap(a - oa));
    } else if (mode === 'calm') {
      calmStep(dt);
    } else if (mode === 'rocket') {
      // Thrust along its own "up", tipping toward the wall, until it hits something.
      rocketT += dt;
      const ux = Math.sin(a), uy = -Math.cos(a);
      if (rocketT < 1.2) {
        vx += ux * 2300 * dt; vy += uy * 2300 * dt;
        w += (rocketDir * 2.2 - w) * dt * 3 + rand(-8, 8) * dt;
        const [px, py] = toWorld(rand(-3, 3), 15);
        for (let i = 0; i < 2; i++) emit(px, py, -ux * rand(150, 320) + rand(-40, 40), -uy * rand(150, 320) + rand(-40, 40), rand(0.15, 0.35), rand(1.2, 2.4), pick(SPARK));
        if (every(dt, 30)) puff(px, py, 1);
      }
      vy += G * 0.5 * dt;
      x += vx * dt; y += vy * dt; a += w * dt;
      const sp = Math.hypot(vx, vy);
      if (sp > 1300) { vx *= 1300 / sp; vy *= 1300 / sp; }
      const e = extents(), W = window.innerWidth;
      const hitWall = x + e.minX < 0 || x + e.maxX > W || y + e.minY < 0;
      if (hitWall || rocketT > 1.7 || y + e.maxY > floor) {
        x = Math.min(Math.max(x, -e.minX), W - e.maxX); y = Math.min(Math.max(y, -e.minY), floor - e.maxY);
        boom(...toWorld(0, -14));
        mode = 'air';
        vx = -rocketDir * rand(120, 240); vy = rand(-220, -60); w = -rocketDir * rand(5, 9);
        flail = 1; dizzy = 2.8; charUntil = t + 3.5; squashV -= 6;
      }
    } else {
      vy += G * dt;
      x += vx * dt; y += vy * dt; a += w * dt;
      vx *= 0.9995; w *= 0.999;
      const e = extents();
      const W = window.innerWidth;
      const fl = base();
      let onFloor = false;
      if (y + e.maxY >= fl) {
        y = fl - e.maxY;
        onFloor = true;
        if (vy > 260) {           // bounce
          const hitV = vy;
          vy = -vy * 0.42; vx *= 0.78;
          w = w * 0.5 + vx / 30;
          squashV -= Math.min(9, hitV / 260);
          flail = 1;
          if (hitV > 900 && face !== 'dizzy') setFace('oof', 0.8);
        } else vy = 0;
      }
      if (x + e.minX < 0) { x = -e.minX; vx = Math.abs(vx) * 0.5; w *= -0.6; flail = Math.max(flail, 0.6); }
      if (x + e.maxX > W) { x = W - e.maxX; vx = -Math.abs(vx) * 0.5; w *= -0.6; flail = Math.max(flail, 0.6); }
      if (y + e.minY < 0) { y = -e.minY; vy = Math.abs(vy) * 0.4; }
      if (onFloor && vy === 0) {
        vx *= Math.exp(-6 * dt);
        if (mode === 'air') { mode = 'ground'; groundT = 0; }
      }
      if (mode === 'ground') {
        a = wrap(a);
        const lying = Math.abs(a) > 0.04 || Math.abs(w) > 0.4;
        groundT += dt;
        // Lie there a moment (longer if dizzy), then get back up.
        if (!lying || groundT > (dizzy > 0 ? 1.3 : 0.45)) w += (-70 * a - 11 * w) * dt;
        else w *= Math.exp(-8 * dt);
        if (!lying && Math.abs(vx) < 15 && groundT > 0.6) { a = 0; w = 0; settle(); }
      }
    }
    stepParts(dt);
    // Smoothed acceleration, for how the limbs swing.
    const ax = (vx - pvx) / dt, ay = (vy - pvy) / dt;
    accX += (Math.max(-6000, Math.min(6000, ax)) - accX) * 0.2;
    accY += (Math.max(-6000, Math.min(6000, ay)) - accY) * 0.2;
    if (mode === 'calm' || mode === 'ground') { accX *= 0.8; accY *= 0.8; }

    squashV += (-320 * squash - 14 * squashV) * dt;
    squash += squashV * dt;
    flail = Math.max(0, flail - dt * 0.9);
    dizzy = Math.max(0, dizzy - dt);
    shadesAmt += (shadesGoal - shadesAmt) * (1 - Math.exp(-dt * 9));
    tail += ((mode === 'calm' && act === 'gobble' ? tailGoal : 0) - tail) * (1 - Math.exp(-dt * 8));
    // The snowman's hat: up it goes, down it comes, straightens out.
    if (hatVy || hatY) {
      hatVy += 700 * dt; hatY += hatVy * dt; hatR += hatW * dt;
      if (hatY >= 0 && hatVy > 0) { hatY = 0; hatVy = 0; hatW = 0; }
    } else hatR *= Math.exp(-dt * 10);

    // Limbs hang along "felt" gravity (gravity minus acceleration): spin it and
    // they swing outward, throw it and they trail behind. When calm, they do
    // whatever the current step asks.
    const gx = -accX, gy = G - accY;
    const down = Math.atan2(-gx, gy) - a;
    const calm = mode === 'calm' ? calmTargets() : null;
    const grounded = mode === 'ground' && Math.abs(wrap(a)) < 0.3;
    for (let i = 0; i < 4; i++) {
      const isArm = i < 2, side = i % 2 === 0 ? 1 : -1;
      let target;
      if (calm) target = calm[i];
      else if (isArm) target = wrap(down) + side * 0.3;
      else target = grounded ? 0 : Math.max(-1.3, Math.min(1.3, wrap(down))) + side * 0.15;
      if (flail > 0) target += flail * Math.sin(t * (isArm ? 23 : 19) + i * 1.7) * (isArm ? 1.5 : 0.8);
      const k = isArm ? 220 : 420, c = isArm ? 10 : 18;
      limbV[i] += (k * wrap(target - limb[i]) - c * limbV[i]) * dt;
      limb[i] += limbV[i] * dt;
    }
  }

  // ---------- Drawing ----------
  function draw() {
    let f = face;
    if (faceUntil && t > faceUntil) { face = 'normal'; faceUntil = 0; f = 'normal'; }
    if (dizzy > 0) f = 'dizzy';
    else if (mode === 'held' || mode === 'rocket' || (mode === 'air' && !faceUntil)) f = 'surprised';
    else if (mode === 'calm' && act === 'sleep') f = 'sleep';
    const back = turn > 0.5 || (twirl > 0.25 && twirl < 0.75);
    if (f !== shownFace) {
      shownFace = f;
      faceG.innerHTML = FACES[f];
      faceG.setAttribute('transform', `translate(${ch.face[0]} ${ch.face[1]}) scale(${ch.face[2]})`);
    }
    faceG.style.display = extraG.style.display = back ? 'none' : '';
    shadesG.style.display = back || shadesAmt < 0.02 ? 'none' : '';
    if (shadesAmt >= 0.02) {
      shadesG.setAttribute('transform', `translate(${ch.face[0]} ${(ch.face[1] - (1 - shadesAmt) * 10).toFixed(2)}) scale(${ch.face[2]})`);
      shadesG.setAttribute('opacity', Math.min(1, shadesAmt * 1.5).toFixed(2));
    }
    const capped = capOn || (mode === 'calm' && act === 'sleep');
    capG.style.display = capped ? '' : 'none';
    svg.classList.toggle('bd-capped', capped); // the night cap replaces a hat or star
    mugG.style.display = prop === 'mug' ? '' : 'none';
    stickyG.style.display = prop === 'sticky' ? '' : 'none';
    mugLG.style.display = propL === 'mug' ? '' : 'none';
    // Held things stay upright whatever the arm is doing.
    propsG.setAttribute('transform', `translate(0 ${ARM + 1}) rotate(${(-(limb[1] + a) * 180 / Math.PI).toFixed(1)})`);
    if (propL) propsLG.setAttribute('transform', `translate(0 ${ARM + 1}) rotate(${(-(limb[0] + a) * 180 / Math.PI).toFixed(1)})`);
    if (ch.hat) hatG.setAttribute('transform', `translate(0 ${hatY.toFixed(1)}) rotate(${(hatR * 57.3).toFixed(1)} 0 -21)`);
    if (ch.back) backG.setAttribute('transform', `translate(0 1) scale(${(1 + tail * 0.28).toFixed(3)}) translate(0 -1)`);
    svg.classList.toggle('bd-glow', (mode === 'calm' && act === 'glow') || (!!ch.glowsAtNight && isNight()));
    // Blink now and then; look at the cursor, or wherever the current step says.
    const eyes = faceG.querySelector('.bd-eyes');
    if (eyes) {
      if (t > blinkAt + 0.13) blinkAt = t + 2 + Math.random() * 4;
      const blink = t > blinkAt ? 0.12 : 1;
      let gx = 0, gy = 0;
      if (mode === 'calm' && (act === 'scratch' || act === 'stretch' || act === 'twinkle')) gy = -0.9;
      else if (mode === 'calm' && act === 'fuse') { gx = 0.8; gy = 1; }
      else if (mode === 'calm' && (act === 'scribble' || act === 'melt' || act === 'puddle')) gy = 1;
      else if (mode === 'calm' && (act === 'look' || act === 'pause')) gx = Math.sin(actT * 2.2) * 1.3;
      else if (mode === 'calm' && walking) gx = Math.sign(targetX - x) * 1.1;
      else if (mouseX >= 0 && mode === 'calm') {
        const dx = mouseX - x, dy = mouseY - y, d = Math.hypot(dx, dy) || 1;
        gx = dx / d; gy = dy / d * 0.8;
      }
      lookX += (gx - lookX) * 0.15; lookY += (gy - lookY) * 0.15;
      drawButterfly();
      eyes.setAttribute('transform', `translate(${lookX.toFixed(2)} ${(lookY - 1).toFixed(2)}) scale(1 ${blink}) translate(0 1)`);
    } else drawButterfly();
    drawPuddle();
    const sleeping = mode === 'calm' && act === 'sleep';
    const breathe = mode === 'calm' && !walking ? Math.sin(t * (sleeping ? 1.3 : 2.2)) * (sleeping ? 0.04 : 0.02) : 0;
    const bob = mode === 'calm' && walking && sit < 0.2 ? -Math.abs(Math.sin(walkPhase)) * 1.5
      : mode === 'calm' && act === 'gobble' && actT < 1.6 ? -Math.abs(Math.sin(t * 20)) * 1.4 : 0;
    const shake = mode === 'calm' && act === 'launch' ? Math.sin(t * 70) * 0.9 : 0;
    const spin = turn > 0 ? Math.max(0.08, Math.abs(Math.cos(turn * Math.PI)))
      : twirl > 0 ? Math.max(0.08, Math.abs(Math.cos(twirl * Math.PI * 2))) : 1;
    const sy = 1 + squash * 0.06 + breathe, sx = (1 - squash * 0.04 - breathe * 0.5) * spin;
    svg.style.transform = `translate(${(x - 40 + shake).toFixed(1)}px, ${(y - 40 + bob).toFixed(1)}px)`;
    root.setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(2)}) translate(0 20) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 -20)`);
    const deg = (v) => (v * 180 / Math.PI).toFixed(1);
    arms[0].setAttribute('transform', `translate(${-ch.shoulders} ${ch.shoulderY}) rotate(${deg(limb[0])})`);
    arms[1].setAttribute('transform', `translate(${ch.shoulders} ${ch.shoulderY}) rotate(${deg(limb[1])})`);
    legs[0].setAttribute('transform', `translate(${-ch.hips} ${HIP_Y}) rotate(${deg(limb[2])})`);
    legs[1].setAttribute('transform', `translate(${ch.hips} ${HIP_Y}) rotate(${deg(limb[3])})`);
    // Swinging legs come toward you and back: shorten them in turn.
    for (let i = 0; i < 2; i++) {
      const s = swing > 0.01 ? 1 - 0.4 * swing * (0.5 + 0.5 * Math.sin(swingPhase + i * Math.PI)) : 1;
      legsIn[i].setAttribute('transform', `scale(1 ${s.toFixed(3)})`);
    }
    // Singed after an explosion, fading back to normal.
    const charred = Math.min(1, Math.max(0, (charUntil - t) / 3.5));
    svg.style.filter = charred > 0 ? `brightness(${(1 - 0.7 * charred).toFixed(2)}) saturate(${(1 - 0.6 * charred).toFixed(2)})` : '';
    drawParts();
  }

  // ---------- Loop ----------
  let last = 0, accT = 0, running = false;
  function frame(now) {
    if (!enabled) { running = false; return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    accT += dt;
    while (accT >= STEP) { step(STEP); accT -= STEP; }
    draw();
    requestAnimationFrame(frame);
  }
  function run() { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } }

  // ---------- Grabbing and throwing ----------
  hit.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    hit.setPointerCapture(e.pointerId);
    turn = 0; twirl = 0; walking = false; plan = []; hopY = 0;
    svg.classList.remove('bd-glow', 'bd-twinkle');
    // Where on the body it was grabbed, in the body's own coordinates.
    const dx = e.clientX - x, dy = e.clientY - y, c = Math.cos(-a), s = Math.sin(-a);
    let lx = dx * c - dy * s, ly = dx * s + dy * c;
    let len = Math.hypot(lx, ly);
    if (len < 12) { // grabbed near the middle: hold it from just above
      if (len < 1) { lx = 0; ly = -1; len = 1; }
      lx = lx / len * 12; ly = ly / len * 12; len = 12;
    }
    grab = { lx, ly, len, px: e.clientX, py: e.clientY, tx: e.clientX, ty: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now(), moved: false, spun: 0 };
    vx = 0; vy = 0; w = 0;
    mode = 'held';
    document.documentElement.classList.add('buddy-held');
  });
  hit.addEventListener('pointermove', (e) => {
    if (!grab) return;
    grab.tx = e.clientX; grab.ty = e.clientY;
    if (Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 5) grab.moved = true;
  });
  function release() {
    if (!grab) return;
    const click = !grab.moved && performance.now() - grab.at < 300;
    if (grab.spun > Math.PI * 6) dizzy = 2.6; // three turns or more
    grab = null;
    document.documentElement.classList.remove('buddy-held');
    mode = 'air';
    played = true;
    if (click) { vx = 0; vy = -380; w = 0; setFace('happy', 1.2); flail = 0.5; return; }
    const sp = Math.hypot(vx, vy), max = 2800;
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    flail = Math.min(1, 0.4 + sp / 1500);
  }
  hit.addEventListener('pointerup', release);
  hit.addEventListener('pointercancel', release);
  // Anything you do counts as being around (it dozes off when you're away).
  const active = () => { lastActive = performance.now(); if (mode === 'calm' && act === 'sleep') wake(); };
  addEventListener('pointermove', (e) => { mouseX = e.clientX; mouseY = e.clientY; active(); }, { passive: true });
  for (const type of ['keydown', 'pointerdown', 'wheel']) addEventListener(type, active, { passive: true, capture: true });

  function goHome() {
    measure();
    mode = 'calm'; walking = false; x = homeX; sit = 1;
    plan = [{ do: 'sit', d: rand(15, 30) }];
    advance();
    leanGoal = lean = -0.22;
    y = floor - 13;
  }
  addEventListener('resize', () => {
    measure();
    if (mode === 'calm' && act === 'sit' && Math.abs(x - homeX) < 200) { x = homeX; y = floor - 20 + 7 * sit; }
    x = Math.min(Math.max(x, 16), window.innerWidth - 16);
  });

  function start() {
    if (ready) return;
    if (!measure()) { setTimeout(start, 300); return; }
    ready = true;
    if (month === -1) setMonth(new Date().getMonth());
    goHome();
    chooseProps();
    document.body.append(svg, fxLayer);
    svg.style.display = enabled ? '' : 'none';
    if (enabled) run();
  }
  function setEnabled(on) {
    on = !!on;
    if (on === enabled) return;
    enabled = on;
    svg.style.display = fxLayer.style.display = on ? '' : 'none';
    if (on && ready) { goHome(); run(); }
  }
  /** All of today's tasks done: a little celebration. */
  function celebrate() {
    if (!ready || !enabled || mode !== 'calm') return;
    plan = [{ do: 'cheer' }, sitFor()];
    advance();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // Once a second: keep home in step with the bar, and pick up the time of day / page.
  setInterval(() => {
    if (!ready || !enabled) return;
    chooseProps();
    const ox = homeX;
    measure();
    if (mode === 'calm' && act === 'sit' && Math.abs(x - ox) < 1 && Math.abs(ox - homeX) > 0.5) { plan = [{ do: 'walk', x: homeX }, sitFor()]; advance(); }
  }, 1000);

  window.TallyBuddy = {
    setMonth, setEnabled, celebrate,
    status: () => ({ mode, act, prop, propL, cap: capOn, next: plan.map((p) => p.do) }),
    /** For trying things out: TallyBuddy.play('wave'), play('launch')… */
    play: (name, extra = {}) => { if (mode === 'calm') { plan = [sitFor()]; begin({ do: name, ...extra }); } },
    /** For trying things out: pretend it's another time (prop: 'mug' | 'cap' | 'sticky' | null). */
    setProp: (p) => { propOverride = p; chooseProps(); },
    /** Walk over to x (clamped to the screen) if it's free to. */
    walkTo: (tx) => {
      if (!ready || !enabled || mode !== 'calm') return false;
      plan = [{ do: 'walk', x: Math.min(Math.max(tx, 24), window.innerWidth - 24) }, sitFor()];
      advance();
      return true;
    },
    /** Something to do right now, picked from its usual tricks. */
    trick: () => {
      if (!ready || !enabled || mode !== 'calm') return false;
      plan = [sitFor()];
      begin({ do: pick(['wave', 'stretch', 'scratch', 'cheer', ...(ch.special || [])]) });
      return true;
    },
    /** Moved, thrown or poked since the page loaded? */
    played: () => played,
  };
})();
