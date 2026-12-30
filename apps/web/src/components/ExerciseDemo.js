'use client';
// Original lightweight anime-style animated figure (SVG/CSS, no copyrighted GIFs).
// One looping movement per exercise pattern. Respects prefers-reduced-motion.
export default function ExerciseDemo({ pattern = 'generic', size = 120, label = '' }) {
  return (
    <div className="ft-demo" data-p={pattern} role="img" aria-label={label ? `Animated demo: ${label}` : 'Animated exercise demo'} style={{ width: size, height: size, margin: '0 auto' }}>
      <style>{`
        .ft-demo svg{width:100%;height:100%;overflow:visible}
        .ft-demo .body{stroke:currentColor;stroke-width:5;stroke-linecap:round;fill:none}
        .ft-demo .head{fill:#ffd9c2;stroke:#333;stroke-width:2}
        .ft-demo .hair{fill:#7c4dff}
        .ft-demo .weight{fill:#ff5c8a;stroke:#333;stroke-width:1.5}
        .ft-demo .arm{transform-origin:60px 42px}
        .ft-demo .arm2{transform-origin:60px 42px;opacity:.55}
        .ft-demo .torso{transform-origin:60px 78px}
        .ft-demo .legs{transform-origin:60px 78px}
        @keyframes ft-press{0%,100%{transform:rotate(8deg)}50%{transform:rotate(-72deg)}}
        @keyframes ft-curl{0%,100%{transform:rotate(6deg)}50%{transform:rotate(-118deg)}}
        @keyframes ft-lateral{0%,100%{transform:rotate(10deg)}50%{transform:rotate(-78deg)}}
        @keyframes ft-extension{0%,100%{transform:rotate(-70deg)}50%{transform:rotate(4deg)}}
        @keyframes ft-row{0%,100%{transform:rotate(38deg)}50%{transform:rotate(-28deg)}}
        @keyframes ft-pulldown{0%,100%{transform:rotate(-160deg)}50%{transform:rotate(-38deg)}}
        @keyframes ft-fly{0%,100%{transform:rotate(-88deg)}50%{transform:rotate(-8deg)}}
        @keyframes ft-squat{0%,100%{transform:translateY(0)}50%{transform:translateY(16px)}}
        @keyframes ft-hinge{0%,100%{transform:rotate(0deg)}50%{transform:rotate(34deg)}}
        @keyframes ft-crunch{0%,100%{transform:rotate(0deg)}50%{transform:rotate(26deg)}}
        @keyframes ft-calf{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes ft-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
        .ft-demo[data-p="press"] .arm,.ft-demo[data-p="press"] .arm2{animation:ft-press 1.8s ease-in-out infinite}
        .ft-demo[data-p="curl"] .arm,.ft-demo[data-p="curl"] .arm2{animation:ft-curl 1.8s ease-in-out infinite}
        .ft-demo[data-p="lateral"] .arm{animation:ft-lateral 1.8s ease-in-out infinite}
        .ft-demo[data-p="lateral"] .arm2{animation:ft-lateral 1.8s ease-in-out infinite reverse}
        .ft-demo[data-p="extension"] .arm,.ft-demo[data-p="extension"] .arm2{animation:ft-extension 1.8s ease-in-out infinite}
        .ft-demo[data-p="row"] .arm,.ft-demo[data-p="row"] .arm2{animation:ft-row 1.8s ease-in-out infinite}
        .ft-demo[data-p="pulldown"] .arm,.ft-demo[data-p="pulldown"] .arm2{animation:ft-pulldown 1.8s ease-in-out infinite}
        .ft-demo[data-p="fly"] .arm{animation:ft-fly 1.8s ease-in-out infinite}
        .ft-demo[data-p="fly"] .arm2{animation:ft-fly 1.8s ease-in-out infinite reverse}
        .ft-demo[data-p="squat"] .all{animation:ft-squat 1.8s ease-in-out infinite}
        .ft-demo[data-p="hinge"] .torso{animation:ft-hinge 1.8s ease-in-out infinite}
        .ft-demo[data-p="crunch"] .torso{animation:ft-crunch 1.8s ease-in-out infinite}
        .ft-demo[data-p="calf"] .all{animation:ft-calf 1.4s ease-in-out infinite}
        .ft-demo[data-p="generic"] .all{animation:ft-bob 1.8s ease-in-out infinite}
        @media (prefers-reduced-motion: reduce){.ft-demo *{animation:none!important}}
      `}</style>
      <svg viewBox="0 0 120 120" className="ft-svg" style={{ color: '#7c4dff' }}>
        <g className="all">
          <g className="legs">
            <path className="body" d="M60 78 L46 104" />
            <path className="body" d="M60 78 L74 104" />
          </g>
          <g className="torso">
            <path className="body" d="M60 78 L60 42" />
            <circle className="head" cx="60" cy="28" r="13" />
            <path className="hair" d="M47 26 Q50 12 62 14 Q74 15 73 27 Q66 19 58 20 Q50 21 47 26Z" />
            <circle cx="55" cy="29" r="1.8" fill="#333" /><circle cx="65" cy="29" r="1.8" fill="#333" />
            <path d="M55 35 Q60 38 65 35" stroke="#333" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <g className="arm2"><path className="body" d="M60 42 L84 58" /><circle className="weight" cx="88" cy="61" r="7" /></g>
            <g className="arm"><path className="body" d="M60 42 L84 58" /><circle className="weight" cx="88" cy="61" r="7" /></g>
          </g>
        </g>
        <line x1="18" y1="108" x2="102" y2="108" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
      </svg>
    </div>
  );
}
