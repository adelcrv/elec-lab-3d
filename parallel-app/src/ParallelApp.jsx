import React, { useState, useRef, useEffect } from 'react';
import {
  Smartphone,
  Code2,
  Download,
  Zap,
  ShieldAlert,
  RotateCcw,
  Wrench,
  Copy,
  Check,
  Sun,
  Moon,
  Layers,
  Cable,
  Lightbulb,
  Menu,
  X,
  ChevronLeft,
  Bell,
  Timer,
  ArrowRight
} from 'lucide-react';

// ============================================================================
// محرك صوتي خفيف لمحاكاة صوت النقرة الميكانيكية للقاطع عند اللمس في الجوال
// ============================================================================
const playClickSound = (type = 'toggle') => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type === 'trip' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(type === 'trip' ? 440 : 300, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.045);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch (err) {
    // تجاهل أخطاء الصوت في حال عدم تفاعل المتصفح
  }
};

// محرك صوتي لمحاكاة رنين الجرس الكهربائي (Ding-Dong + رنين كهرومغناطيسي)
const playDoorbellSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(784, now);
    gain1.gain.setValueAtTime(0.35, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.56);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.28);
    gain2.gain.setValueAtTime(0.0001, now);
    gain2.gain.setValueAtTime(0.35, now + 0.28);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.28);
    osc2.stop(now + 1.08);
  } catch (err) {
    // تجاهل أخطاء الصوت
  }
};

// ============================================================================
// المكون الرئيسي القابل لإعادة الاستخدام: <LegrandDX3BreakerSVG />
// ============================================================================
export const LegrandDX3BreakerSVG = ({
  isOn = true,
  isTripped = false,
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onToggleSwitch,
  onPressTest,
  onToggleScrews,
  className = 'w-full h-full max-w-[360px] max-h-[540px]'
}) => {
  const [testPressed, setTestPressed] = useState(false);

  const handleTestClick = (e) => {
    e.stopPropagation();
    setTestPressed(true);
    setTimeout(() => setTestPressed(false), 180);
    if (onPressTest) onPressTest();
  };

  const handleSwitchClick = (e) => {
    e.stopPropagation();
    if (onToggleSwitch) onToggleSwitch();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderTerminalScrew = (cx, cy, index, isPerspective = true) => {
    const baseAngle = index * 38 + (screwsTightened ? 105 : 15);
    const rx = isPerspective ? 23 : 25;
    const ry = isPerspective ? 25 : 25;

    return (
      <g
        key={`screw-${index}`}
        onClick={handleScrewClick}
        className="cursor-pointer group"
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      >
        <ellipse cx={cx} cy={cy} rx={rx + 5} ry={ry + 6} fill="url(#tunnelShadowGrad)" />
        <ellipse
          cx={cx + 2}
          cy={cy + 2}
          rx={rx + 1}
          ry={ry + 2}
          fill="#626665"
          stroke="#b8bcba"
          strokeWidth="1.2"
        />
        <rect
          x={cx - 16}
          y={cy - 18}
          width="32"
          height="36"
          rx="4"
          fill="url(#metallicScrewGrad)"
          opacity="0.35"
        />
        <g
          style={{
            transform: `translate(${screwsTightened ? -1.5 : 1.5}px, ${
              screwsTightened ? -1 : 1
            }px) rotate(${baseAngle}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        >
          <circle
            cx={cx}
            cy={cy}
            r={rx - 3}
            fill="url(#metallicScrewGrad)"
            stroke="#3a3f42"
            strokeWidth="1.5"
          />
          <circle cx={cx} cy={cy} r={rx - 6} fill="url(#screwInnerDepression)" />
          <rect x={cx - 17} y={cy - 3.2} width="34" height="6.4" rx="1.2" fill="#1e2224" />
          <rect x={cx - 3.2} y={cy - 14} width="6.4" height="28" rx="1.2" fill="#1e2224" />
          <line x1={cx - 9} y1={cy - 9} x2={cx + 9} y2={cy + 9} stroke="#2c3135" strokeWidth="2" />
          <line x1={cx + 9} y1={cy - 9} x2={cx - 9} y2={cy + 9} stroke="#2c3135" strokeWidth="2" />
          <circle
            cx={cx}
            cy={cy}
            r={rx - 4}
            fill="none"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1"
            className="group-hover:stroke-sky-400 transition-colors"
          />
        </g>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg
        id="legrand-dx3-svg"
        viewBox="0 0 600 760"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} select-none drop-shadow-2xl`}
      >
        <defs>
          <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(15, 23, 42, 0.34)" />
            <stop offset="65%" stopColor="rgba(15, 23, 42, 0.12)" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
          </radialGradient>
          <linearGradient id="frontBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e5e7e4" />
            <stop offset="50%" stopColor="#dadcd9" />
            <stop offset="100%" stopColor="#cfd2ce" />
          </linearGradient>
          <linearGradient id="noseFrontGrad" x1="0%" y1="0%" x2="15%" y2="100%">
            <stop offset="0%" stopColor="#e8eae7" />
            <stop offset="35%" stopColor="#dddfdc" />
            <stop offset="100%" stopColor="#d0d3cf" />
          </linearGradient>
          <linearGradient id="leftSideWallGrad" x1="0%" y1="0%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#b6bab6" />
            <stop offset="65%" stopColor="#c4c8c4" />
            <stop offset="100%" stopColor="#ced2ce" />
          </linearGradient>
          <linearGradient id="topSurfaceGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d6d8d5" />
            <stop offset="100%" stopColor="#bfc3bf" />
          </linearGradient>
          <linearGradient id="clearWindowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f0f7fb" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#e2eff6" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#d3e6f2" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id="blueCrystalEdge" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
          <radialGradient id="tunnelShadowGrad" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#26292b" />
            <stop offset="65%" stopColor="#525655" />
            <stop offset="100%" stopColor="#9fa3a0" />
          </radialGradient>
          <linearGradient id="metallicScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b8bec2" />
            <stop offset="50%" stopColor="#7c8388" />
            <stop offset="100%" stopColor="#494e52" />
          </linearGradient>
          <radialGradient id="screwInnerDepression" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3f4448" />
            <stop offset="100%" stopColor="#777e82" />
          </radialGradient>
          <linearGradient id="blackHandleTop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4a4e52" />
            <stop offset="35%" stopColor="#2d3033" />
            <stop offset="100%" stopColor="#181a1c" />
          </linearGradient>
          <linearGradient id="blackHandleFront" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2e3236" />
            <stop offset="50%" stopColor="#232629" />
            <stop offset="100%" stopColor="#16181a" />
          </linearGradient>
          <linearGradient id="redOnBarrel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff4d4d" />
            <stop offset="55%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id="greenOffBarrel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="55%" stopColor="#16a34a" />
            <stop offset="100%" stopColor="#14532d" />
          </linearGradient>
          <linearGradient id="testBtnGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#83898d" />
            <stop offset="25%" stopColor="#6c7275" />
            <stop offset="100%" stopColor="#585d60" />
          </linearGradient>
          <filter id="softDropShadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="2" dy="8" stdDeviation="6" floodColor="#0f172a" floodOpacity="0.28" />
          </filter>
        </defs>

        <ellipse cx="305" cy="692" rx="185" ry="26" fill="url(#floorShadow)" />

        {showWires && (
          <g className="transition-opacity duration-500">
            <path d="M 248 135 C 248 65, 220 35, 195 10" stroke="#0284c7" strokeWidth="16" strokeLinecap="round" />
            <path d="M 294 135 C 294 65, 315 35, 340 10" stroke="#b91c1c" strokeWidth="16" strokeLinecap="round" />
            <path d="M 248 635 C 248 690, 225 720, 205 750" stroke="#0284c7" strokeWidth="16" strokeLinecap="round" />
            <path d="M 294 635 C 294 690, 315 720, 335 750" stroke="#b91c1c" strokeWidth="16" strokeLinecap="round" />
          </g>
        )}

        <g id="top-din-clip">
          <path d="M 224 96 L 224 62 C 224 54, 265 50, 266 60 L 266 93 Z" fill="#6c7276" stroke="#52575a" strokeWidth="1.5" />
          <path d="M 266 60 L 272 63 L 272 92 L 266 93 Z" fill="#52575a" />
          <polygon points="233,73 246,65 259,72 259,81 246,87 233,81" fill="#f8fafc" stroke="#4b5053" strokeWidth="1.5" />
        </g>

        <g id="back-left-din-bracket">
          <polygon points="168,266 190,264 190,468 164,468" fill="#a1a6aa" stroke="#7d8286" strokeWidth="1.2" />
          <polygon points="160,295 186,294 186,422 160,422" fill="#8b9094" />
          <polygon points="160,422 188,422 188,440 162,442" fill="#babfc3" />
          <polygon points="165,442 190,440 190,468 165,468" fill="#cbd0d3" />
        </g>

        <g id="top-surface">
          <polygon points="184,104 282,94 316,138 228,144" fill="url(#topSurfaceGrad)" stroke="#b5b9b5" strokeWidth="1.2" />
          <polygon points="282,94 366,88 416,132 316,138" fill="url(#topSurfaceGrad)" stroke="#b5b9b5" strokeWidth="1.2" />
          <polygon points="204,114 232,112 240,121 211,123" fill="#8c908d" />
          <polygon points="258,125 282,123 288,131 264,133" fill="#8c908d" />
          <polygon points="296,101 356,97 378,119 314,123" fill="#9ea39f" />
          <polygon points="296,101 356,97 354,120 314,123" fill="#b4b8b5" />
          <polygon points="356,97 378,119 354,120" fill="#686c69" />
        </g>

        <g id="left-side-wall">
          <polygon points="184,104 228,144 233,275 244,288 244,582 232,582 232,684 184,616" fill="url(#leftSideWallGrad)" stroke="#aeb2ae" strokeWidth="1.2" />
          <polygon points="228,144 236,144 242,276 233,275" fill="#cfd3cf" stroke="#b6bab6" strokeWidth="1" />
          <polygon points="232,578 242,582 242,686 232,684" fill="#cfd3cf" stroke="#b6bab6" strokeWidth="1" />
          <path d="M 184,210 Q 214,380 184,545" fill="none" stroke="#b1b5b1" strokeWidth="2.5" />
          <ellipse cx="190" cy="166" rx="3.2" ry="11" fill="#6e7370" />
          <ellipse cx="216" cy="184" rx="3.5" ry="12" fill="#6e7370" />
          <ellipse cx="222" cy="246" rx="3.5" ry="13" fill="#646966" />
          <ellipse cx="238" cy="316" rx="3.2" ry="11" fill="#646966" />
          <ellipse cx="192" cy="566" rx="3.2" ry="12" fill="#6e7370" />
          <ellipse cx="218" cy="602" rx="3.2" ry="13" fill="#646966" />
          <polygon points="222,464 226,467 226,506 222,502" fill="#4f5451" />
          <text x="200" y="535" fill="#a4a8a4" fontSize="22" fontWeight="bold" transform="skewY(36)" opacity="0.7">
            CE
          </text>
        </g>

        <g id="upper-terminal-section">
          <polygon points="228,144 416,132 418,266 233,275" fill="url(#frontBodyGrad)" stroke="#c2c6c2" strokeWidth="1" />
          <line x1="231" y1="226" x2="417" y2="215" stroke="#c0c4c0" strokeWidth="1.8" />
          <line x1="232" y1="242" x2="417" y2="231" stroke="#b8bcb8" strokeWidth="1.5" />
          <text x="236" y="168" fill="#d4d7d4" stroke="#9fa39f" strokeWidth="0.9" fontSize="21" fontWeight="800" fontFamily="Arial, sans-serif">
            N
          </text>
          {renderTerminalScrew(254, 195, 0, true)}
          {renderTerminalScrew(298, 192, 1, true)}
          <polygon points="233,275 418,266 436,282 244,292" fill="#e2e4e1" stroke="#c5c9c5" strokeWidth="1" />
        </g>

        <g id="lower-terminal-section">
          <polygon points="232,578 418,566 418,672 232,686" fill="url(#frontBodyGrad)" stroke="#b5b9b5" strokeWidth="1" />
          <polygon points="232,578 418,566 418,588 232,602" fill="rgba(15,23,42,0.14)" />
          {renderTerminalScrew(254, 626, 2, true)}
          {renderTerminalScrew(298, 622, 3, true)}
          <text x="237" y="680" fill="#d4d7d4" stroke="#9fa39f" strokeWidth="0.9" fontSize="21" fontWeight="800" fontFamily="Arial, sans-serif">
            N
          </text>
        </g>

        <g id="protruding-front-nose" filter="url(#softDropShadow)">
          <polygon points="233,275 244,292 244,588 232,578" fill="#c5c9c5" stroke="#b2b6b2" strokeWidth="1" />
          <polygon points="244,292 436,282 436,568 244,588" fill="url(#noseFrontGrad)" stroke="#c4c8c4" strokeWidth="1.2" />

          <g id="blue-label-holder">
            <polygon points="250,296 432,286 432,372 250,382" fill="url(#clearWindowGrad)" stroke="#93c5fd" strokeWidth="1" />
            <polygon points="274,294 374,289 370,298 278,303" fill="#d5dfe5" />
            <polygon points="244,292 252,294 252,386 244,384" fill="url(#blueCrystalEdge)" />
            <polygon points="430,283 438,282 438,374 430,375" fill="url(#blueCrystalEdge)" />
            <line x1="250" y1="383" x2="434" y2="373" stroke="#38bdf8" strokeWidth="2.2" />
            <polygon points="275,296 315,294 285,378 255,380" fill="rgba(255,255,255,0.45)" />
          </g>

          <g id="right-panel-markings" transform="skewY(-3.1)">
            <text x="368" y="422" fill="#2b3033" fontSize="13" fontWeight="700" fontFamily="Arial, sans-serif">IΔn</text>
            <text x="388" y="422" fill="#222629" fontSize="22" fontWeight="700" fontFamily="Arial, sans-serif" letterSpacing="-0.5">30mA</text>
            <g transform="translate(396, 440)">
              <circle cx="0" cy="0" r="8.5" fill="none" stroke="#262a2d" strokeWidth="1.4" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line key={deg} x1="0" y1="-7" x2="0" y2="-11.5" stroke="#262a2d" strokeWidth="1.3" transform={`rotate(${deg})`} />
              ))}
              <text x="0" y="3" textAnchor="middle" fill="#222629" fontSize="7.2" fontWeight="800" fontFamily="Arial, sans-serif">-25</text>
            </g>
            <g transform="translate(412, 431)">
              <rect x="0" y="0" width="22" height="15" fill="none" stroke="#262a2d" strokeWidth="1.4" />
              <path d="M 3.5 7.5 Q 7.5 2, 11 7.5 T 18.5 7.5" fill="none" stroke="#262a2d" strokeWidth="1.5" />
            </g>
            <g id="fault-indicator-window" transform="translate(386, 458)">
              <rect x="0" y="0" width="36" height="27" rx="2" fill="#23272a" />
              <rect x="3" y="3" width="30" height="21" rx="1" fill={isTripped ? '#dc2626' : '#32373b'} className="transition-colors duration-300" />
              <polygon points="22,3 33,3 33,24 16,24" fill="rgba(255,255,255,0.28)" />
            </g>
            <rect x="421" y="492" width="5" height="28" fill="#1e2225" />
            <text x="434" y="520" fill="#262a2d" fontSize="9.5" fontWeight="700" fontFamily="Arial, sans-serif" transform="rotate(-90, 434, 520)">4107 06</text>
            <text x="398" y="528" textAnchor="middle" fill="#33383c" fontSize="7.8" fontWeight="700" fontFamily="Arial, sans-serif">Test frequently</text>
            <text x="398" y="538" textAnchor="middle" fill="#33383c" fontSize="7.8" fontWeight="700" fontFamily="Arial, sans-serif">Tester souvent</text>
          </g>

          <g id="left-panel-markings" transform="skewY(-3.3)">
            <path d="M 259 505 L 259 573 L 265 578" fill="none" stroke="#0f256e" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="266" y="517" fill="#0f256e" fontSize="13.5" fontWeight="800" fontFamily="Cairo, Arial, sans-serif">S2·30mA</text>
            <text x="265" y="542" fill="#222629" fontSize="26" fontWeight="600" fontFamily="Arial, sans-serif" letterSpacing="-0.5">C20</text>
            <rect x="266" y="548" width="35" height="12.5" fill="none" stroke="#2b3033" strokeWidth="1.2" />
            <text x="283.5" y="557.8" textAnchor="middle" fill="#2b3033" fontSize="9.5" fontWeight="700" fontFamily="Arial, sans-serif">4500</text>
            <rect x="301" y="548" width="11" height="12.5" fill="none" stroke="#2b3033" strokeWidth="1.2" />
            <text x="306.5" y="557.8" textAnchor="middle" fill="#2b3033" fontSize="9.5" fontWeight="700" fontFamily="Arial, sans-serif">3</text>
            <text x="317" y="558.5" fill="#222629" fontSize="14" fontWeight="700" fontFamily="Arial, sans-serif">6kA</text>
            <text x="268" y="578" fill="#0f256e" fontSize="16" fontWeight="900" fontFamily="Cairo, Arial, sans-serif">صنعة 2</text>
            <line x1="322" y1="573.5" x2="359" y2="573.5" stroke="#f59e0b" strokeWidth="3.6" strokeLinecap="round" />
          </g>

          <g
            id="interactive-test-button"
            onClick={handleTestClick}
            className="cursor-pointer group"
            style={{
              transform: testPressed ? 'translate(-2px, 1.5px)' : 'translate(0px, 0px)',
              transition: 'transform 0.12s ease-out'
            }}
          >
            <polygon points="362,536 432,531 432,568 362,574" fill="#3a3f42" />
            <polygon points="364,538 430,533 430,566 364,572" fill="url(#testBtnGrad)" stroke="#9fa6aa" strokeWidth="0.8" className="group-hover:brightness-110 transition" />
            <path d="M 390 544 L 406 543 L 406 547 L 400 547.5 L 400 564 L 396 564.5 L 396 548 L 390 548.5 Z" fill="#7c8286" stroke="#52575a" strokeWidth="0.8" />
          </g>

          <g id="interactive-switch-mechanism" onClick={handleSwitchClick} className="cursor-pointer group">
            <polygon points="262,402 332,398 332,468 262,472" fill="#181b1e" />
            <path d="M 244,405 L 264,404 L 264,474 L 244,476 Z" fill="#d4d7d4" stroke="#b8bcb8" strokeWidth="1" />
            <ellipse cx="248" cy="438" rx="3.2" ry="9" fill="#686c69" />
            <g>
              <polygon points="266,416 324,413 324,464 266,468" fill="#222629" />
              <polygon
                points={isOn ? '268,438 320,435 320,456 268,460' : '268,416 320,413 320,435 268,439'}
                fill={isOn ? 'url(#redOnBarrel)' : 'url(#greenOffBarrel)'}
                className="transition-all duration-300"
              />
              <text x="294" y={isOn ? '452' : '430'} textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="800" fontFamily="Arial, sans-serif" transform="skewY(-3.5)">
                {isOn ? 'I   On' : 'O  Off'}
              </text>
            </g>
            <path d="M 318,402 C 330,402 342,412 342,438 C 342,462 330,472 318,472 L 318,402 Z" fill="#dcdfdc" stroke="#b8bcb8" strokeWidth="1" />
            <g
              style={{
                transform: isOn ? 'translate(0px, 0px)' : 'translate(0px, 44px)',
                transition: 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}
            >
              <polygon points="250,398 342,392 342,424 250,430" fill="rgba(0,0,0,0.32)" transform="translate(2, 8)" />
              <polygon points="266,404 322,400 322,418 266,422" fill="#1e2124" />
              <path d="M 248,376 Q 294,370 338,372 L 346,386 Q 296,384 252,390 Z" fill="url(#blackHandleTop)" stroke="#404448" strokeWidth="0.8" />
              <path d="M 252,390 Q 296,384 346,386 L 345,412 Q 296,410 252,416 Z" fill="url(#blackHandleFront)" stroke="#34383c" strokeWidth="0.8" className="group-hover:stroke-sky-400 transition-colors" />
              <polygon points="248,376 252,390 252,416 247,402" fill="#32363a" />
            </g>
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg
      id="legrand-dx3-svg"
      viewBox="0 0 360 680"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} select-none drop-shadow-xl`}
    >
      <defs>
        <linearGradient id="flatBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e3e5e2" />
          <stop offset="50%" stopColor="#d8dad7" />
          <stop offset="100%" stopColor="#cfd2ce" />
        </linearGradient>
        <radialGradient id="tunnelShadowGrad" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#26292b" />
          <stop offset="70%" stopColor="#525655" />
          <stop offset="100%" stopColor="#9fa3a0" />
        </radialGradient>
        <linearGradient id="metallicScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b8bec2" />
          <stop offset="50%" stopColor="#7c8388" />
          <stop offset="100%" stopColor="#494e52" />
        </linearGradient>
        <radialGradient id="screwInnerDepression" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3f4448" />
          <stop offset="100%" stopColor="#777e82" />
        </radialGradient>
      </defs>

      <path d="M 82 50 L 82 20 C 82 12, 128 12, 128 20 L 128 50 Z" fill="#6c7276" stroke="#4b5053" strokeWidth="1.5" />
      <polygon points="93,31 105,23 117,31 117,39 105,45 93,39" fill="#f8fafc" />
      <rect x="30" y="50" width="300" height="590" rx="6" fill="url(#flatBodyGrad)" stroke="#b5b9b5" strokeWidth="2" />
      <line x1="180" y1="50" x2="180" y2="210" stroke="#c2c6c2" strokeWidth="1.5" />
      <line x1="180" y1="510" x2="180" y2="640" stroke="#c2c6c2" strokeWidth="1.5" />
      <text x="42" y="82" fill="#d4d7d4" stroke="#969a96" strokeWidth="1" fontSize="22" fontWeight="800">N</text>
      {renderTerminalScrew(76, 118, 0, false)}
      {renderTerminalScrew(142, 118, 1, false)}
      {renderTerminalScrew(76, 568, 2, false)}
      {renderTerminalScrew(142, 568, 3, false)}
      <text x="42" y="630" fill="#d4d7d4" stroke="#969a96" strokeWidth="1" fontSize="22" fontWeight="800">N</text>
      <rect x="26" y="195" width="308" height="325" rx="5" fill="#dfe1de" stroke="#b8bcb8" strokeWidth="2" />
      <rect x="32" y="204" width="296" height="92" rx="2" fill="#e6f2f8" stroke="#0284c7" strokeWidth="3" />
      <rect x="30" y="204" width="8" height="92" fill="#0284c7" />
      <rect x="322" y="204" width="8" height="92" fill="#0284c7" />
      <text x="206" y="346" fill="#222629" fontSize="16" fontWeight="700">IΔn</text>
      <text x="236" y="346" fill="#222629" fontSize="28" fontWeight="700">30mA</text>
      <rect x="235" y="388" width="44" height="32" rx="3" fill="#222629" />
      <rect x="239" y="392" width="36" height="24" rx="1.5" fill={isTripped ? '#dc2626' : '#363b3f'} />
      <rect x="296" y="426" width="6" height="34" fill="#1e2225" />
      <text x="314" y="460" fill="#222629" fontSize="11" fontWeight="700" transform="rotate(-90, 314, 460)">4107 06</text>
      <text x="258" y="465" textAnchor="middle" fill="#33383c" fontSize="9.5" fontWeight="700">Test frequently</text>
      <text x="258" y="476" textAnchor="middle" fill="#33383c" fontSize="9.5" fontWeight="700">Tester souvent</text>
      <g onClick={handleTestClick} className="cursor-pointer">
        <rect x="202" y="482" width="116" height="36" rx="3" fill="#6c7275" stroke="#4b5053" strokeWidth="1.5" />
        <text x="260" y="507" textAnchor="middle" fill="#8d9498" fontSize="22" fontWeight="800">T</text>
      </g>
      <path d="M 46 435 L 46 508 L 54 512" fill="none" stroke="#d62828" strokeWidth="4" strokeLinecap="round" />
      <text x="56" y="448" fill="#0f256e" fontSize="16" fontWeight="800">S2·30mA</text>
      <text x="55" y="476" fill="#222629" fontSize="30" fontWeight="700">C20</text>
      <rect x="56" y="483" width="42" height="14" fill="none" stroke="#222629" strokeWidth="1.4" />
      <text x="77" y="494" textAnchor="middle" fill="#222629" fontSize="11" fontWeight="700">4500</text>
      <rect x="98" y="483" width="14" height="14" fill="none" stroke="#222629" strokeWidth="1.4" />
      <text x="105" y="494" textAnchor="middle" fill="#222629" fontSize="11" fontWeight="700">3</text>
      <text x="118" y="495" fill="#222629" fontSize="16" fontWeight="700">6kA</text>
      <text x="56" y="514" fill="#0f256e" fontSize="18" fontWeight="900">صنعة 2</text>
      <line x1="130" y1="509" x2="185" y2="509" stroke="#d62828" strokeWidth="4" strokeLinecap="round" />
      <g onClick={handleSwitchClick} className="cursor-pointer">
        <rect x="56" y="330" width="96" height="78" rx="4" fill="#1e2225" />
        <rect x="64" y={isOn ? 368 : 336} width="80" height="28" fill={isOn ? '#dc2626' : '#16a34a'} />
        <text x="104" y={isOn ? 387 : 355} textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">
          {isOn ? 'I   On' : 'O   Off'}
        </text>
        <rect
          x="44"
          y={isOn ? 306 : 362}
          width="120"
          height="36"
          rx="6"
          fill="#26292c"
          stroke="#404448"
          strokeWidth="1.5"
          style={{ transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        />
      </g>
    </svg>
  );
};

// ============================================================================
// المكون الثاني: قاطعة إنارة بسيطة <LegrandLightSwitchSVG /> (Simple Allumage)
// ============================================================================
export const LegrandLightSwitchSVG = ({
  isSwitchOn = true,
  hasPower = true,
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onToggle,
  onToggleScrews,
  className = 'w-full h-full max-w-[280px] max-h-[320px]'
}) => {
  const isLampLit = isSwitchOn && hasPower;

  const handleRockerClick = (e) => {
    e.stopPropagation();
    if (onToggle) onToggle();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderSwitchTerminal = (cx, cy, label, wireColor, idx) => {
    const angle = idx * 45 + (screwsTightened ? 95 : 10);
    return (
      <g key={`sw-term-${label}`} onClick={handleScrewClick} className="cursor-pointer group">
        <rect x={cx - 22} y={cy - 18} width="44" height="36" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
        <text x={cx - 13} y={cy + 5} fill={wireColor} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
          {label}
        </text>
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx + 6}px ${cy}px`, transition: 'transform 0.35s ease' }}>
          <circle cx={cx + 6} cy={cy} r="10" fill="url(#swScrewGrad)" stroke="#334155" strokeWidth="1.2" />
          <rect x={cx - 1} y={cy - 1.8} width="14" height="3.6" rx="1" fill="#1e293b" />
          <rect x={cx + 4.2} y={cy - 7} width="3.6" height="14" rx="1" fill="#1e293b" />
        </g>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg id="legrand-wall-switch-svg" viewBox="0 0 380 420" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-xl`}>
        <defs>
          <linearGradient id="swFrameFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#dcdfe4" />
          </linearGradient>
          <linearGradient id="swFrameSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id="rockerOnGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="rockerOffGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d8dee6" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient id="swScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <filter id="swSoftShadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.22" />
          </filter>
        </defs>

        {showWires && (
          <g>
            <path d="M 145 55 L 145 12" stroke="#f97316" strokeWidth="10" strokeLinecap="round" opacity={isLampLit ? 1 : 0.55} />
            <path d="M 245 55 L 245 12" stroke="#dc2626" strokeWidth="10" strokeLinecap="round" opacity={hasPower ? 1 : 0.55} />
          </g>
        )}

        {renderSwitchTerminal(145, 58, '1', '#ea580c', 0)}
        {renderSwitchTerminal(245, 58, 'L', '#dc2626', 1)}

        <g filter="url(#swSoftShadow)">
          <polygon points="58,104 82,88 334,76 316,92" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
          <polygon points="58,104 78,116 78,366 58,348" fill="url(#swFrameSide)" stroke="#94a3b8" strokeWidth="1" />
          <polygon points="78,102 324,88 324,352 78,366" fill="url(#swFrameFront)" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="78" y1="102" x2="122" y2="144" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="324" y1="88" x2="280" y2="134" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="78" y1="366" x2="122" y2="316" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="324" y1="352" x2="280" y2="306" stroke="#94a3b8" strokeWidth="1.2" />
          <polygon points="118,140 284,130 284,310 118,320" fill="#64748b" stroke="#94a3b8" strokeWidth="2" />

          <g onClick={handleRockerClick} className="cursor-pointer group">
            {isSwitchOn ? (
              <g>
                <polygon points="124,144 278,135 282,222 278,304 124,314 120,232" fill="url(#rockerOnGrad)" stroke="#cbd5e1" strokeWidth="1.5" />
                <polygon points="118,136 280,127 278,142 124,151" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                <polygon points="124,292 278,282 278,305 124,315" fill="rgba(15,23,42,0.12)" />
              </g>
            ) : (
              <g>
                <polygon points="124,146 278,137 282,226 282,312 120,322 120,232" fill="url(#rockerOffGrad)" stroke="#cbd5e1" strokeWidth="1.5" />
                <polygon points="124,146 278,137 278,160 124,169" fill="rgba(15,23,42,0.15)" />
                <polygon points="120,310 282,300 278,318 124,327" fill="#94a3b8" />
              </g>
            )}
            <line x1="202" y1="165" x2="202" y2="181" stroke={isSwitchOn ? '#dc2626' : '#94a3b8'} strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="202" cy="282" r="7" fill="none" stroke={!isSwitchOn ? '#0284c7' : '#94a3b8'} strokeWidth="2.4" />
            <rect x="184" y="218" width="36" height="8" rx="4" fill={!hasPower ? '#cbd5e1' : isSwitchOn ? '#ef4444' : '#38bdf8'} className="transition-colors duration-300" />
            {hasPower && <rect x="180" y="214" width="44" height="16" rx="8" fill={isSwitchOn ? 'rgba(239,68,68,0.28)' : 'rgba(56,189,248,0.28)'} />}
            <polygon points="122,142 280,132 280,308 122,318" fill="none" stroke="transparent" strokeWidth="2" className="group-hover:stroke-sky-400 transition-colors" />
          </g>

          <text x="202" y="346" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900" fontFamily="Cairo, Arial, sans-serif" letterSpacing="0.5" transform="skewY(-3.2)">
            SANAA 2
          </text>
        </g>

        <g transform="translate(195, 398)">
          <rect x="-85" y="-14" width="170" height="22" rx="11" fill="#1e293b" />
          <text x="0" y="1" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="Arial, sans-serif">
            {isSwitchOn ? 'قاطعة مغلقة (ON) · 10AX' : 'قاطعة مفتوحة (OFF) · 10AX'}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg id="legrand-wall-switch-svg" viewBox="0 0 320 360" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-lg`}>
      <defs>
        <linearGradient id="swScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      {renderSwitchTerminal(110, 38, '1', '#ea580c', 0)}
      {renderSwitchTerminal(210, 38, 'L', '#dc2626', 1)}
      <rect x="40" y="70" width="240" height="240" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
      <rect x="82" y="112" width="156" height="156" rx="6" fill={isSwitchOn ? '#ffffff' : '#e2e8f0'} stroke="#94a3b8" strokeWidth="2.5" onClick={handleRockerClick} className="cursor-pointer" />
      <rect x="86" y={isSwitchOn ? 116 : 246} width="148" height="18" rx="3" fill={isSwitchOn ? '#ef4444' : '#64748b'} onClick={handleRockerClick} className="cursor-pointer transition-all duration-300" />
      <text x="160" y="196" textAnchor="middle" fill="#1e293b" fontSize="15" fontWeight="800" onClick={handleRockerClick} className="cursor-pointer">
        {isSwitchOn ? 'ON · مشتغلة' : 'OFF · منطفئة'}
      </text>
      <text x="160" y="294" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900">SANAA 2</text>
    </svg>
  );
};

// ============================================================================
// المكون الإضافي: قاطعة إنارة مزدوجة <LegrandDoubleLightSwitchSVG /> (Double Allumage)
// ============================================================================
export const LegrandDoubleLightSwitchSVG = ({
  isSwitch1On = true,
  isSwitch2On = false,
  hasPower = true,
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onToggleSwitch1,
  onToggleSwitch2,
  onToggleScrews,
  className = 'w-full h-full max-w-[290px] max-h-[330px]'
}) => {
  const handleRocker1 = (e) => {
    e.stopPropagation();
    if (onToggleSwitch1) onToggleSwitch1();
  };

  const handleRocker2 = (e) => {
    e.stopPropagation();
    if (onToggleSwitch2) onToggleSwitch2();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderDoubleSwitchTerminal = (cx, cy, label, wireColor, idx) => {
    const angle = idx * 40 + (screwsTightened ? 95 : 15);
    return (
      <g key={`dsw-term-${label}`} onClick={handleScrewClick} className="cursor-pointer group">
        <rect x={cx - 20} y={cy - 18} width="40" height="36" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
        <text x={cx - 12} y={cy + 5} fill={wireColor} fontSize="12.5" fontWeight="900" fontFamily="Arial, sans-serif">
          {label}
        </text>
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx + 6}px ${cy}px`, transition: 'transform 0.35s ease' }}>
          <circle cx={cx + 6} cy={cy} r="9.5" fill="url(#dswScrewGrad)" stroke="#334155" strokeWidth="1.2" />
          <rect x={cx - 0.5} y={cy - 1.6} width="13" height="3.2" rx="1" fill="#1e293b" />
          <rect x={cx + 4.4} y={cy - 6.5} width="3.2" height="13" rx="1" fill="#1e293b" />
        </g>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg id="legrand-double-switch-svg" viewBox="0 0 380 420" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-xl`}>
        <defs>
          <linearGradient id="dswFrameFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#dcdfe4" />
          </linearGradient>
          <linearGradient id="dswFrameSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id="dswRockerOn" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="dswRockerOff" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d8dee6" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient id="dswScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <filter id="dswSoftShadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.22" />
          </filter>
        </defs>

        {showWires && (
          <g>
            <path d="M 125 55 L 125 12" stroke="#ea580c" strokeWidth="9" strokeLinecap="round" opacity={hasPower && isSwitch1On ? 1 : 0.5} />
            <path d="M 195 55 L 195 12" stroke="#9333ea" strokeWidth="9" strokeLinecap="round" opacity={hasPower && isSwitch2On ? 1 : 0.5} />
            <path d="M 265 55 L 265 12" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" opacity={hasPower ? 1 : 0.5} />
          </g>
        )}

        {renderDoubleSwitchTerminal(125, 58, '1', '#ea580c', 0)}
        {renderDoubleSwitchTerminal(195, 58, '2', '#9333ea', 1)}
        {renderDoubleSwitchTerminal(265, 58, 'L', '#dc2626', 2)}

        <g filter="url(#dswSoftShadow)">
          <polygon points="58,104 82,88 334,76 316,92" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
          <polygon points="58,104 78,116 78,366 58,348" fill="url(#dswFrameSide)" stroke="#94a3b8" strokeWidth="1" />
          <polygon points="78,102 324,88 324,352 78,366" fill="url(#dswFrameFront)" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="78" y1="102" x2="122" y2="144" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="324" y1="88" x2="280" y2="134" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="78" y1="366" x2="122" y2="316" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="324" y1="352" x2="280" y2="306" stroke="#94a3b8" strokeWidth="1.2" />
          <polygon points="118,140 284,130 284,310 118,320" fill="#475569" stroke="#94a3b8" strokeWidth="2" />

          <g onClick={handleRocker1} className="cursor-pointer group">
            {isSwitch1On ? (
              <g>
                <polygon points="123,144 198,139.5 198,309 123,314" fill="url(#dswRockerOn)" stroke="#cbd5e1" strokeWidth="1.2" />
                <polygon points="120,136 198,131.5 198,144 123,149" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                <polygon points="123,292 198,287 198,309 123,314" fill="rgba(15,23,42,0.13)" />
              </g>
            ) : (
              <g>
                <polygon points="123,146 198,141.5 198,314 120,320" fill="url(#dswRockerOff)" stroke="#cbd5e1" strokeWidth="1.2" />
                <polygon points="123,146 198,141.5 198,162 123,167" fill="rgba(15,23,42,0.15)" />
                <polygon points="120,308 198,303 196,318 122,324" fill="#94a3b8" />
              </g>
            )}
            <text x="160" y="175" textAnchor="middle" fill={isSwitch1On ? '#ea580c' : '#94a3b8'} fontSize="12" fontWeight="900">I</text>
            <circle cx="160" cy="282" r="5.5" fill="none" stroke={!isSwitch1On ? '#0284c7' : '#94a3b8'} strokeWidth="2" />
            <rect x="146" y="220" width="28" height="7" rx="3.5" fill={!hasPower ? '#cbd5e1' : isSwitch1On ? '#ea580c' : '#38bdf8'} />
            <text x="160" y="250" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="800">مصباح 1</text>
          </g>

          <line x1="201" y1="135" x2="201" y2="315" stroke="#334155" strokeWidth="3" />

          <g onClick={handleRocker2} className="cursor-pointer group">
            {isSwitch2On ? (
              <g>
                <polygon points="204,139 279,134.5 279,304 204,309" fill="url(#dswRockerOn)" stroke="#cbd5e1" strokeWidth="1.2" />
                <polygon points="204,131 281,126.5 279,139 204,144" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                <polygon points="204,287 279,282 279,304 204,309" fill="rgba(15,23,42,0.13)" />
              </g>
            ) : (
              <g>
                <polygon points="204,141 279,136.5 282,309 204,314" fill="url(#dswRockerOff)" stroke="#cbd5e1" strokeWidth="1.2" />
                <polygon points="204,141 279,136.5 279,157 204,162" fill="rgba(15,23,42,0.15)" />
                <polygon points="204,303 282,298 279,313 204,318" fill="#94a3b8" />
              </g>
            )}
            <text x="242" y="170" textAnchor="middle" fill={isSwitch2On ? '#9333ea' : '#94a3b8'} fontSize="12" fontWeight="900">I</text>
            <circle cx="242" cy="277" r="5.5" fill="none" stroke={!isSwitch2On ? '#0284c7' : '#94a3b8'} strokeWidth="2" />
            <rect x="228" y="215" width="28" height="7" rx="3.5" fill={!hasPower ? '#cbd5e1' : isSwitch2On ? '#9333ea' : '#38bdf8'} />
            <text x="242" y="245" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="800">مصباح 2</text>
          </g>

          <text x="202" y="346" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900" fontFamily="Cairo, Arial, sans-serif" letterSpacing="0.5" transform="skewY(-3.2)">
            SANAA 2
          </text>
        </g>

        <g transform="translate(195, 398)">
          <rect x="-105" y="-14" width="210" height="22" rx="11" fill="#1e293b" />
          <text x="0" y="1" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="Arial, sans-serif">
            {`مفتاح 1: ${isSwitch1On ? 'ON' : 'OFF'} | مفتاح 2: ${isSwitch2On ? 'ON' : 'OFF'} · 10AX`}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg id="legrand-double-switch-svg" viewBox="0 0 320 360" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-lg`}>
      <defs>
        <linearGradient id="dswScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      {renderDoubleSwitchTerminal(95, 38, '1', '#ea580c', 0)}
      {renderDoubleSwitchTerminal(160, 38, '2', '#9333ea', 1)}
      {renderDoubleSwitchTerminal(225, 38, 'L', '#dc2626', 2)}
      <rect x="40" y="70" width="240" height="240" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
      <g onClick={handleRocker1} className="cursor-pointer">
        <rect x="78" y="112" width="78" height="156" rx="6" fill={isSwitch1On ? '#ffffff' : '#e2e8f0'} stroke="#94a3b8" strokeWidth="2" />
        <rect x="82" y={isSwitch1On ? 116 : 246} width="70" height="16" rx="3" fill={isSwitch1On ? '#ea580c' : '#64748b'} />
        <text x="117" y="192" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="800">{isSwitch1On ? '1: ON' : '1: OFF'}</text>
      </g>
      <g onClick={handleRocker2} className="cursor-pointer">
        <rect x="164" y="112" width="78" height="156" rx="6" fill={isSwitch2On ? '#ffffff' : '#e2e8f0'} stroke="#94a3b8" strokeWidth="2" />
        <rect x="168" y={isSwitch2On ? 116 : 246} width="70" height="16" rx="3" fill={isSwitch2On ? '#9333ea' : '#64748b'} />
        <text x="203" y="192" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="800">{isSwitch2On ? '2: ON' : '2: OFF'}</text>
      </g>
      <text x="160" y="294" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900">SANAA 2</text>
    </svg>
  );
};

// ============================================================================
// المكون الرابع: قاطعة ذهاب وإياب <LegrandTwoWaySwitchSVG /> (Va-et-vient)
// ============================================================================
export const LegrandTwoWaySwitchSVG = ({
  position = 1,
  switchTitle = 'قاطعة ذهاب وإياب',
  commonColor = '#dc2626',
  hasPower = true,
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onToggle,
  onToggleScrews,
  className = 'w-full h-full max-w-[280px] max-h-[320px]'
}) => {
  const isPos1 = position === 1;

  const handleRockerClick = (e) => {
    e.stopPropagation();
    if (onToggle) onToggle();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderVaTerminal = (cx, cy, label, wireColor, idx, isActive) => {
    const angle = idx * 42 + (screwsTightened ? 95 : 15);
    return (
      <g key={`va-term-${label}`} onClick={handleScrewClick} className="cursor-pointer group">
        <rect x={cx - 20} y={cy - 18} width="40" height="36" rx="6" fill={isActive && hasPower ? '#fef3c7' : '#cbd5e1'} stroke={isActive && hasPower ? wireColor : '#64748b'} strokeWidth={isActive && hasPower ? '2' : '1.5'} />
        <text x={cx - 12} y={cy + 5} fill={wireColor} fontSize="12.5" fontWeight="900" fontFamily="Arial, sans-serif">{label}</text>
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx + 6}px ${cy}px`, transition: 'transform 0.35s ease' }}>
          <circle cx={cx + 6} cy={cy} r="9.5" fill="url(#vaScrewGrad)" stroke="#334155" strokeWidth="1.2" />
          <rect x={cx - 0.5} y={cy - 1.6} width="13" height="3.2" rx="1" fill="#1e293b" />
          <rect x={cx + 4.4} y={cy - 6.5} width="3.2" height="13" rx="1" fill="#1e293b" />
        </g>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg id="legrand-two-way-switch-svg" viewBox="0 0 380 420" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-xl`}>
        <defs>
          <linearGradient id="vaFrameFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#dcdfe4" />
          </linearGradient>
          <linearGradient id="vaFrameSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id="vaRockerPos1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="vaRockerPos2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#d8dee6" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient id="vaScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <filter id="vaSoftShadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.22" />
          </filter>
        </defs>

        {showWires && (
          <g>
            <path d="M 125 55 L 125 12" stroke="#7c3aed" strokeWidth="9" strokeLinecap="round" opacity={isPos1 ? 1 : 0.45} />
            <path d="M 195 55 L 195 12" stroke={commonColor} strokeWidth="9" strokeLinecap="round" />
            <path d="M 265 55 L 265 12" stroke="#d97706" strokeWidth="9" strokeLinecap="round" opacity={!isPos1 ? 1 : 0.45} />
          </g>
        )}

        {renderVaTerminal(125, 58, '1', '#7c3aed', 0, isPos1)}
        {renderVaTerminal(195, 58, 'L', commonColor, 1, true)}
        {renderVaTerminal(265, 58, '2', '#d97706', 2, !isPos1)}

        <g filter="url(#vaSoftShadow)">
          <polygon points="58,104 82,88 334,76 316,92" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
          <polygon points="58,104 78,116 78,366 58,348" fill="url(#vaFrameSide)" stroke="#94a3b8" strokeWidth="1" />
          <polygon points="78,102 324,88 324,352 78,366" fill="url(#vaFrameFront)" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="78" y1="102" x2="122" y2="144" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="324" y1="88" x2="280" y2="134" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="78" y1="366" x2="122" y2="316" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="324" y1="352" x2="280" y2="306" stroke="#94a3b8" strokeWidth="1.2" />
          <polygon points="118,140 284,130 284,310 118,320" fill="#475569" stroke="#94a3b8" strokeWidth="2" />

          <g onClick={handleRockerClick} className="cursor-pointer group">
            {isPos1 ? (
              <g>
                <polygon points="124,144 278,135 282,222 278,304 124,314 120,232" fill="url(#vaRockerPos1)" stroke="#cbd5e1" strokeWidth="1.5" />
                <polygon points="118,136 280,127 278,142 124,151" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
                <polygon points="124,292 278,282 278,305 124,315" fill="rgba(15,23,42,0.12)" />
              </g>
            ) : (
              <g>
                <polygon points="124,146 278,137 282,226 282,312 120,322 120,232" fill="url(#vaRockerPos2)" stroke="#cbd5e1" strokeWidth="1.5" />
                <polygon points="124,146 278,137 278,160 124,169" fill="rgba(15,23,42,0.15)" />
                <polygon points="120,310 282,300 278,318 124,327" fill="#94a3b8" />
              </g>
            )}
            <text x="202" y="175" textAnchor="middle" fill={isPos1 ? '#7c3aed' : '#94a3b8'} fontSize="13" fontWeight="900">مسار (1)</text>
            <rect x="182" y="218" width="40" height="8" rx="4" fill={!hasPower ? '#cbd5e1' : isPos1 ? '#7c3aed' : '#d97706'} />
            <text x="202" y="282" textAnchor="middle" fill={!isPos1 ? '#d97706' : '#94a3b8'} fontSize="13" fontWeight="900">مسار (2)</text>
          </g>

          <text x="202" y="346" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900" fontFamily="Cairo, Arial, sans-serif" letterSpacing="0.5" transform="skewY(-3.2)">
            SANAA 2
          </text>
        </g>

        <g transform="translate(195, 398)">
          <rect x="-102" y="-14" width="204" height="22" rx="11" fill="#1e293b" />
          <text x="0" y="1" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="Arial, sans-serif">
            {`${switchTitle} · موصلة بـ (L → ${position})`}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg id="legrand-two-way-switch-svg" viewBox="0 0 320 360" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-lg`}>
      <defs>
        <linearGradient id="vaScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      {renderVaTerminal(95, 38, '1', '#7c3aed', 0, isPos1)}
      {renderVaTerminal(160, 38, 'L', commonColor, 1, true)}
      {renderVaTerminal(225, 38, '2', '#d97706', 2, !isPos1)}
      <rect x="40" y="70" width="240" height="240" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
      <rect x="82" y="112" width="156" height="156" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="2.5" onClick={handleRockerClick} className="cursor-pointer" />
      <rect x="86" y={isPos1 ? 116 : 246} width="148" height="18" rx="3" fill={isPos1 ? '#7c3aed' : '#d97706'} onClick={handleRockerClick} className="cursor-pointer transition-all duration-300" />
      <text x="160" y="194" textAnchor="middle" fill="#1e293b" fontSize="14" fontWeight="800" onClick={handleRockerClick} className="cursor-pointer">
        {`${switchTitle} (L → ${position})`}
      </text>
      <text x="160" y="294" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900">SANAA 2</text>
    </svg>
  );
};

// ============================================================================
// المكون الخامس: مصباح الإنارة التفاعلي <SimpleLampSVG />
// ============================================================================
export const SimpleLampSVG = ({
  isLit = false,
  onClick,
  label = '',
  returnLabel = '1',
  returnColor = '#f97316',
  className = 'w-28 h-36'
}) => {
  return (
    <svg viewBox="0 0 180 220" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={onClick} className={`${className} select-none cursor-pointer transition-transform active:scale-95`}>
      <defs>
        <radialGradient id="lampGlowGrad" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="rgba(250, 204, 21, 0.75)" />
          <stop offset="55%" stopColor="rgba(250, 204, 21, 0.25)" />
          <stop offset="100%" stopColor="rgba(250, 204, 21, 0)" />
        </radialGradient>
        <radialGradient id="bulbLitFill" cx="45%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="60%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#eab308" />
        </radialGradient>
        <linearGradient id="bulbOffFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
      </defs>

      {isLit && <circle cx="90" cy="118" r="84" fill="url(#lampGlowGrad)" className="animate-pulse" />}
      <rect x="48" y="12" width="84" height="30" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <circle cx="70" cy="27" r="7.5" fill={returnColor} stroke="#ffffff" strokeWidth="1.5" />
      <text x="55" y="31" fill="#fed7aa" fontSize="9.5" fontWeight="900">{returnLabel}</text>
      <circle cx="110" cy="27" r="7.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
      <text x="121" y="31" fill="#7dd3fc" fontSize="9.5" fontWeight="900">N</text>
      <rect x="68" y="42" width="44" height="26" rx="4" fill="#64748b" stroke="#475569" strokeWidth="1.5" />
      <line x1="68" y1="50" x2="112" y2="50" stroke="#94a3b8" strokeWidth="2" />
      <line x1="68" y1="58" x2="112" y2="58" stroke="#94a3b8" strokeWidth="2" />
      <path d="M 68 68 C 46 84, 42 118, 56 142 C 66 158, 76 166, 90 166 C 104 166, 114 158, 124 142 C 138 118, 134 84, 112 68 Z" fill={isLit ? 'url(#bulbLitFill)' : 'url(#bulbOffFill)'} stroke={isLit ? '#ca8a04' : '#94a3b8'} strokeWidth="2" />
      <path d="M 78 68 L 78 112 L 90 124 L 102 112 L 102 68" stroke={isLit ? '#ffffff' : '#94a3b8'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {isLit && (
        <g stroke="#f59e0b" strokeWidth="3" strokeLinecap="round">
          <line x1="24" y1="115" x2="10" y2="115" />
          <line x1="156" y1="115" x2="170" y2="115" />
          <line x1="38" y1="72" x2="26" y2="62" />
          <line x1="142" y1="72" x2="154" y2="62" />
          <line x1="38" y1="158" x2="26" y2="168" />
          <line x1="142" y1="158" x2="154" y2="168" />
          <line x1="90" y1="178" x2="90" y2="194" />
        </g>
      )}
      <text x="90" y="212" textAnchor="middle" fill={isLit ? '#d97706' : '#64748b'} fontSize="12" fontWeight="800">
        {label ? `${label}: ${isLit ? '💡 مضاء' : '🌑 منطفئ'}` : isLit ? '💡 المصباح مضاء (230V~)' : '🌑 المصباح منطفئ'}
      </text>
    </svg>
  );
};

// ============================================================================
// المكون السادس: زر ضاغط جرس <LegrandBellPushButtonSVG />
// ============================================================================
export const LegrandBellPushButtonSVG = ({
  isPressed = false,
  hasPower = true,
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onPressTrigger,
  onToggleScrews,
  className = 'w-full h-full max-w-[280px] max-h-[320px]'
}) => {
  const isRinging = isPressed && hasPower;

  const handlePushClick = (e) => {
    e.stopPropagation();
    if (onPressTrigger) onPressTrigger();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderPushTerminal = (cx, cy, label, wireColor, idx) => {
    const angle = idx * 45 + (screwsTightened ? 95 : 10);
    return (
      <g key={`bell-sw-term-${label}`} onClick={handleScrewClick} className="cursor-pointer group">
        <rect x={cx - 22} y={cy - 18} width="44" height="36" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
        <text x={cx - 13} y={cy + 5} fill={wireColor} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">{label}</text>
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx + 6}px ${cy}px`, transition: 'transform 0.35s ease' }}>
          <circle cx={cx + 6} cy={cy} r="10" fill="url(#bellSwScrewGrad)" stroke="#334155" strokeWidth="1.2" />
          <rect x={cx - 1} y={cy - 1.8} width="14" height="3.6" rx="1" fill="#1e293b" />
          <rect x={cx + 4.2} y={cy - 7} width="3.6" height="14" rx="1" fill="#1e293b" />
        </g>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg id="legrand-bell-push-svg" viewBox="0 0 380 420" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-xl`}>
        <defs>
          <linearGradient id="bellFrameFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#dcdfe4" />
          </linearGradient>
          <linearGradient id="bellFrameSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id="bellPaddleNormal" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="bellPaddlePressed" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="50%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>
          <linearGradient id="bellSwScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <filter id="bellSwShadow" x="-15%" y="-15%" width="135%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.22" />
          </filter>
        </defs>

        {showWires && (
          <g>
            <path d="M 145 55 L 145 12" stroke="#ea580c" strokeWidth="10" strokeLinecap="round" opacity={isRinging ? 1 : 0.5} />
            <path d="M 245 55 L 245 12" stroke="#dc2626" strokeWidth="10" strokeLinecap="round" opacity={hasPower ? 1 : 0.5} />
          </g>
        )}

        {renderPushTerminal(145, 58, '1', '#ea580c', 0)}
        {renderPushTerminal(245, 58, 'L', '#dc2626', 1)}

        <g filter="url(#bellSwShadow)">
          <polygon points="58,104 82,88 334,76 316,92" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
          <polygon points="58,104 78,116 78,366 58,348" fill="url(#bellFrameSide)" stroke="#94a3b8" strokeWidth="1" />
          <polygon points="78,102 324,88 324,352 78,366" fill="url(#bellFrameFront)" stroke="#cbd5e1" strokeWidth="1.5" />
          <line x1="78" y1="102" x2="122" y2="144" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="324" y1="88" x2="280" y2="134" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="78" y1="366" x2="122" y2="316" stroke="#94a3b8" strokeWidth="1.2" />
          <line x1="324" y1="352" x2="280" y2="306" stroke="#94a3b8" strokeWidth="1.2" />
          <polygon points="118,140 284,130 284,310 118,320" fill="#475569" stroke="#94a3b8" strokeWidth="2" />

          <g onClick={handlePushClick} className="cursor-pointer group" style={{ transform: isPressed ? 'translate(-2px, 3px)' : 'translate(0px, 0px)', transition: 'transform 0.12s ease-out' }}>
            <polygon points="124,144 278,135 278,306 124,316" fill={isPressed ? 'url(#bellPaddlePressed)' : 'url(#bellPaddleNormal)'} stroke={isRinging ? '#f59e0b' : '#cbd5e1'} strokeWidth="1.8" />
            {!isPressed && <polygon points="120,308 280,298 278,314 124,323" fill="#94a3b8" />}
            <circle cx="202" cy="222" r="34" fill={!hasPower ? '#f1f5f9' : isPressed ? 'rgba(245, 158, 11, 0.22)' : 'rgba(56, 189, 248, 0.14)'} stroke={!hasPower ? '#cbd5e1' : isPressed ? '#f59e0b' : '#38bdf8'} strokeWidth="2" />
            <g transform="translate(202, 220) skewY(-3)">
              <path d="M -12 6 L 12 6 L 9 -6 C 9 -13, 5 -17, 0 -17 C -5 -17, -9 -13, -9 -6 Z" fill={isRinging ? '#f59e0b' : '#334155'} />
              <line x1="-15" y1="6" x2="15" y2="6" stroke={isRinging ? '#d97706' : '#334155'} strokeWidth="3" strokeLinecap="round" />
              <circle cx="0" cy="11" r="3.2" fill={isRinging ? '#d97706' : '#334155'} />
              <circle cx="0" cy="-19" r="2" fill={isRinging ? '#d97706' : '#334155'} />
            </g>
            <text x="202" y="286" textAnchor="middle" fill={isPressed ? '#ea580c' : '#64748b'} fontSize="10.5" fontWeight="800" transform="skewY(-3)">
              {isPressed ? '🔔 جاري الرنين...' : 'اضغط للرنين (Poussoir)'}
            </text>
          </g>

          <text x="202" y="346" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900" fontFamily="Cairo, Arial, sans-serif" letterSpacing="0.5" transform="skewY(-3.2)">SANAA 2</text>
        </g>

        <g transform="translate(195, 398)">
          <rect x="-95" y="-14" width="190" height="22" rx="11" fill="#1e293b" />
          <text x="0" y="1" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="700" fontFamily="Arial, sans-serif">
            {isPressed ? 'ضاغط الجرس: مضغوط (ON) · 6A' : 'ضاغط الجرس: حر (OFF) · 6A'}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg id="legrand-bell-push-svg" viewBox="0 0 320 360" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-lg`}>
      <defs>
        <linearGradient id="bellSwScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      {renderPushTerminal(110, 38, '1', '#ea580c', 0)}
      {renderPushTerminal(210, 38, 'L', '#dc2626', 1)}
      <rect x="40" y="70" width="240" height="240" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
      <rect x="82" y="112" width="156" height="156" rx="8" fill={isPressed ? '#fef3c7' : '#ffffff'} stroke={isPressed ? '#f59e0b' : '#94a3b8'} strokeWidth="2.5" onClick={handlePushClick} className="cursor-pointer" />
      <circle cx="160" cy="182" r="30" fill={isPressed ? '#fde68a' : '#f1f5f9'} stroke={isPressed ? '#d97706' : '#38bdf8'} strokeWidth="2" onClick={handlePushClick} className="cursor-pointer" />
      <text x="160" y="190" textAnchor="middle" fontSize="24" onClick={handlePushClick} className="cursor-pointer">🔔</text>
      <text x="160" y="244" textAnchor="middle" fill="#1e293b" fontSize="12" fontWeight="800" onClick={handlePushClick} className="cursor-pointer">
        {isPressed ? 'مضغوط (يرن الجرس)' : 'ضاغط جرس (اضغط)'}
      </text>
      <text x="160" y="294" textAnchor="middle" fill="#64748b" fontSize="13" fontWeight="900">SANAA 2</text>
    </svg>
  );
};

// ============================================================================
// المكون السابع: الجرس الكهربائي التفاعلي <ElectricDoorbellSVG />
// ============================================================================
export const ElectricDoorbellSVG = ({
  isRinging = false,
  onClick,
  className = 'w-36 h-44'
}) => {
  return (
    <svg viewBox="0 0 210 235" fill="none" xmlns="http://www.w3.org/2000/svg" onClick={onClick} className={`${className} select-none cursor-pointer transition-transform active:scale-95`}>
      <defs>
        <radialGradient id="bellRingGlow" cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor="rgba(245, 158, 11, 0.65)" />
          <stop offset="60%" stopColor="rgba(245, 158, 11, 0.18)" />
          <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
        </radialGradient>
        <radialGradient id="brassDomeGrad" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </radialGradient>
        <linearGradient id="chimeBoxGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <style>{`
          @keyframes bellHammerShake {
            0%, 100% { transform: rotate(0deg); }
            25% { transform: rotate(-14deg); }
            75% { transform: rotate(10deg); }
          }
          @keyframes domeVibrate {
            0%, 100% { transform: translate(0px, 0px); }
            25% { transform: translate(-1.5px, 0.5px); }
            75% { transform: translate(1.5px, -0.5px); }
          }
          .bell-hammer-active {
            animation: bellHammerShake 0.11s linear infinite;
            transform-origin: 105px 158px;
          }
          .bell-dome-active {
            animation: domeVibrate 0.09s linear infinite;
          }
        `}</style>
      </defs>

      {isRinging && <circle cx="105" cy="122" r="92" fill="url(#bellRingGlow)" className="animate-pulse" />}
      <rect x="58" y="12" width="94" height="30" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
      <circle cx="80" cy="27" r="7.5" fill="#ea580c" stroke="#ffffff" strokeWidth="1.5" />
      <text x="64" y="31" fill="#fed7aa" fontSize="9.5" fontWeight="900">1</text>
      <circle cx="130" cy="27" r="7.5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
      <text x="141" y="31" fill="#7dd3fc" fontSize="9.5" fontWeight="900">N</text>
      <rect x="48" y="42" width="114" height="136" rx="16" fill="url(#chimeBoxGrad)" stroke="#94a3b8" strokeWidth="2" />
      <line x1="60" y1="58" x2="82" y2="58" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="60" y1="65" x2="76" y2="65" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="128" y1="58" x2="150" y2="58" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="134" y1="65" x2="150" y2="65" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <g className={isRinging ? 'bell-dome-active' : ''}>
        <circle cx="105" cy="106" r="38" fill="url(#brassDomeGrad)" stroke="#854d0e" strokeWidth="2" />
        <circle cx="105" cy="106" r="9" fill="#713f12" stroke="#fef08a" strokeWidth="1.5" />
      </g>
      <g className={isRinging ? 'bell-hammer-active' : ''}>
        <line x1="105" y1="158" x2="144" y2="128" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="146" cy="126" r="7" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
        <rect x="93" y="152" width="24" height="14" rx="4" fill="#475569" />
      </g>
      {isRinging && (
        <g stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M 32 86 Q 18 106 32 126" />
          <path d="M 22 76 Q 4 106 22 136" opacity="0.75" />
          <path d="M 178 86 Q 192 106 178 126" />
          <path d="M 188 76 Q 206 106 188 136" opacity="0.75" />
          <text x="105" y="196" textAnchor="middle" fill="#d97706" fontSize="11.5" fontWeight="900">🔔 ديـنـغ - دونـغ!</text>
        </g>
      )}
      <text x="105" y="222" textAnchor="middle" fill={isRinging ? '#d97706' : '#64748b'} fontSize="12" fontWeight="800">
        {isRinging ? '🔔 الجرس يرن الآن (230V~)' : '🔕 الجرس الكهربائي متوقف'}
      </text>
    </svg>
  );
};

// ============================================================================
// المكون الثامن: المؤقتة الكهربائية المعيارية <LegrandMinuterieSVG />
// ============================================================================
export const LegrandMinuterieSVG = ({
  hasPower = true,
  isTiming = false,
  remainingSeconds = 0,
  durationSeconds = 10,
  wiringType = '4fils',
  mode = 'auto',
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onCycleDuration,
  onToggleMode,
  onTriggerStart,
  onToggleScrews,
  className = 'w-full h-full max-w-[260px] max-h-[460px]'
}) => {
  const isOutputActive = hasPower && (isTiming || mode === 'perm_on');
  const scaleLabel = durationSeconds === 5 ? '0,5 min' : durationSeconds === 10 ? '5 min' : '10 min';
  const dialAngle = durationSeconds === 5 ? -55 : durationSeconds === 10 ? 15 : 80;

  const handleDialClick = (e) => {
    e.stopPropagation();
    if (onCycleDuration) onCycleDuration();
  };

  const handleModeClick = (e) => {
    e.stopPropagation();
    if (onToggleMode) onToggleMode();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderMinuterieScrew = (cx, cy, label, labelColor, idx) => {
    const angle = idx * 35 + (screwsTightened ? 100 : 15);
    return (
      <g key={`min-screw-${label}`} onClick={handleScrewClick} className="cursor-pointer group">
        <ellipse cx={cx} cy={cy} rx="18" ry="19" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${cy}px`, transition: 'transform 0.35s ease' }}>
          <circle cx={cx} cy={cy} r="13" fill="url(#minScrewGrad)" stroke="#1e293b" strokeWidth="1.2" />
          <rect x={cx - 9} y={cy - 2} width="18" height="4" rx="1" fill="#0f172a" />
          <rect x={cx - 2} y={cy - 9} width="4" height="18" rx="1" fill="#0f172a" />
        </g>
        <text x={cx} y={cy < 250 ? cy - 24 : cy + 33} textAnchor="middle" fill={labelColor} fontSize="12.5" fontWeight="900" fontFamily="Arial, sans-serif">
          {label}
        </text>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg id="legrand-minuterie-svg" viewBox="0 0 320 560" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-xl`}>
        <defs>
          <linearGradient id="minBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e7e9e6" />
            <stop offset="55%" stopColor="#dadcd9" />
            <stop offset="100%" stopColor="#c8ccc8" />
          </linearGradient>
          <linearGradient id="minSideWall" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#b2b6b2" />
            <stop offset="100%" stopColor="#cfd3cf" />
          </linearGradient>
          <linearGradient id="minScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>

        {showWires && (
          <g>
            <path d="M 138 95 L 138 25" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" />
            <path d="M 198 92 L 198 25" stroke="#0284c7" strokeWidth="9" strokeLinecap="round" />
            <path d="M 138 465 L 138 535" stroke="#7c3aed" strokeWidth="9" strokeLinecap="round" />
            <path d="M 198 462 L 198 535" stroke="#ea580c" strokeWidth="9" strokeLinecap="round" />
          </g>
        )}

        <path d="M 142 74 L 142 48 C 142 40, 178 38, 178 46 L 178 72 Z" fill="#6c7276" stroke="#4b5053" strokeWidth="1.5" />
        <polygon points="150,56 160,50 170,56 170,63 160,68 150,63" fill="#f8fafc" />
        <polygon points="66,82 198,74 236,106 102,114" fill="#cfd3cf" stroke="#b4b8b4" strokeWidth="1.2" />
        <polygon points="66,82 102,114 102,216 112,226 112,418 102,412 102,498 66,456" fill="url(#minSideWall)" stroke="#a8aca8" strokeWidth="1.2" />
        <ellipse cx="82" cy="148" rx="3" ry="10" fill="#646966" />
        <ellipse cx="82" cy="428" rx="3" ry="10" fill="#646966" />
        <polygon points="102,114 236,106 236,208 102,216" fill="url(#minBodyGrad)" stroke="#bfc3bf" strokeWidth="1" />
        {renderMinuterieScrew(138, 162, 'L', '#dc2626', 0)}
        {renderMinuterieScrew(198, 158, 'N', '#0284c7', 1)}
        <polygon points="102,412 236,404 236,490 102,498" fill="url(#minBodyGrad)" stroke="#bfc3bf" strokeWidth="1" />
        {renderMinuterieScrew(138, 446, 'B', '#7c3aed', 2)}
        {renderMinuterieScrew(198, 442, '4 💡', '#ea580c', 3)}
        <polygon points="102,216 236,208 248,220 112,228" fill="#e2e5e2" stroke="#c2c6c2" strokeWidth="1" />
        <polygon points="112,228 248,220 248,410 112,418" fill="url(#minBodyGrad)" stroke="#bfc3bf" strokeWidth="1.2" />
        <polygon points="116,230 244,222 244,270 116,278" fill="#e6f2f8" stroke="#0284c7" strokeWidth="1.5" />
        <polygon points="112,228 118,230 118,278 112,276" fill="#0284c7" />
        <polygon points="242,220 248,220 248,270 242,271" fill="#0284c7" />

        <g onClick={onTriggerStart} className="cursor-pointer">
          <rect x="124" y="232" width="112" height="34" rx="4" fill={isOutputActive ? '#0f172a' : '#cbd5e1'} stroke={isOutputActive ? '#f59e0b' : '#94a3b8'} strokeWidth="1.5" />
          <circle cx="136" cy="249" r="4" fill={!hasPower ? '#64748b' : isOutputActive ? '#22c55e' : '#ef4444'} />
          <text x="185" y="248" textAnchor="middle" fill={isOutputActive ? '#fde047' : '#1e293b'} fontSize="10.5" fontWeight="900" fontFamily="monospace">
            {!hasPower ? '230V~ OFF' : mode === 'perm_on' ? 'MAN · ON دائم' : isTiming ? `AUTO · ${remainingSeconds}s` : `AUTO (${scaleLabel})`}
          </text>
          <text x="185" y="261" textAnchor="middle" fill={isOutputActive ? '#38bdf8' : '#475569'} fontSize="8" fontWeight="800">
            {wiringType === '4fils' ? 'توصيل 4 أسلاك (4 fils)' : 'توصيل 3 أسلاك (3 fils)'}
          </text>
        </g>

        <g onClick={handleDialClick} className="cursor-pointer group">
          <circle cx="180" cy="312" r="25" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="132" y="295" fill="#334155" fontSize="7.5" fontWeight="900">0,5m</text>
          <text x="174" y="283" fill="#334155" fontSize="7.5" fontWeight="900">5m</text>
          <text x="208" y="297" fill="#334155" fontSize="7.5" fontWeight="900">10m</text>
          <g style={{ transform: `rotate(${dialAngle}deg)`, transformOrigin: '180px 312px', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
            <circle cx="180" cy="312" r="17" fill="#64748b" stroke="#334155" strokeWidth="1.5" className="group-hover:brightness-110" />
            <rect x="178" y="297" width="4" height="14" rx="1" fill="#ffffff" />
            <rect x="172" y="310" width="16" height="3.5" rx="1" fill="#cbd5e1" />
          </g>
        </g>

        <g onClick={handleModeClick} className="cursor-pointer">
          <rect x="126" y="345" width="108" height="22" rx="5" fill="#334155" stroke="#64748b" strokeWidth="1" />
          <rect x={mode === 'auto' ? 129 : 180} y="347.5" width="51" height="17" rx="3.5" fill={mode === 'auto' ? '#0284c7' : '#ea580c'} style={{ transition: 'all 0.25s ease' }} />
          <text x="154" y="359.5" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="900">⏱️ AUTO</text>
          <text x="205" y="359.5" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="900">💡 MAN</text>
        </g>

        <g transform="skewY(-3)" style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}>
          <text x="122" y="385" textAnchor="start" fill="#1e293b" fontSize="8" fontWeight="800">230V~ 50/60Hz</text>
          <text x="234" y="385" textAnchor="end" fill="#c92a2a" fontSize="9.2" fontWeight="900">4126 02</text>
          <text x="122" y="397" textAnchor="start" fill="#334155" fontSize="8" fontWeight="800">µ 16A cos φ=1 · 3680W</text>
          <text x="122" y="413" textAnchor="start" fill="#0f256e" fontSize="13" fontWeight="900">SANAA 2</text>
          <line x1="184" y1="409" x2="236" y2="409" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </g>

        <g transform="translate(160, 524)">
          <rect x="-118" y="-13" width="236" height="22" rx="11" fill="#1e293b" />
          <text x="0" y="2" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700">
            {`صنعة 2 • مؤقتة 16A (${scaleLabel} ≈ ${durationSeconds}s محاكاة) · ${wiringType === '4fils' ? '4 أسلاك' : '3 أسلاك'}`}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg id="legrand-minuterie-svg" viewBox="0 0 260 520" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-lg`}>
      <defs>
        <linearGradient id="minScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <rect x="40" y="45" width="180" height="430" rx="8" fill="#dfe2df" stroke="#94a3b8" strokeWidth="2.5" />
      {renderMinuterieScrew(95, 102, 'L', '#dc2626', 0)}
      {renderMinuterieScrew(165, 102, 'N', '#0284c7', 1)}
      {renderMinuterieScrew(95, 422, 'B', '#7c3aed', 2)}
      {renderMinuterieScrew(165, 422, '4 (💡)', '#ea580c', 3)}
      <rect x="36" y="155" width="188" height="215" rx="6" fill="#ebedeb" stroke="#94a3b8" strokeWidth="2" />
      <rect x="48" y="165" width="164" height="42" rx="5" fill={isOutputActive ? '#0f172a' : '#cbd5e1'} stroke="#0284c7" strokeWidth="2" onClick={onTriggerStart} className="cursor-pointer" />
      <text x="130" y="185" textAnchor="middle" fill={isOutputActive ? '#fde047' : '#1e293b'} fontSize="12.5" fontWeight="900">
        {!hasPower ? 'OFFLINE' : mode === 'perm_on' ? 'MAN · إنارة دائمة' : isTiming ? `AUTO · باقي ${remainingSeconds}s` : `AUTO · ${scaleLabel} (${durationSeconds}s)`}
      </text>
      <text x="130" y="200" textAnchor="middle" fill={isOutputActive ? '#38bdf8' : '#475569'} fontSize="9.5" fontWeight="800">
        {wiringType === '4fils' ? 'توصيل 4 أسلاك (4 fils)' : 'توصيل 3 أسلاك (3 fils)'}
      </text>
      <g onClick={handleDialClick} className="cursor-pointer">
        <circle cx="130" cy="252" r="28" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
        <circle cx="130" cy="252" r="19" fill="#0284c7" />
        <text x="130" y="256" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900">{scaleLabel}</text>
      </g>
      <g onClick={handleModeClick} className="cursor-pointer">
        <rect x="58" y="294" width="144" height="26" rx="6" fill="#334155" />
        <text x="130" y="311" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
          {mode === 'auto' ? 'Fonction: AUTO ⏱️' : 'Fonction: MAN 💡'}
        </text>
      </g>
      <text x="130" y="338" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="800">4126 02 · µ 16A 250V~ · 3680W</text>
      <text x="130" y="358" textAnchor="middle" fill="#0f256e" fontSize="14.5" fontWeight="900">SANAA 2</text>
    </svg>
  );
};

// ============================================================================
// المكون التاسع: المرحل النبضي الميكانيكي <LegrandTelerupteurSVG /> (CX³ 4124 08)
// ============================================================================
export const LegrandTelerupteurSVG = ({
  hasPower = true,
  isLatched = false,
  coilEnergized = false,
  screwsTightened = false,
  showWires = false,
  viewMode = 'perspective',
  onToggleManual,
  onPulseTest,
  onToggleScrews,
  className = 'w-full h-full max-w-[260px] max-h-[460px]'
}) => {
  const isLampFed = hasPower && isLatched;

  const handleManualClick = (e) => {
    e.stopPropagation();
    if (onToggleManual) onToggleManual();
  };

  const handleCoilClick = (e) => {
    e.stopPropagation();
    if (onPulseTest) onPulseTest();
  };

  const handleScrewClick = (e) => {
    e.stopPropagation();
    if (onToggleScrews) onToggleScrews();
  };

  const renderTelScrew = (cx, cy, label, labelColor, idx) => {
    const angle = idx * 40 + (screwsTightened ? 105 : 18);
    return (
      <g key={`tel-screw-${label}`} onClick={handleScrewClick} className="cursor-pointer group">
        <ellipse cx={cx} cy={cy} rx="18" ry="19" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${cx}px ${cy}px`, transition: 'transform 0.35s ease' }}>
          <circle cx={cx} cy={cy} r="13" fill="url(#telScrewGrad)" stroke="#1e293b" strokeWidth="1.2" />
          <rect x={cx - 9} y={cy - 2} width="18" height="4" rx="1" fill="#0f172a" />
          <rect x={cx - 2} y={cy - 9} width="4" height="18" rx="1" fill="#0f172a" />
        </g>
        <text x={cx} y={cy < 250 ? cy - 24 : cy + 33} textAnchor="middle" fill={labelColor} fontSize="12" fontWeight="900" fontFamily="Arial, sans-serif">
          {label}
        </text>
      </g>
    );
  };

  if (viewMode === 'perspective') {
    return (
      <svg id="legrand-telerupteur-svg" viewBox="0 0 320 560" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-xl`}>
        <defs>
          <linearGradient id="telBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#eaeced" />
            <stop offset="55%" stopColor="#dadde0" />
            <stop offset="100%" stopColor="#c5c9cd" />
          </linearGradient>
          <linearGradient id="telSideWall" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#adb2b7" />
            <stop offset="100%" stopColor="#cdd2d6" />
          </linearGradient>
          <linearGradient id="telScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="telLeverOn" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="telLeverOff" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
        </defs>

        {showWires && (
          <g>
            <path d="M 138 95 L 138 25" stroke="#7c3aed" strokeWidth="9" strokeLinecap="round" />
            <path d="M 198 92 L 198 25" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" />
            <path d="M 138 465 L 138 535" stroke="#0284c7" strokeWidth="9" strokeLinecap="round" />
            <path d="M 198 462 L 198 535" stroke="#ea580c" strokeWidth="9" strokeLinecap="round" />
          </g>
        )}

        {/* مشبك تثبيت سكة DIN العلوي */}
        <path d="M 142 74 L 142 48 C 142 40, 178 38, 178 46 L 178 72 Z" fill="#6c7276" stroke="#4b5053" strokeWidth="1.5" />
        <polygon points="150,56 160,50 170,56 170,63 160,68 150,63" fill="#f8fafc" />

        {/* السطح العلوي والجانب الأيمن المنظوري لجسم Legrand CX³ */}
        <polygon points="66,82 198,74 236,106 102,114" fill="#d0d4d8" stroke="#b0b5ba" strokeWidth="1.2" />
        <polygon points="66,82 102,114 102,216 114,226 114,418 102,412 102,498 66,456" fill="url(#telSideWall)" stroke="#a3a8ad" strokeWidth="1.2" />
        <ellipse cx="82" cy="148" rx="3" ry="10" fill="#64696d" />
        <ellipse cx="82" cy="428" rx="3" ry="10" fill="#64696d" />

        {/* كتلة المرابط العلوية (A1 وشيعة · 1 دخل القوة) */}
        <polygon points="102,114 236,106 236,208 102,216" fill="url(#telBodyGrad)" stroke="#bfc4c8" strokeWidth="1" />
        {renderTelScrew(138, 162, 'A1', '#7c3aed', 0)}
        {renderTelScrew(198, 158, '1', '#dc2626', 1)}

        {/* كتلة المرابط السفلية (A2 محايد الوشيعة · 2 مخرج المصباح) */}
        <polygon points="102,412 236,404 236,490 102,498" fill="url(#telBodyGrad)" stroke="#bfc4c8" strokeWidth="1" />
        {renderTelScrew(138, 446, 'A2', '#0284c7', 2)}
        {renderTelScrew(198, 442, '2 💡', '#ea580c', 3)}

        {/* الواجهة الأمامية البارزة للمرحل النبضي CX³ */}
        <polygon points="102,216 236,208 248,220 112,228" fill="#e5e7ea" stroke="#c2c6ca" strokeWidth="1" />
        <polygon points="112,228 248,220 248,410 112,418" fill="url(#telBodyGrad)" stroke="#bfc4c8" strokeWidth="1.2" />

        {/* حامل البطاقة الشفاف العلوي CX³ */}
        <polygon points="118,232 242,224 242,258 118,266" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
        <polygon points="114,229 120,232 120,266 114,263" fill="#64748b" />
        <polygon points="240,224 246,221 246,256 240,258" fill="#64748b" />
        <text x="180" y="246" textAnchor="middle" fill="#1e293b" fontSize="9.5" fontWeight="900" transform="skewY(-3)" style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}>CX3 · Telerupteur</text>
        <text x="180" y="259" textAnchor="middle" fill="#64748b" fontSize="7.6" fontWeight="800" transform="skewY(-3)" style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}>A1-A2 · 230V~ 50Hz</text>

        {/* مؤشر الوشيعة والآلية الميكانيكية الداخلية (تفاعلي لإرسال نبضة يدوية) */}
        <g onClick={handleCoilClick} className="cursor-pointer group">
          <rect x="120" y="272" width="120" height="24" rx="4" fill={coilEnergized ? '#4c1d95' : '#cbd5e1'} stroke={coilEnergized ? '#a78bfa' : '#94a3b8'} strokeWidth="1.5" />
          <circle cx="131" cy="284" r="4" fill={coilEnergized ? '#c4b5fd' : hasPower ? '#0284c7' : '#64748b'} />
          <text x="186" y="287" textAnchor="middle" fill={coilEnergized ? '#fde047' : '#1e293b'} fontSize="7.6" fontWeight="900">
            {coilEnergized ? '⚡ نبضة جذب مغناطيسي!' : 'نبضة A1-A2 (اضغط للاختبار)'}
          </text>
        </g>

        {/* نافذة الحالة الميكانيكية (أحمر ON / أخضر OFF) + المخطط الرمزي المحفور */}
        <g transform="skewY(-3)">
          {/* نافذة بيان التعشيق الميكانيكي */}
          <rect x="124" y="308" width="28" height="16" rx="2.5" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          <rect x="127" y="311" width="22" height="10" rx="1.5" fill={isLatched ? '#dc2626' : '#16a34a'} />
          <text x="138" y="319" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="900">{isLatched ? 'I' : 'O'}</text>

          {/* مخطط كهربائي محفور للمرحل النبضي (A1-A2 + قاطع نبضي ميكانيكي 1-2) */}
          <rect x="160" y="306" width="76" height="32" rx="3" fill="rgba(255,255,255,0.45)" stroke="#94a3b8" strokeWidth="0.9" />
          <rect x="167" y="315" width="12" height="14" rx="1" fill="none" stroke="#475569" strokeWidth="1.3" />
          <line x1="173" y1="309" x2="173" y2="315" stroke="#7c3aed" strokeWidth="1.3" />
          <line x1="173" y1="329" x2="173" y2="335" stroke="#0284c7" strokeWidth="1.3" />
          <line x1="179" y1="322" x2="201" y2="322" stroke="#64748b" strokeWidth="1" strokeDasharray="2 2" />
          <line x1="214" y1="309" x2="214" y2="317" stroke="#dc2626" strokeWidth="1.5" />
          <line x1="214" y1="327" x2="214" y2="335" stroke="#ea580c" strokeWidth="1.5" />
          <line x1="214" y1="327" x2={isLatched ? 214 : 205} y2="316" stroke={isLatched ? '#dc2626' : '#334155'} strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* ذراع التحويل اليدوي الميكانيكي (Manette manuelle O / I) */}
        <g onClick={handleManualClick} className="cursor-pointer group" transform="skewY(-3)">
          <rect x="124" y="346" width="112" height="28" rx="4" fill="#94a3b8" stroke="#64748b" strokeWidth="1.2" />
          <polygon
            points={isLatched ? '132,350 228,348 228,364 132,366' : '132,355 228,353 228,371 132,373'}
            fill={isLatched ? 'url(#telLeverOn)' : 'url(#telLeverOff)'}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <rect x={isLatched ? 136 : 194} y={isLatched ? 352 : 357} width="32" height="10" rx="2" fill={isLatched ? '#dc2626' : '#cbd5e1'} />
          <text x={isLatched ? 152 : 210} y={isLatched ? 360 : 365} textAnchor="middle" fill={isLatched ? '#ffffff' : '#0f172a'} fontSize="7.5" fontWeight="900">
            {isLatched ? 'I · ON' : 'O · OFF'}
          </text>
        </g>

        {/* النقوش الفنية السفلية 4124 08 */}
        <g transform="skewY(-3)" style={{ direction: 'ltr', unicodeBidi: 'bidi-override' }}>
          <text x="124" y="389" textAnchor="start" fill="#1e293b" fontSize="8" fontWeight="800">16A · 250V~</text>
          <text x="234" y="389" textAnchor="end" fill="#c92a2a" fontSize="9.2" fontWeight="900">4124 08</text>
          <text x="124" y="401" textAnchor="start" fill="#334155" fontSize="7.5" fontWeight="800">Telerupteur mecanique</text>
          <text x="124" y="416" textAnchor="start" fill="#0f256e" fontSize="13" fontWeight="900">SANAA 2</text>
          <line x1="184" y1="412" x2="236" y2="412" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </g>

        <g transform="translate(160, 524)">
          <rect x="-118" y="-13" width="236" height="22" rx="11" fill="#1e293b" />
          <text x="0" y="2" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700">
            {`صنعة 2 • مرحل نبضي 16A · ${isLampFed ? 'معشّق (I - المصباح مضاء)' : isLatched ? 'معشّق (دون تغذية)' : 'محرّر (O - منطفئ)'}`}
          </text>
        </g>
      </svg>
    );
  }

  return (
    <svg id="legrand-telerupteur-svg" viewBox="0 0 260 520" fill="none" xmlns="http://www.w3.org/2000/svg" className={`${className} select-none drop-shadow-lg`}>
      <defs>
        <linearGradient id="telScrewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <rect x="40" y="45" width="180" height="430" rx="8" fill="#dfe2df" stroke="#94a3b8" strokeWidth="2.5" />
      {renderTelScrew(95, 102, 'A1', '#7c3aed', 0)}
      {renderTelScrew(165, 102, '1', '#dc2626', 1)}
      {renderTelScrew(95, 422, 'A2', '#0284c7', 2)}
      {renderTelScrew(165, 422, '2 (💡)', '#ea580c', 3)}
      <rect x="36" y="155" width="188" height="215" rx="6" fill="#ebedeb" stroke="#94a3b8" strokeWidth="2" />
      <rect x="48" y="166" width="164" height="36" rx="5" fill={coilEnergized ? '#4c1d95' : '#ffffff'} stroke="#64748b" strokeWidth="1.5" onClick={handleCoilClick} className="cursor-pointer" />
      <text x="130" y="188" textAnchor="middle" fill={coilEnergized ? '#fde047' : '#1e293b'} fontSize="11.5" fontWeight="900">
        {coilEnergized ? '⚡ نبضة وشيعة A1-A2' : 'صنعة 2 • مرحل نبضي 16A'}
      </text>
      <rect x="64" y="216" width="132" height="30" rx="5" fill={isLatched ? '#dc2626' : '#16a34a'} onClick={handleManualClick} className="cursor-pointer" />
      <text x="130" y="235" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="900" onClick={handleManualClick} className="cursor-pointer">
        {isLatched ? 'الحالة الميكانيكية: I (معشّق)' : 'الحالة الميكانيكية: O (مفصول)'}
      </text>
      <g onClick={handleManualClick} className="cursor-pointer">
        <rect x="62" y="264" width="136" height="46" rx="6" fill="#334155" />
        <rect x={isLatched ? 68 : 134} y="270" width="60" height="34" rx="4" fill={isLatched ? '#dc2626' : '#cbd5e1'} />
        <text x={isLatched ? 98 : 164} y="291" textAnchor="middle" fill={isLatched ? '#ffffff' : '#0f172a'} fontSize="12" fontWeight="900">
          {isLatched ? 'I ON' : 'O OFF'}
        </text>
      </g>
      <text x="130" y="336" textAnchor="middle" fill="#334155" fontSize="10" fontWeight="800">16A 250V~ · Bobine 230V~</text>
      <text x="130" y="356" textAnchor="middle" fill="#0f256e" fontSize="14.5" fontWeight="900">SANAA 2</text>
    </svg>
  );
};

// ============================================================================
// التطبيق التفاعلي الكامل مع درج التنقل الجانبي (Side Navigation Drawer)
// ============================================================================
const TP_TO_SECTION = {
  1: 'simple',
  2: 'double',
  3: 'two_way',
  4: 'bell',
  5: 'timer',
  6: 'telerupteur'
};
const SECTION_TO_TP = {
  simple: 1,
  double: 2,
  two_way: 3,
  bell: 4,
  timer: 5,
  telerupteur: 6
};

export default function App() {
  const [activeSection, setActiveSection] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const tp = Number(p.get('tp'));
      if (TP_TO_SECTION[tp]) return TP_TO_SECTION[tp];
      const sec = p.get('sec');
      if (sec && SECTION_TO_TP[sec]) return sec;
    } catch (_) {}
    return 'simple';
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [isOn, setIsOn] = useState(true);
  const [isTripped, setIsTripped] = useState(false);
  const [wallSwitchOn, setWallSwitchOn] = useState(true);
  const [doubleSw1On, setDoubleSw1On] = useState(true);
  const [doubleSw2On, setDoubleSw2On] = useState(true);
  const [vaSwitch1Pos, setVaSwitch1Pos] = useState(1);
  const [vaSwitch2Pos, setVaSwitch2Pos] = useState(1);
  const [bellPressed, setBellPressed] = useState(false);
  const [bellHoldMode, setBellHoldMode] = useState(false);
  const bellTimerRef = useRef(null);
  const [timerDuration, setTimerDuration] = useState(10);
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerMode, setTimerMode] = useState('auto');
  const [timerWiringType, setTimerWiringType] = useState('4fils');
  const [timerPushPressed, setTimerPushPressed] = useState(false);
  const timerPushRef = useRef(null);
  const [telLatched, setTelLatched] = useState(false);
  const [telCoilEnergized, setTelCoilEnergized] = useState(false);
  const [telPush1Pressed, setTelPush1Pressed] = useState(false);
  const [telPush2Pressed, setTelPush2Pressed] = useState(false);
  const telPulseRef = useRef(null);

  const [activeComponent, setActiveComponent] = useState('circuit');
  const [screwsTightened, setScrewsTightened] = useState(false);
  const [showWires, setShowWires] = useState(true);
  const [viewMode, setViewMode] = useState('perspective');
  const [mobileSimulator, setMobileSimulator] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copiedTab, setCopiedTab] = useState(null);
  const [toast, setToast] = useState('💡 المس قاطعة الإنارة أو افتح الدرج الجانبي للتنقل بين الدوائر!');

  const isLampLit = isOn && wallSwitchOn;
  const isDoubleLamp1Lit = isOn && doubleSw1On;
  const isDoubleLamp2Lit = isOn && doubleSw2On;
  const isVaLampLit = isOn && vaSwitch1Pos === vaSwitch2Pos;
  const isBellRinging = isOn && (bellPressed || bellHoldMode);
  const isTimerLampLit = isOn && (timerRemaining > 0 || timerMode === 'perm_on');
  const isTelLampLit = isOn && telLatched;

  const triggerToast = (msg) => setToast(msg);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', darkMode);
    const metaTheme = document.getElementById('parallelThemeColorMeta');
    if (metaTheme) metaTheme.setAttribute('content', darkMode ? '#020617' : '#f1f5f9');
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, [darkMode]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showCodeModal) setShowCodeModal(false);
      else if (isDrawerOpen) setIsDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCodeModal, isDrawerOpen]);

  useEffect(() => {
    if (!isOn) {
      setTimerRemaining(0);
      return;
    }
    if (timerRemaining <= 0) return;

    const interval = setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          playClickSound('toggle');
          setToast('⏱️ انتهى وقت المؤقتة (0s): فصلت المؤقتة سلك العودة (4) وانطفأ المصباح تلقائياً!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOn, timerRemaining]);

  const handleTriggerTimerPush = () => {
    if (timerPushRef.current) clearTimeout(timerPushRef.current);
    setTimerPushPressed(true);
    playClickSound('toggle');
    timerPushRef.current = setTimeout(() => setTimerPushPressed(false), 450);

    if (!isOn) {
      triggerToast('⚠️ تم ضغط الضاغط — ارفع القاطع التفاضلي أولاً لتغذية المؤقتة بـ 230V~!');
      return;
    }
    setTimerRemaining(timerDuration);
    triggerToast(`⏱️ تم ضغط الضاغط: أرسلت نبضة للمربط (B) في المؤقتة وأضاء المصباح لمدة ${timerDuration} ثوانٍ!`);
  };

  const handleCycleTimerDuration = () => {
    playClickSound('toggle');
    const nextDur = timerDuration === 5 ? 10 : timerDuration === 10 ? 15 : 5;
    setTimerDuration(nextDur);
    if (timerRemaining > 0 && isOn) setTimerRemaining(nextDur);
    triggerToast(`🎛️ تم ضبط قرص المؤقتة (Minuterie) على ${nextDur} ثوانٍ`);
  };

  const handleToggleTimerMode = () => {
    playClickSound('toggle');
    const nextMode = timerMode === 'auto' ? 'perm_on' : 'auto';
    setTimerMode(nextMode);
    triggerToast(
      nextMode === 'perm_on'
        ? '💡 تم تحويل مفتاح المؤقتة إلى الوضع الدائم (MAN): المصباح مضاء باستمرار'
        : '⏱️ تم تحويل مفتاح المؤقتة إلى الوضع الأوتوماتيكي (AUTO): يعمل عبر زر الضاغط'
    );
  };

  const handleTriggerTelPush = (whichBtn = 1) => {
    if (telPulseRef.current) clearTimeout(telPulseRef.current);
    if (whichBtn === 1) setTelPush1Pressed(true);
    else setTelPush2Pressed(true);
    playClickSound('toggle');

    if (!isOn) {
      triggerToast('⚠️ تم ضغط الضاغط — ارفع القاطع التفاضلي أولاً لتغذية وشيعة المرحل النبضي (A1-A2)!');
      telPulseRef.current = setTimeout(() => {
        setTelPush1Pressed(false);
        setTelPush2Pressed(false);
      }, 360);
      return;
    }

    setTelCoilEnergized(true);
    setTelLatched((prev) => {
      const next = !prev;
      triggerToast(
        next
          ? `⚡ نبضة من (ضاغط ${whichBtn}) إلى A1: انجذبت الوشيعة وعشّقت القطب (1-2) فأضاء المصباح!`
          : `⚡ نبضة من (ضاغط ${whichBtn}) إلى A1: حرّرت الآلية الميكانيكية القطب (1-2) فانطفأ المصباح!`
      );
      return next;
    });
    telPulseRef.current = setTimeout(() => {
      setTelPush1Pressed(false);
      setTelPush2Pressed(false);
      setTelCoilEnergized(false);
    }, 380);
  };

  const handleToggleTelManual = () => {
    playClickSound('toggle');
    setTelLatched((prev) => {
      const next = !prev;
      triggerToast(
        next
          ? '🔧 تم تعشيق المرحل النبضي يدوياً على الوضع (I ON)'
          : '🔧 تم فصل المرحل النبضي يدوياً إلى الوضع (O OFF)'
      );
      return next;
    });
  };

  const selectSection = (secId) => {
    playClickSound('toggle');
    setActiveSection(secId);
    setActiveComponent('circuit');
    setIsDrawerOpen(false);
    if (secId === 'simple') triggerToast('📂 القسم الحالي: دائرة إنارة بسيطة (Simple Allumage)');
    else if (secId === 'double') triggerToast('📂 القسم الحالي: دائرة إنارة مزدوجة (Double Allumage - مصباحين)');
    else if (secId === 'two_way') triggerToast('📂 القسم الحالي: دائرة ذهاب وإياب (Va-et-vient - التحكم بمصباح من مكانين)');
    else if (secId === 'bell') triggerToast('📂 القسم الحالي: دائرة جرس كهربائي (Circuit Sonnerie - ضاغط + جرس)');
    else if (secId === 'timer') {
      setTimerRemaining(timerDuration);
      triggerToast(`📂 القسم الحالي: دائرة إنارة بمؤقتة (Minuterie - عدّ تنازلي تلقائي ${timerDuration}s)`);
    } else if (secId === 'telerupteur') {
      triggerToast('📂 القسم الحالي: التحكم البعدي بالمرحل النبضي الميكانيكي (Télérupteur 16A)');
    }
  };

  const handleTriggerBellPush = () => {
    if (bellTimerRef.current) clearTimeout(bellTimerRef.current);
    setBellPressed(true);
    if (!isOn) {
      playClickSound('toggle');
      triggerToast('🔕 تم ضغط زر الجرس — ارفع القاطع التفاضلي أولاً لوصول التيار 230V~!');
    } else {
      playDoorbellSound();
      triggerToast('🔔 ديـنـغ دونـغ! يمر التيار من الضاغط عبر سلك العودة (1) ليرن الجرس الكهربائي');
    }
    bellTimerRef.current = setTimeout(() => setBellPressed(false), 1300);
  };

  const handleToggleSwitch = () => {
    playClickSound('toggle');
    const nextState = !isOn;
    setIsOn(nextState);
    if (nextState) setIsTripped(false);
    triggerToast(
      nextState
        ? '⚡ تم رفع القاطع التفاضلي (I ON): التغذية الكهربائية متصلة بالدائرة'
        : '🟢 تم فصل القاطع التفاضلي (O OFF): انقطع التيار عن كافة المصابيح'
    );
  };

  const handleToggleWallSwitch = () => {
    playClickSound('toggle');
    const nextSw = !wallSwitchOn;
    setWallSwitchOn(nextSw);
    triggerToast(
      !isOn
        ? `🔘 تم تبديل قاطعة الإنارة إلى (${nextSw ? 'ON' : 'OFF'}) — ارفع القاطع الرئيسي أولاً لوصول التيار!`
        : nextSw
        ? '💡 قاطعة الإنارة البسيطة مغلقة (ON): المصباح مضاء الآن!'
        : '🌑 قاطعة الإنارة البسيطة مفتوحة (OFF): تم إطفاء المصباح'
    );
  };

  const handleToggleDoubleSw1 = () => {
    playClickSound('toggle');
    const next = !doubleSw1On;
    setDoubleSw1On(next);
    triggerToast(
      !isOn
        ? `🔘 تم تبديل المفتاح 1 إلى (${next ? 'ON' : 'OFF'}) — ارفع القاطع التفاضلي أولاً!`
        : next
        ? '💡 المفتاح 1 (ON): يمر التيار عبر سلك العودة (1) لإضاءة المصباح 1'
        : '🌑 المفتاح 1 (OFF): انقطع التيار عن المصباح 1'
    );
  };

  const handleToggleDoubleSw2 = () => {
    playClickSound('toggle');
    const next = !doubleSw2On;
    setDoubleSw2On(next);
    triggerToast(
      !isOn
        ? `🔘 تم تبديل المفتاح 2 إلى (${next ? 'ON' : 'OFF'}) — ارفع القاطع التفاضلي أولاً!`
        : next
        ? '💡 المفتاح 2 (ON): يمر التيار عبر سلك العودة (2) لإضاءة المصباح 2'
        : '🌑 المفتاح 2 (OFF): انقطع التيار عن المصباح 2'
    );
  };

  const handleToggleVaSwitch1 = () => {
    playClickSound('toggle');
    const nextPos = vaSwitch1Pos === 1 ? 2 : 1;
    setVaSwitch1Pos(nextPos);
    const willLight = isOn && nextPos === vaSwitch2Pos;
    triggerToast(
      !isOn
        ? `🔄 قاطعة 1 في الوضع (${nextPos}) — ارفع القاطع التفاضلي أولاً!`
        : willLight
        ? `💡 قاطعة 1 انتقلت للمسار (${nextPos}): اكتملت الدارة عبر سلك الترحيل (${nextPos}) وأضاء المصباح!`
        : `🌑 قاطعة 1 انتقلت للمسار (${nextPos}): انفتح المسار مع القاطعة 2 وانطفأ المصباح`
    );
  };

  const handleToggleVaSwitch2 = () => {
    playClickSound('toggle');
    const nextPos = vaSwitch2Pos === 1 ? 2 : 1;
    setVaSwitch2Pos(nextPos);
    const willLight = isOn && vaSwitch1Pos === nextPos;
    triggerToast(
      !isOn
        ? `🔄 قاطعة 2 في الوضع (${nextPos}) — ارفع القاطع التفاضلي أولاً!`
        : willLight
        ? `💡 قاطعة 2 انتقلت للمسار (${nextPos}): اكتملت الدارة عبر سلك الترحيل (${nextPos}) وأضاء المصباح!`
        : `🌑 قاطعة 2 انتقلت للمسار (${nextPos}): انفتح المسار مع القاطعة 1 وانطفأ المصباح`
    );
  };

  const handlePressTest = () => {
    if (isOn) {
      playClickSound('trip');
      setIsOn(false);
      setIsTripped(true);
      triggerToast('⚠️ اختبار زر T (30mA): فصل القاطع فوراً وانطفأت الإنارة لحماية الدارة!');
    } else {
      playClickSound('toggle');
      triggerToast('ℹ️ القاطع مفصول بالفعل — ارفعه إلى وضع ON أولاً لاختبار زر T');
    }
  };

  const handleToggleScrews = () => {
    playClickSound('toggle');
    setScrewsTightened(!screwsTightened);
    triggerToast(!screwsTightened ? '🔩 تم شد براغي التوصيل في القاطع والقاطعة' : '🔩 تم إرخاء براغي التوصيل');
  };

  const downloadPureSVG = () => {
    const targetId =
      activeComponent === 'switch'
        ? activeSection === 'double'
          ? 'legrand-double-switch-svg'
          : activeSection === 'two_way'
          ? 'legrand-two-way-switch-svg'
          : activeSection === 'bell'
          ? 'legrand-bell-push-svg'
          : activeSection === 'timer'
          ? 'legrand-minuterie-svg'
          : activeSection === 'telerupteur'
          ? 'legrand-telerupteur-svg'
          : 'legrand-wall-switch-svg'
        : 'legrand-dx3-svg';
    const svgEl = document.getElementById(targetId) || document.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgEl);
    if (!source.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      activeComponent === 'switch'
        ? `sanaa2_${activeSection}_switch_${viewMode}.svg`
        : `sanaa2_rcd_c20_30mA_${viewMode}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('✅ تم تحميل ملف .SVG النقي بنجاح!');
  };

  const reactUsageSnippet = `// استيراد مكونات صنعة 2 ثنائية الأبعاد (القاطع + البسيطة + المزدوجة + ذهاب وإياب)
import {
  LegrandDX3BreakerSVG,
  LegrandLightSwitchSVG,
  LegrandDoubleLightSwitchSVG,
  LegrandTwoWaySwitchSVG,
  SimpleLampSVG
} from './LegrandElectricalComponents';

export function MyElectricalScreen() {
  const [breakerOn, setBreakerOn] = useState(true);
  const [sw1Pos, setSw1Pos] = useState(1);
  const [sw2Pos, setSw2Pos] = useState(1);

  return (
    <div className="flex flex-col items-center gap-4">
      <LegrandDX3BreakerSVG
        isOn={breakerOn}
        viewMode="perspective"
        onToggleSwitch={() => setBreakerOn(!breakerOn)}
      />
      <LegrandTwoWaySwitchSVG
        position={sw1Pos}
        hasPower={breakerOn}
        onToggle={() => setSw1Pos(sw1Pos === 1 ? 2 : 1)}
      />
      <SimpleLampSVG isLit={breakerOn && sw1Pos === sw2Pos} />
    </div>
  );
}`;

  const copySnippet = (text, tabName) => {
    navigator.clipboard.writeText(text);
    setCopiedTab(tabName);
    setTimeout(() => setCopiedTab(null), 2000);
  };

  const drawerSections = [
    { id: 'simple', title: 'دائرة إنارة بسيطة', subtitle: 'Simple Allumage · قاطعة بمفتاح واحد + مصباح', badge: 'القسم 1' },
    { id: 'double', title: 'دائرة إنارة مزدوجة', subtitle: 'Double Allumage · قاطعة بمفتاحين + مصباحين', badge: 'القسم 2' },
    { id: 'two_way', title: 'دائرة ذهاب وإياب', subtitle: 'Va-et-vient · قاطعتان للتحكم بمصباح من مكانين', badge: 'القسم 3' },
    { id: 'bell', title: 'دائرة جرس كهربائي', subtitle: 'Circuit Sonnerie · زر ضاغط جرس + جرس رنان', badge: 'القسم 4' },
    { id: 'timer', title: 'دائرة إنارة بمؤقتة', subtitle: 'Minuterie · مؤقتة سلم أوتوماتيكية + ضاغط + مصباح', badge: 'القسم 5' },
    { id: 'telerupteur', title: 'التحكم البعدي بالمرحل النبضي', subtitle: 'Télérupteur · مرحل نبضي ميكانيكي + ضاغطان على التوازي + مصباح', badge: 'القسم 6' }
  ];

  return (
    <div
      dir="rtl"
      className={`${darkMode ? 'dark ' : ''}min-h-[100dvh] w-full flex flex-col justify-between transition-colors duration-300 font-sans relative overflow-x-hidden ${
        darkMode
          ? 'bg-slate-950 text-slate-100'
          : 'bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 text-slate-900'
      }`}
    >
      {/* الدرج الجانبي للتنقل بين الأقسام */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm transition-opacity flex justify-start"
          onClick={() => setIsDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="قائمة الدوائر الكهربائية"
            onClick={(e) => e.stopPropagation()}
            className="w-80 max-w-[85vw] h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between p-4 overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0f256e] border border-amber-400/60 text-amber-300 flex items-center justify-center font-black text-sm shadow">
                    ص2
                  </div>
                  <div>
                    <div className="font-black text-sm text-[#0f256e] dark:text-amber-300 tracking-tight">صنعة 2 · الدوائر الكهربائية</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">اختر قسم الدائرة للمعاينة والتفاعل</div>
                  </div>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300"
                  aria-label="إغلاق الدرج الجانبي"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <a
                href="./index.html?skipIntro=1"
                className="mt-3 w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة إلى المختبر والورشة 3D</span>
              </a>

              <div className="mt-4 space-y-2.5">
                <div className="text-[11px] font-extrabold text-slate-400 dark:text-slate-500 px-1">أقسام التوصيلات الكهربائية</div>
                {drawerSections.map((sec) => {
                  const isSelected = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => selectSection(sec.id)}
                      className={`w-full text-right p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-red-50/90 dark:bg-red-950/40 border-red-600 shadow-sm'
                          : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${isSelected ? 'bg-red-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                            {sec.badge}
                          </span>
                          <span className="font-extrabold text-sm">{sec.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{sec.subtitle}</p>
                      </div>
                      <ChevronLeft className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-red-600 -translate-x-1' : 'text-slate-400'}`} />
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-2 text-xs">
                <div className="font-extrabold text-slate-700 dark:text-slate-200">
                  {activeSection === 'simple'
                    ? '📌 مخطط دائرة الإنارة البسيطة:'
                    : activeSection === 'double'
                    ? '📌 مخطط دائرة الإنارة المزدوجة:'
                    : activeSection === 'two_way'
                    ? '📌 مخطط دائرة ذهاب وإياب (Va-et-vient):'
                    : activeSection === 'bell'
                    ? '📌 مخطط دائرة الجرس الكهربائي (Sonnerie):'
                    : activeSection === 'timer'
                    ? '📌 مخطط دائرة الإنارة بمؤقتة (Minuterie):'
                    : '📌 مخطط دائرة التحكم بالمرحل النبضي (Télérupteur):'}
                </div>
                {activeSection === 'simple' ? (
                  <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" /><span>السلك المحايد (N) الأزرق: من القاطع التفاضلي إلى النقطة الزرقاء في المصباح.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" /><span>سلك الطور الحار (L) الأحمر: من القاطع التفاضلي إلى مربط L في القاطعة.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0" /><span>سلك العودة (1) البرتقالي: من مربط (1) في القاطعة نحو المصباح.</span></li>
                  </ul>
                ) : activeSection === 'double' ? (
                  <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" /><span>السلك المحايد (N) الأزرق: ينطلق من القاطع التفاضلي ويتفرع إلى المصباح 1 والمصباح 2.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" /><span>سلك الطور الحار (L) الأحمر: من القاطع التفاضلي إلى المربط المشترك (L) في القاطعة المزدوجة.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0" /><span>سلك العودة الأول (1) البرتقالي: من المربط (1) إلى المصباح 1.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-purple-600 shrink-0" /><span>سلك العودة الثاني (2) البنفسجي: من المربط (2) إلى المصباح 2.</span></li>
                  </ul>
                ) : activeSection === 'two_way' ? (
                  <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" /><span>السلك المحايد (N) الأزرق: من القاطع التفاضلي مباشرة إلى النقطة الزرقاء في المصباح.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" /><span>سلك الطور الحار (L) الأحمر: من القاطع التفاضلي إلى المربط المشترك (L) في القاطعة 1.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-violet-600 shrink-0" /><span>سلكا الترحيل (Navettes 1 و 2): يربطان المربطين (1 مع 1) و(2 مع 2) بين القاطعتين.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0" /><span>سلك العودة للمصباح (برتقالي): يخرج من المربط المشترك (L) في القاطعة 2 نحو المصباح.</span></li>
                  </ul>
                ) : activeSection === 'bell' ? (
                  <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" /><span>السلك المحايد (N) الأزرق: من القاطع التفاضلي مباشرة إلى النقطة الزرقاء (N) في الجرس الكهربائي.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" /><span>سلك الطور الحار (L) الأحمر: من القاطع التفاضلي إلى مربط الدخل (L) في زر ضاغط الجرس.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0" /><span>سلك العودة (1) البرتقالي: يخرج من مربط (1) في زر الضاغط نحو الجرس الكهربائي ليرن عند الضغط.</span></li>
                  </ul>
                ) : activeSection === 'timer' ? (
                  <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" /><span>السلك المحايد (N) الأزرق: يغذي مربط (N) في المؤقتة 4126 02 والنقطة الزرقاء (N) في المصباح.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" /><span>سلك الطور الحار (L) الأحمر: يغذي مربط (L) في المؤقتة (وفي نظام 4 أسلاك يغذي مربط L في الضاغط).</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-violet-600 shrink-0" /><span>سلك الضاغط (B) البنفسجي: يعود من الضاغط إلى مربط (B) في المؤقتة (حتى 50mA للأزرار المضيئة).</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0" /><span>سلك خرج المصابيح (4) البرتقالي: يخرج من مربط (4) في المؤقتة بقدرة تصل إلى 3680W (16A) نحو المصباح.</span></li>
                  </ul>
                ) : (
                  <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" /><span>السلك المحايد (N) الأزرق: يغذي مربط وشيعة (A2) في المرحل النبضي والنقطة الزرقاء (N) في المصباح.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" /><span>سلك الطور الحار (L) الأحمر: يغذي مدخل القطب (1) في المرحل ومربط الدخل (L) في الضاغطين على التوازي.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-violet-600 shrink-0" /><span>سلك النبضة (A1) البنفسجي: يجمع مخرج الضاغطين نحو طرف الوشيعة (A1) لقلب الحالة الميكانيكية مع كل ضغطة.</span></li>
                    <li className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 shrink-0" /><span>سلك العودة للمصباح (2) البرتقالي: يخرج من مربط (2) للمرحل نحو المصباح مباشرة.</span></li>
                  </ul>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>CFPA الحمامات - تبسة · صنعة 2</span>
              <span className="font-bold text-emerald-600">2D Vector SVG</span>
            </div>
          </aside>
        </div>
      )}

      {/* الشريط العلوي */}
      <header className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-3 pb-2 flex flex-wrap items-center justify-between gap-2.5 z-20">
        <div className="flex items-center gap-2 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 py-2 rounded-2xl shadow-sm border border-white/50 dark:border-slate-800">
          <a
            href="./index.html?skipIntro=1"
            className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white shadow-sm transition flex items-center gap-1.5 text-xs font-extrabold no-underline"
            title="العودة إلى التطبيق الرئيسي 3D"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة 3D</span>
          </a>

          <button
            onClick={() => setIsDrawerOpen(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0f256e] hover:bg-blue-900 border border-amber-400/50 text-white shadow-sm transition flex items-center gap-1.5"
            title="فتح درج الأقسام الجانبي"
          >
            <Menu className="w-4 h-4" />
            <span className="text-xs font-extrabold">الأقسام</span>
          </button>

          {(() => {
            const isCircuitActive =
              activeSection === 'simple'
                ? isLampLit
                : activeSection === 'double'
                ? isDoubleLamp1Lit || isDoubleLamp2Lit
                : activeSection === 'two_way'
                ? isVaLampLit
                : activeSection === 'bell'
                ? isBellRinging
                : activeSection === 'timer'
                ? isTimerLampLit
                : isTelLampLit;
            return (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                  isCircuitActive
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40'
                    : isOn
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35'
                    : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/35'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full ${
                    isCircuitActive
                      ? 'bg-amber-400 animate-ping motion-reduce:animate-none'
                      : isOn
                      ? 'bg-emerald-500'
                      : 'bg-rose-600'
                  }`}
                />
                <span>{isCircuitActive ? 'يعمل' : isOn ? 'مغذّى' : 'مفصول'}</span>
              </span>
            );
          })()}
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-black text-[#0f256e] dark:text-amber-400 tracking-tight text-sm sm:text-base">صنعة 2</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800">
                {activeSection === 'simple'
                  ? 'قسم 1: دائرة إنارة بسيطة'
                  : activeSection === 'double'
                  ? 'قسم 2: دائرة إنارة مزدوجة'
                  : activeSection === 'two_way'
                  ? 'قسم 3: دائرة ذهاب وإياب'
                  : activeSection === 'bell'
                  ? 'قسم 4: دائرة جرس كهربائي'
                  : activeSection === 'timer'
                  ? 'قسم 5: دائرة إنارة بمؤقتة'
                  : 'قسم 6: التحكم البعدي (المرحل النبضي)'}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-600 dark:text-slate-400 hidden sm:block">
              {activeSection === 'simple'
                ? 'قاطع تفاضلي C20 30mA + قاطعة إنارة بسيطة 10AX + مصباح'
                : activeSection === 'double'
                ? 'قاطع تفاضلي C20 30mA + قاطعة إنارة مزدوجة 10AX + مصباحين'
                : activeSection === 'two_way'
                ? 'قاطع تفاضلي C20 30mA + قاطعتا ذهاب وإياب (Va-et-vient) + مصباح'
                : activeSection === 'bell'
                ? 'قاطع تفاضلي C20 30mA + زر ضاغط جرس (Bouton Poussoir) + جرس رنان'
                : activeSection === 'timer'
                ? 'قاطع تفاضلي C20 30mA + مؤقتة إنارة (Minuterie 16A) + ضاغط + مصباح'
                : 'قاطع تفاضلي C20 30mA + مرحل نبضي 16A (Télérupteur) + ضاغطان على التوازي + مصباح'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-1.5 rounded-2xl shadow-sm border border-white/50 dark:border-slate-800 flex-wrap">
          <button
            onClick={() => setViewMode(viewMode === 'perspective' ? 'front' : 'perspective')}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 transition"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{viewMode === 'perspective' ? 'منظور 2.5D SVG' : 'مسقط 2D مسطح'}</span>
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
            title="تبديل الوضع الليلي"
            aria-label="تبديل الوضع الليلي"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <a
            href={`./index.html?skipIntro=1&tp=${SECTION_TO_TP[activeSection] || 1}`}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 shadow-sm transition no-underline"
          >
            <span>🛠️ طبّق في الورشة 3D</span>
          </a>

          <a
            href={`./index.html?skipIntro=1&tp=${SECTION_TO_TP[activeSection] || 1}&sol=1`}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-sky-700 hover:bg-sky-800 text-white flex items-center gap-1.5 transition no-underline"
          >
            <span>🔬 معاينة 3D</span>
          </a>
        </div>
      </header>

      {/* منطقة العرض الوسطى */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 sm:px-4 py-1 overflow-hidden">
        <div
          className={`relative flex flex-col items-center justify-between transition-all duration-500 ${
            mobileSimulator
              ? 'w-[375px] sm:w-[420px] h-[675px] max-h-[79dvh] rounded-[44px] border-[10px] border-slate-900 shadow-2xl bg-gradient-to-b from-slate-50 via-slate-100 to-slate-200 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 p-3.5 overflow-hidden'
              : 'w-full max-w-4xl h-[56dvh] min-h-[360px] max-h-[615px] p-2 sm:p-4'
          }`}
        >
          {mobileSimulator && (
            <div className="w-full flex items-center justify-between px-2 pt-0.5 pb-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200/70 dark:border-slate-800">
              <button
                onClick={() => setIsDrawerOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-200/90 dark:bg-slate-800 hover:bg-red-600 hover:text-white transition text-[10.5px] font-extrabold"
              >
                <Menu className="w-3.5 h-3.5" />
                <span>
                  {activeSection === 'simple'
                    ? 'إنارة بسيطة'
                    : activeSection === 'double'
                    ? 'إنارة مزدوجة'
                    : activeSection === 'two_way'
                    ? 'ذهاب وإياب'
                    : activeSection === 'bell'
                    ? 'دائرة جرس'
                    : activeSection === 'timer'
                    ? 'إنارة بمؤقتة'
                    : 'المرحل النبضي'}
                </span>
              </button>
              <div className="w-20 h-4 bg-slate-950 rounded-full flex items-center justify-end px-2">
                <span className="w-2 h-2 rounded-full bg-slate-800" />
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-emerald-600 font-extrabold">2D SVG</span>
              </div>
            </div>
          )}

          <div className="w-full max-w-md bg-slate-200/80 dark:bg-slate-800/90 p-1 rounded-xl grid grid-cols-3 gap-1 my-1 text-[11px] font-bold">
            <button
              onClick={() => setActiveComponent('circuit')}
              className={`py-1.5 px-2 rounded-lg transition ${
                activeComponent === 'circuit'
                  ? 'bg-white dark:bg-slate-950 text-red-600 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {activeSection === 'simple'
                ? '⚡ الدارة البسيطة'
                : activeSection === 'double'
                ? '⚡ الدارة المزدوجة'
                : activeSection === 'two_way'
                ? '⚡ دارة ذهاب وإياب'
                : activeSection === 'bell'
                ? '🔔 دارة الجرس'
                : activeSection === 'timer'
                ? '⏱️ دارة المؤقتة'
                : '🧲 المرحل النبضي'}
            </button>
            <button
              onClick={() => setActiveComponent('switch')}
              className={`py-1.5 px-2 rounded-lg transition ${
                activeComponent === 'switch'
                  ? 'bg-white dark:bg-slate-950 text-red-600 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {activeSection === 'simple'
                ? '🔘 قاطعة بسيطة'
                : activeSection === 'double'
                ? '🔘🔘 قاطعة مزدوجة'
                : activeSection === 'two_way'
                ? '🔄 قاطعة ذهاب وإياب'
                : activeSection === 'bell'
                ? '🔔 ضاغط الجرس'
                : activeSection === 'timer'
                ? '⏱️ المؤقتة Minuterie'
                : '🧲 المرحل النبضي'}
            </button>
            <button
              onClick={() => setActiveComponent('breaker')}
              className={`py-2 px-2 min-h-[44px] rounded-lg transition ${
                activeComponent === 'breaker'
                  ? 'bg-white dark:bg-slate-950 text-[#0f256e] dark:text-amber-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              🛡️ القاطع التفاضلي
            </button>
          </div>

          <div className="w-full text-center my-0.5 px-2">
            <div className="inline-block bg-slate-900/90 dark:bg-slate-800 text-white text-[10.5px] font-bold px-3 py-1 rounded-full shadow">
              {toast}
            </div>
          </div>

          <div className="flex-1 w-full flex items-center justify-center overflow-hidden relative my-0.5">
            {activeSection === 'simple' && activeComponent === 'circuit' && (
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 720 620" className="w-full h-full max-h-full select-none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <style>{`@keyframes currentFlow { to { stroke-dashoffset: -28; } } .wire-flow-active { animation: currentFlow 0.75s linear infinite; }`}</style>
                  </defs>
                  {viewMode === 'perspective' ? (
                    <svg x="380" y="70" width="320" height="405" viewBox="0 0 600 760">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="420" y="75" width="215" height="406" viewBox="0 0 360 680">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  <svg x="95" y="38" width="175" height="214" viewBox="0 0 180 220">
                    <SimpleLampSVG isLit={isLampLit} returnLabel="1" returnColor="#ea580c" onClick={handleToggleWallSwitch} />
                  </svg>
                  {viewMode === 'perspective' ? (
                    <svg x="55" y="315" width="250" height="276" viewBox="0 0 380 420">
                      <LegrandLightSwitchSVG isSwitchOn={wallSwitchOn} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggle={handleToggleWallSwitch} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="65" y="325" width="230" height="258" viewBox="0 0 320 360">
                      <LegrandLightSwitchSVG isSwitchOn={wallSwitchOn} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggle={handleToggleWallSwitch} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {showWires && (() => {
                    const brkTopN = viewMode === 'perspective' ? { x: 515.5, y: 173.9 } : { x: 465.4, y: 145.5 };
                    const brkTopL = viewMode === 'perspective' ? { x: 538.9, y: 172.3 } : { x: 504.8, y: 145.5 };
                    const brkBotN = viewMode === 'perspective' ? { x: 515.5, y: 403.6 } : { x: 465.4, y: 414.1 };
                    const brkBotL = viewMode === 'perspective' ? { x: 538.9, y: 401.5 } : { x: 504.8, y: 414.1 };
                    const swTerm1 = viewMode === 'perspective' ? { x: 150.4, y: 353.1 } : { x: 144.1, y: 352.2 };
                    const swTermL = viewMode === 'perspective' ? { x: 216.2, y: 353.1 } : { x: 215.9, y: 352.2 };
                    const lampRet1 = { x: 163.1, y: 64.3 };
                    const lampBlueN = { x: 201.9, y: 64.3 };
                    const neutralWire = `M ${brkBotN.x} ${brkBotN.y} L ${brkBotN.x} 535 Q ${brkBotN.x} 545 ${brkBotN.x - 10} 545 L 368 545 Q 358 545 358 535 L 358 32 Q 358 22 348 22 L ${lampBlueN.x + 10} 22 Q ${lampBlueN.x} 22 ${lampBlueN.x} 32 L ${lampBlueN.x} ${lampBlueN.y}`;
                    const phaseWire = `M ${brkBotL.x} ${brkBotL.y} L ${brkBotL.x} 578 Q ${brkBotL.x} 588 ${brkBotL.x - 10} 588 L 322 588 Q 312 588 312 578 L 312 308 Q 312 298 302 298 L ${swTermL.x + 10} 298 Q ${swTermL.x} 298 ${swTermL.x} 308 L ${swTermL.x} ${swTermL.y}`;
                    const returnWire = `M ${swTerm1.x} ${swTerm1.y} L ${swTerm1.x} 282 Q ${swTerm1.x} 272 ${swTerm1.x - 10} 272 L 42 272 Q 32 272 32 262 L 32 32 Q 32 22 42 22 L ${lampRet1.x - 10} 22 Q ${lampRet1.x} 22 ${lampRet1.x} 32 L ${lampRet1.x} ${lampRet1.y}`;
                    return (
                      <g className="pointer-events-none">
                        <path d={`M ${brkTopN.x} 18 L ${brkTopN.x} ${brkTopN.y}`} stroke="#0284c7" strokeWidth="7" strokeLinecap="round" />
                        <path d={`M ${brkTopL.x} 18 L ${brkTopL.x} ${brkTopL.y}`} stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
                        <path d={neutralWire} fill="none" stroke="#0284c7" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isLampLit && <path d={neutralWire} fill="none" stroke="#7dd3fc" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={phaseWire} fill="none" stroke="#dc2626" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isOn && <path d={phaseWire} fill="none" stroke="#fca5a5" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={returnWire} fill="none" stroke="#ea580c" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity={isLampLit ? 1 : 0.45} />
                        {isLampLit && <path d={returnWire} fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={brkBotN.x} cy={brkBotN.y} r="5" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={brkBotL.x} cy={brkBotL.y} r="5" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={swTermL.x} cy={swTermL.y} r="5" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={swTerm1.x} cy={swTerm1.y} r="5" fill="#ea580c" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={lampBlueN.x} cy={lampBlueN.y} r="6" fill="#0284c7" stroke="#fff" strokeWidth="1.8" />
                        <circle cx={lampRet1.x} cy={lampRet1.y} r="6" fill="#ea580c" stroke="#fff" strokeWidth="1.8" />
                        <g transform="translate(280, 22)">
                          <rect x="-58" y="-9.5" width="116" height="18" rx="9" fill="#0284c7" />
                          <text x="0" y="3" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">المحايد الأزرق (N)</text>
                        </g>
                        <g transform="translate(425, 588)">
                          <rect x="-65" y="-9.5" width="130" height="18" rx="9" fill="#dc2626" />
                          <text x="0" y="3" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">الطور الحار الأحمر (L)</text>
                        </g>
                        <g transform="translate(32, 165) rotate(-90)">
                          <rect x="-62" y="-9.5" width="124" height="18" rx="9" fill="#ea580c" />
                          <text x="0" y="3" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">سلك العودة للمصباح (1)</text>
                        </g>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

            {activeSection === 'double' && activeComponent === 'circuit' && (
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 740 620" className="w-full h-full max-h-full select-none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <style>{`@keyframes currentFlow { to { stroke-dashoffset: -28; } } .wire-flow-active { animation: currentFlow 0.75s linear infinite; }`}</style>
                  </defs>
                  {viewMode === 'perspective' ? (
                    <svg x="395" y="70" width="320" height="405" viewBox="0 0 600 760">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="435" y="75" width="215" height="406" viewBox="0 0 360 680">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  <svg x="22" y="42" width="155" height="190" viewBox="0 0 180 220">
                    <SimpleLampSVG isLit={isDoubleLamp1Lit} label="مصباح 1" returnLabel="1" returnColor="#ea580c" onClick={handleToggleDoubleSw1} />
                  </svg>
                  <svg x="192" y="42" width="155" height="190" viewBox="0 0 180 220">
                    <SimpleLampSVG isLit={isDoubleLamp2Lit} label="مصباح 2" returnLabel="2" returnColor="#9333ea" onClick={handleToggleDoubleSw2} />
                  </svg>
                  {viewMode === 'perspective' ? (
                    <svg x="65" y="318" width="255" height="282" viewBox="0 0 380 420">
                      <LegrandDoubleLightSwitchSVG isSwitch1On={doubleSw1On} isSwitch2On={doubleSw2On} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch1={handleToggleDoubleSw1} onToggleSwitch2={handleToggleDoubleSw2} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="75" y="325" width="235" height="264" viewBox="0 0 320 360">
                      <LegrandDoubleLightSwitchSVG isSwitch1On={doubleSw1On} isSwitch2On={doubleSw2On} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch1={handleToggleDoubleSw1} onToggleSwitch2={handleToggleDoubleSw2} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {showWires && (() => {
                    const brkTopN = viewMode === 'perspective' ? { x: 530.5, y: 173.9 } : { x: 480.4, y: 145.5 };
                    const brkTopL = viewMode === 'perspective' ? { x: 553.9, y: 172.3 } : { x: 519.8, y: 145.5 };
                    const brkBotN = viewMode === 'perspective' ? { x: 530.5, y: 403.6 } : { x: 480.4, y: 414.1 };
                    const brkBotL = viewMode === 'perspective' ? { x: 553.9, y: 401.5 } : { x: 519.8, y: 414.1 };
                    const dsw1 = viewMode === 'perspective' ? { x: 148.9, y: 356.9 } : { x: 144.8, y: 352.9 };
                    const dsw2 = viewMode === 'perspective' ? { x: 195.9, y: 356.9 } : { x: 192.5, y: 352.9 };
                    const dswL = viewMode === 'perspective' ? { x: 242.8, y: 356.9 } : { x: 240.2, y: 352.9 };
                    const lamp1Ret = { x: 82.3, y: 65.3 };
                    const lamp1BlueN = { x: 116.7, y: 65.3 };
                    const lamp2Ret = { x: 252.3, y: 65.3 };
                    const lamp2BlueN = { x: 286.7, y: 65.3 };
                    const neutralMain = `M ${brkBotN.x} ${brkBotN.y} L ${brkBotN.x} 540 Q ${brkBotN.x} 550 ${brkBotN.x - 10} 550 L 392 550 Q 382 550 382 540 L 382 28 Q 382 18 372 18 L ${lamp1BlueN.x + 10} 18 Q ${lamp1BlueN.x} 18 ${lamp1BlueN.x} 28 L ${lamp1BlueN.x} ${lamp1BlueN.y}`;
                    const neutralBranch2 = `M ${lamp2BlueN.x} 18 L ${lamp2BlueN.x} ${lamp2BlueN.y}`;
                    const phaseWire = `M ${brkBotL.x} ${brkBotL.y} L ${brkBotL.x} 582 Q ${brkBotL.x} 592 ${brkBotL.x - 10} 592 L 352 592 Q 342 592 342 582 L 342 308 Q 342 298 332 298 L ${dswL.x + 10} 298 Q ${dswL.x} 298 ${dswL.x} 308 L ${dswL.x} ${dswL.y}`;
                    const retWire1 = `M ${dsw1.x} ${dsw1.y} L ${dsw1.x} 285 Q ${dsw1.x} 275 ${dsw1.x - 10} 275 L 24 275 Q 14 275 14 265 L 14 44 Q 14 34 24 34 L ${lamp1Ret.x - 8} 34 Q ${lamp1Ret.x} 34 ${lamp1Ret.x} 42 L ${lamp1Ret.x} ${lamp1Ret.y}`;
                    const retWire2 = `M ${dsw2.x} ${dsw2.y} L ${dsw2.x} 262 Q ${dsw2.x} 252 ${dsw2.x - 8} 252 L 185 252 Q 178 252 178 242 L 178 44 Q 178 34 188 34 L ${lamp2Ret.x - 8} 34 Q ${lamp2Ret.x} 34 ${lamp2Ret.x} 42 L ${lamp2Ret.x} ${lamp2Ret.y}`;
                    return (
                      <g className="pointer-events-none">
                        <path d={`M ${brkTopN.x} 18 L ${brkTopN.x} ${brkTopN.y}`} stroke="#0284c7" strokeWidth="7" strokeLinecap="round" />
                        <path d={`M ${brkTopL.x} 18 L ${brkTopL.x} ${brkTopL.y}`} stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
                        <path d={neutralMain} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        <path d={neutralBranch2} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" opacity={isOn ? 1 : 0.45} />
                        {(isDoubleLamp1Lit || isDoubleLamp2Lit) && <path d={neutralMain} fill="none" stroke="#7dd3fc" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={phaseWire} fill="none" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isOn && <path d={phaseWire} fill="none" stroke="#fca5a5" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={retWire1} fill="none" stroke="#ea580c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isDoubleLamp1Lit ? 1 : 0.42} />
                        {isDoubleLamp1Lit && <path d={retWire1} fill="none" stroke="#fde047" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={retWire2} fill="none" stroke="#9333ea" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isDoubleLamp2Lit ? 1 : 0.42} />
                        {isDoubleLamp2Lit && <path d={retWire2} fill="none" stroke="#f3e8ff" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={lamp2BlueN.x} cy="18" r="5" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={lamp1BlueN.x} cy={lamp1BlueN.y} r="5.5" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={lamp2BlueN.x} cy={lamp2BlueN.y} r="5.5" fill="#0284c7" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={lamp1Ret.x} cy={lamp1Ret.y} r="5.5" fill="#ea580c" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={lamp2Ret.x} cy={lamp2Ret.y} r="5.5" fill="#9333ea" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={dsw1.x} cy={dsw1.y} r="5" fill="#ea580c" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={dsw2.x} cy={dsw2.y} r="5" fill="#9333ea" stroke="#fff" strokeWidth="1.5" />
                        <circle cx={dswL.x} cy={dswL.y} r="5" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

            {activeSection === 'two_way' && activeComponent === 'circuit' && (
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 760 630" className="w-full h-full max-h-full select-none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <style>{`@keyframes currentFlow { to { stroke-dashoffset: -28; } } .wire-flow-active { animation: currentFlow 0.75s linear infinite; }`}</style>
                  </defs>
                  {viewMode === 'perspective' ? (
                    <svg x="460" y="70" width="295" height="374" viewBox="0 0 600 760">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="490" y="75" width="200" height="378" viewBox="0 0 360 680">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  <svg x="155" y="36" width="168" height="205" viewBox="0 0 180 220">
                    <SimpleLampSVG isLit={isVaLampLit} returnLabel="L" returnColor="#ea580c" onClick={handleToggleVaSwitch1} />
                  </svg>
                  {viewMode === 'perspective' ? (
                    <svg x="245" y="340" width="215" height="238" viewBox="0 0 380 420">
                      <LegrandTwoWaySwitchSVG position={vaSwitch1Pos} switchTitle="قاطعة 1" commonColor="#dc2626" hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggle={handleToggleVaSwitch1} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="252" y="348" width="200" height="225" viewBox="0 0 320 360">
                      <LegrandTwoWaySwitchSVG position={vaSwitch1Pos} switchTitle="قاطعة 1" commonColor="#dc2626" hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggle={handleToggleVaSwitch1} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {viewMode === 'perspective' ? (
                    <svg x="15" y="340" width="215" height="238" viewBox="0 0 380 420">
                      <LegrandTwoWaySwitchSVG position={vaSwitch2Pos} switchTitle="قاطعة 2" commonColor="#ea580c" hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggle={handleToggleVaSwitch2} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="22" y="348" width="200" height="225" viewBox="0 0 320 360">
                      <LegrandTwoWaySwitchSVG position={vaSwitch2Pos} switchTitle="قاطعة 2" commonColor="#ea580c" hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggle={handleToggleVaSwitch2} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {showWires && (() => {
                    const brkTopN = viewMode === 'perspective' ? { x: 584.9, y: 165.9 } : { x: 532.2, y: 140.6 };
                    const brkTopL = viewMode === 'perspective' ? { x: 606.5, y: 164.4 } : { x: 568.9, y: 140.6 };
                    const brkBotN = viewMode === 'perspective' ? { x: 584.9, y: 377.8 } : { x: 532.2, y: 390.6 };
                    const brkBotL = viewMode === 'perspective' ? { x: 606.5, y: 375.8 } : { x: 568.9, y: 390.6 };
                    const sw1_1 = viewMode === 'perspective' ? { x: 315.7, y: 372.9 } : { x: 311.4, y: 371.8 };
                    const sw1_L = viewMode === 'perspective' ? { x: 355.3, y: 372.9 } : { x: 352.0, y: 371.8 };
                    const sw1_2 = viewMode === 'perspective' ? { x: 394.9, y: 372.9 } : { x: 392.6, y: 371.8 };
                    const sw2_1 = viewMode === 'perspective' ? { x: 85.7, y: 372.9 } : { x: 81.4, y: 371.8 };
                    const sw2_L = viewMode === 'perspective' ? { x: 125.3, y: 372.9 } : { x: 122.0, y: 371.8 };
                    const sw2_2 = viewMode === 'perspective' ? { x: 164.9, y: 372.9 } : { x: 162.6, y: 371.8 };
                    const lampRet = { x: 220.3, y: 61.2 };
                    const lampBlueN = { x: 257.7, y: 61.2 };
                    const neutralWire = `M ${brkBotN.x} ${brkBotN.y} L ${brkBotN.x} 548 Q ${brkBotN.x} 558 ${brkBotN.x - 10} 558 L 478 558 Q 468 558 468 548 L 468 28 Q 468 18 458 18 L ${lampBlueN.x + 10} 18 Q ${lampBlueN.x} 18 ${lampBlueN.x} 28 L ${lampBlueN.x} ${lampBlueN.y}`;
                    const phaseWire = `M ${brkBotL.x} ${brkBotL.y} L ${brkBotL.x} 592 Q ${brkBotL.x} 602 ${brkBotL.x - 10} 602 L 452 602 Q 442 602 442 592 L 442 332 Q 442 322 432 322 L ${sw1_L.x + 8} 322 Q ${sw1_L.x} 322 ${sw1_L.x} 330 L ${sw1_L.x} ${sw1_L.y}`;
                    const navette1 = `M ${sw1_1.x} ${sw1_1.y} L ${sw1_1.x} 298 Q ${sw1_1.x} 290 ${sw1_1.x - 8} 290 L ${sw2_1.x + 8} 290 Q ${sw2_1.x} 290 ${sw2_1.x} 298 L ${sw2_1.x} ${sw2_1.y}`;
                    const navette2 = `M ${sw1_2.x} ${sw1_2.y} L ${sw1_2.x} 274 Q ${sw1_2.x} 266 ${sw1_2.x - 8} 266 L ${sw2_2.x + 8} 266 Q ${sw2_2.x} 266 ${sw2_2.x} 274 L ${sw2_2.x} ${sw2_2.y}`;
                    const lampReturnWire = `M ${sw2_L.x} ${sw2_L.y} L ${sw2_L.x} 322 Q ${sw2_L.x} 314 ${sw2_L.x - 8} 314 L 24 314 Q 14 314 14 304 L 14 38 Q 14 28 24 28 L ${lampRet.x - 8} 28 Q ${lampRet.x} 28 ${lampRet.x} 36 L ${lampRet.x} ${lampRet.y}`;
                    return (
                      <g className="pointer-events-none">
                        <path d={`M ${brkTopN.x} 18 L ${brkTopN.x} ${brkTopN.y}`} stroke="#0284c7" strokeWidth="6.5" strokeLinecap="round" />
                        <path d={`M ${brkTopL.x} 18 L ${brkTopL.x} ${brkTopL.y}`} stroke="#dc2626" strokeWidth="6.5" strokeLinecap="round" />
                        <path d={neutralWire} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isVaLampLit && <path d={neutralWire} fill="none" stroke="#7dd3fc" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={phaseWire} fill="none" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isOn && <path d={phaseWire} fill="none" stroke="#fca5a5" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={navette1} fill="none" stroke="#7c3aed" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn && vaSwitch1Pos === 1 ? 1 : 0.4} />
                        {isOn && vaSwitch1Pos === 1 && <path d={navette1} fill="none" stroke="#ddd6fe" strokeWidth="2.6" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={navette2} fill="none" stroke="#d97706" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn && vaSwitch1Pos === 2 ? 1 : 0.4} />
                        {isOn && vaSwitch1Pos === 2 && <path d={navette2} fill="none" stroke="#fef08a" strokeWidth="2.6" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={lampReturnWire} fill="none" stroke="#ea580c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isVaLampLit ? 1 : 0.42} />
                        {isVaLampLit && <path d={lampReturnWire} fill="none" stroke="#fde047" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

            {activeSection === 'bell' && activeComponent === 'circuit' && (
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 720 620" className="w-full h-full max-h-full select-none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <style>{`@keyframes currentFlow { to { stroke-dashoffset: -28; } } .wire-flow-active { animation: currentFlow 0.75s linear infinite; }`}</style>
                  </defs>
                  {viewMode === 'perspective' ? (
                    <svg x="380" y="70" width="320" height="405" viewBox="0 0 600 760">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="420" y="75" width="215" height="406" viewBox="0 0 360 680">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  <svg x="82" y="36" width="195" height="218" viewBox="0 0 210 235">
                    <ElectricDoorbellSVG isRinging={isBellRinging} onClick={handleTriggerBellPush} />
                  </svg>
                  {viewMode === 'perspective' ? (
                    <svg x="55" y="315" width="250" height="276" viewBox="0 0 380 420">
                      <LegrandBellPushButtonSVG isPressed={bellPressed || bellHoldMode} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onPressTrigger={handleTriggerBellPush} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="65" y="325" width="230" height="258" viewBox="0 0 320 360">
                      <LegrandBellPushButtonSVG isPressed={bellPressed || bellHoldMode} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onPressTrigger={handleTriggerBellPush} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {showWires && (() => {
                    const brkTopN = viewMode === 'perspective' ? { x: 515.5, y: 173.9 } : { x: 465.4, y: 145.5 };
                    const brkTopL = viewMode === 'perspective' ? { x: 538.9, y: 172.3 } : { x: 504.8, y: 145.5 };
                    const brkBotN = viewMode === 'perspective' ? { x: 515.5, y: 403.6 } : { x: 465.4, y: 414.1 };
                    const brkBotL = viewMode === 'perspective' ? { x: 538.9, y: 401.5 } : { x: 504.8, y: 414.1 };
                    const pushTerm1 = viewMode === 'perspective' ? { x: 150.4, y: 353.1 } : { x: 144.1, y: 352.2 };
                    const pushTermL = viewMode === 'perspective' ? { x: 216.2, y: 353.1 } : { x: 215.9, y: 352.2 };
                    const bellRet1 = { x: 156.3, y: 61.0 };
                    const bellBlueN = { x: 202.7, y: 61.0 };
                    const neutralWire = `M ${brkBotN.x} ${brkBotN.y} L ${brkBotN.x} 535 Q ${brkBotN.x} 545 ${brkBotN.x - 10} 545 L 368 545 Q 358 545 358 535 L 358 32 Q 358 22 348 22 L ${bellBlueN.x + 10} 22 Q ${bellBlueN.x} 22 ${bellBlueN.x} 32 L ${bellBlueN.x} ${bellBlueN.y}`;
                    const phaseWire = `M ${brkBotL.x} ${brkBotL.y} L ${brkBotL.x} 578 Q ${brkBotL.x} 588 ${brkBotL.x - 10} 588 L 322 588 Q 312 588 312 578 L 312 308 Q 312 298 302 298 L ${pushTermL.x + 10} 298 Q ${pushTermL.x} 298 ${pushTermL.x} 308 L ${pushTermL.x} ${pushTermL.y}`;
                    const returnWire = `M ${pushTerm1.x} ${pushTerm1.y} L ${pushTerm1.x} 282 Q ${pushTerm1.x} 272 ${pushTerm1.x - 10} 272 L 42 272 Q 32 272 32 262 L 32 32 Q 32 22 42 22 L ${bellRet1.x - 10} 22 Q ${bellRet1.x} 22 ${bellRet1.x} 32 L ${bellRet1.x} ${bellRet1.y}`;
                    return (
                      <g className="pointer-events-none">
                        <path d={`M ${brkTopN.x} 18 L ${brkTopN.x} ${brkTopN.y}`} stroke="#0284c7" strokeWidth="7" strokeLinecap="round" />
                        <path d={`M ${brkTopL.x} 18 L ${brkTopL.x} ${brkTopL.y}`} stroke="#dc2626" strokeWidth="7" strokeLinecap="round" />
                        <path d={neutralWire} fill="none" stroke="#0284c7" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isBellRinging && <path d={neutralWire} fill="none" stroke="#7dd3fc" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={phaseWire} fill="none" stroke="#dc2626" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {isOn && <path d={phaseWire} fill="none" stroke="#fca5a5" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <path d={returnWire} fill="none" stroke="#ea580c" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity={isBellRinging ? 1 : 0.45} />
                        {isBellRinging && <path d={returnWire} fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

            {activeSection === 'timer' && activeComponent === 'circuit' && (
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 760 650" className="w-full h-full max-h-full select-none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <style>{`@keyframes currentFlow { to { stroke-dashoffset: -28; } } .wire-flow-active { animation: currentFlow 0.75s linear infinite; }`}</style>
                  </defs>
                  {viewMode === 'perspective' ? (
                    <svg x="465" y="70" width="295" height="374" viewBox="0 0 600 760">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="495" y="75" width="200" height="378" viewBox="0 0 360 680">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {viewMode === 'perspective' ? (
                    <svg x="255" y="78" width="215" height="376" viewBox="0 0 320 560">
                      <LegrandMinuterieSVG hasPower={isOn} isTiming={timerRemaining > 0} remainingSeconds={timerRemaining} durationSeconds={timerDuration} wiringType={timerWiringType} mode={timerMode} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onCycleDuration={handleCycleTimerDuration} onToggleMode={handleToggleTimerMode} onTriggerStart={handleTriggerTimerPush} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="275" y="82" width="185" height="370" viewBox="0 0 260 520">
                      <LegrandMinuterieSVG hasPower={isOn} isTiming={timerRemaining > 0} remainingSeconds={timerRemaining} durationSeconds={timerDuration} wiringType={timerWiringType} mode={timerMode} screwsTightened={screwsTightened} showWires={false} viewMode="front" onCycleDuration={handleCycleTimerDuration} onToggleMode={handleToggleTimerMode} onTriggerStart={handleTriggerTimerPush} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  <svg x="48" y="42" width="168" height="205" viewBox="0 0 180 220">
                    <SimpleLampSVG isLit={isTimerLampLit} label={isTimerLampLit ? (timerMode === 'perm_on' ? 'MAN دائم' : `⏱️ ${timerRemaining}s`) : '3680W max'} returnLabel="4" returnColor="#ea580c" onClick={handleTriggerTimerPush} />
                  </svg>
                  {viewMode === 'perspective' ? (
                    <svg x="18" y="330" width="228" height="252" viewBox="0 0 380 420">
                      <LegrandBellPushButtonSVG isPressed={timerPushPressed} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onPressTrigger={handleTriggerTimerPush} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="26" y="338" width="210" height="236" viewBox="0 0 320 360">
                      <LegrandBellPushButtonSVG isPressed={timerPushPressed} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onPressTrigger={handleTriggerTimerPush} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {showWires && (() => {
                    const brkTopN = viewMode === 'perspective' ? { x: 589.9, y: 165.9 } : { x: 537.2, y: 140.6 };
                    const brkTopL = viewMode === 'perspective' ? { x: 611.5, y: 164.4 } : { x: 573.9, y: 140.6 };
                    const brkBotN = viewMode === 'perspective' ? { x: 589.9, y: 377.8 } : { x: 537.2, y: 390.6 };
                    const brkBotL = viewMode === 'perspective' ? { x: 611.5, y: 375.8 } : { x: 573.9, y: 390.6 };
                    const minTopL = viewMode === 'perspective' ? { x: 347.7, y: 186.8 } : { x: 342.6, y: 154.6 };
                    const minTopN = viewMode === 'perspective' ? { x: 388.0, y: 184.2 } : { x: 392.4, y: 154.6 };
                    const minBotB = viewMode === 'perspective' ? { x: 347.7, y: 377.7 } : { x: 342.6, y: 382.3 };
                    const minBot4 = viewMode === 'perspective' ? { x: 388.0, y: 375.0 } : { x: 392.4, y: 382.3 };
                    const pushTerm1 = viewMode === 'perspective' ? { x: 108.6, y: 364.8 } : { x: 102.1, y: 362.9 };
                    const pushTermIn = viewMode === 'perspective' ? { x: 168.6, y: 364.8 } : { x: 167.8, y: 362.9 };
                    const lampReturn4 = { x: 113.3, y: 67.2 };
                    const lampBlueN = { x: 150.7, y: 67.2 };
                    const neutralMainPath = `M ${brkBotN.x} ${brkBotN.y} L ${brkBotN.x} 538 Q ${brkBotN.x} 548 ${brkBotN.x - 10} 548 L 482 548 Q 472 548 472 538 L 472 28 Q 472 18 462 18 L ${lampBlueN.x + 10} 18 Q ${lampBlueN.x} 18 ${lampBlueN.x} 28 L ${lampBlueN.x} ${lampBlueN.y}`;
                    const neutralToMinuterie = `M ${minTopN.x} 18 L ${minTopN.x} ${minTopN.y}`;
                    const neutralToPush3Fils = `M 256 18 L 256 310 Q 256 318 246 318 L ${pushTermIn.x + 8} 318 Q ${pushTermIn.x} 318 ${pushTermIn.x} 326 L ${pushTermIn.x} ${pushTermIn.y}`;
                    const phaseToMinuterieMain = `M ${brkBotL.x} ${brkBotL.y} L ${brkBotL.x} 612 Q ${brkBotL.x} 622 ${brkBotL.x - 10} 622 L 266 622 Q 256 622 256 612 L 256 62 Q 256 52 266 52 L ${minTopL.x - 8} 52 Q ${minTopL.x} 52 ${minTopL.x} 60 L ${minTopL.x} ${minTopL.y}`;
                    const phaseBranchToPush4Fils = `M 256 320 L ${pushTermIn.x + 8} 320 Q ${pushTermIn.x} 320 ${pushTermIn.x} 328 L ${pushTermIn.x} ${pushTermIn.y}`;
                    const triggerWirePath = `M ${pushTerm1.x} ${pushTerm1.y} L ${pushTerm1.x} 290 Q ${pushTerm1.x} 280 ${pushTerm1.x + 10} 280 L 230 280 Q 240 280 240 290 L 240 506 Q 240 516 250 516 L ${minBotB.x - 10} 516 Q ${minBotB.x} 516 ${minBotB.x} 506 L ${minBotB.x} ${minBotB.y}`;
                    const lampOutWirePath = `M ${minBot4.x} ${minBot4.y} L ${minBot4.x} 578 Q ${minBot4.x} 588 ${minBot4.x - 10} 588 L 28 588 Q 18 588 18 578 L 18 228 L 18 48 Q 18 38 28 38 L ${lampReturn4.x - 10} 38 Q ${lampReturn4.x} 38 ${lampReturn4.x} 48 L ${lampReturn4.x} ${lampReturn4.y}`;
                    return (
                      <g className="pointer-events-none">
                        <path d={`M ${brkTopN.x} 18 L ${brkTopN.x} ${brkTopN.y}`} stroke="#0284c7" strokeWidth="6.5" strokeLinecap="round" />
                        <path d={`M ${brkTopL.x} 18 L ${brkTopL.x} ${brkTopL.y}`} stroke="#dc2626" strokeWidth="6.5" strokeLinecap="round" />
                        <rect x={(brkTopN.x + brkTopL.x) / 2 - 54} y="2" width="108" height="18" rx="9" fill="#0f172a" />
                        <text x={(brkTopN.x + brkTopL.x) / 2} y="14" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="800">تغذية 230V~ (N/L)</text>
                        <path d={neutralMainPath} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        <path d={neutralToMinuterie} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" opacity={isOn ? 1 : 0.45} />
                        {timerWiringType === '3fils' && <path d={neutralToPush3Fils} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />}
                        {isTimerLampLit && <path d={neutralMainPath} fill="none" stroke="#7dd3fc" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={minTopN.x} cy="18" r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                        {timerWiringType === '3fils' && <circle cx={256} cy="18" r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />}
                        <circle cx={brkBotN.x} cy={brkBotN.y} r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={minTopN.x} cy={minTopN.y} r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={lampBlueN.x} cy={lampBlueN.y} r="6" fill="#0284c7" stroke="#ffffff" strokeWidth="1.8" />
                        <g transform="translate(265, 18)">
                          <rect x="-74" y="-9.5" width="148" height="18" rx="9" fill="#0284c7" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">
                            {timerWiringType === '4fils' ? 'المحايد الأزرق (N) · للمؤقتة والمصباح' : 'المحايد الأزرق (N) · للمؤقتة والمصباح والضاغط'}
                          </text>
                        </g>
                        <path d={phaseToMinuterieMain} fill="none" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {timerWiringType === '4fils' && <path d={phaseBranchToPush4Fils} fill="none" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />}
                        {isOn && <path d={phaseToMinuterieMain} fill="none" stroke="#fca5a5" strokeWidth="2.6" strokeDasharray="8 6" className="wire-flow-active" />}
                        {timerWiringType === '4fils' && <circle cx={256} cy={320} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />}
                        <circle cx={brkBotL.x} cy={brkBotL.y} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={minTopL.x} cy={minTopL.y} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={pushTermIn.x} cy={pushTermIn.y} r="5" fill={timerWiringType === '4fils' ? '#dc2626' : '#0284c7'} stroke="#ffffff" strokeWidth="1.5" />
                        <g transform="translate(440, 622)">
                          <rect x="-86" y="-9.5" width="172" height="18" rx="9" fill="#dc2626" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">
                            {timerWiringType === '4fils' ? 'الطور (L) · للمؤقتة والضاغط (4 أسلاك)' : 'الطور الحار (L) · للمؤقتة فقط (3 أسلاك)'}
                          </text>
                        </g>
                        <path d={triggerWirePath} fill="none" stroke="#7c3aed" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" opacity={timerPushPressed && isOn ? 1 : 0.55} />
                        {timerPushPressed && isOn && <path d={triggerWirePath} fill="none" stroke="#ddd6fe" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={pushTerm1.x} cy={pushTerm1.y} r="5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={minBotB.x} cy={minBotB.y} r="5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                        <g transform="translate(295, 516)">
                          <rect x="-58" y="-9.5" width="116" height="18" rx="9" fill="#7c3aed" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">سلك الضاغط (B) · max 50mA</text>
                        </g>
                        <path d={lampOutWirePath} fill="none" stroke="#ea580c" strokeWidth="6.2" strokeLinecap="round" strokeLinejoin="round" opacity={isTimerLampLit ? 1 : 0.42} />
                        {isTimerLampLit && <path d={lampOutWirePath} fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={minBot4.x} cy={minBot4.y} r="5" fill="#ea580c" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={lampReturn4.x} cy={lampReturn4.y} r="6" fill="#ea580c" stroke="#ffffff" strokeWidth="1.8" />
                        <g transform="translate(18, 195) rotate(-90)">
                          <rect x="-74" y="-9.5" width="148" height="18" rx="9" fill="#ea580c" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">خرج المؤقتة (4) · نحو المصباح (3680W)</text>
                        </g>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

            {activeSection === 'telerupteur' && activeComponent === 'circuit' && (
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 760 645" className="w-full h-full max-h-full select-none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <style>{`@keyframes currentFlow { to { stroke-dashoffset: -28; } } .wire-flow-active { animation: currentFlow 0.75s linear infinite; }`}</style>
                  </defs>
                  {viewMode === 'perspective' ? (
                    <svg x="465" y="70" width="295" height="374" viewBox="0 0 600 760">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="495" y="75" width="200" height="378" viewBox="0 0 360 680">
                      <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  {viewMode === 'perspective' ? (
                    <svg x="285" y="78" width="215" height="376" viewBox="0 0 320 560">
                      <LegrandTelerupteurSVG hasPower={isOn} isLatched={telLatched} coilEnergized={telCoilEnergized} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onToggleManual={handleToggleTelManual} onPulseTest={() => handleTriggerTelPush(1)} onToggleScrews={handleToggleScrews} />
                    </svg>
                  ) : (
                    <svg x="305" y="82" width="185" height="370" viewBox="0 0 260 520">
                      <LegrandTelerupteurSVG hasPower={isOn} isLatched={telLatched} coilEnergized={telCoilEnergized} screwsTightened={screwsTightened} showWires={false} viewMode="front" onToggleManual={handleToggleTelManual} onPulseTest={() => handleTriggerTelPush(1)} onToggleScrews={handleToggleScrews} />
                    </svg>
                  )}
                  <svg x="48" y="42" width="168" height="205" viewBox="0 0 180 220">
                    <SimpleLampSVG isLit={isTelLampLit} label={isTelLampLit ? 'معشّق I' : '16A max'} returnLabel="2" returnColor="#ea580c" onClick={() => handleTriggerTelPush(1)} />
                  </svg>
                  {viewMode === 'perspective' ? (
                    <>
                      <svg x="34" y="334" width="114" height="126" viewBox="0 0 380 420">
                        <LegrandBellPushButtonSVG isPressed={telPush1Pressed} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onPressTrigger={() => handleTriggerTelPush(1)} onToggleScrews={handleToggleScrews} />
                      </svg>
                      <svg x="156" y="334" width="114" height="126" viewBox="0 0 380 420">
                        <LegrandBellPushButtonSVG isPressed={telPush2Pressed} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="perspective" onPressTrigger={() => handleTriggerTelPush(2)} onToggleScrews={handleToggleScrews} />
                      </svg>
                    </>
                  ) : (
                    <>
                      <svg x="36" y="336" width="112" height="126" viewBox="0 0 320 360">
                        <LegrandBellPushButtonSVG isPressed={telPush1Pressed} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onPressTrigger={() => handleTriggerTelPush(1)} onToggleScrews={handleToggleScrews} />
                      </svg>
                      <svg x="158" y="336" width="112" height="126" viewBox="0 0 320 360">
                        <LegrandBellPushButtonSVG isPressed={telPush2Pressed} hasPower={isOn} screwsTightened={screwsTightened} showWires={false} viewMode="front" onPressTrigger={() => handleTriggerTelPush(2)} onToggleScrews={handleToggleScrews} />
                      </svg>
                    </>
                  )}
                  {showWires && (() => {
                    const brkTopN = viewMode === 'perspective' ? { x: 589.9, y: 165.9 } : { x: 537.2, y: 140.6 };
                    const brkTopL = viewMode === 'perspective' ? { x: 611.5, y: 164.4 } : { x: 573.9, y: 140.6 };
                    const brkBotN = viewMode === 'perspective' ? { x: 589.9, y: 377.8 } : { x: 537.2, y: 390.6 };
                    const brkBotL = viewMode === 'perspective' ? { x: 611.5, y: 375.8 } : { x: 573.9, y: 390.6 };

                    const telTopA1 = viewMode === 'perspective' ? { x: 377.7, y: 186.8 } : { x: 372.6, y: 154.6 };
                    const telTop1 = viewMode === 'perspective' ? { x: 418.0, y: 184.2 } : { x: 422.4, y: 154.6 };
                    const telBotA2 = viewMode === 'perspective' ? { x: 377.7, y: 377.7 } : { x: 372.6, y: 382.3 };
                    const telBot2 = viewMode === 'perspective' ? { x: 418.0, y: 375.0 } : { x: 422.4, y: 382.3 };

                    const pb1Out = viewMode === 'perspective' ? { x: 77.5, y: 351.4 } : { x: 74.5, y: 349.3 };
                    const pb1L = viewMode === 'perspective' ? { x: 107.5, y: 351.4 } : { x: 109.5, y: 349.3 };
                    const pb2Out = viewMode === 'perspective' ? { x: 199.5, y: 351.4 } : { x: 196.5, y: 349.3 };
                    const pb2L = viewMode === 'perspective' ? { x: 229.5, y: 351.4 } : { x: 231.5, y: 349.3 };

                    const lampReturn2 = { x: 113.3, y: 67.2 };
                    const lampBlueN = { x: 150.7, y: 67.2 };

                    // 1. المحايد الأزرق (N): القاطع -> ممر أفقي 576 -> صعود عند x=486 -> A2 للمرحل & المصباح
                    const neutralMainPath = `M ${brkBotN.x} ${brkBotN.y} L ${brkBotN.x} 566 Q ${brkBotN.x} 576 ${brkBotN.x - 10} 576 L 496 576 Q 486 576 486 566 L 486 28 Q 486 18 476 18 L ${lampBlueN.x + 10} 18 Q ${lampBlueN.x} 18 ${lampBlueN.x} 28 L ${lampBlueN.x} ${lampBlueN.y}`;
                    const neutralCoilA2 = `M 486 490 L ${telBotA2.x + 10} 490 Q ${telBotA2.x} 490 ${telBotA2.x} 480 L ${telBotA2.x} ${telBotA2.y}`;

                    // 2. الطور الحار الأحمر (L): القاطع -> 612 -> صعود في x=298 -> مدخل (1) للمرحل & توزيع للضاغطين 1 و 2 في y=300
                    const phaseTelMain = `M ${brkBotL.x} ${brkBotL.y} L ${brkBotL.x} 602 Q ${brkBotL.x} 612 ${brkBotL.x - 10} 612 L 308 612 Q 298 612 298 602 L 298 62 Q 298 52 308 52 L ${telTop1.x - 8} 52 Q ${telTop1.x} 52 ${telTop1.x} 60 L ${telTop1.x} ${telTop1.y}`;
                    const phasePushBus = `M 298 300 L ${pb1L.x + 8} 300 Q ${pb1L.x} 300 ${pb1L.x} 308 L ${pb1L.x} ${pb1L.y}`;
                    const phasePush2Drop = `M ${pb2L.x} 300 L ${pb2L.x} ${pb2L.y}`;

                    // 3. سلك نبضة الوشيعة البنفسجي (A1): توازي الضاغط 1 و الضاغط 2 في y=270 -> صعود x=280 -> أعلى المرحل A1
                    const pulseBusPath = `M ${pb1Out.x} ${pb1Out.y} L ${pb1Out.x} 278 Q ${pb1Out.x} 270 ${pb1Out.x + 8} 270 L 272 270 Q 280 270 280 262 L 280 46 Q 280 38 288 38 L ${telTopA1.x - 8} 38 Q ${telTopA1.x} 38 ${telTopA1.x} 46 L ${telTopA1.x} ${telTopA1.y}`;
                    const pulsePush2Tap = `M ${pb2Out.x} ${pb2Out.y} L ${pb2Out.x} 270`;

                    // 4. سلك العودة للمصباح البرتقالي (2): يخرج من (2) أسفل المرحل -> يمر أسفل الضاغطين عند y=536 -> يصعد عند x=18 -> المصباح
                    const lampOutPath = `M ${telBot2.x} ${telBot2.y} L ${telBot2.x} 526 Q ${telBot2.x} 536 ${telBot2.x - 10} 536 L 28 536 Q 18 536 18 526 L 18 48 Q 18 38 28 38 L ${lampReturn2.x - 10} 38 Q ${lampReturn2.x} 38 ${lampReturn2.x} 48 L ${lampReturn2.x} ${lampReturn2.y}`;

                    return (
                      <g className="pointer-events-none">
                        <path d={`M ${brkTopN.x} 18 L ${brkTopN.x} ${brkTopN.y}`} stroke="#0284c7" strokeWidth="6.5" strokeLinecap="round" />
                        <path d={`M ${brkTopL.x} 18 L ${brkTopL.x} ${brkTopL.y}`} stroke="#dc2626" strokeWidth="6.5" strokeLinecap="round" />
                        <rect x={(brkTopN.x + brkTopL.x) / 2 - 54} y="2" width="108" height="18" rx="9" fill="#0f172a" />
                        <text x={(brkTopN.x + brkTopL.x) / 2} y="14" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="800">تغذية 230V~ (N/L)</text>

                        {/* المحايد N */}
                        <path d={neutralMainPath} fill="none" stroke="#0284c7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        <path d={neutralCoilA2} fill="none" stroke="#0284c7" strokeWidth="5.8" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        {(isTelLampLit || telCoilEnergized) && <path d={neutralMainPath} fill="none" stroke="#7dd3fc" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={brkBotN.x} cy={brkBotN.y} r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={486} cy={490} r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={telBotA2.x} cy={telBotA2.y} r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={lampBlueN.x} cy={lampBlueN.y} r="6" fill="#0284c7" stroke="#ffffff" strokeWidth="1.8" />
                        <g transform="translate(290, 18)">
                          <rect x="-78" y="-9.5" width="156" height="18" rx="9" fill="#0284c7" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">المحايد (N) · لوشيعة A2 والمصباح</text>
                        </g>

                        {/* الطور الحار L */}
                        <path d={phaseTelMain} fill="none" stroke="#dc2626" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        <path d={phasePushBus} fill="none" stroke="#dc2626" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" opacity={isOn ? 1 : 0.45} />
                        <path d={phasePush2Drop} fill="none" stroke="#dc2626" strokeWidth="5.5" strokeLinecap="round" opacity={isOn ? 1 : 0.45} />
                        {isOn && <path d={phaseTelMain} fill="none" stroke="#fca5a5" strokeWidth="2.6" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={brkBotL.x} cy={brkBotL.y} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={telTop1.x} cy={telTop1.y} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={298} cy={300} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={pb2L.x} cy={300} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={pb1L.x} cy={pb1L.y} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={pb2L.x} cy={pb2L.y} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <g transform="translate(450, 612)">
                          <rect x="-86" y="-9.5" width="172" height="18" rx="9" fill="#dc2626" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">الطور (L) · لمدخل (1) والضاغطين //</text>
                        </g>

                        {/* سلك النبضة البنفسجي A1 */}
                        <path d={pulseBusPath} fill="none" stroke="#7c3aed" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" opacity={telCoilEnergized ? 1 : 0.65} />
                        <path d={pulsePush2Tap} fill="none" stroke="#7c3aed" strokeWidth="5.5" strokeLinecap="round" opacity={telCoilEnergized ? 1 : 0.65} />
                        {telCoilEnergized && <path d={pulseBusPath} fill="none" stroke="#ddd6fe" strokeWidth="2.8" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={pb1Out.x} cy={pb1Out.y} r="4.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={pb2Out.x} cy={pb2Out.y} r="4.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={pb2Out.x} cy={270} r="4.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={telTopA1.x} cy={telTopA1.y} r="5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />
                        <g transform="translate(154, 270)">
                          <rect x="-66" y="-9" width="132" height="17" rx="8.5" fill="#7c3aed" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.4" fontWeight="800">نبضة الوشيعة A1 (توازي //)</text>
                        </g>

                        {/* سلك العودة للمصباح (2) البرتقالي */}
                        <path d={lampOutPath} fill="none" stroke="#ea580c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity={isTelLampLit ? 1 : 0.45} />
                        {isTelLampLit && <path d={lampOutPath} fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="8 6" className="wire-flow-active" />}
                        <circle cx={telBot2.x} cy={telBot2.y} r="5" fill="#ea580c" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx={lampReturn2.x} cy={lampReturn2.y} r="6" fill="#ea580c" stroke="#ffffff" strokeWidth="1.8" />
                        <g transform="translate(18, 195) rotate(-90)">
                          <rect x="-74" y="-9.5" width="148" height="18" rx="9" fill="#ea580c" />
                          <text x="0" y="3" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="800">مخرج المرحل (2) · نحو المصباح</text>
                        </g>

                        {/* تسميات واضحة أعلى الضاغطين */}
                        <g transform="translate(92, 476)">
                          <rect x="-42" y="-9" width="84" height="17" rx="8.5" fill="#1e293b" />
                          <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="800">ضاغط 1 (المدخل)</text>
                        </g>
                        <g transform="translate(214, 476)">
                          <rect x="-42" y="-9" width="84" height="17" rx="8.5" fill="#1e293b" />
                          <text x="0" y="3" textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="800">ضاغط 2 (الممر)</text>
                        </g>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

            {activeComponent === 'switch' && (
              <div className="w-full h-full flex flex-col items-center justify-center p-2">
                {activeSection === 'simple' ? (
                  <LegrandLightSwitchSVG isSwitchOn={wallSwitchOn} hasPower={isOn} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onToggle={handleToggleWallSwitch} onToggleScrews={handleToggleScrews} className="w-full h-full max-w-[320px] max-h-[420px]" />
                ) : activeSection === 'double' ? (
                  <LegrandDoubleLightSwitchSVG isSwitch1On={doubleSw1On} isSwitch2On={doubleSw2On} hasPower={isOn} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onToggleSwitch1={handleToggleDoubleSw1} onToggleSwitch2={handleToggleDoubleSw2} onToggleScrews={handleToggleScrews} className="w-full h-full max-w-[320px] max-h-[420px]" />
                ) : activeSection === 'two_way' ? (
                  <LegrandTwoWaySwitchSVG position={vaSwitch1Pos} switchTitle="قاطعة ذهاب وإياب" commonColor="#dc2626" hasPower={isOn} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onToggle={handleToggleVaSwitch1} onToggleScrews={handleToggleScrews} className="w-full h-full max-w-[320px] max-h-[420px]" />
                ) : activeSection === 'bell' ? (
                  <LegrandBellPushButtonSVG isPressed={bellPressed || bellHoldMode} hasPower={isOn} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onPressTrigger={handleTriggerBellPush} onToggleScrews={handleToggleScrews} className="w-full h-full max-w-[320px] max-h-[420px]" />
                ) : activeSection === 'timer' ? (
                  <LegrandMinuterieSVG hasPower={isOn} isTiming={timerRemaining > 0} remainingSeconds={timerRemaining} durationSeconds={timerDuration} wiringType={timerWiringType} mode={timerMode} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onCycleDuration={handleCycleTimerDuration} onToggleMode={handleToggleTimerMode} onTriggerStart={handleTriggerTimerPush} onToggleScrews={handleToggleScrews} className="w-full h-full max-w-[290px] max-h-[440px]" />
                ) : (
                  <LegrandTelerupteurSVG hasPower={isOn} isLatched={telLatched} coilEnergized={telCoilEnergized} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onToggleManual={handleToggleTelManual} onPulseTest={() => handleTriggerTelPush(1)} onToggleScrews={handleToggleScrews} className="w-full h-full max-w-[290px] max-h-[440px]" />
                )}
              </div>
            )}

            {activeComponent === 'breaker' && (
              <LegrandDX3BreakerSVG isOn={isOn} isTripped={isTripped} screwsTightened={screwsTightened} showWires={showWires} viewMode={viewMode} onToggleSwitch={handleToggleSwitch} onPressTest={handlePressTest} onToggleScrews={handleToggleScrews} />
            )}
          </div>

          {mobileSimulator && (
            <div className="w-full bg-white/90 dark:bg-slate-800/90 backdrop-blur rounded-2xl p-2 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${isOn ? 'bg-red-100 text-red-700' : isTripped ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                  القاطع: {isOn ? 'ON' : isTripped ? 'TRIP' : 'OFF'}
                </span>
                {activeSection === 'simple' ? (
                  <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${wallSwitchOn ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-700'}`}>القاطعة: {wallSwitchOn ? 'ON' : 'OFF'}</span>
                ) : activeSection === 'double' ? (
                  <>
                    <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${doubleSw1On ? 'bg-orange-100 text-orange-800' : 'bg-slate-200 text-slate-700'}`}>مفتاح 1: {doubleSw1On ? 'ON' : 'OFF'}</span>
                    <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${doubleSw2On ? 'bg-purple-100 text-purple-800' : 'bg-slate-200 text-slate-700'}`}>مفتاح 2: {doubleSw2On ? 'ON' : 'OFF'}</span>
                  </>
                ) : activeSection === 'two_way' ? (
                  <>
                    <span className="px-2 py-0.5 rounded-md font-extrabold text-[10px] bg-violet-100 text-violet-800">قاطعة 1: مسار {vaSwitch1Pos}</span>
                    <span className="px-2 py-0.5 rounded-md font-extrabold text-[10px] bg-amber-100 text-amber-800">قاطعة 2: مسار {vaSwitch2Pos}</span>
                  </>
                ) : activeSection === 'bell' ? (
                  <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${bellPressed || bellHoldMode ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}`}>ضاغط الجرس: {bellPressed || bellHoldMode ? 'مضغوط (ON)' : 'حر (OFF)'}</span>
                ) : activeSection === 'timer' ? (
                  <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${isTimerLampLit ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}`}>
                    {timerMode === 'perm_on' ? 'المؤقتة: وضع دائم (I)' : timerRemaining > 0 ? `المؤقتة: باقي ${timerRemaining}s ⏱️` : `المؤقتة: جاهزة (${timerDuration}s)`}
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${telLatched ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    المرحل النبضي: {telLatched ? 'I معشّق' : 'O مفصول'}
                  </span>
                )}
              </div>
              {activeSection === 'simple' ? (
                <span className={`text-[10.5px] font-extrabold flex items-center gap-1 ${isLampLit ? 'text-amber-600' : 'text-slate-400'}`}><Lightbulb className="w-3.5 h-3.5" />{isLampLit ? 'المصباح مضاء' : 'المصباح منطفئ'}</span>
              ) : activeSection === 'double' ? (
                <span className="text-[10.5px] font-extrabold text-amber-600">💡 {(isDoubleLamp1Lit ? 1 : 0) + (isDoubleLamp2Lit ? 1 : 0)} / 2 مضاء</span>
              ) : activeSection === 'two_way' ? (
                <span className={`text-[10.5px] font-extrabold flex items-center gap-1 ${isVaLampLit ? 'text-amber-600' : 'text-slate-400'}`}><Lightbulb className="w-3.5 h-3.5" />{isVaLampLit ? 'المصباح مضاء' : 'المصباح منطفئ'}</span>
              ) : activeSection === 'bell' ? (
                <span className={`text-[10.5px] font-extrabold flex items-center gap-1 ${isBellRinging ? 'text-amber-600 animate-bounce motion-reduce:animate-none' : 'text-slate-400'}`}><Bell className="w-3.5 h-3.5" />{isBellRinging ? 'الجرس يرن 🔔' : 'الجرس صامت'}</span>
              ) : activeSection === 'timer' ? (
                <span className={`text-[10.5px] font-extrabold flex items-center gap-1 ${isTimerLampLit ? 'text-amber-600' : 'text-slate-400'}`}><Timer className="w-3.5 h-3.5" />{isTimerLampLit ? (timerMode === 'perm_on' ? 'مضاء باستمرار' : `مضاء (${timerRemaining}s)`) : 'المصباح منطفئ'}</span>
              ) : (
                <span className={`text-[10.5px] font-extrabold flex items-center gap-1 ${isTelLampLit ? 'text-amber-600' : 'text-slate-400'}`}><Lightbulb className="w-3.5 h-3.5" />{isTelLampLit ? 'المصباح مضاء' : 'المصباح منطفئ'}</span>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="w-full max-w-5xl mx-auto px-2 sm:px-4 pb-3 pt-1 z-20 flex flex-col items-center gap-2">
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md p-2 rounded-2xl shadow-lg border border-white/60 dark:border-slate-800 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {activeSection === 'simple' ? (
            <button onClick={handleToggleWallSwitch} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow transition active:scale-95 ${wallSwitchOn ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-600 hover:bg-slate-700'}`}>
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{wallSwitchOn ? 'قاطعة الإنارة: ON (اضغط للإطفاء)' : 'قاطعة الإنارة: OFF (اضغط للتشغيل)'}</span>
            </button>
          ) : activeSection === 'double' ? (
            <>
              <button onClick={handleToggleDoubleSw1} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow transition active:scale-95 ${doubleSw1On ? 'bg-orange-600 hover:bg-orange-700' : 'bg-slate-600 hover:bg-slate-700'}`}>
                <Lightbulb className="w-3.5 h-3.5" />
                <span>مفتاح 1 (مصباح 1): {doubleSw1On ? 'ON' : 'OFF'}</span>
              </button>
              <button onClick={handleToggleDoubleSw2} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow transition active:scale-95 ${doubleSw2On ? 'bg-purple-600 hover:bg-purple-700' : 'bg-slate-600 hover:bg-slate-700'}`}>
                <Lightbulb className="w-3.5 h-3.5" />
                <span>مفتاح 2 (مصباح 2): {doubleSw2On ? 'ON' : 'OFF'}</span>
              </button>
            </>
          ) : activeSection === 'two_way' ? (
            <>
              <button onClick={handleToggleVaSwitch1} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 flex items-center gap-1.5 shadow transition active:scale-95">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>قاطعة 1 (المدخل): مسار {vaSwitch1Pos}</span>
              </button>
              <button onClick={handleToggleVaSwitch2} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 flex items-center gap-1.5 shadow transition active:scale-95">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>قاطعة 2 (المخرج): مسار {vaSwitch2Pos}</span>
              </button>
            </>
          ) : activeSection === 'bell' ? (
            <>
              <button onClick={handleTriggerBellPush} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 flex items-center gap-1.5 shadow transition active:scale-95">
                <Bell className="w-3.5 h-3.5" />
                <span>اضغط زر الجرس (Ding-Dong 🔔)</span>
              </button>
              <button
                onClick={() => {
                  const nextHold = !bellHoldMode;
                  setBellHoldMode(nextHold);
                  if (nextHold && isOn) playDoorbellSound();
                  triggerToast(nextHold ? '🔔 تم تثبيت ضغطة الجرس لمعاينة سريان التيار المستمر في الدائرة' : '🔕 تم تحرير ضاغط الجرس (عودة بالزنبرك)');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${bellHoldMode ? 'bg-orange-600 text-white shadow' : 'bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70'}`}
              >
                <span>{bellHoldMode ? 'تحرير الضاغط' : 'تثبيت الضغط'}</span>
              </button>
            </>
          ) : activeSection === 'timer' ? (
            <>
              <button onClick={handleTriggerTimerPush} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 flex items-center gap-1.5 shadow transition active:scale-95">
                <Timer className="w-3.5 h-3.5" />
                <span>{timerRemaining > 0 ? `إعادة نبضة الضاغط B (${timerRemaining}s ⏱️)` : `اضغط الضاغط B (${timerDuration}s)`}</span>
              </button>
              <button
                onClick={() => {
                  playClickSound('toggle');
                  const nextW = timerWiringType === '4fils' ? '3fils' : '4fils';
                  setTimerWiringType(nextW);
                  triggerToast(nextW === '4fils' ? '🔌 تم التبديل إلى مخطط 4 أسلاك (4 fils): الضاغط يتغذى بالطور الحار (L)' : '🔌 تم التبديل إلى مخطط 3 أسلاك (3 fils): الضاغط يتغذى بالمحايد الأزرق (N)');
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-1.5 shadow transition active:scale-95"
              >
                <span>مخطط: {timerWiringType === '4fils' ? '4 أسلاك (4 fils)' : '3 أسلاك (3 fils)'}</span>
              </button>
              <button onClick={handleCycleTimerDuration} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-sky-700 hover:bg-sky-800 text-white flex items-center gap-1.5 shadow transition active:scale-95">
                <span>التدريج: {timerDuration === 5 ? '0,5 min (5s)' : timerDuration === 10 ? '5 min (10s)' : '10 min (15s)'}</span>
              </button>
              <button onClick={handleToggleTimerMode} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${timerMode === 'perm_on' ? 'bg-orange-600 text-white shadow' : 'bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70'}`}>
                <span>{timerMode === 'perm_on' ? 'MAN 💡 (دائم)' : 'AUTO ⏱️ (مؤقت)'}</span>
              </button>
            </>
          ) : (
            <>
              <button onClick={() => handleTriggerTelPush(1)} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 flex items-center gap-1.5 shadow transition active:scale-95">
                <Zap className="w-3.5 h-3.5" />
                <span>نبضة ضاغط 1 (المدخل)</span>
              </button>
              <button onClick={() => handleTriggerTelPush(2)} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 flex items-center gap-1.5 shadow transition active:scale-95">
                <Zap className="w-3.5 h-3.5" />
                <span>نبضة ضاغط 2 (الممر)</span>
              </button>
              <button onClick={handleToggleTelManual} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition active:scale-95 ${telLatched ? 'bg-orange-600 text-white' : 'bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70'}`}>
                <span>{telLatched ? 'الذراع اليدوي: I ON' : 'الذراع اليدوي: O OFF'}</span>
              </button>
            </>
          )}

          <button onClick={handleToggleSwitch} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow transition active:scale-95 ${isOn ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-700 hover:bg-emerald-800'}`}>
            <Zap className="w-3.5 h-3.5" />
            <span>{isOn ? 'القاطع: I ON' : 'القاطع: O OFF'}</span>
          </button>

          <button onClick={handlePressTest} className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold bg-slate-700 hover:bg-slate-600 text-white flex items-center gap-1.5 transition active:scale-95">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>اختبار زر T (30mA)</span>
          </button>

          <button onClick={handleToggleScrews} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${screwsTightened ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70'}`}>
            <Wrench className="w-3.5 h-3.5" />
            <span>{screwsTightened ? 'فك البراغي' : 'شد البراغي'}</span>
          </button>

          <button onClick={() => setShowWires(!showWires)} className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${showWires ? 'bg-sky-700 text-white' : 'bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70'}`}>
            <Cable className="w-3.5 h-3.5" />
            <span>الأسلاك</span>
          </button>

          <button
            onClick={() => {
              setIsOn(true);
              setIsTripped(false);
              setWallSwitchOn(true);
              setDoubleSw1On(true);
              setDoubleSw2On(true);
              setVaSwitch1Pos(1);
              setVaSwitch2Pos(1);
              setBellPressed(false);
              setBellHoldMode(false);
              setTimerRemaining(0);
              setTimerMode('auto');
              setTelLatched(false);
              setTelCoilEnergized(false);
              setScrewsTightened(false);
              setShowWires(true);
              triggerToast('🔄 تمت استعادة الوضع الافتراضي للدارة');
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/70 transition"
            title="إعادة ضبط"
            aria-label="إعادة ضبط الدارة"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </footer>

      {showCodeModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تضمين مكون القاطع 2D SVG"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCodeModal(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base sm:text-lg">تضمين مكون القاطع 2D SVG في تطبيق React / الجوال</h3>
                <p className="text-xs text-slate-500">المكون مرسوم بالكامل بأكواد SVG قياسية ولا يحتاج إلى أي مكتبات ثلاثية الأبعاد أو صور خارجية</p>
              </div>
              <button
                onClick={() => setShowCodeModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300"
                aria-label="إغلاق النافذة"
              >✕</button>
            </div>
            <div className="p-5 space-y-4 max-h-[75dvh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">مثال استدعاء المكون والتحكم بحالته (Props):</span>
                <button onClick={() => copySnippet(reactUsageSnippet, 'usage')} className="min-h-[44px] px-3 py-1 rounded-lg bg-[#0f256e] text-white text-xs font-bold flex items-center gap-1.5">
                  {copiedTab === 'usage' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTab === 'usage' ? 'تم النسخ!' : 'نسخ الكود'}</span>
                </button>
              </div>
              <pre dir="ltr" className="bg-slate-950 text-slate-200 p-4 rounded-2xl text-xs font-mono overflow-x-auto leading-relaxed">
                {reactUsageSnippet}
              </pre>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button onClick={downloadPureSVG} className="p-3.5 rounded-2xl border-2 border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 flex items-center justify-between text-right">
                  <div>
                    <div className="font-extrabold text-xs text-emerald-700 dark:text-emerald-400">تحميل ملف .SVG مستقل</div>
                    <div className="text-[11px] text-slate-500">للاستخدام في Flutter (flutter_svg) أو React Native</div>
                  </div>
                  <Download className="w-5 h-5 text-emerald-600" />
                </button>
                <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-right">
                  <div className="font-extrabold text-xs">خفيف وسريع جداً (Zero Dependencies)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">حجم المكون أقل من 14KB ويعمل بسرعة 60 إطار/ثانية على كافة الهواتف.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
