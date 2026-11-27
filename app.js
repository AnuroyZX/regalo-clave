// Cartas Secretas — cliente privado para amigos
const API = "/.netlify/functions/api";
const $ = (id) => document.getElementById(id);
const ACTIVE_KEY = "rc_active_v2";
const REVEAL_KEY = "rc_revealed_v2";
const BLANK_LINE_COUNT = 15;

let group = null;
let me = null;
let sessionToken = "";
let revealData = null;
let letterMode = "written"; // "written" | "blank"
let letterDirty = false;
let currentScreen = "screen-welcome";
let pollTimer = null;
let backupLoaded = false;
let backupOpen = false;
let backupPairings = [];

const letterState = {
  style: "classic",
  title: "",
  greeting: "",
  body: "",
  closing: "",
  signature: "",
  blankSalutation: true,
};

// Ilustraciones vectoriales detalladas con volumen, brillos, bayas, luces, esferas y galletas
const CORNER_CLASSIC = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M5 48C10 34 15 24 26 14M5 36C12 29 19 23 30 18M18 5C23 15 30 20 44 21M10 14C19 15 27 13 38 7" stroke="#166534" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M9 28C4 22 7 15 14 15C14 8 22 5 28 10C26 17 20 22 14 23C15 26 13 29 9 28Z" fill="#15803d" stroke="#0c3520" stroke-width="1.3"/>
  <circle cx="17" cy="18" r="3.4" fill="#dc2626"/><circle cx="22.5" cy="14" r="3" fill="#b91c1c"/><circle cx="15" cy="23.5" r="2.8" fill="#b91c1c"/>
  <circle cx="16" cy="17" r=".9" fill="#fecaca"/><circle cx="21.8" cy="13" r=".8" fill="#fecaca"/>
  <line x1="36" y1="8" x2="36" y2="17" stroke="#c89634" stroke-width="1.4"/>
  <circle cx="36" cy="22" r="5.2" fill="#d9a441" stroke="#926c15" stroke-width="1.2"/>
  <circle cx="34.4" cy="20.2" r="1.4" fill="#fef3c7"/>
</svg>`;

const CORNER_CANDY = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M8 38C16 34 24 27 30 18M18 8C23 16 28 22 39 24" stroke="#15803d" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M13 47V22C13 13 25 13 25 22V26" stroke="#b91c1c" stroke-width="7" stroke-linecap="round"/>
  <path d="M13 47V22C13 13 25 13 25 22V26" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-dasharray="4 4"/>
  <circle cx="35" cy="15" r="7.5" fill="#fff" stroke="#b91c1c" stroke-width="1.6"/>
  <path d="M35 8V22M28 15H42M30 10L40 20M40 10L30 20" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>
  <circle cx="35" cy="15" r="2.2" fill="#dc2626"/>
</svg>`;

const CORNER_SNOW = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M6 44C12 32 18 22 28 12M12 6C20 14 28 19 42 20" stroke="#14532d" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M8 40L14 34M12 30L19 25M20 10L26 16" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"/>
  <g transform="translate(22 22)">
    <path d="M0-14V14M-12-7L12 7M12-7L-12 7" stroke="#2563eb" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M-3-10L0-7L3-10M-3 10L0 7L3 10M-10-3L-6-3.5L-7.5-7.5M10 3L6 3.5L7.5 7.5" stroke="#3b82f6" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="2.6" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.3"/>
  </g>
  <circle cx="44" cy="12" r="2.4" fill="#bfdbfe"/><circle cx="11" cy="52" r="2" fill="#93c5fd"/><circle cx="39" cy="27" r="1.8" fill="#bfdbfe"/>
</svg>`;

const CORNER_VINTAGE = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M4 54V12C4 7.6 7.6 4 12 4H54" stroke="#8c5a2b" stroke-width="2"/>
  <path d="M9 44V14C9 11.2 11.2 9 14 9H44" stroke="#b08642" stroke-width="1.1"/>
  <path d="M12 29C9 22 13 15 20 16C20 10 27 8 32 13C29 19 23 23 17 24C18 27 16 29 12 29Z" fill="#4d7c0f" fill-opacity=".28" stroke="#3f6212" stroke-width="1.3"/>
  <circle cx="21" cy="20" r="2.8" fill="#991b1b"/><circle cx="25.5" cy="17" r="2.5" fill="#7f1d1d"/><circle cx="19.5" cy="24.5" r="2.3" fill="#991b1b"/>
</svg>`;

const CORNER_PINE = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M5 49C10 34 18 21 31 11M14 5C21 15 32 21 47 22M7 33C15 28 21 24 27 19" stroke="#14532d" stroke-width="2.3" stroke-linecap="round"/>
  <ellipse cx="18" cy="24" rx="6.5" ry="9" transform="rotate(-35 18 24)" fill="#78350f" stroke="#451a03" stroke-width="1.2"/>
  <path d="M13 20C17 21 20 21 23 19M14 25C18 26 21 26 24 24M16 29C19 30 22 29 24 28" stroke="#d97706" stroke-width="1.1" stroke-linecap="round"/>
  <circle cx="29" cy="16" r="3.2" fill="#dc2626"/><circle cx="34" cy="19" r="2.8" fill="#b91c1c"/><circle cx="27" cy="21.5" r="2.6" fill="#dc2626"/>
</svg>`;

const CORNER_STARLIGHT = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M4 44V8C4 5.8 5.8 4 8 4H44" stroke="#d9a441" stroke-width="1.6"/>
  <path d="M22 14C15 16 14 27 23 29C18 27 18 18 22 14Z" fill="#f6d47c" stroke="#b7791f" stroke-width="1.2"/>
  <path d="M37 12L39.2 17.5L45 18L40.4 21.6L41.8 27.3L37 24.2L32.2 27.3L33.6 21.6L29 18L34.8 17.5Z" fill="#f6d47c" stroke="#b7791f" stroke-width="1.1"/>
  <path d="M16 38L17.4 41.5L21 42L18 44.3L19 48L16 45.8L13 48L14 44.3L11 42L14.6 41.5Z" fill="#d9a441"/>
  <circle cx="28" cy="34" r="1.8" fill="#d9a441"/><circle cx="48" cy="14" r="1.8" fill="#d9a441"/>
</svg>`;

const CORNER_GINGER = `<svg viewBox="0 0 64 64" fill="none">
  <g transform="translate(22 22)">
    <path d="M0-14L4-5L14-4L6.5 3L8.5 13L0 8L-8.5 13L-6.5 3L-14-4L-4-5Z" fill="#c27838" stroke="#7c2d12" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M0-10L2.8-3.6L9.8-2.8L4.5 2L6 9L0 5.5L-6 9L-4.5 2L-9.8-2.8L-2.8-3.6Z" stroke="#fff8ec" stroke-width="1.3" stroke-dasharray="2 2"/>
    <circle cx="0" cy="0" r="2" fill="#dc2626"/>
  </g>
  <rect x="7" y="39" width="20" height="5" rx="2.5" transform="rotate(-28 7 39)" fill="#9a3412" stroke="#5c1d08" stroke-width="1"/>
  <circle cx="41" cy="13" r="3" fill="#dc2626"/><circle cx="46" cy="16" r="2.6" fill="#15803d"/>
</svg>`;

const CORNER_GALA = `<svg viewBox="0 0 64 64" fill="none">
  <path d="M4 52V4H52M10 46V10H46" stroke="#c89634" stroke-width="1.6"/>
  <path d="M16 32V16H32" stroke="#18181b" stroke-width="1.2"/>
  <line x1="25" y1="16" x2="25" y2="26" stroke="#c89634" stroke-width="1.2"/>
  <polygon points="25,26 31,34 25,42 19,34" fill="#f6d47c" stroke="#926c15" stroke-width="1.3"/>
  <polygon points="25,29 28,34 25,39 22,34" fill="#fffdf7"/>
  <circle cx="40" cy="18" r="2" fill="#c89634"/><circle cx="18" cy="40" r="2" fill="#c89634"/>
</svg>`;

const TOP_CLASSIC = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M12 10Q130 28 248 10" stroke="#15803d" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M38 14L30 22M64 17L58 25M104 20L98 28M156 20L162 28M196 17L202 25M222 14L230 22" stroke="#166534" stroke-width="1.8" stroke-linecap="round"/>
  <line x1="78" y1="18" x2="78" y2="25" stroke="#c89634" stroke-width="1.4"/>
  <circle cx="78" cy="31" r="6.5" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.2"/><circle cx="76" cy="29" r="1.7" fill="#fecaca"/>
  <line x1="130" y1="20" x2="130" y2="26" stroke="#c89634" stroke-width="1.5"/>
  <circle cx="130" cy="33.5" r="7.8" fill="#d9a441" stroke="#926c15" stroke-width="1.2"/><circle cx="127.5" cy="31" r="2" fill="#fef3c7"/>
  <line x1="182" y1="18" x2="182" y2="25" stroke="#c89634" stroke-width="1.4"/>
  <circle cx="182" cy="31" r="6.5" fill="#15803d" stroke="#0c3520" stroke-width="1.2"/><circle cx="180" cy="29" r="1.7" fill="#bbf7d0"/>
</svg>`;

const TOP_CANDY = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M16 14Q130 28 244 14" stroke="#b91c1c" stroke-width="2" stroke-linecap="round"/>
  <circle cx="62" cy="19" r="7" fill="#fff" stroke="#b91c1c" stroke-width="1.5"/><path d="M62 12V26M55 19H69" stroke="#dc2626" stroke-width="2"/>
  <circle cx="198" cy="19" r="7" fill="#fff" stroke="#15803d" stroke-width="1.5"/><path d="M198 12V26M191 19H205" stroke="#15803d" stroke-width="2"/>
  <path d="M130 21C118 11 106 16 112 24C116 29 124 26 130 22C136 26 144 29 148 24C154 16 142 11 130 21Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.2"/>
  <path d="M126 24L120 37M134 24L140 37" stroke="#b91c1c" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="130" cy="22" r="3" fill="#f6d47c"/>
</svg>`;

const TOP_SNOW = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M18 12Q130 26 242 12" stroke="#60a5fa" stroke-width="1.6" stroke-dasharray="4 3"/>
  <g transform="translate(76 26)"><path d="M0-9V9M-8-4.5L8 4.5M8-4.5L-8 4.5" stroke="#2563eb" stroke-width="1.7" stroke-linecap="round"/><circle cx="0" cy="0" r="2" fill="#93c5fd"/></g>
  <g transform="translate(184 26)"><path d="M0-9V9M-8-4.5L8 4.5M8-4.5L-8 4.5" stroke="#2563eb" stroke-width="1.7" stroke-linecap="round"/><circle cx="0" cy="0" r="2" fill="#93c5fd"/></g>
  <path d="M122 25C122 19 126 15 130 15C134 15 138 19 138 25L140 30H120Z" fill="#bfdbfe" stroke="#1e40af" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="130" cy="32.5" r="2.2" fill="#1e40af"/><circle cx="130" cy="13.5" r="1.8" fill="#1e40af"/>
</svg>`;

const TOP_VINTAGE = `<svg viewBox="0 0 260 42" fill="none">
  <path d="M16 26H86M174 26H244" stroke="#b08642" stroke-width="1.3"/>
  <g transform="translate(94 8) scale(.75)">
    <path d="M6 26C10 31 24 31 32 25L36 16H18L15 24H8Z" fill="#7c2d12"/>
    <path d="M4 33H36C40 33 42 29 40 27" stroke="#6b2d1f" stroke-width="2" stroke-linecap="round"/>
    <path d="M34 22L54 18M56 17L65 13L69 17L64 23H57Z" stroke="#6b2d1f" stroke-width="1.8" stroke-linecap="round" fill="#8c5a2b" fill-opacity=".35"/>
    <path d="M66 13L69 7M68 10L72 9M82 17L91 13L95 17L90 23H83Z" stroke="#6b2d1f" stroke-width="1.8" stroke-linecap="round" fill="#8c5a2b" fill-opacity=".35"/>
    <path d="M92 13L95 7M94 10L98 9M65 19L82 18" stroke="#6b2d1f" stroke-width="1.6" stroke-linecap="round"/>
  </g>
</svg>`;

const TOP_PINE = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M18 22H98M162 22H242" stroke="#14532d" stroke-width="1.3" opacity=".55"/>
  <circle cx="130" cy="22" r="14" stroke="#15803d" stroke-width="5.5" stroke-dasharray="5 2"/>
  <circle cx="130" cy="22" r="11" stroke="#0c3520" stroke-width="1.2"/>
  <circle cx="120" cy="16" r="2.2" fill="#dc2626"/><circle cx="141" cy="18" r="2.2" fill="#dc2626"/><circle cx="124" cy="31" r="2.2" fill="#dc2626"/>
  <path d="M130 33C125 29 122 33 126 36L130 34L134 36C138 33 135 29 130 33Z" fill="#dc2626"/>
</svg>`;

const TOP_STARLIGHT = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M10 10Q70 24 130 14Q190 24 250 10" stroke="#1e293b" stroke-width="1.6"/>
  <circle cx="44" cy="19" r="5" fill="#f87171" opacity=".35"/><path d="M44 13L47 17C47 21 41 21 41 17Z" fill="#ef4444" stroke="#991b1b" stroke-width="1"/>
  <circle cx="88" cy="21" r="5" fill="#fde047" opacity=".45"/><path d="M88 15L91 19C91 23 85 23 85 19Z" fill="#facc15" stroke="#a16207" stroke-width="1"/>
  <circle cx="130" cy="17" r="6" fill="#60a5fa" opacity=".35"/><path d="M130 11L133.5 15.5C133.5 20 126.5 20 126.5 15.5Z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1"/>
  <circle cx="172" cy="21" r="5" fill="#4ade80" opacity=".35"/><path d="M172 15L175 19C175 23 169 23 169 19Z" fill="#22c55e" stroke="#14532d" stroke-width="1"/>
  <circle cx="216" cy="19" r="5" fill="#fde047" opacity=".45"/><path d="M216 13L219 17C219 21 213 21 213 17Z" fill="#f59e0b" stroke="#92400e" stroke-width="1"/>
</svg>`;

const TOP_GINGER = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M18 22H76M184 22H242" stroke="#d97706" stroke-width="1.4" stroke-dasharray="3 3"/>
  <g transform="translate(96 22)">
    <path d="M0-11L3.2-3.5L11-2.8L5 2.5L6.8 10L0 6L-6.8 10L-5 2.5L-11-2.8L-3.2-3.5Z" fill="#c27838" stroke="#7c2d12" stroke-width="1.2"/>
    <circle cx="0" cy="0" r="1.8" fill="#fff8ec"/>
  </g>
  <g transform="translate(130 22)">
    <circle cx="0" cy="-7" r="5" fill="#c27838" stroke="#7c2d12" stroke-width="1.2"/>
    <path d="M-8-1H8C11-1 11 4 7 4H5L7 14C7.5 16 4 17 3 14L0 8L-3 14C-4 17-7.5 16-7 14L-5 4H-7C-11 4-11-1-8-1Z" fill="#c27838" stroke="#7c2d12" stroke-width="1.2"/>
    <circle cx="0" cy="3" r="1.2" fill="#dc2626"/><circle cx="0" cy="6.5" r="1.2" fill="#15803d"/>
  </g>
  <g transform="translate(164 22)">
    <path d="M0 9C-8 3-11-3-6-7C-3-9 0-6 0-4C0-6 3-9 6-7C11-3 8 3 0 9Z" fill="#c27838" stroke="#7c2d12" stroke-width="1.2"/>
    <circle cx="0" cy="-1" r="1.6" fill="#fff8ec"/>
  </g>
</svg>`;

const TOP_GALA = `<svg viewBox="0 0 260 44" fill="none">
  <path d="M16 14H94M166 14H244" stroke="#c89634" stroke-width="1.4"/>
  <line x1="94" y1="14" x2="94" y2="23" stroke="#c89634" stroke-width="1.2"/><circle cx="94" cy="27" r="4" fill="#f6d47c" stroke="#926c15" stroke-width="1"/>
  <line x1="166" y1="14" x2="166" y2="23" stroke="#c89634" stroke-width="1.2"/><circle cx="166" cy="27" r="4" fill="#f6d47c" stroke="#926c15" stroke-width="1"/>
  <polygon points="130,5 140,19 130,35 120,19" fill="#f6d47c" stroke="#926c15" stroke-width="1.4"/>
  <polygon points="130,10 135,19 130,29 125,19" fill="#fffdf7"/>
</svg>`;

const BOTTOM_HOLLY = `<svg viewBox="0 0 170 24" fill="none">
  <path d="M8 12H62M108 12H162" stroke="#c89634" stroke-width="1.2" opacity=".65"/>
  <path d="M85 12C79 6 72 7 70 12C75 15 80 15 85 12ZM85 12C91 6 98 7 100 12C95 15 90 15 85 12Z" fill="#15803d" stroke="#0c3520" stroke-width="1.1"/>
  <circle cx="85" cy="13.5" r="2.5" fill="#dc2626"/><circle cx="81.5" cy="15.5" r="2" fill="#b91c1c"/><circle cx="88.5" cy="15.5" r="2" fill="#b91c1c"/>
</svg>`;

const BOTTOM_SNOW = `<svg viewBox="0 0 170 24" fill="none">
  <path d="M10 12H58M112 12H160" stroke="#60a5fa" stroke-width="1.2" stroke-dasharray="3 3"/>
  <path d="M85 4V20M78 8L92 16M92 8L78 16" stroke="#2563eb" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="68" cy="12" r="2.2" fill="#93c5fd"/><circle cx="102" cy="12" r="2.2" fill="#93c5fd"/>
</svg>`;

const BOTTOM_STAR = `<svg viewBox="0 0 170 24" fill="none">
  <path d="M10 12H64M106 12H160" stroke="#d9a441" stroke-width="1.2"/>
  <path d="M85 3L87.5 9.2L94 9.7L89 14L90.5 20.5L85 17L79.5 20.5L81 14L76 9.7L82.5 9.2Z" fill="#f6d47c" stroke="#926c15" stroke-width="1.1"/>
  <circle cx="71" cy="12" r="2" fill="#d9a441"/><circle cx="99" cy="12" r="2" fill="#d9a441"/>
</svg>`;

const WATERMARK_TREE = `<svg viewBox="0 0 200 200" fill="none">
  <path d="M100 24L134 68H116L148 114H124L162 162H38L76 114H52L84 68H66L100 24Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
  <path d="M76 74Q100 90 124 74M62 118Q100 138 138 118" stroke="currentColor" stroke-width="3" stroke-dasharray="4 4"/>
  <circle cx="92" cy="64" r="4.5" fill="currentColor"/><circle cx="110" cy="96" r="4.5" fill="currentColor"/><circle cx="82" cy="136" r="5" fill="currentColor"/><circle cx="122" cy="144" r="5" fill="currentColor"/>
  <rect x="88" y="162" width="24" height="22" rx="3" stroke="currentColor" stroke-width="4"/>
  <path d="M100 8L104 16L113 17L106.5 22.5L108.5 31L100 26L91.5 31L93.5 22.5L87 17L96 16Z" fill="currentColor"/>
</svg>`;

const WATERMARK_CANDY = `<svg viewBox="0 0 200 200" fill="none">
  <g transform="rotate(-24 100 100)"><path d="M84 168V66C84 44 120 44 120 66V78" stroke="currentColor" stroke-width="14" stroke-linecap="round"/><path d="M77 95L91 84M77 120L91 109M77 145L91 134" stroke="#fff" stroke-width="4.5"/></g>
  <g transform="rotate(24 100 100)"><path d="M84 168V66C84 44 120 44 120 66V78" stroke="currentColor" stroke-width="14" stroke-linecap="round"/><path d="M77 95L91 84M77 120L91 109M77 145L91 134" stroke="#fff" stroke-width="4.5"/></g>
  <path d="M100 104C82 88 66 96 74 110C80 118 92 114 100 108C108 114 120 118 126 110C134 96 118 88 100 104Z" fill="currentColor" stroke="currentColor" stroke-width="3"/>
</svg>`;

const WATERMARK_SNOW = `<svg viewBox="0 0 200 200" fill="none">
  <path d="M100 16V184M27 58L173 142M173 58L27 142" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M84 34L100 50L116 34M84 166L100 150L116 166M42 74L60 77L53 58M158 126L140 123L147 142M147 58L140 77L158 74M53 142L60 123L42 126" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <polygon points="100,72 124,86 124,114 100,128 76,114 76,86" stroke="currentColor" stroke-width="3.5" fill="currentColor" fill-opacity=".12"/>
</svg>`;

const WATERMARK_POSTMARK = `<svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="78" stroke="currentColor" stroke-width="4.5" stroke-dasharray="10 6"/><circle cx="100" cy="100" r="60" stroke="currentColor" stroke-width="2.2"/><path d="M40 84H160M40 116H160" stroke="currentColor" stroke-width="2.2"/><text x="100" y="72" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="bold" fill="currentColor">POLO NORTE</text><text x="100" y="105" text-anchor="middle" font-family="Georgia,serif" font-size="16" font-weight="bold" fill="currentColor">★ NAVIDAD ★</text><text x="100" y="138" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-weight="bold" fill="currentColor">CORREO SECRETO</text></svg>`;

const WATERMARK_WREATH = `<svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="104" r="62" stroke="currentColor" stroke-width="18" stroke-dasharray="14 7"/><circle cx="100" cy="104" r="46" stroke="currentColor" stroke-width="2.4"/><path d="M100 36L82 22L88 44ZM100 36L118 22L112 44Z" fill="currentColor"/><circle cx="100" cy="38" r="6" fill="currentColor"/><circle cx="52" cy="86" r="5" fill="currentColor"/><circle cx="148" cy="86" r="5" fill="currentColor"/><circle cx="64" cy="150" r="5" fill="currentColor"/><circle cx="136" cy="150" r="5" fill="currentColor"/></svg>`;

const WATERMARK_STAR = `<svg viewBox="0 0 200 200" fill="none"><path d="M100 12L114 78L180 56L122 100L180 144L114 122L100 188L86 122L20 144L78 100L20 56L86 78Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><circle cx="100" cy="100" r="20" stroke="currentColor" stroke-width="3.5"/><circle cx="44" cy="40" r="4" fill="currentColor"/><circle cx="158" cy="44" r="4" fill="currentColor"/><circle cx="154" cy="158" r="4" fill="currentColor"/><circle cx="42" cy="154" r="4" fill="currentColor"/></svg>`;

const WATERMARK_GINGER = `<svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="52" r="26" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="5.5"/><path d="M72 80H128C154 80 158 106 134 108L124 108L138 168C141 180 120 184 116 170L100 132L84 170C80 184 59 180 62 168L76 108L66 108C42 106 46 80 72 80Z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="5.5" stroke-linejoin="round"/><circle cx="91" cy="48" r="3.5" fill="currentColor"/><circle cx="109" cy="48" r="3.5" fill="currentColor"/><path d="M90 60Q100 68 110 60" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="100" cy="96" r="4.5" fill="currentColor"/><circle cx="100" cy="114" r="4.5" fill="currentColor"/><path d="M62 94L70 100L76 94M124 94L130 100L138 94" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;

const WATERMARK_GALA = `<svg viewBox="0 0 200 200" fill="none"><polygon points="100,18 168,58 168,142 100,182 32,142 32,58" stroke="currentColor" stroke-width="4"/><polygon points="100,34 154,66 154,134 100,166 46,134 46,66" stroke="currentColor" stroke-width="2"/><path d="M100 58L110 88L142 90L116 110L125 140L100 122L75 140L84 110L58 90L90 88Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="3.8" stroke-linejoin="round"/></svg>`;

const LETTER_STYLES = {
  classic: {
    kicker: "CORREO NAVIDEÑO SECRETO",
    defaultTitle: "¡Feliz Navidad!",
    topSvg: TOP_CLASSIC,
    cornerSvg: CORNER_CLASSIC,
    bottomSvg: BOTTOM_HOLLY,
    watermarkSvg: WATERMARK_TREE,
  },
  candy: {
    kicker: "TALLER DE SANTA · EDICIÓN FESTIVA",
    defaultTitle: "Dulce Navidad",
    topSvg: TOP_CANDY,
    cornerSvg: CORNER_CANDY,
    bottomSvg: BOTTOM_HOLLY,
    watermarkSvg: WATERMARK_CANDY,
  },
  snow: {
    kicker: "POLO NORTE · INVIERNO MÁGICO",
    defaultTitle: "Noche Nevada",
    topSvg: TOP_SNOW,
    cornerSvg: CORNER_SNOW,
    bottomSvg: BOTTOM_SNOW,
    watermarkSvg: WATERMARK_SNOW,
  },
  vintage: {
    kicker: "CORREO AÉREO DEL POLO NORTE",
    defaultTitle: "Postal Navideña",
    topSvg: TOP_VINTAGE,
    cornerSvg: CORNER_VINTAGE,
    bottomSvg: BOTTOM_STAR,
    watermarkSvg: WATERMARK_POSTMARK,
    stampText: "POLO NORTE · DIC",
  },
  pine: {
    kicker: "DESDE EL BOSQUE NEVADO",
    defaultTitle: "Magia de Navidad",
    topSvg: TOP_PINE,
    cornerSvg: CORNER_PINE,
    bottomSvg: BOTTOM_HOLLY,
    watermarkSvg: WATERMARK_WREATH,
  },
  starlight: {
    kicker: "BAJO LA ESTRELLA DE NAVIDAD",
    defaultTitle: "Noche de Estrellas",
    topSvg: TOP_STARLIGHT,
    cornerSvg: CORNER_STARLIGHT,
    bottomSvg: BOTTOM_STAR,
    watermarkSvg: WATERMARK_STAR,
  },
  ginger: {
    kicker: "HORNEADA EN DICIEMBRE",
    defaultTitle: "Navidad con Cariño",
    topSvg: TOP_GINGER,
    cornerSvg: CORNER_GINGER,
    bottomSvg: BOTTOM_HOLLY,
    watermarkSvg: WATERMARK_GINGER,
  },
  gala: {
    kicker: "EDICIÓN DE GALA · NAVIDAD",
    defaultTitle: "Felices Fiestas",
    topSvg: TOP_GALA,
    cornerSvg: CORNER_GALA,
    bottomSvg: BOTTOM_STAR,
    watermarkSvg: WATERMARK_GALA,
  },
};

function ico(id, cls = "") {
  return `<svg class="ico ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
}

function monogram(codeName) {
  const words = String(codeName || "").trim().split(/\s+/).filter((w) => w.length > 2);
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  return String(codeName || "?").slice(0, 2).toUpperCase();
}

function loadActive() {
  try { return JSON.parse(localStorage.getItem(ACTIVE_KEY) || "null"); } catch { return null; }
}
function saveActive(data) {
  try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(data)); } catch {}
}
function clearActive() {
  try { localStorage.removeItem(ACTIVE_KEY); } catch {}
}

function getRevealMap() {
  try { return JSON.parse(localStorage.getItem(REVEAL_KEY) || "{}"); } catch { return {}; }
}
function isLocallyRevealed() {
  if (!group || !me) return false;
  const v = group.drawVersion || 1;
  return Boolean(getRevealMap()[`${group.code}:${me.id}:v${v}`]);
}
function markLocallyRevealed() {
  if (!group || !me) return;
  const v = group.drawVersion || 1;
  const map = getRevealMap();
  map[`${group.code}:${me.id}:v${v}`] = true;
  try { localStorage.setItem(REVEAL_KEY, JSON.stringify(map)); } catch {}
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2700);
}

async function api(action, opts = {}) {
  const url = opts.query ? `${API}/${action}?${new URLSearchParams(opts.query)}` : `${API}/${action}`;
  const res = await fetch(url, {
    method: opts.method || "GET",
    headers: { "Content-Type": "application/json" },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || "Algo salió mal");
  return data;
}

function copyText(text, msg) {
  const done = () => toast(msg || "Copiado");
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  else fallbackCopy(text, done);
}

function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); done(); } catch { toast("No se pudo copiar"); }
  ta.remove();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// --- Copos de nieve ---
function makeSnow() {
  const container = $("snowfall");
  if (!container) return;
  const shapes = ["❄", "❅", "❆", "•"];
  for (let i = 0; i < 40; i++) {
    const f = document.createElement("span");
    f.className = "snowflake";
    f.textContent = shapes[Math.floor(Math.random() * shapes.length)];
    const size = 8 + Math.random() * 14;
    const fall = 9 + Math.random() * 14;
    const sway = 2 + Math.random() * 3;
    f.style.left = (Math.random() * 100).toFixed(2) + "vw";
    f.style.fontSize = size.toFixed(0) + "px";
    f.style.opacity = (0.35 + Math.random() * 0.55).toFixed(2);
    f.style.animationDuration = fall.toFixed(1) + "s, " + sway.toFixed(1) + "s";
    f.style.animationDelay = (-Math.random() * fall).toFixed(1) + "s, 0s";
    container.appendChild(f);
  }
}

// --- Navegación y hojas ---
function show(id, back = false) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active", "slide-back"));
  const el = $(id);
  el.classList.add("active");
  if (back) el.classList.add("slide-back");
  currentScreen = id;
  window.scrollTo({ top: 0 });
  $("btn-topbar-session").classList.toggle("hidden", !(group && me));
  clearInterval(pollTimer);
  if (id === "screen-group" && !group?.drawn) {
    pollTimer = setInterval(refreshGroup, 10000);
  }
}

function openSheet(id) { $(id).classList.add("open"); }
function closeSheets() { document.querySelectorAll(".sheet").forEach((s) => s.classList.remove("open")); }
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeSheets));
document.querySelectorAll(".sheet").forEach((s) => s.addEventListener("click", (e) => { if (e.target === s) closeSheets(); }));

function resetOrgUi() {
  backupLoaded = false;
  backupOpen = false;
  backupPairings = [];
  $("org-pairings-list").classList.add("hidden");
  $("btn-toggle-backup").innerHTML = `${ico("ic-eye")} Ver asignaciones y temáticas (solo nombres clave)`;
  $("org-reset-details").open = false;
  $("reset-pin").value = "";
  $("reset-result").classList.add("hidden");
  $("reset-member").innerHTML = `<option value="">Cargando amigos...</option>`;
}

$("btn-topbar-session").addEventListener("click", async () => {
  if (!group || !me) return;
  if (!confirm("¿Salir de este grupo en este dispositivo? Puedes volver cuando quieras con el código, tu nombre y tu clave.")) return;
  const tok = sessionToken;
  sessionToken = "";
  group = null;
  me = null;
  revealData = null;
  letterDirty = false;
  resetOrgUi();
  clearActive();
  $("resume-box").classList.add("hidden");
  show("screen-welcome", true);
  if (tok) api("logout", { method: "POST", body: { token: tok } }).catch(() => {});
});

// --- Pantalla de configuración ---
function setSetupMode(mode) {
  const titles = { create: "Crea tu grupo", join: "Únete al grupo", reenter: "Entra a tu grupo" };
  $("setup-title").textContent = titles[mode] || "Configuración";
  $("form-create").classList.toggle("hidden", mode !== "create");
  $("form-join").classList.toggle("hidden", mode !== "join");
  $("form-reenter").classList.toggle("hidden", mode !== "reenter");
}

$("btn-go-create").addEventListener("click", () => { setSetupMode("create"); show("screen-setup"); });
$("btn-go-join").addEventListener("click", () => { setSetupMode("join"); show("screen-setup"); });
$("btn-go-reenter").addEventListener("click", () => { setSetupMode("reenter"); show("screen-setup"); });
$("btn-back-welcome").addEventListener("click", () => show("screen-welcome", true));

function enterSession(data, showCodenameModal = false) {
  group = data.group;
  me = data.me;
  sessionToken = data.sessionToken;
  revealData = null;
  letterDirty = false;
  resetOrgUi();
  saveActive({
    token: sessionToken,
    code: group.code,
    groupName: group.name,
    codeName: me.codeName,
    participantId: me.id,
  });
  renderGroup();
  show("screen-group");
  if (showCodenameModal) {
    $("sheet-codename-value").textContent = me.codeName;
    openSheet("sheet-codename");
  }
}

$("btn-create").addEventListener("click", async () => {
  const name = $("g-name").value.trim();
  const organizerName = $("g-organizer").value.trim();
  const pin = $("g-pin").value.trim();
  if (!name || !organizerName) return toast("Escribe el nombre del grupo y tu nombre");
  if (pin.length < 4 || pin.length > 20) return toast("Tu clave secreta debe tener de 4 a 20 caracteres");
  try {
    const data = await api("create", {
      method: "POST",
      body: { name, date: $("g-date").value, organizerName, pin },
    });
    enterSession(data, true);
  } catch (e) { toast(e.message); }
});

$("btn-join").addEventListener("click", async () => {
  const code = $("j-code").value.trim().toUpperCase();
  const name = $("j-name").value.trim();
  const pin = $("j-pin").value.trim();
  if (!code || !name) return toast("Escribe el código del grupo y tu nombre");
  if (pin.length < 4 || pin.length > 20) return toast("Tu clave secreta debe tener de 4 a 20 caracteres");
  try {
    const data = await api("join", {
      method: "POST",
      body: { code, name, pin },
    });
    enterSession(data, true);
  } catch (e) { toast(e.message); }
});

$("btn-reenter").addEventListener("click", async () => {
  const code = $("r-code").value.trim().toUpperCase();
  const name = $("r-name").value.trim();
  const pin = $("r-pin").value.trim();
  if (!code || !name || !pin) return toast("Escribe código, tu nombre y tu clave");
  try {
    const data = await api("reenter", {
      method: "POST",
      body: { code, name, pin },
    });
    enterSession(data, false);
    toast(`¡Bienvenido de nuevo, ${data.me.codeName}!`);
  } catch (e) { toast(e.message); }
});

$("btn-forget-local").addEventListener("click", () => {
  clearActive();
  $("resume-box").classList.add("hidden");
  if (sessionToken) api("logout", { method: "POST", body: { token: sessionToken } }).catch(() => {});
  sessionToken = "";
});

// --- Grupo ---
async function refreshGroup() {
  if (!group) return;
  try {
    const data = await api("group", { query: { code: group.code, token: sessionToken } });
    group = data.group;
    if (data.me) me = data.me;
    renderGroup();
    if (group.drawn) clearInterval(pollTimer);
  } catch { /* sin conexión momentánea */ }
}

function renderGroup() {
  if (!group) return;
  $("grp-name").innerHTML = `${ico("ic-tree")} ${escapeHtml(group.name)}`;
  const bits = [];
  if (group.date) bits.push(`Fecha: ${group.date}`);
  bits.push(`${group.participants.length} amigo(s)`);
  bits.push(`${group.themesCount || 0} temáticas`);
  bits.push(group.drawn ? "Sorteo realizado" : "Esperando sorteo");
  $("grp-meta").textContent = bits.join(" · ");
  $("grp-code").textContent = group.code;

  if (me) {
    $("my-codename").textContent = me.codeName;
    $("my-codename-wrap").classList.remove("hidden");
  } else {
    $("my-codename-wrap").classList.add("hidden");
  }

  $("grp-wait-msg").classList.toggle("hidden", group.drawn);
  $("btn-go-letter-top").classList.toggle("hidden", !group.drawn);

  $("participants").innerHTML = group.participants.length === 0
    ? "<p>Aún no hay amigos en el grupo.</p>"
    : group.participants.map((p) => `
      <div class="person">
        <div class="avatar">${escapeHtml(monogram(p.codeName))}</div>
        <div>
          <b>${escapeHtml(p.codeName)}${group.drawn && p.hasLetterDraft ? `<span class="status-pill">Carta lista</span>` : ""}</b>
          <span>${group.drawn ? "Participando en el sorteo" : "Listo para el sorteo"}</span>
        </div>
      </div>`).join("");

  const isOrg = group.isOrganizer === true;
  $("organizer-card").classList.toggle("hidden", !isOrg);
  if (isOrg) {
    $("org-pre-draw").classList.toggle("hidden", group.drawn);
    $("org-backup").classList.toggle("hidden", !group.drawn);
    $("btn-draw-demo").classList.toggle("hidden", group.drawn || !group.demoEnabled);
    if (!group.drawn) renderOrganizerThemes();
  }

  $("btn-draw").disabled = group.participants.length < 3 || group.drawn || (group.themesCount || 0) < 1;
}

function renderOrganizerThemes() {
  const themes = Array.isArray(group.themes) ? group.themes : [];
  $("org-themes-summary").textContent = `Ver o editar temáticas (${themes.length})`;
  $("org-themes-warn").classList.toggle("hidden", themes.length >= group.participants.length);

  $("org-themes-list").innerHTML = themes.map((t) => {
    const exHtml = (t.examples || []).slice(0, 2)
      .map((ex) => `<span class="theme-ex">Ej: ${escapeHtml(ex)}</span>`)
      .join("");
    return `
    <div class="theme-item">
      <div>
        <b>${escapeHtml(t.icon || "🎄")} ${escapeHtml(t.title)}</b>
        ${t.prompt ? `<span>${escapeHtml(t.prompt)}</span>` : ""}
        ${exHtml}
      </div>
      <button type="button" class="t-del" data-tid="${escapeHtml(t.id)}" title="Quitar temática">✕</button>
    </div>`;
  }).join("");
}

$("org-themes-list").addEventListener("click", async (e) => {
  const btn = e.target.closest(".t-del");
  if (!btn || !group || group.drawn) return;
  try {
    const data = await api("themes", {
      method: "POST",
      body: { code: group.code, token: sessionToken, op: "remove", themeId: btn.dataset.tid },
    });
    group = data.group;
    renderGroup();
    toast("Temática eliminada");
  } catch (err) { toast(err.message); }
});

$("btn-add-theme").addEventListener("click", async () => {
  if (!group) return;
  const title = $("t-title").value.trim();
  const prompt = $("t-prompt").value.trim();
  const example = $("t-example").value.trim();
  const icon = $("t-icon").value || "🎄";
  if (!title) return toast("Escribe el título de la temática");
  try {
    const data = await api("themes", {
      method: "POST",
      body: {
        code: group.code,
        token: sessionToken,
        op: "add",
        theme: { icon, title, prompt, examples: example ? [example] : [] },
      },
    });
    group = data.group;
    $("t-title").value = "";
    $("t-prompt").value = "";
    $("t-example").value = "";
    renderGroup();
    toast("Temática agregada");
  } catch (err) { toast(err.message); }
});

$("btn-reset-themes").addEventListener("click", async () => {
  if (!group || !confirm("¿Restaurar la lista predeterminada de temáticas navideñas?")) return;
  try {
    const data = await api("themes", {
      method: "POST",
      body: { code: group.code, token: sessionToken, op: "reset" },
    });
    group = data.group;
    renderGroup();
    toast("Lista restaurada");
  } catch (err) { toast(err.message); }
});

$("btn-draw").addEventListener("click", async () => {
  if (!group) return;
  if (!confirm("¿Hacer el sorteo secreto ahora? Cada amigo recibirá su destinatario y una temática al azar, y ya no podrán unirse más personas.")) return;
  try {
    const data = await api("draw", {
      method: "POST",
      body: { code: group.code, token: sessionToken },
    });
    group = data.group;
    renderGroup();
    toast("¡Sorteo hecho! Ya pueden revelar sus cartas");
    await openLetterScreen();
  } catch (err) { toast(err.message); }
});

$("btn-draw-demo").addEventListener("click", async () => {
  if (!group) return;
  try {
    const data = await api("draw", {
      method: "POST",
      body: { code: group.code, token: sessionToken, demo: true },
    });
    group = data.group;
    renderGroup();
    toast("Sorteo de prueba listo (con amigos ficticios)");
    await openLetterScreen();
  } catch (err) { toast(err.message); }
});

// --- Respaldo del organizador (solo nombres clave y temáticas) ---
$("btn-toggle-backup").addEventListener("click", async () => {
  if (!group || !group.drawn) return;
  backupOpen = !backupOpen;
  if (!backupOpen) {
    $("org-pairings-list").classList.add("hidden");
    $("btn-toggle-backup").innerHTML = `${ico("ic-eye")} Ver asignaciones y temáticas (solo nombres clave)`;
    return;
  }
  try {
    const data = await api("organizer-summary", {
      method: "POST",
      body: { code: group.code, token: sessionToken },
    });
    backupPairings = data.pairings || [];
    backupLoaded = true;
  } catch (err) {
    backupOpen = false;
    return toast(err.message);
  }
  renderBackupPairings();
  $("org-pairings-list").classList.remove("hidden");
  $("btn-toggle-backup").innerHTML = `${ico("ic-eye")} Ocultar asignaciones`;
});

$("btn-reopen").addEventListener("click", async () => {
  if (!group) return;
  if (!confirm("¿Reabrir el grupo? Se borrará el sorteo actual para que puedan entrar más amigos o editar temáticas, y luego podrás volver a sortear.")) return;
  try {
    const data = await api("reopen", {
      method: "POST",
      body: { code: group.code, token: sessionToken },
    });
    group = data.group;
    revealData = null;
    resetOrgUi();
    renderGroup();
    toast("Grupo reabierto: ya pueden unirse amigos o editar temáticas");
  } catch (err) {
    toast(err.message);
  }
});

$("btn-redraw").addEventListener("click", async () => {
  if (!group) return;
  if (!confirm("¿Rehacer el sorteo ahora? Se volverán a asignar al azar todos los destinatarios y temáticas.")) return;
  try {
    const data = await api("draw", {
      method: "POST",
      body: { code: group.code, token: sessionToken, redraw: true },
    });
    group = data.group;
    revealData = null;
    resetOrgUi();
    renderGroup();
    toast("¡Nuevo sorteo realizado!");
    await openLetterScreen();
  } catch (err) {
    toast(err.message);
  }
});

function renderBackupPairings() {
  $("org-pairings-list").innerHTML = backupPairings.map((item, idx) => `
    <div class="pairing-item">
      <div>
        <b>${escapeHtml(item.giverCodeName)} → ${escapeHtml(item.recipientCodeName)}</b>
        <span>${escapeHtml(item.theme.icon || "🎄")} ${escapeHtml(item.theme.title)}</span>
      </div>
      <button type="button" class="pairing-copy" data-pidx="${idx}">${ico("ic-copy")} Copiar</button>
    </div>`).join("");
}

$("org-pairings-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".pairing-copy");
  if (!btn) return;
  const item = backupPairings[Number(btn.dataset.pidx)];
  if (!item) return;
  const msg =
    `🎄 Recordatorio para ${item.giverCodeName}:\n` +
    `Te toca escribirle a: ${item.recipientCodeName}\n` +
    `Temática: ${item.theme.icon || "🎄"} ${item.theme.title}` +
    (item.theme.prompt ? `\n${item.theme.prompt}` : "");
  copyText(msg, "Recordatorio copiado");
});

// --- Restablecer clave de un amigo (sin spoilers) ---
$("org-reset-details").addEventListener("toggle", async () => {
  if (!$("org-reset-details").open || !group) return;
  try {
    const data = await api("organizer-members", {
      method: "POST",
      body: { code: group.code, token: sessionToken },
    });
    const list = data.members || [];
    $("reset-member").innerHTML = list.length === 0
      ? `<option value="">Sin participantes</option>`
      : `<option value="">Elige un amigo...</option>` +
        list.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`).join("");
  } catch (err) {
    toast(err.message);
  }
});

$("btn-gen-pin").addEventListener("click", () => {
  const words = ["pino", "reno", "nieve", "estrella", "duende", "ponche", "trineo", "velas"];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(10 + Math.random() * 90);
  $("reset-pin").value = `${w}${n}`;
});

$("btn-do-reset-pin").addEventListener("click", async () => {
  if (!group) return;
  const participantId = $("reset-member").value;
  const newPin = $("reset-pin").value.trim();
  if (!participantId) return toast("Elige a quién le quieres cambiar la clave");
  if (newPin.length < 4 || newPin.length > 20) return toast("La nueva clave debe tener de 4 a 20 caracteres");
  try {
    const data = await api("organizer-reset-pin", {
      method: "POST",
      body: { code: group.code, token: sessionToken, participantId, newPin },
    });
    const url = `${location.origin}${location.pathname}`;
    $("reset-msg").textContent =
      `🔑 Nueva clave para ${data.memberName}:\n\n` +
      `Entra en: ${url}\n` +
      `Toca "Ya estoy en el grupo"\n` +
      `Código: ${group.code}\n` +
      `Nombre: ${data.memberName}\n` +
      `Clave nueva: ${newPin}`;
    $("reset-result").classList.remove("hidden");
    toast("Clave actualizada");
  } catch (err) {
    toast(err.message);
  }
});

$("btn-copy-reset").addEventListener("click", () => {
  const txt = $("reset-msg").textContent;
  if (txt) copyText(txt, "Mensaje copiado");
});

$("btn-copy-code").addEventListener("click", () => group && copyText(group.code, "Código copiado"));
$("btn-invite").addEventListener("click", () => {
  if (!group) return;
  const url = `${location.origin}${location.pathname}?g=${group.code}`;
  $("invite-text").textContent =
    `✉️🎄 ¡Te invito a nuestro intercambio secreto de cartas navideñas!\n\n` +
    `Grupo: ${group.name}\nCódigo: ${group.code}\n` +
    (group.date ? `Fecha: ${group.date}\n` : "") +
    `\nEntra aquí y únete con el código:\n${url}\n\nCada quien recibe un nombre clave secreto y una temática al azar para su carta.`;
  openSheet("sheet-invite");
});
$("btn-copy-invite").addEventListener("click", () => copyText($("invite-text").textContent, "Invitación copiada"));

$("btn-go-letter-top").addEventListener("click", openLetterScreen);
$("btn-back-group").addEventListener("click", () => show("screen-group", true));

// --- Estudio de Revelación, Carta y Sobre Imprimible ---
async function openLetterScreen() {
  if (!group || !group.drawn) return;
  show("screen-letter");

  const targetVersion = group.drawVersion || 1;
  if (!revealData || revealData.drawVersion !== targetVersion) {
    try {
      revealData = await api("reveal", {
        method: "POST",
        body: { code: group.code, token: sessionToken },
      });
      initLetterFromReveal();
    } catch (err) {
      toast(err.message);
      return;
    }
  }

  const alreadyRevealed = isLocallyRevealed();
  $("flip").classList.toggle("flipped", alreadyRevealed);
  $("reveal-details").classList.toggle("hidden", !alreadyRevealed);
  $("letter-controls").classList.toggle("hidden", !alreadyRevealed);
  $("letter-preview-wrap").classList.toggle("hidden", !alreadyRevealed);
}

function renderRevealTheme() {
  if (!revealData) return;
  const { theme } = revealData;
  const freeCount = Number(revealData.availableThemesCount || 0);
  $("reveal-theme-badge").textContent = `${theme.icon || "🎄"} ${theme.title}`;
  $("reveal-theme-title").textContent = `Temática al azar: ${theme.icon || "🎄"} ${theme.title}`;
  $("reveal-theme-prompt").textContent = theme.prompt || "Dale tu propio toque creativo con esta temática.";

  const exList = $("reveal-theme-examples");
  const examples = Array.isArray(theme.examples) ? theme.examples.filter(Boolean) : [];
  exList.classList.toggle("hidden", examples.length === 0);
  exList.innerHTML = examples.map((ex) => `<li>${escapeHtml(ex)}</li>`).join("");

  $("l-body").placeholder = `Escribe tu felicitación navideña divertida con temática "${theme.title}"...`;
  $("btn-reroll-theme").disabled = freeCount <= 0;
  $("reroll-note").textContent = freeCount > 0
    ? `Queda(n) ${freeCount} temática(s) libre(s) sin asignar en el grupo.`
    : "Ya no quedan temáticas libres sin usar en el grupo.";
}

function initLetterFromReveal() {
  const { recipient, letter, rules } = revealData;
  $("reveal-who").textContent = recipient.codeName;
  renderRevealTheme();

  const activeRules = Array.isArray(rules) && rules.length ? rules : [
    "La carta debe tener el tono de felicitación navideña",
    "Debe ser divertida",
    "Debe ser llevada en físico, escrita a mano o impresa",
    "Se sugiere añadir un dibujito",
  ];
  $("reveal-rules").innerHTML = activeRules.map((r) => `<li>${escapeHtml(r)}</li>`).join("");

  const hasSavedDraft = Boolean(letter && (letter.body || letter.greeting || letter.closing || letter.signature || letter.title));
  letterState.style = LETTER_STYLES[letter?.style] ? letter.style : "classic";
  letterState.title = letter?.title || "";
  letterState.greeting = hasSavedDraft ? (letter.greeting || "") : `Querido/a ${recipient.codeName},`;
  letterState.body = letter?.body || "";
  letterState.closing = hasSavedDraft ? (letter.closing || "") : "Con mucho cariño navideño,";
  letterState.signature = hasSavedDraft ? (letter.signature || "") : (me?.codeName ? me.codeName : "Tu amigo secreto");
  letterState.blankSalutation = true;
  letterDirty = false;

  $("l-title").value = letterState.title;
  $("l-greeting").value = letterState.greeting;
  $("l-body").value = letterState.body;
  $("l-closing").value = letterState.closing;
  $("l-signature").value = letterState.signature;
  $("opt-blank-salutation").checked = letterState.blankSalutation;
  $("l-count").textContent = `${letterState.body.length} / 4000`;

  setLetterMode("written");
  setLetterStyle(letterState.style);
  renderBlankLines();
  renderLetterPreview();
}

$("flip").addEventListener("click", () => {
  const flipped = $("flip").classList.toggle("flipped");
  if (flipped) {
    markLocallyRevealed();
    $("reveal-details").classList.remove("hidden");
    $("letter-controls").classList.remove("hidden");
    $("letter-preview-wrap").classList.remove("hidden");
  }
});

$("btn-reroll-theme").addEventListener("click", async () => {
  if (!group || !group.drawn || !revealData) return;
  if (!confirm("¿Cambiar tu temática por otra al azar que nadie esté usando?")) return;
  $("btn-reroll-theme").disabled = true;
  try {
    const data = await api("reroll-theme", {
      method: "POST",
      body: { code: group.code, token: sessionToken },
    });
    revealData.theme = data.theme;
    revealData.availableThemesCount = data.availableThemesCount;
    renderRevealTheme();
    toast("¡Nueva temática asignada!");
  } catch (err) {
    toast(err.message);
    renderRevealTheme();
  }
});

function setLetterMode(mode) {
  letterMode = mode === "blank" ? "blank" : "written";
  $("mode-written").classList.toggle("active", letterMode === "written");
  $("mode-blank").classList.toggle("active", letterMode === "blank");

  $("editor-written").classList.toggle("hidden", letterMode !== "written");
  $("editor-blank").classList.toggle("hidden", letterMode !== "blank");
  $("pl-written-content").classList.toggle("hidden", letterMode !== "written");
  $("pl-blank-content").classList.toggle("hidden", letterMode !== "blank");
  renderLetterPreview();
}

function setLetterStyle(style) {
  const key = LETTER_STYLES[style] ? style : "classic";
  letterState.style = key;
  const cfg = LETTER_STYLES[key];
  const sheet = $("printable-letter");
  Object.keys(LETTER_STYLES).forEach((s) => sheet.classList.remove(`theme-${s}`));
  sheet.classList.add(`theme-${key}`);

  document.querySelectorAll("#style-pills .style-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.style === key);
  });

  $("pl-kicker").textContent = cfg.kicker;
  $("pl-ornament-top").innerHTML = cfg.topSvg;
  $("pl-ornament-bottom").innerHTML = cfg.bottomSvg;
  $("pl-watermark").innerHTML = cfg.watermarkSvg;
  $("pl-corners").innerHTML =
    `<div class="letter-corner lc-tl">${cfg.cornerSvg}</div>` +
    `<div class="letter-corner lc-tr">${cfg.cornerSvg}</div>` +
    `<div class="letter-corner lc-bl">${cfg.cornerSvg}</div>` +
    `<div class="letter-corner lc-br">${cfg.cornerSvg}</div>` +
    (cfg.stampText ? `<div class="letter-stamp">${escapeHtml(cfg.stampText)}</div>` : "");

  $("l-title").placeholder = `Ej. ${cfg.defaultTitle} (deja vacío para usar el del diseño)`;
  renderLetterPreview();
}

function renderBlankLines() {
  const container = $("pl-blank-lines");
  if (!container || container.childElementCount === BLANK_LINE_COUNT) return;
  container.innerHTML = Array.from({ length: BLANK_LINE_COUNT }, () => `<div class="blank-line"></div>`).join("");
}

function renderLetterPreview() {
  if (!revealData) return;
  const { recipient, date, groupName } = revealData;
  const cfg = LETTER_STYLES[letterState.style] || LETTER_STYLES.classic;

  $("pl-group-title").textContent = letterState.title.trim() || cfg.defaultTitle;
  $("pl-date").textContent = date ? `Navidad · ${date}` : "Edición navideña secreta";
  $("pl-footer").textContent = `✦ ${groupName || "Cartas Secretas"} · De amigo secreto a amigo secreto ✦`;

  // Regla: "Para:" siempre visible y la temática nunca se imprime en la carta
  $("pl-recipient").textContent = recipient.codeName;

  $("pl-greeting").textContent = letterState.greeting;
  $("pl-body").textContent = letterState.body || "(Tu mensaje aparecerá aquí mientras escribes...)";
  $("pl-body").style.opacity = letterState.body ? "1" : "0.45";
  $("pl-closing").textContent = letterState.closing;
  $("pl-signature").textContent = letterState.signature;

  $("pl-blank-top").classList.toggle("hidden", !letterState.blankSalutation);
  $("pl-blank-bottom").classList.toggle("hidden", !letterState.blankSalutation);
  const blankSalSpan = $("pl-blank-top").querySelector("span");
  if (blankSalSpan) {
    blankSalSpan.textContent = `Querido/a ${recipient.codeName},`;
  }
}

$("mode-written").addEventListener("click", () => setLetterMode("written"));
$("mode-blank").addEventListener("click", () => setLetterMode("blank"));

document.querySelectorAll("#style-pills .style-pill").forEach((b) => {
  b.addEventListener("click", () => {
    setLetterStyle(b.dataset.style);
    letterDirty = true;
  });
});

$("opt-blank-salutation").addEventListener("change", (e) => {
  letterState.blankSalutation = e.target.checked;
  renderLetterPreview();
});

[
  ["l-title", "title"],
  ["l-greeting", "greeting"],
  ["l-body", "body"],
  ["l-closing", "closing"],
  ["l-signature", "signature"],
].forEach(([id, key]) => {
  $(id).addEventListener("input", (e) => {
    letterState[key] = e.target.value;
    letterDirty = true;
    if (key === "body") $("l-count").textContent = `${letterState.body.length} / 4000`;
    renderLetterPreview();
  });
});

async function saveLetter(quiet = false) {
  if (!group || !group.drawn) return;
  try {
    await api("letter", {
      method: "POST",
      body: {
        code: group.code,
        token: sessionToken,
        style: letterState.style,
        title: letterState.title,
        greeting: letterState.greeting,
        body: letterState.body,
        closing: letterState.closing,
        signature: letterState.signature,
      },
    });
    letterDirty = false;
    if (!quiet) toast("Borrador guardado");
  } catch (err) {
    if (!quiet) toast(err.message);
  }
}

async function printCurrent() {
  if (letterMode === "written" && letterDirty) {
    await saveLetter(true);
  }
  const prevTitle = document.title;
  const targetName = revealData?.recipient?.codeName || "amigo secreto";
  document.title = letterMode === "blank"
    ? `Plantilla navideña - ${targetName}`
    : `Carta navideña para ${targetName}`;
  window.print();
  setTimeout(() => { document.title = prevTitle; }, 400);
}

$("btn-save-letter").addEventListener("click", () => saveLetter(false));
$("btn-print-written").addEventListener("click", printCurrent);
$("btn-print-blank").addEventListener("click", printCurrent);

function showResumeOption(grpData, meData, token) {
  $("resume-box").classList.remove("hidden");
  $("btn-resume").innerHTML = `${ico("ic-tree")} Continuar en "${escapeHtml(grpData.name)}" como ${escapeHtml(meData.codeName)}`;
  $("btn-resume").onclick = () => {
    group = grpData;
    me = meData;
    sessionToken = token;
    saveActive({
      token,
      code: grpData.code,
      groupName: grpData.name,
      codeName: meData.codeName,
      participantId: meData.id,
    });
    renderGroup();
    show("screen-group");
  };
}

// --- Inicio ---
(async function init() {
  makeSnow();
  renderBlankLines();

  const params = new URLSearchParams(location.search);
  const urlCode = (params.get("g") || "").trim().toUpperCase();
  if (urlCode) {
    setSetupMode("join");
    $("j-code").value = urlCode;
    show("screen-setup");
    return;
  }

  const saved = loadActive();
  if (saved?.code && saved?.token) {
    try {
      const data = await api("group", { query: { code: saved.code, token: saved.token } });
      if (data.me) {
        showResumeOption(data.group, data.me, saved.token);
        return;
      }
      clearActive();
    } catch { /* intenta respaldo por IP */ }
  }

  try {
    const auto = await api("auto-session");
    if (auto.found && auto.group && auto.me && auto.sessionToken) {
      sessionToken = auto.sessionToken;
      showResumeOption(auto.group, auto.me, auto.sessionToken);
    }
  } catch { /* sin sesión previa por IP */ }
})();
