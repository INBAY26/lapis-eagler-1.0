import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

const STARS: Array<[number, number, number, number]> = [
  [132, 96, 1.5, 0.55],
  [214, 188, 1.1, 0.35],
  [298, 74, 1.7, 0.6],
  [382, 152, 1, 0.3],
  [468, 58, 1.4, 0.5],
  [542, 214, 1.2, 0.35],
  [628, 108, 1.6, 0.55],
  [712, 40, 1, 0.3],
  [796, 132, 1.3, 0.4],
  [902, 86, 1.1, 0.35],
  [988, 196, 1.5, 0.45],
  [1074, 62, 1, 0.3],
  [1162, 128, 1.7, 0.6],
  [1248, 44, 1.2, 0.4],
  [1332, 168, 1, 0.3],
  [1418, 92, 1.5, 0.5],
  [1502, 214, 1.2, 0.35],
  [120, 256, 1, 0.25],
  [352, 300, 1.2, 0.3],
  [576, 268, 1, 0.25],
  [820, 240, 1.4, 0.35],
  [1048, 286, 1, 0.25],
  [1276, 250, 1.2, 0.3],
  [1468, 298, 1, 0.22],
];

export function MountainScene({ accent }: { accent: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const onMove = (event: PointerEvent) => {
      targetX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      targetY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      raf = 0;
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      host.style.setProperty('--mx', currentX.toFixed(3));
      host.style.setProperty('--my', currentY.toFixed(3));
      // Stop when the pointer settles instead of running forever.
      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        raf = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className="scene-host mountain-host"
      style={{ '--scene-accent': accent } as CSSProperties}
    >
      <svg
        className="mountain-art"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="mtn-sky" x1="800" y1="0" x2="800" y2="900" gradientUnits="userSpaceOnUse">
            <stop stopColor="#04070f" />
            <stop offset="0.34" stopColor="#08152b" />
            <stop offset="0.6" stopColor="#102a51" />
            <stop offset="0.82" stopColor="#1b4373" />
            <stop offset="1" stopColor="#26578f" />
          </linearGradient>
          <radialGradient id="mtn-horizon" cx="820" cy="620" r="560" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7fabea" stopOpacity="0.46" />
            <stop offset="0.5" stopColor="#3f70ad" stopOpacity="0.24" />
            <stop offset="1" stopColor="#3f70ad" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mtn-moon" cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#eef5ff" />
            <stop offset="0.72" stopColor="#d6e5ff" />
            <stop offset="1" stopColor="#a9c6f7" />
          </radialGradient>
          <radialGradient id="mtn-halo" cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#bcd6ff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#bcd6ff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mtn-face" x1="860" y1="176" x2="860" y2="900" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6396d6" />
            <stop offset="0.28" stopColor="#4679b8" />
            <stop offset="0.58" stopColor="#2c5c93" />
            <stop offset="0.82" stopColor="#1b4472" />
            <stop offset="1" stopColor="#12355b" />
          </linearGradient>
          <linearGradient id="mtn-shadow" x1="880" y1="220" x2="1320" y2="860" gradientUnits="userSpaceOnUse">
            <stop stopColor="#061a33" stopOpacity="0.02" />
            <stop offset="0.5" stopColor="#061a33" stopOpacity="0.3" />
            <stop offset="1" stopColor="#04101f" stopOpacity="0.62" />
          </linearGradient>
          <linearGradient id="mtn-snow" x1="860" y1="176" x2="880" y2="410" gradientUnits="userSpaceOnUse">
            <stop stopColor="#eef5ff" />
            <stop offset="0.5" stopColor="#c9dcf6" />
            <stop offset="1" stopColor="#9fbbe4" />
          </linearGradient>
          <linearGradient id="mtn-near" x1="800" y1="760" x2="800" y2="900" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0a1d36" />
            <stop offset="1" stopColor="#04090f" />
          </linearGradient>
          <filter id="mtn-soft" x="-30%" y="-60%" width="160%" height="220%">
            <feGaussianBlur stdDeviation="26" />
          </filter>
        </defs>

        <rect width="1600" height="900" fill="url(#mtn-sky)" />
        <rect width="1600" height="900" fill="url(#mtn-horizon)" />

        <g className="mtn-stars">
          {STARS.map(([cx, cy, r, opacity], index) => (
            <circle
              key={index}
              cx={cx}
              cy={cy}
              r={r}
              fill="#dbe8ff"
              opacity={opacity}
              style={{ animationDelay: `${(index % 7) * 0.55}s` }}
            />
          ))}
        </g>

        <g className="mtn-moon">
          <circle cx="1006" cy="236" r="84" fill="url(#mtn-halo)" />
          <circle cx="1006" cy="236" r="31" fill="url(#mtn-moon)" />
          <circle cx="995" cy="228" r="5" fill="#c3d6f4" opacity="0.55" />
          <circle cx="1017" cy="247" r="6.5" fill="#c3d6f4" opacity="0.4" />
          <circle cx="1020" cy="220" r="3.5" fill="#c3d6f4" opacity="0.5" />
        </g>

        <g className="mtn mtn--far">
          <path
            d="M-40 688 132 520 266 592 410 470 522 566 636 512 754 606 884 526 1008 592 1136 502 1268 574 1398 508 1524 578 1640 528V940H-40Z"
            fill="#1c406e"
          />
        </g>

        <g className="mtn mtn--mid">
          <path
            d="M-40 792C120 760 220 690 336 612 432 548 486 494 562 470 640 446 692 520 752 596 812 672 884 640 940 584 1012 512 1088 470 1162 508 1236 546 1298 626 1372 668 1462 718 1552 744 1640 762V940H-40Z"
            fill="#173e70"
          />
          <path
            d="M-40 792C120 760 220 690 336 612 432 548 486 494 562 470L600 560C520 610 430 680 360 742 250 800 120 826-40 850Z"
            fill="#2a5e98"
            opacity="0.5"
          />
        </g>

        <g className="mtn mtn--main">
          <path
            d="M-30 900C160 818 300 706 430 592 570 468 700 282 860 176 980 290 1030 392 1106 498 1194 624 1300 720 1430 796 1500 837 1560 864 1640 900Z"
            fill="url(#mtn-face)"
          />
          <path
            d="M860 176C980 290 1030 392 1106 498 1194 624 1300 720 1430 796L1430 900H860Z"
            fill="url(#mtn-shadow)"
          />
          <path
            d="M860 176C804 210 764 260 720 330L744 318 768 352 794 322 820 356 846 324 872 358 898 326 924 356 950 328 982 336C946 280 912 224 860 176Z"
            fill="url(#mtn-snow)"
          />
          <path
            d="M860 176C804 210 764 260 724 326"
            stroke="#eaf3ff"
            strokeOpacity="0.42"
            strokeWidth="2"
            fill="none"
          />
        </g>

        <g className="mtn-mist mtn-mist--a" filter="url(#mtn-soft)">
          <ellipse cx="420" cy="700" rx="480" ry="34" fill="#b4d0ff" opacity="0.2" />
          <ellipse cx="1130" cy="756" rx="520" ry="40" fill="#96b7f2" opacity="0.16" />
        </g>

        <g className="mtn mtn--near">
          <path
            d="M-40 900V812C150 784 300 806 470 836 640 866 820 878 1010 850 1200 822 1420 804 1640 842V900Z"
            fill="url(#mtn-near)"
          />
          <path
            d="M-40 812C150 784 300 806 470 836 640 866 820 878 1010 850 1200 822 1420 804 1640 842"
            stroke="#7ba5e2"
            strokeOpacity="0.22"
            strokeWidth="1.5"
            fill="none"
          />
        </g>

        <g className="mtn-mist mtn-mist--b" filter="url(#mtn-soft)">
          <ellipse cx="760" cy="822" rx="620" ry="30" fill="#b4d0ff" opacity="0.14" />
        </g>
      </svg>
    </div>
  );
}
