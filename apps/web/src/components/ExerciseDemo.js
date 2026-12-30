'use client';
// Exercise demos: licensed RepDB start/peak illustrations cross-faded as an
// animated GIF-style demo (free tier, in-app use with attribution — see
// lib/references.js). Falls back to the original in-code anatomical SVG
// animation below if an image fails to load.
import { useEffect, useRef, useState } from 'react';
import { demoImages, REPDB_CREDIT } from '../lib/references';

const SKIN = '#e9b48c', SKIN_D = '#d69a6b', RED = '#d92b2b', RED_D = '#a81d1d';
const SHORTS = '#2b3a55', HAIR = '#2a211c', METAL = '#3c4450', METAL_L = '#8a94a3';
const lerp = (a, b, t) => a + (b - a) * t;
const P = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// Tapered limb with a muscle-belly bulge, as a filled path.
function limb(a, b, w1, w2, fill, key, bulge = 0.22) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const m = [a[0] + dx * 0.42, a[1] + dy * 0.42], mw = Math.max(w1, w2) * (1 + bulge);
  const d = `M${a[0] + nx * w1} ${a[1] + ny * w1} Q${m[0] + nx * mw} ${m[1] + ny * mw} ${b[0] + nx * w2} ${b[1] + ny * w2} L${b[0] - nx * w2} ${b[1] - ny * w2} Q${m[0] - nx * mw} ${m[1] - ny * mw} ${a[0] - nx * w1} ${a[1] - ny * w1} Z`;
  return <path key={key} d={d} fill={fill} stroke="rgba(90,50,25,.35)" strokeWidth="1" />;
}
// Red highlighted muscle belly along a segment.
function muscle(a, b, w, key, at = 0.42) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const cx = a[0] + dx * at, cy = a[1] + dy * at;
  return <g key={key} transform={`rotate(${ang} ${cx} ${cy})`}>
    <ellipse cx={cx} cy={cy} rx={len * 0.34} ry={w} fill={RED} opacity="0.92" />
    <path d={`M${cx - len * 0.3} ${cy} Q${cx} ${cy - w * 0.55} ${cx + len * 0.3} ${cy}`} stroke={RED_D} strokeWidth="1.6" fill="none" opacity="0.7" />
    <path d={`M${cx - len * 0.26} ${cy + w * 0.35} Q${cx} ${cy - w * 0.1} ${cx + len * 0.26} ${cy + w * 0.35}`} stroke="#ff8a7a" strokeWidth="1.4" fill="none" opacity="0.8" />
  </g>;
}
function head(c, key = 'head', flip = 1) {
  return <g key={key}>
    <circle cx={c[0]} cy={c[1]} r="13.5" fill={SKIN} stroke="rgba(90,50,25,.4)" />
    <path d={`M${c[0] - 13} ${c[1] - 2} Q${c[0] - 12} ${c[1] - 16} ${c[0] + 2} ${c[1] - 14} Q${c[0] + 14} ${c[1] - 12} ${c[0] + 12 * flip} ${c[1] - 3} Q${c[0] + 4} ${c[1] - 9} ${c[0] - 6} ${c[1] - 8} Q${c[0] - 12} ${c[1] - 7} ${c[0] - 13} ${c[1] - 2}Z`} fill={HAIR} />
    <circle cx={c[0] + 7 * flip} cy={c[1] + 1} r="1.7" fill="#33241a" />
    <path d={`M${c[0] + 11 * flip} ${c[1] + 3} q${3 * flip} 2 0 4`} stroke="rgba(90,50,25,.6)" fill="none" strokeWidth="1.3" />
  </g>;
}
// Torso from hip to shoulder with chest/back mass; shorts at hip.
function torso(hip, sh, key = 'torso', chestRed = false) {
  const dx = sh[0] - hip[0], dy = sh[1] - hip[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const chest = [hip[0] + dx * 0.78, hip[1] + dy * 0.78];
  return <g key={key}>
    <path d={`M${hip[0] + nx * 13} ${hip[1] + ny * 13} Q${chest[0] + nx * 17} ${chest[1] + ny * 17} ${sh[0] + nx * 10} ${sh[1] + ny * 10} L${sh[0] - nx * 11} ${sh[1] - ny * 11} Q${chest[0] - nx * 14} ${chest[1] - ny * 14} ${hip[0] - nx * 12} ${hip[1] - ny * 12} Z`}
      fill={SKIN} stroke="rgba(90,50,25,.4)" />
    {chestRed && muscle([hip[0] + dx * 0.62, hip[1] + dy * 0.62], [sh[0] + nx * 4, sh[1] + ny * 4], 10, 'chest', 0.55)}
    <path d={`M${hip[0] + nx * 14} ${hip[1] + ny * 14} L${hip[0] + dx * 0.2 + nx * 14} ${hip[1] + dy * 0.2 + ny * 14} L${hip[0] + dx * 0.2 - nx * 13} ${hip[1] + dy * 0.2 - ny * 13} L${hip[0] - nx * 13} ${hip[1] - ny * 13} Z`} fill={SHORTS} />
  </g>;
}
function dumbbell(c, key, ang = 0, s = 1) {
  return <g key={key} transform={`rotate(${ang} ${c[0]} ${c[1]})`}>
    <rect x={c[0] - 16 * s} y={c[1] - 2.5 * s} width={32 * s} height={5 * s} rx="2" fill={METAL} />
    {[-15, -10, 10, 15].map((o, i) => <rect key={i} x={c[0] + o * s - 2.6 * s} y={c[1] - (i % 2 ? 11 : 13) * s} width={5.2 * s} height={(i % 2 ? 22 : 26) * s} rx="2.4" fill={i % 2 ? METAL_L : METAL} />)}
  </g>;
}
function barbell(c, key, ang = 0) {
  return <g key={key} transform={`rotate(${ang} ${c[0]} ${c[1]})`}>
    <rect x={c[0] - 34} y={c[1] - 2.4} width="68" height="4.8" rx="2" fill={METAL} />
    {[-32, -25, 25, 32].map((o, i) => <rect key={i} x={c[0] + o - 3} y={c[1] - (i % 2 ? 17 : 21)} width="6" height={i % 2 ? 34 : 42} rx="3" fill={i % 2 ? METAL_L : METAL} />)}
  </g>;
}
const bench = (x1, y1, x2, y2, key = 'bench') => <g key={key}>
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={METAL} strokeWidth="9" strokeLinecap="round" />
  <line x1={x1 + 14} y1={y1 + 4} x2={x1 + 8} y2="204" stroke={METAL_L} strokeWidth="6" strokeLinecap="round" />
  <line x1={x2 - 14} y1={y2 + 4} x2={x2 - 8} y2="204" stroke={METAL_L} strokeWidth="6" strokeLinecap="round" />
</g>;
const cable = (a, b, key = 'cable') => <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={METAL} strokeWidth="2.4" strokeDasharray="1 0" />;
const pulleyTower = (x, key = 'tower') => <g key={key}>
  <rect x={x} y="18" width="12" height="186" rx="4" fill={METAL_L} opacity="0.55" />
  <circle cx={x + 6} cy="30" r="8" fill="none" stroke={METAL} strokeWidth="3.4" />
  <rect x={x - 4} y="150" width="20" height="52" rx="3" fill={METAL} opacity="0.7" />
</g>;
// Standing side-view base (facing right)
const stand = (hip = [148, 116], sh = [151, 70]) => ({
  hip, sh, head: [sh[0] + 4, sh[1] - 21],
  knee: [hip[0] + 3, 160], ankle: [hip[0], 200], knee2: [hip[0] - 13, 159], ankle2: [hip[0] - 17, 200],
});
function legsStanding(b, redQuad = false, redCalf = false) {
  return [
    limb(b.hip, b.knee2, 10, 6.5, SKIN_D, 'thigh2'), limb(b.knee2, b.ankle2, 6, 4, SKIN_D, 'shin2'),
    limb(b.hip, b.knee, 11, 7, SKIN, 'thigh'), limb(b.knee, b.ankle, 6.5, 4.2, SKIN, 'shin'),
    redQuad && muscle(b.hip, b.knee, 8.5, 'quad'), redCalf && muscle(b.knee, b.ankle, 5.5, 'calf', 0.3),
    <path key="shoe" d={`M${b.ankle[0] - 6} 202 h24 q6 0 6 5 h-32 q-4 0 -2 -5Z`} fill={METAL} />,
    <path key="shoe2" d={`M${b.ankle2[0] - 6} 202 h22 q6 0 6 5 h-30 q-4 0 -2 -5Z`} fill={METAL_L} />,
  ];
}
function arm(sh, el, ha, key, red = null, far = false) {
  const skin = far ? SKIN_D : SKIN;
  return [
    limb(sh, el, 8.5, 6, skin, key + 'u'), limb(el, ha, 6, 4.4, skin, key + 'f'),
    red && muscle(sh, el, 6.8, key + 'm', red === 'triceps' ? 0.45 : 0.42),
    <circle key={key + 'h'} cx={ha[0]} cy={ha[1]} r="5.4" fill={skin} stroke="rgba(90,50,25,.4)" />,
  ];
}

const LABELS = {
  bench: 'Chest · front delts · triceps', inclinePress: 'Upper chest · front delts · triceps',
  shoulderPress: 'Delts · triceps', lateral: 'Side delts', rearFly: 'Rear delts · upper back',
  facePull: 'Rear delts · upper back', pulldown: 'Lats · biceps', bentRow: 'Lats · upper back · biceps',
  cableRow: 'Mid-back · lats · biceps', barbellCurl: 'Biceps', inclineCurl: 'Biceps (stretch)',
  hammerCurl: 'Brachialis · forearms', pushdown: 'Triceps', overheadExt: 'Triceps (long head)',
  squat: 'Quads · glutes · core', legPress: 'Quads · glutes', rdl: 'Hamstrings · glutes',
  legExtension: 'Quads', legCurl: 'Hamstrings', calf: 'Calves', cableCrunch: 'Abs',
  legRaise: 'Abs · hip flexors', plank: 'Core · abs', press: 'Chest · delts · triceps',
  curl: 'Biceps', row: 'Back · biceps', fly: 'Rear delts', extension: 'Triceps',
  hinge: 'Hamstrings · glutes', crunch: 'Abs', generic: 'Full body',
};
const ALIAS = { press: 'bench', curl: 'barbellCurl', row: 'bentRow', fly: 'rearFly', extension: 'pushdown', hinge: 'rdl', crunch: 'cableCrunch', generic: 'barbellCurl' };

function scene(rawPattern, t) {
  const pattern = ALIAS[rawPattern] || rawPattern;
  const b = stand();
  switch (pattern) {
    case 'bench': case 'inclinePress': {
      const inc = pattern === 'inclinePress';
      const hip = inc ? [168, 140] : [172, 134], sh = inc ? [118, 108] : [112, 132];
      const hd = inc ? [100, 94] : [88, 130];
      const knee = [216, 152], ankle = [222, 200], knee2 = [206, 158], ankle2 = [210, 200];
      const el = P([sh[0] - 16, sh[1] + 26], [sh[0] + 2, sh[1] - 34], t);
      const ha = P([sh[0] + 12, sh[1] + 12], [sh[0] + 6, sh[1] - 66], t);
      const el2 = [el[0] - 9, el[1] + 4], ha2 = [ha[0] - 9, ha[1] + 4];
      return [bench(inc ? 78 : 58, inc ? 128 : 146, 238, 146),
        limb(hip, knee2, 10, 6.5, SKIN_D, 't2'), limb(knee2, ankle2, 6, 4, SKIN_D, 's2'),
        ...arm(sh, el2, ha2, 'a2', null, true), dumbbell(ha2, 'db2', 90, 0.92),
        limb(hip, knee, 11, 7, SKIN, 't1'), limb(knee, ankle, 6.5, 4.2, SKIN, 's1'),
        torso(hip, sh, 'torso', true), head(hd),
        ...arm(sh, el, ha, 'a1', 'triceps'), dumbbell(ha, 'db1', 90)];
    }
    case 'shoulderPress': {
      const hip = [150, 138], sh = [152, 92], hd = [156, 70];
      const el = P([178, 112], [166, 66], t), ha = P([172, 82], [160, 34], t);
      const el2 = [el[0] - 14, el[1] + 3], ha2 = [ha[0] - 14, ha[1] + 3];
      return [bench(108, 150, 196, 150), <line key="back" x1="122" y1="150" x2="118" y2="74" stroke={METAL} strokeWidth="8" strokeLinecap="round" />,
        limb(hip, [196, 152], 11, 7, SKIN, 't1'), limb([196, 152], [198, 200], 6.5, 4.2, SKIN, 's1'),
        limb(hip, [186, 158], 10, 6.5, SKIN_D, 't2'), limb([186, 158], [186, 200], 6, 4, SKIN_D, 's2'),
        ...arm(sh, el2, ha2, 'a2', null, true), dumbbell(ha2, 'db2', 0, 0.92),
        torso(hip, sh), muscle([sh[0] - 2, sh[1] - 8], [sh[0] + 14, sh[1] + 10], 8, 'delt', 0.5), head(hd),
        ...arm(sh, el, ha, 'a1', 'triceps'), dumbbell(ha, 'db1')];
    }
    case 'lateral': {
      const hip = [160, 118], shL = [136, 74], shR = [184, 74];
      const elL = P([124, 108], [102, 82], t), haL = P([120, 140], [72, 76], t);
      const elR = P([196, 108], [218, 82], t), haR = P([200, 140], [248, 76], t);
      return [
        limb(hip, [146, 162], 10.5, 6.8, SKIN, 'tL'), limb([146, 162], [144, 200], 6.4, 4.2, SKIN, 'sL'),
        limb(hip, [174, 162], 10.5, 6.8, SKIN, 'tR'), limb([174, 162], [176, 200], 6.4, 4.2, SKIN, 'sR'),
        torso(hip, [160, 72]), head([160, 50], 'head', 1),
        ...arm(shL, elL, haL, 'aL'), ...arm(shR, elR, haR, 'aR'),
        muscle([shL[0] + 2, shL[1] - 6], [shL[0] - 10, shL[1] + 14], 8, 'dL', 0.5), muscle([shR[0] - 2, shR[1] - 6], [shR[0] + 10, shR[1] + 14], 8, 'dR', 0.5),
        dumbbell(haL, 'dbL', 90, 0.9), dumbbell(haR, 'dbR', 90, 0.9)];
    }
    case 'rearFly': case 'bentRow': case 'rdl': {
      const hip = [138, 112], sh = [182, 84], hd = [202, 76];
      const knee = [146, 156], ankle = [142, 200], knee2 = [128, 155], ankle2 = [124, 200];
      let el, ha, equip;
      if (pattern === 'rearFly') {
        el = P([196, 116], [168, 62], t); ha = P([202, 146], [140, 52], t);
        equip = [dumbbell(ha, 'db', 40, 0.9)];
      } else if (pattern === 'bentRow') {
        ha = P([196, 158], [168, 122], t); el = P([192, 122], [150, 104], t);
        equip = [barbell([ha[0] + 4, ha[1] + 4], 'bb')];
      } else {
        const hip2 = P([146, 108], [132, 112], t), sh2 = P([168, 62], [188, 88], t);
        ha = P([176, 118], [202, 150], t); el = P([172, 90], [196, 120], t);
        return [...legsStanding({ hip: hip2, knee, ankle, knee2, ankle2 }, false, false),
          muscle(hip2, knee, 8, 'ham', 0.55),
          torso(hip2, sh2), muscle([hip2[0] - 4, hip2[1] + 2], [hip2[0] - 12, hip2[1] + 18], 7, 'glute', 0.5),
          head(P([176, 42], [208, 82], t)),
          ...arm(sh2, el, ha, 'a1'), barbell([ha[0] + 4, ha[1] + 6], 'bb')];
      }
      return [...legsStanding({ hip, knee, ankle, knee2, ankle2 }),
        torso(hip, sh), pattern === 'rearFly'
          ? muscle(sh, [sh[0] - 16, sh[1] + 8], 8, 'rear', 0.5)
          : muscle([sh[0] - 26, sh[1] + 16], [sh[0] + 2, sh[1] - 2], 10, 'lat', 0.5),
        head(hd), ...arm(sh, el, ha, 'a1', pattern === 'bentRow' ? 'biceps' : null), ...equip];
    }
    case 'facePull': case 'cableRow': {
      if (pattern === 'facePull') {
        const ha = P([216, 84], [186, 62], t), el = P([192, 104], [168, 78], t);
        return [pulleyTower(242), cable([248, 62], ha), ...legsStanding(b), torso(b.hip, b.sh),
          muscle([b.sh[0] - 18, b.sh[1] + 10], [b.sh[0] + 6, b.sh[1] - 4], 9, 'rear', 0.5), head(b.head),
          ...arm(b.sh, el, ha, 'a1'), <circle key="rope" cx={ha[0]} cy={ha[1]} r="6" fill="none" stroke={METAL} strokeWidth="3.4" />];
      }
      const hip = [142, 140], sh = [146, 94];
      const ha = P([224, 128], [176, 130], t), el = P([188, 118], [150, 122], t);
      return [pulleyTower(272), cable([278, 128], ha), bench(96, 152, 196, 152),
        limb(hip, [206, 148], 11, 7, SKIN, 't1'), limb([206, 148], [214, 196], 6.5, 4.2, SKIN, 's1'),
        torso(hip, sh), muscle([sh[0] - 20, sh[1] + 22], [sh[0] + 2, sh[1] + 2], 10, 'lat', 0.5), head([150, 72]),
        ...arm(sh, el, ha, 'a1', 'biceps'),
        <path key="handle" d={`M${ha[0]} ${ha[1] - 10} v20`} stroke={METAL} strokeWidth="5" strokeLinecap="round" />];
    }
    case 'pulldown': {
      const hip = [152, 142], sh = [154, 96];
      const ha = P([196, 34], [188, 92], t), el = P([188, 66], [172, 118], t);
      const ha2 = [ha[0] - 26, ha[1]], el2 = [el[0] - 26, el[1]];
      return [pulleyTower(238), cable([244, 30], [206, 30]),
        <line key="bar" x1={ha2[0] - 14} y1={ha[1]} x2={ha[0] + 16} y2={ha[1]} stroke={METAL} strokeWidth="5" strokeLinecap="round" />,
        bench(104, 154, 202, 154),
        limb(hip, [198, 150], 11, 7, SKIN, 't1'), limb([198, 150], [200, 198], 6.5, 4.2, SKIN, 's1'),
        ...arm(sh, el2, ha2, 'a2', null, true),
        torso(hip, sh), muscle([sh[0] - 16, sh[1] + 34], [sh[0] + 8, sh[1] + 2], 11, 'lat', 0.45), head([158, 74]),
        ...arm(sh, el, ha, 'a1', 'biceps')];
    }
    case 'barbellCurl': case 'hammerCurl': case 'inclineCurl': {
      if (pattern === 'inclineCurl') {
        const hip = [162, 142], sh = [132, 100];
        const el = [140, 132], ha = P([146, 164], [168, 118], t);
        return [bench(96, 152, 214, 152), <line key="back" x1="150" y1="152" x2="112" y2="86" stroke={METAL} strokeWidth="9" strokeLinecap="round" />,
          limb(hip, [208, 152], 11, 7, SKIN, 't1'), limb([208, 152], [210, 200], 6.5, 4.2, SKIN, 's1'),
          torso(hip, sh), head([122, 82]), ...arm(sh, el, ha, 'a1', 'biceps'), dumbbell(ha, 'db', 90, 0.9)];
      }
      const el = [158, 104], ha = P([164, 140], [182, 88], t);
      const el2 = [146, 104], ha2 = P([152, 140], [168, 90], t);
      return [...legsStanding(b), ...arm(b.sh, el2, ha2, 'a2', null, true),
        torso(b.hip, b.sh), head(b.head), ...arm(b.sh, el, ha, 'a1', 'biceps'),
        pattern === 'barbellCurl' ? barbell([ha[0] + 2, ha[1] + 2], 'bb') : dumbbell(ha, 'db', 90, 0.95)];
    }
    case 'pushdown': case 'overheadExt': {
      if (pattern === 'pushdown') {
        const el = [164, 104], ha = P([196, 92], [176, 140], t);
        return [pulleyTower(226), cable([232, 36], ha), ...legsStanding(b), torso(b.hip, b.sh), head(b.head),
          ...arm(b.sh, el, ha, 'a1', 'triceps'),
          <path key="rope" d={`M${ha[0] - 4} ${ha[1] - 8} q10 8 2 18`} stroke={METAL} strokeWidth="4.4" fill="none" strokeLinecap="round" />];
      }
      const el = [162, 58], ha = P([132, 84], [168, 22], t);
      return [pulleyTower(84), cable([90, 36], ha), ...legsStanding(b), torso(b.hip, b.sh), head(b.head),
        ...arm(b.sh, el, ha, 'a1', 'triceps'),
        <path key="rope" d={`M${ha[0]} ${ha[1] - 8} v16`} stroke={METAL} strokeWidth="4.4" strokeLinecap="round" />];
    }
    case 'squat': {
      const hip = P([148, 116], [128, 140], t), sh = P([151, 70], [158, 92], t);
      const knee = P([151, 160], [172, 162], t), ankle = [150, 200];
      const knee2 = P([136, 159], [156, 161], t), ankle2 = [134, 200];
      const ha = [sh[0] + 22, sh[1] + 16], el = [sh[0] + 16, sh[1] + 34];
      return [
        limb(hip, knee2, 10, 6.5, SKIN_D, 't2'), limb(knee2, ankle2, 6, 4, SKIN_D, 's2'),
        limb(hip, knee, 11.5, 7.2, SKIN, 't1'), limb(knee, ankle, 6.5, 4.2, SKIN, 's1'),
        muscle(hip, knee, 9, 'quad'), muscle([hip[0] - 4, hip[1] + 2], [hip[0] - 12, hip[1] + 18], 7, 'glute', 0.5),
        <path key="shoe" d={`M${ankle[0] - 6} 202 h26 q6 0 6 5 h-34 q-4 0 -2 -5Z`} fill={METAL} />,
        torso(hip, sh), head([sh[0] + 6, sh[1] - 20]),
        barbell([sh[0] - 6, sh[1] - 8], 'bb'), ...arm(sh, el, ha, 'a1')];
    }
    case 'legPress': {
      const hip = [118, 150], sh = [88, 112];
      const knee = P([196, 108], [168, 96], t), ankle = P([238, 128], [234, 126], t);
      const knee2 = [knee[0] - 12, knee[1] + 14], ankle2 = [ankle[0] - 4, ankle[1] + 20];
      return [<line key="seat" x1="66" y1="168" x2="140" y2="160" stroke={METAL} strokeWidth="10" strokeLinecap="round" />,
        <line key="back" x1="70" y1="166" x2="76" y2="92" stroke={METAL} strokeWidth="10" strokeLinecap="round" />,
        <g key="plate" transform={`rotate(-18 248 128)`}><rect x="240" y="74" width="14" height="112" rx="5" fill={METAL_L} /></g>,
        limb(hip, knee2, 10, 6.5, SKIN_D, 't2'), limb(knee2, ankle2, 6, 4, SKIN_D, 's2'),
        limb(hip, knee, 11.5, 7.2, SKIN, 't1'), limb(knee, ankle, 6.5, 4.2, SKIN, 's1'),
        muscle(hip, knee, 9, 'quad'),
        torso(hip, sh), head([82, 90]), ...arm(sh, [104, 132], [128, 148], 'a1')];
    }
    case 'legExtension': case 'legCurl': {
      if (pattern === 'legExtension') {
        const hip = [138, 136], sh = [140, 90], knee = [192, 140];
        const ankle = P([194, 186], [240, 132], t);
        return [bench(92, 148, 204, 148), <line key="back" x1="108" y1="148" x2="104" y2="76" stroke={METAL} strokeWidth="8" strokeLinecap="round" />,
          limb(hip, [182, 150], 10, 6.5, SKIN_D, 't2'), limb([182, 150], [184, 192], 6, 4, SKIN_D, 's2'),
          limb(hip, knee, 11.5, 7.2, SKIN, 't1'), limb(knee, ankle, 6.5, 4.2, SKIN, 's1'),
          muscle(hip, knee, 9, 'quad'),
          <rect key="pad" x={ankle[0] - 6} y={ankle[1] - 12} width="13" height="24" rx="5" fill={METAL} transform={`rotate(${lerp(0, -70, t)} ${ankle[0]} ${ankle[1]})`} />,
          torso(hip, sh), head([144, 68]), ...arm(sh, [162, 116], [182, 140], 'a1')];
      }
      const hip = [150, 128], sh = [96, 126], knee = [206, 132];
      const ankle = P([258, 136], [222, 84], t);
      return [bench(58, 140, 252, 140),
        limb(hip, [198, 142], 10, 6.5, SKIN_D, 't2'), limb([198, 142], [248, 146], 6, 4, SKIN_D, 's2'),
        limb(hip, knee, 11.5, 7.2, SKIN, 't1'), limb(knee, ankle, 6.5, 4.2, SKIN, 's1'),
        muscle(hip, knee, 8.5, 'ham', 0.5),
        <circle key="pad" cx={ankle[0]} cy={ankle[1]} r="10" fill={METAL} />,
        torso(hip, sh), head([74, 124], 'head', -1), ...arm(sh, [104, 150], [128, 138], 'a1')];
    }
    case 'calf': {
      const lift = t * 10, hip = [160, 116 - lift], sh = [160, 70 - lift];
      const ankleL = [146, 190 - lift], ankleR = [174, 190 - lift];
      return [<rect key="step" x="104" y="196" width="112" height="10" rx="3" fill={METAL_L} />,
        limb(hip, [148, 156 - lift], 10.5, 6.8, SKIN, 'tL'), limb([148, 156 - lift], ankleL, 6.4, 4.2, SKIN, 'sL'),
        limb(hip, [172, 156 - lift], 10.5, 6.8, SKIN, 'tR'), limb([172, 156 - lift], ankleR, 6.4, 4.2, SKIN, 'sR'),
        muscle([148, 156 - lift], ankleL, 5.6, 'cL', 0.3), muscle([172, 156 - lift], ankleR, 5.6, 'cR', 0.3),
        <path key="fL" d={`M${ankleL[0] - 6} ${ankleL[1] + 4} l22 ${6 - t * 8} l-2 6 l-22 -2Z`} fill={METAL} />,
        <path key="fR" d={`M${ankleR[0] - 6} ${ankleR[1] + 4} l22 ${6 - t * 8} l-2 6 l-22 -2Z`} fill={METAL} />,
        torso(hip, sh), head([160, 48 - lift]),
        ...arm([138, 74 - lift], [128, 108 - lift], [126, 140 - lift], 'aL'),
        ...arm([182, 74 - lift], [192, 108 - lift], [194, 140 - lift], 'aR'),
        dumbbell([126, 144 - lift], 'dbL', 90, 0.85), dumbbell([194, 144 - lift], 'dbR', 90, 0.85)];
    }
    case 'cableCrunch': {
      const hip = [150, 150], sh = P([152, 102], [182, 118], t);
      const ha = P([168, 76], [196, 104], t), el = P([160, 100], [182, 128], t);
      return [pulleyTower(256), cable([262, 40], ha),
        limb(hip, [150, 188], 11, 7, SKIN, 't1'), limb([150, 188], [118, 196], 6.5, 4.2, SKIN, 's1'),
        limb(hip, [136, 186], 10, 6.5, SKIN_D, 't2'), limb([136, 186], [106, 194], 6, 4, SKIN_D, 's2'),
        torso(hip, sh), muscle([hip[0] + 8, hip[1] - 8], [sh[0] + 6, sh[1] + 14], 8, 'abs', 0.5),
        head(P([156, 80], [196, 104], t)), ...arm(sh, el, ha, 'a1'),
        <path key="rope" d={`M${ha[0] - 6} ${ha[1] - 10} q14 10 4 22`} stroke={METAL} strokeWidth="4.4" fill="none" strokeLinecap="round" />];
    }
    case 'legRaise': {
      const hip = [158, 118], sh = [156, 74];
      const knee = P([160, 160], [196, 122], t), ankle = P([160, 198], [238, 116], t);
      const knee2 = [knee[0] - 10, knee[1] + 4], ankle2 = [ankle[0] - 10, ankle[1] + 6];
      return [<line key="bar" x1="86" y1="26" x2="232" y2="26" stroke={METAL} strokeWidth="6" strokeLinecap="round" />,
        limb(hip, knee2, 10, 6.5, SKIN_D, 't2'), limb(knee2, ankle2, 6, 4, SKIN_D, 's2'),
        limb(hip, knee, 11, 7, SKIN, 't1'), limb(knee, ankle, 6.5, 4.2, SKIN, 's1'),
        torso(hip, sh), muscle([hip[0] + 6, hip[1] - 6], [sh[0] + 6, sh[1] + 16], 8, 'abs', 0.5),
        head([160, 52]), ...arm(sh, [162, 50], [164, 28], 'a1')];
    }
    case 'plank': {
      const bob = Math.sin(t * Math.PI) * 2;
      const hip = [168, 132 + bob], sh = [108, 124 + bob];
      return [
        limb(hip, [222, 150], 10, 6.5, SKIN_D, 't2'), limb([222, 150], [262, 186], 6, 4, SKIN_D, 's2'),
        limb(hip, [226, 142], 11, 7, SKIN, 't1'), limb([226, 142], [268, 180], 6.5, 4.2, SKIN, 's1'),
        torso(hip, sh), muscle([hip[0] - 14, hip[1] + 6], [sh[0] + 18, sh[1] + 10], 8, 'abs', 0.5),
        head([86, 118 + bob], 'head', -1),
        limb(sh, [104, 168], 8.5, 6, SKIN, 'u1'), limb([104, 168], [138, 172], 6, 4.4, SKIN, 'f1')];
    }
    default: return scene('barbellCurl', t);
  }
}

function SvgDemo({ pattern = 'generic', size = 260, label = '', fixedT = null }) {
  const [t, setT] = useState(fixedT ?? 0.25);
  const raf = useRef(null);
  useEffect(() => {
    if (fixedT != null) { setT(fixedT); return; }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(0.5); return; }
    const start = performance.now();
    const tick = now => {
      const phase = ((now - start) % 2600) / 2600;
      setT(0.5 - 0.5 * Math.cos(phase * Math.PI * 2));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [fixedT]);
  const muscleLabel = LABELS[pattern] || LABELS[ALIAS[pattern]] || 'Target muscles';
  return (
    <div role="img" aria-label={label ? `Animated anatomical demo: ${label}, ${muscleLabel}` : 'Animated anatomical exercise demo'}
      style={{ width: '100%', maxWidth: size, margin: '0 auto', background: '#ffffff', borderRadius: 16, border: '1px solid rgba(60,40,90,.14)', boxShadow: '0 6px 22px rgba(80,50,160,.10)', padding: '6px 4px 2px' }}>
      <svg viewBox="0 0 320 230" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <rect x="0" y="0" width="320" height="230" fill="#ffffff" />
        <line x1="24" y1="208" x2="296" y2="208" stroke="#d8d2e6" strokeWidth="3" strokeLinecap="round" />
        {scene(pattern, t)}
        <g>
          <circle cx="34" cy="220" r="5" fill={RED} />
          <text x="44" y="224" fontSize="11.5" fontWeight="700" fill="#4a3f63" fontFamily="system-ui, sans-serif">{muscleLabel}</text>
        </g>
      </svg>
    </div>
  );
}

export default function ExerciseDemo({ pattern = 'generic', size = 260, label = '', fixedT = null }) {
  const demo = demoImages(pattern, label);
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFrame(0); setFailed(false); }, [pattern, label]);
  useEffect(() => {
    if (!demo || demo.frames.length < 2 || fixedT != null) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setFrame(f => (f + 1) % demo.frames.length), 900);
    return () => clearInterval(id);
  }, [demo?.slug, fixedT]);
  if (!demo || failed) return <SvgDemo pattern={pattern} size={size} label={label} fixedT={fixedT} />;
  const muscleLabel = LABELS[pattern] || LABELS[ALIAS[pattern]] || 'Target muscles';
  return (
    <div role="img" aria-label={label ? `Animated exercise demo: ${label}, ${muscleLabel}` : 'Animated exercise demo'}
      style={{ width: '100%', maxWidth: size, margin: '0 auto', background: '#ffffff', borderRadius: 16, border: '1px solid rgba(60,40,90,.14)', boxShadow: '0 6px 22px rgba(80,50,160,.10)', padding: 6 }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', borderRadius: 12, overflow: 'hidden', background: '#eaf4fb' }}>
        {demo.frames.map((src, i) => (
          <img key={src} src={src} alt="" loading="lazy" onError={() => setFailed(true)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: frame === i ? 1 : 0, transition: 'opacity .45s ease-in-out' }} />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '6px 4px 2px' }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#4a3f63' }}>● {muscleLabel}</span>
        <a href="https://repdb.co" target="_blank" rel="nofollow noopener noreferrer" style={{ fontSize: 10.5, color: '#8a7fa8', textDecoration: 'none', whiteSpace: 'nowrap' }}>{REPDB_CREDIT}</a>
      </div>
    </div>
  );
}
