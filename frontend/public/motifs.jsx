// DynastyMotif.jsx — small iconographic silhouettes for each dynasty card.
// Intentionally simple geometric shapes — no attempt at literal architectural detail.

function DynastyMotif({ motif, color = '#2a241e', w = 260, h = 120 }) {
  const common = {
    width: w, height: h,
    viewBox: '0 0 260 120',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    style: { display: 'block' },
  };

  const ink = color;
  const soft = `${color}22`;

  switch (motif) {
    case 'que': // Han towers — twin que gate-towers
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          {[80, 180].map((cx, i) => (
            <g key={i}>
              <rect x={cx - 18} y="55" width="36" height="55" fill={soft} stroke={ink} strokeWidth="0.9"/>
              <polygon points={`${cx-24},55 ${cx+24},55 ${cx+20},48 ${cx-20},48`} fill={ink}/>
              <rect x={cx - 14} y="40" width="28" height="14" fill={soft} stroke={ink} strokeWidth="0.8"/>
              <polygon points={`${cx-18},40 ${cx+18},40 ${cx+15},34 ${cx-15},34`} fill={ink}/>
            </g>
          ))}
          <path d="M 20 110 L 40 92 L 60 110" stroke={ink} strokeWidth="0.8" fill="none"/>
          <path d="M 220 110 L 240 92 L 258 110" stroke={ink} strokeWidth="0.8" fill="none"/>
        </svg>
      );

    case 'pagoda': // Wei-Jin — tiered pagoda
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          <g transform="translate(130,0)">
            {[0,1,2,3,4].map(i => {
              const y = 100 - i*16;
              const w = 68 - i*10;
              return (
                <g key={i}>
                  <rect x={-w/2} y={y-10} width={w} height="10" fill={soft} stroke={ink} strokeWidth="0.8"/>
                  <polygon points={`${-w/2-4},${y-10} ${w/2+4},${y-10} ${w/2-2},${y-14} ${-w/2+2},${y-14}`} fill={ink}/>
                </g>
              );
            })}
            <line x1="0" y1="20" x2="0" y2="2" stroke={ink} strokeWidth="1"/>
            <circle cx="0" cy="4" r="2" fill={ink}/>
          </g>
        </svg>
      );

    case 'cliff': // Nán-Běi — cliff grottoes
      return (
        <svg {...common}>
          <path d="M 0 110 L 0 50 Q 40 20 80 40 Q 130 60 180 30 Q 230 10 260 40 L 260 110 Z" fill={soft} stroke={ink} strokeWidth="0.9"/>
          {[60, 110, 160, 210].map((cx, i) => (
            <path key={i} d={`M ${cx-10} 90 Q ${cx} 70 ${cx+10} 90 Z`} fill={ink}/>
          ))}
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
        </svg>
      );

    case 'bridge': // Suí — long arched bridge
      return (
        <svg {...common}>
          <line x1="0" y1="100" x2="260" y2="100" stroke={ink} strokeWidth="0.8"/>
          <path d="M 10 90 Q 130 20 250 90" stroke={ink} strokeWidth="1.2" fill="none"/>
          <path d="M 10 100 Q 130 30 250 100 L 250 100 Q 130 95 10 100 Z" fill={soft}/>
          {[40, 80, 130, 180, 220].map((x, i) => (
            <line key={i} x1={x} y1={80 - Math.abs(x-130)*0.4} x2={x} y2="100" stroke={ink} strokeWidth="0.6"/>
          ))}
          <path d="M 10 100 L 10 110 M 250 100 L 250 110" stroke={ink} strokeWidth="1"/>
        </svg>
      );

    case 'tang': // Táng — grand hall + pagoda
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          {/* main hall */}
          <g transform="translate(100,0)">
            <rect x="-60" y="70" width="120" height="40" fill={soft} stroke={ink} strokeWidth="0.9"/>
            <polygon points="-70,70 70,70 50,42 -50,42" fill={ink}/>
            <polygon points="-74,70 -90,82 -70,82" fill={ink}/>
            <polygon points="74,70 90,82 70,82" fill={ink}/>
            {[-40,-20,0,20,40].map(x => (
              <line key={x} x1={x} y1="70" x2={x} y2="110" stroke={`${color}aa`} strokeWidth="0.5"/>
            ))}
          </g>
          {/* pagoda right */}
          <g transform="translate(210,0)">
            {[0,1,2,3].map(i => {
              const y = 100 - i*14;
              const w = 42 - i*8;
              return (
                <g key={i}>
                  <rect x={-w/2} y={y-8} width={w} height="8" fill={soft} stroke={ink} strokeWidth="0.7"/>
                  <polygon points={`${-w/2-3},${y-8} ${w/2+3},${y-8} ${w/2-1},${y-11} ${-w/2+1},${y-11}`} fill={ink}/>
                </g>
              );
            })}
            <line x1="0" y1="42" x2="0" y2="28" stroke={ink} strokeWidth="0.8"/>
          </g>
        </svg>
      );

    case 'hall': // Wǔ Dài — single grand hall
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          <g transform="translate(130,0)">
            <polygon points="-110,62 110,62 80,36 -80,36" fill={ink}/>
            <polygon points="-120,62 -140,80 -110,80" fill={ink}/>
            <polygon points="120,62 140,80 110,80" fill={ink}/>
            <rect x="-90" y="62" width="180" height="48" fill={soft} stroke={ink} strokeWidth="0.9"/>
            {[-70,-45,-20,5,30,55,80].map(x => (
              <line key={x} x1={x} y1="62" x2={x} y2="110" stroke={`${color}99`} strokeWidth="0.5"/>
            ))}
            {/* dougong hint */}
            <rect x="-94" y="58" width="188" height="4" fill={ink}/>
          </g>
        </svg>
      );

    case 'dougong': // Sòng — dougong bracket close-up
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          {/* beam */}
          <rect x="10" y="28" width="240" height="8" fill={ink}/>
          {/* columns */}
          <rect x="40" y="36" width="10" height="74" fill={soft} stroke={ink} strokeWidth="0.8"/>
          <rect x="130" y="36" width="10" height="74" fill={soft} stroke={ink} strokeWidth="0.8"/>
          <rect x="220" y="36" width="10" height="74" fill={soft} stroke={ink} strokeWidth="0.8"/>
          {/* bracket sets */}
          {[45, 135, 225].map((x, i) => (
            <g key={i} transform={`translate(${x},36)`}>
              <polygon points="-18,0 18,0 12,-10 -12,-10" fill={ink}/>
              <rect x="-22" y="-16" width="44" height="6" fill={soft} stroke={ink} strokeWidth="0.7"/>
              <polygon points="-26,-16 26,-16 20,-22 -20,-22" fill={ink}/>
            </g>
          ))}
          {/* roofline */}
          <polygon points="0,28 260,28 240,14 20,14" fill={ink}/>
        </svg>
      );

    case 'liao': // Liáo · Jīn — wooden pavilion
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          <g transform="translate(130,0)">
            {/* upper level */}
            <polygon points="-60,52 60,52 44,36 -44,36" fill={ink}/>
            <rect x="-46" y="52" width="92" height="20" fill={soft} stroke={ink} strokeWidth="0.8"/>
            {/* balcony */}
            <rect x="-60" y="72" width="120" height="4" fill={ink}/>
            {/* lower */}
            <polygon points="-74,82 74,82 60,72 -60,72" fill={ink}/>
            <rect x="-62" y="82" width="124" height="28" fill={soft} stroke={ink} strokeWidth="0.8"/>
            {[-40,-20,0,20,40].map(x => (
              <line key={x} x1={x} y1="82" x2={x} y2="110" stroke={`${color}88`} strokeWidth="0.5"/>
            ))}
            {/* sweeping eaves tick */}
            <path d="M -74 82 Q -90 80 -96 76" stroke={ink} strokeWidth="1" fill="none"/>
            <path d="M 74 82 Q 90 80 96 76" stroke={ink} strokeWidth="1" fill="none"/>
          </g>
        </svg>
      );

    case 'gate': // Yuán — city gate
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          <g transform="translate(130,0)">
            {/* wall */}
            <rect x="-120" y="60" width="240" height="50" fill={soft} stroke={ink} strokeWidth="0.9"/>
            {/* battlements */}
            {Array.from({length: 13}).map((_, i) => (
              <rect key={i} x={-120 + i*20} y="54" width="12" height="6" fill={ink}/>
            ))}
            {/* arch */}
            <path d="M -20 110 L -20 82 Q 0 62 20 82 L 20 110 Z" fill="#fff" stroke={ink} strokeWidth="0.9"/>
            {/* tower */}
            <rect x="-40" y="28" width="80" height="26" fill={soft} stroke={ink} strokeWidth="0.8"/>
            <polygon points="-50,28 50,28 36,12 -36,12" fill={ink}/>
          </g>
        </svg>
      );

    case 'ming': // Míng — Great Wall silhouette
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          <path d="M 0 92 L 30 78 L 30 86 L 60 72 L 60 86 L 90 64 L 90 84 L 130 54 L 130 84 L 170 66 L 170 86 L 200 74 L 200 86 L 230 80 L 260 90 L 260 110 L 0 110 Z" fill={soft} stroke={ink} strokeWidth="0.9"/>
          {/* watchtowers */}
          {[30,90,170,230].map((x,i) => (
            <g key={i}>
              <rect x={x-8} y={x===90?44:x===170?46:58} width="16" height="20" fill={soft} stroke={ink} strokeWidth="0.7"/>
              <polygon points={`${x-10},${x===90?44:x===170?46:58} ${x+10},${x===90?44:x===170?46:58} ${x+6},${x===90?38:x===170?40:52} ${x-6},${x===90?38:x===170?40:52}`} fill={ink}/>
            </g>
          ))}
        </svg>
      );

    case 'qing': // Qīng — garden pavilion + willow
      return (
        <svg {...common}>
          <line x1="0" y1="110" x2="260" y2="110" stroke={ink} strokeWidth="0.8"/>
          {/* water */}
          <path d="M 0 100 Q 65 96 130 100 T 260 100 L 260 110 L 0 110 Z" fill={soft}/>
          {/* pavilion */}
          <g transform="translate(160,0)">
            <polygon points="-40,68 40,68 28,50 -28,50" fill={ink}/>
            <polygon points="-48,68 -62,78 -40,78" fill={ink}/>
            <polygon points="48,68 62,78 40,78" fill={ink}/>
            <rect x="-30" y="68" width="60" height="30" fill="#fff" stroke={ink} strokeWidth="0.8"/>
            {[-18, -6, 6, 18].map(x => (
              <line key={x} x1={x} y1="68" x2={x} y2="98" stroke={`${color}99`} strokeWidth="0.5"/>
            ))}
            {/* finial */}
            <line x1="0" y1="50" x2="0" y2="40" stroke={ink} strokeWidth="0.8"/>
            <circle cx="0" cy="40" r="2" fill={ink}/>
          </g>
          {/* willow */}
          <g transform="translate(60,0)">
            <line x1="0" y1="100" x2="0" y2="28" stroke={ink} strokeWidth="1.2"/>
            {[30, 36, 44, 52, 60].map((y,i) => (
              <path key={i} d={`M 0 ${y} Q ${-10-i*2} ${y+8} ${-16-i*2} ${y+18}`} stroke={ink} strokeWidth="0.6" fill="none"/>
            ))}
            {[30, 40, 50].map((y,i) => (
              <path key={i} d={`M 0 ${y} Q ${10+i*2} ${y+8} ${16+i*2} ${y+18}`} stroke={ink} strokeWidth="0.6" fill="none"/>
            ))}
          </g>
        </svg>
      );

    default:
      return <svg {...common}><rect x="0" y="0" width="260" height="120" fill={soft}/></svg>;
  }
}

Object.assign(window, { DynastyMotif });
