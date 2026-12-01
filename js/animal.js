// Dessin des animaux de Lunoo en SVG (endormis ou réveillés), tous sur le même gabarit 200 × 200.
import { PALETTES, ANIMALS } from './data.js';
import { pop } from './sound.js';

const DARK = '#1F2250';

const SHAPES = {
  hibou: (b, l) => `
    <path d="M50 70 L58 30 L84 58 Z" fill="${b}"/><path d="M150 70 L142 30 L116 58 Z" fill="${b}"/>
    <ellipse cx="100" cy="120" rx="64" ry="70" fill="${b}"/><ellipse cx="100" cy="150" rx="36" ry="36" fill="${l}"/>
    <path d="M93 120 L107 120 L100 132 Z" fill="#F5C451"/>`,
  renard: (b, l) => `
    <path d="M46 84 L56 22 L94 62 Z" fill="${b}"/><path d="M154 84 L144 22 L106 62 Z" fill="${b}"/>
    <ellipse cx="100" cy="118" rx="68" ry="60" fill="${b}"/>
    <path d="M36 122 Q66 176 100 180 Q134 176 164 122 Q134 142 100 142 Q66 142 36 122 Z" fill="${l}"/>
    <circle cx="100" cy="142" r="8" fill="${DARK}"/>`,
  lapin: (b, l) => `
    <ellipse cx="74" cy="48" rx="15" ry="42" fill="${b}"/><ellipse cx="126" cy="48" rx="15" ry="42" fill="${b}"/>
    <ellipse cx="74" cy="50" rx="6" ry="28" fill="${l}"/><ellipse cx="126" cy="50" rx="6" ry="28" fill="${l}"/>
    <circle cx="100" cy="124" r="60" fill="${b}"/><ellipse cx="100" cy="146" rx="24" ry="18" fill="${l}"/>
    <ellipse cx="100" cy="137" rx="6" ry="4" fill="#E98A9A"/>`,
  ours: (b, l) => `
    <circle cx="50" cy="66" r="22" fill="${b}"/><circle cx="150" cy="66" r="22" fill="${b}"/>
    <circle cx="50" cy="66" r="11" fill="${l}"/><circle cx="150" cy="66" r="11" fill="${l}"/>
    <circle cx="100" cy="120" r="64" fill="${b}"/><ellipse cx="100" cy="146" rx="30" ry="22" fill="${l}"/>
    <ellipse cx="100" cy="137" rx="9" ry="6" fill="${DARK}"/>`,
  chat: (b, l) => `
    <path d="M42 82 L52 30 L88 60 Z" fill="${b}"/><path d="M158 82 L148 30 L112 60 Z" fill="${b}"/>
    <ellipse cx="100" cy="120" rx="66" ry="58" fill="${b}"/><ellipse cx="100" cy="148" rx="30" ry="20" fill="${l}"/>
    <path d="M94 134 L106 134 L100 141 Z" fill="#E98A9A"/>
    <path d="M38 132 L70 136 M38 146 L70 142 M162 132 L130 136 M162 146 L130 142" stroke="${DARK}" stroke-width="3" stroke-linecap="round"/>`,
  canard: (b, l) => `
    <path d="M92 52 Q100 30 112 44 Q104 46 102 56 Z" fill="${b}"/>
    <ellipse cx="44" cy="146" rx="20" ry="30" fill="${b}" transform="rotate(-24 44 146)"/><ellipse cx="156" cy="146" rx="20" ry="30" fill="${b}" transform="rotate(24 156 146)"/>
    <circle cx="100" cy="116" r="64" fill="${b}"/>
    <ellipse cx="100" cy="146" rx="34" ry="15" fill="${l}"/><path d="M70 146 Q100 152 130 146" stroke="#C9682E" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="130" r="8" fill="#F6A6A6" opacity=".7"/><circle cx="138" cy="130" r="8" fill="#F6A6A6" opacity=".7"/>`,
  coq: (b, l) => `
    <circle cx="80" cy="58" r="15" fill="#E2574C"/><circle cx="100" cy="48" r="18" fill="#E2574C"/><circle cx="120" cy="58" r="15" fill="#E2574C"/>
    <path d="M150 120 Q190 90 178 150 Q168 140 160 150 Z" fill="#3BA776"/><path d="M152 132 Q186 120 176 166 Z" fill="#2E3270"/>
    <ellipse cx="100" cy="122" rx="60" ry="64" fill="${b}"/><ellipse cx="100" cy="160" rx="36" ry="24" fill="${l}"/>
    <path d="M88 130 L112 130 L100 150 Z" fill="#F5C451"/><ellipse cx="100" cy="160" rx="8" ry="12" fill="#E2574C"/>`,
  grenouille: (b, l) => `
    <circle cx="76" cy="92" r="26" fill="${b}"/><circle cx="124" cy="92" r="26" fill="${b}"/>
    <ellipse cx="100" cy="134" rx="76" ry="54" fill="${b}"/><ellipse cx="100" cy="164" rx="44" ry="18" fill="${l}"/>
    <path d="M62 142 Q100 170 138 142" stroke="${DARK}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="48" cy="140" r="9" fill="#F6A6A6" opacity=".8"/><circle cx="152" cy="140" r="9" fill="#F6A6A6" opacity=".8"/>`,
  castor: (b, l) => `
    <circle cx="52" cy="70" r="16" fill="${b}"/><circle cx="148" cy="70" r="16" fill="${b}"/>
    <circle cx="100" cy="120" r="64" fill="${b}"/><ellipse cx="100" cy="148" rx="36" ry="26" fill="${l}"/>
    <ellipse cx="100" cy="134" rx="11" ry="7" fill="${DARK}"/>
    <rect x="90" y="150" width="10" height="20" rx="2" fill="#fff" stroke="${DARK}" stroke-width="2.5"/><rect x="100" y="150" width="10" height="20" rx="2" fill="#fff" stroke="${DARK}" stroke-width="2.5"/>`,
  pingouin: (b, l) => `
    <ellipse cx="100" cy="122" rx="66" ry="70" fill="${b}"/>
    <path d="M100 80 Q70 58 50 96 Q44 140 70 168 Q100 186 130 168 Q156 140 150 96 Q130 58 100 80 Z" fill="${l}"/>
    <path d="M90 128 L110 128 L100 142 Z" fill="#F2994A"/>
    <circle cx="66" cy="134" r="8" fill="#F6A6A6" opacity=".8"/><circle cx="134" cy="134" r="8" fill="#F6A6A6" opacity=".8"/>
    <path d="M100 176 L80 164 L80 188 Z M100 176 L120 164 L120 188 Z" fill="#E2574C"/><circle cx="100" cy="176" r="6" fill="#E2574C"/>`,
  chien: (b, l) => `
    <ellipse cx="46" cy="110" rx="20" ry="44" fill="#8A5A3C" transform="rotate(18 46 110)"/><ellipse cx="154" cy="110" rx="20" ry="44" fill="#8A5A3C" transform="rotate(-18 154 110)"/>
    <circle cx="100" cy="118" r="60" fill="${b}"/><ellipse cx="100" cy="150" rx="32" ry="24" fill="${l}"/>
    <ellipse cx="100" cy="138" rx="12" ry="8" fill="${DARK}"/><ellipse cx="108" cy="168" rx="8" ry="10" fill="#E98A9A"/>`,
  mouton: (b, l) => `
    ${[[54, 80], [80, 62], [120, 62], [146, 80], [160, 110], [152, 142], [48, 142], [40, 110], [100, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24" fill="${l}"/>`).join('')}
    <ellipse cx="50" cy="118" rx="20" ry="10" fill="${b}" transform="rotate(-20 50 118)"/><ellipse cx="150" cy="118" rx="20" ry="10" fill="${b}" transform="rotate(20 150 118)"/>
    <ellipse cx="100" cy="126" rx="46" ry="54" fill="${b}"/>
    <circle cx="84" cy="78" r="16" fill="${l}"/><circle cx="100" cy="72" r="18" fill="${l}"/><circle cx="116" cy="78" r="16" fill="${l}"/>
    <ellipse cx="100" cy="150" rx="8" ry="5" fill="#E98A9A"/>`,
  // ---------- La Baie des Coquillages ----------
  baleine: (b, l) => `
    <path d="M100 40 Q92 22 80 26 M100 40 Q100 18 100 14 M100 40 Q108 22 120 26" stroke="#8FD0F2" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="122" rx="84" ry="64" fill="${b}"/>
    <path d="M30 140 Q100 196 170 140 Q100 170 30 140 Z" fill="${l}"/>
    <path d="M56 156 L60 166 M78 162 L80 174 M100 164 L100 176 M122 162 L120 174 M144 156 L140 166" stroke="${b}" stroke-width="4" stroke-linecap="round"/>
    <path d="M86 140 Q100 150 114 140" stroke="${DARK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  dauphin: (b, l) => `
    <path d="M96 56 Q118 20 140 22 Q124 40 128 66 Z" fill="${b}"/>
    <ellipse cx="34" cy="150" rx="22" ry="11" fill="${b}" transform="rotate(-30 34 150)"/><ellipse cx="166" cy="150" rx="22" ry="11" fill="${b}" transform="rotate(30 166 150)"/>
    <ellipse cx="100" cy="116" rx="64" ry="62" fill="${b}"/>
    <path d="M58 130 Q100 112 142 130 Q140 176 100 178 Q60 176 58 130 Z" fill="${l}"/>
    <ellipse cx="100" cy="156" rx="26" ry="17" fill="${b}"/><ellipse cx="100" cy="160" rx="20" ry="12" fill="${l}"/>
    <path d="M82 162 Q100 174 118 162" stroke="${DARK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="62" r="4" fill="${DARK}" opacity=".45"/>`,
  tortue: (b, l) => `
    <ellipse cx="34" cy="150" rx="26" ry="13" fill="${b}" transform="rotate(-28 34 150)"/><ellipse cx="166" cy="150" rx="26" ry="13" fill="${b}" transform="rotate(28 166 150)"/>
    <path d="M14 104 Q22 30 100 26 Q178 30 186 104 Z" fill="${l}"/>
    <path d="M14 104 Q100 120 186 104" stroke="#7A5530" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M78 46 L122 46 L134 72 L100 88 L66 72 Z" fill="#9C6B39"/><path d="M34 76 L60 58 L66 72 L52 96 Z M166 76 L140 58 L134 72 L148 96 Z" fill="#9C6B39"/>
    <circle cx="100" cy="132" r="50" fill="${b}"/>
    <path d="M86 154 Q100 164 114 154" stroke="${DARK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="66" cy="138" rx="8" ry="5" fill="#F49AAE" opacity=".6"/><ellipse cx="134" cy="138" rx="8" ry="5" fill="#F49AAE" opacity=".6"/>`,
  poulpe: (b, l) => `
    ${[30, 60, 90, 120, 150].map((x, i) => `<path d="M${x + 10} 150 Q${x - 6} ${178 + (i % 2) * 8} ${x + 12} 192" stroke="${b}" stroke-width="20" fill="none" stroke-linecap="round"/>`).join('')}
    <ellipse cx="100" cy="104" rx="70" ry="72" fill="${b}"/>
    <circle cx="70" cy="62" r="8" fill="${l}"/><circle cx="128" cy="56" r="6" fill="${l}"/><circle cx="146" cy="84" r="7" fill="${l}"/><circle cx="54" cy="88" r="5" fill="${l}"/>
    <ellipse cx="100" cy="140" rx="10" ry="7" fill="${DARK}"/>`,
  crabe: (b, l) => `
    <path d="M40 100 L28 52 M160 100 L172 52" stroke="${b}" stroke-width="10" stroke-linecap="round"/>
    <path d="M28 52 m-20 0 a20 20 0 1 0 40 0 l-20 6 Z" fill="${b}"/><path d="M172 52 m-20 0 a20 20 0 1 0 40 0 l-20 6 Z" fill="${b}"/>
    <path d="M78 106 L72 84 M122 106 L128 84" stroke="${b}" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="100" cy="136" rx="78" ry="50" fill="${b}"/>
    <ellipse cx="100" cy="156" rx="40" ry="16" fill="${l}"/>
    <path d="M86 148 Q100 158 114 148" stroke="${DARK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  phoque: (b, l) => `
    <ellipse cx="38" cy="168" rx="26" ry="12" fill="${b}" transform="rotate(-20 38 168)"/><ellipse cx="162" cy="168" rx="26" ry="12" fill="${b}" transform="rotate(20 162 168)"/>
    <ellipse cx="100" cy="122" rx="68" ry="66" fill="${b}"/>
    <circle cx="66" cy="72" r="5" fill="${DARK}" opacity=".18"/><circle cx="140" cy="80" r="4" fill="${DARK}" opacity=".18"/><circle cx="150" cy="150" r="6" fill="${DARK}" opacity=".15"/>
    <ellipse cx="86" cy="148" rx="18" ry="15" fill="${l}"/><ellipse cx="114" cy="148" rx="18" ry="15" fill="${l}"/>
    <ellipse cx="100" cy="136" rx="10" ry="7" fill="${DARK}"/>
    <circle cx="80" cy="148" r="1.8" fill="${DARK}" opacity=".5"/><circle cx="88" cy="154" r="1.8" fill="${DARK}" opacity=".5"/><circle cx="112" cy="154" r="1.8" fill="${DARK}" opacity=".5"/><circle cx="120" cy="148" r="1.8" fill="${DARK}" opacity=".5"/>
    <path d="M68 146 L42 140 M68 152 L42 158 M132 146 L158 140 M132 152 L158 158" stroke="${DARK}" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>`,

  // ---------- La Ferme des Tournesols ----------
  vache: (b, l) => `
    <path d="M62 60 Q52 36 64 30 M138 60 Q148 36 136 30" stroke="#E9D9B8" stroke-width="10" fill="none" stroke-linecap="round"/>
    <ellipse cx="34" cy="90" rx="26" ry="12" fill="${b}" transform="rotate(-18 34 90)"/><ellipse cx="166" cy="90" rx="26" ry="12" fill="${b}" transform="rotate(18 166 90)"/>
    <ellipse cx="100" cy="112" rx="62" ry="66" fill="${b}"/>
    <path d="M58 70 Q76 60 84 82 Q70 96 56 88 Z" fill="${DARK}" opacity=".85"/><path d="M134 128 Q156 120 158 142 Q140 150 132 140 Z" fill="${DARK}" opacity=".85"/>
    <ellipse cx="100" cy="158" rx="44" ry="26" fill="${l}"/>
    <ellipse cx="86" cy="158" rx="6" ry="8" fill="${DARK}" opacity=".7"/><ellipse cx="114" cy="158" rx="6" ry="8" fill="${DARK}" opacity=".7"/>`,
  cochon: (b, l) => `
    <path d="M44 74 L52 30 L86 62 Z" fill="${b}"/><path d="M156 74 L148 30 L114 62 Z" fill="${b}"/>
    <path d="M56 64 L60 44 L76 60 Z" fill="${l}"/><path d="M144 64 L140 44 L124 60 Z" fill="${l}"/>
    <circle cx="100" cy="120" r="64" fill="${b}"/>
    <ellipse cx="100" cy="148" rx="26" ry="18" fill="${l}"/>
    <ellipse cx="92" cy="148" rx="5" ry="7" fill="#B9566A"/><ellipse cx="108" cy="148" rx="5" ry="7" fill="#B9566A"/>`,
  poule: (b, l) => `
    <circle cx="90" cy="54" r="12" fill="#E2574C"/><circle cx="106" cy="48" r="14" fill="#E2574C"/>
    <ellipse cx="100" cy="122" rx="62" ry="64" fill="${b}"/><ellipse cx="100" cy="164" rx="40" ry="20" fill="${l}"/>
    <path d="M90 128 L110 128 L100 144 Z" fill="#F5C451"/><ellipse cx="100" cy="152" rx="6" ry="9" fill="#E2574C"/>
    <circle cx="62" cy="132" r="8" fill="#F6A6A6" opacity=".7"/><circle cx="138" cy="132" r="8" fill="#F6A6A6" opacity=".7"/>`,
  ane: (b, l) => `
    <ellipse cx="62" cy="42" rx="13" ry="38" fill="${b}" transform="rotate(-16 62 42)"/><ellipse cx="138" cy="42" rx="13" ry="38" fill="${b}" transform="rotate(16 138 42)"/>
    <ellipse cx="62" cy="44" rx="5" ry="24" fill="${DARK}" opacity=".35" transform="rotate(-16 62 44)"/><ellipse cx="138" cy="44" rx="5" ry="24" fill="${DARK}" opacity=".35" transform="rotate(16 138 44)"/>
    <ellipse cx="100" cy="118" rx="54" ry="70" fill="${b}"/>
    <path d="M86 50 Q100 36 114 50 Q108 62 100 58 Q92 62 86 50 Z" fill="${DARK}" opacity=".6"/>
    <ellipse cx="100" cy="164" rx="40" ry="26" fill="${l}"/>
    <ellipse cx="88" cy="162" rx="5" ry="6" fill="${DARK}" opacity=".7"/><ellipse cx="112" cy="162" rx="5" ry="6" fill="${DARK}" opacity=".7"/>`,
  chevre: (b, l) => `
    <path d="M78 64 Q66 30 50 40 M122 64 Q134 30 150 40" stroke="#B9A27E" stroke-width="9" fill="none" stroke-linecap="round"/>
    <ellipse cx="38" cy="96" rx="24" ry="10" fill="${b}" transform="rotate(14 38 96)"/><ellipse cx="162" cy="96" rx="24" ry="10" fill="${b}" transform="rotate(-14 162 96)"/>
    <ellipse cx="100" cy="116" rx="54" ry="64" fill="${b}"/>
    <path d="M90 168 Q100 196 110 168 Z" fill="${l}"/>
    <ellipse cx="100" cy="150" rx="24" ry="16" fill="${l}"/><ellipse cx="100" cy="144" rx="7" ry="5" fill="#E98A9A"/>`,
  // ---------- La Grande Savane ----------
  lion: (b, l) => `
    ${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return `<circle cx="${(100 + Math.cos(a) * 62).toFixed(1)}" cy="${(114 + Math.sin(a) * 60).toFixed(1)}" r="24" fill="#C8742E"/>`; }).join('')}
    <circle cx="62" cy="68" r="14" fill="${b}"/><circle cx="138" cy="68" r="14" fill="${b}"/>
    <circle cx="100" cy="118" r="58" fill="${b}"/>
    <ellipse cx="100" cy="150" rx="28" ry="20" fill="${l}"/>
    <path d="M90 136 L110 136 L100 146 Z" fill="${DARK}"/>`,
  elephant: (b, l) => `
    <ellipse cx="38" cy="108" rx="34" ry="46" fill="${b}"/><ellipse cx="162" cy="108" rx="34" ry="46" fill="${b}"/>
    <ellipse cx="38" cy="110" rx="20" ry="30" fill="${l}"/><ellipse cx="162" cy="110" rx="20" ry="30" fill="${l}"/>
    <circle cx="100" cy="108" r="56" fill="${b}"/>
    <path d="M100 130 Q96 168 112 184 Q122 190 126 180" stroke="${b}" stroke-width="22" fill="none" stroke-linecap="round"/>
    <circle cx="70" cy="132" r="7" fill="#F6A6A6" opacity=".7"/><circle cx="130" cy="132" r="7" fill="#F6A6A6" opacity=".7"/>`,
  girafe: (b, l) => `
    <path d="M80 56 L76 24 M120 56 L124 24" stroke="#8A5A3C" stroke-width="7" stroke-linecap="round"/><circle cx="76" cy="22" r="8" fill="#8A5A3C"/><circle cx="124" cy="22" r="8" fill="#8A5A3C"/>
    <ellipse cx="46" cy="80" rx="20" ry="9" fill="${b}" transform="rotate(-24 46 80)"/><ellipse cx="154" cy="80" rx="20" ry="9" fill="${b}" transform="rotate(24 154 80)"/>
    <ellipse cx="100" cy="112" rx="54" ry="66" fill="${b}"/>
    <circle cx="70" cy="74" r="9" fill="#C9874A"/><circle cx="132" cy="80" r="8" fill="#C9874A"/><circle cx="60" cy="136" r="7" fill="#C9874A"/><circle cx="142" cy="132" r="9" fill="#C9874A"/>
    <ellipse cx="100" cy="158" rx="36" ry="24" fill="${l}"/><ellipse cx="90" cy="156" rx="4" ry="5" fill="${DARK}" opacity=".6"/><ellipse cx="110" cy="156" rx="4" ry="5" fill="${DARK}" opacity=".6"/>`,
  zebre: (b, l) => `
    <path d="M70 46 L100 24 L130 46 L118 60 L100 50 L82 60 Z" fill="${DARK}"/>
    <ellipse cx="54" cy="66" rx="12" ry="26" fill="${b}" transform="rotate(-30 54 66)"/><ellipse cx="146" cy="66" rx="12" ry="26" fill="${b}" transform="rotate(30 146 66)"/>
    <ellipse cx="100" cy="114" rx="54" ry="70" fill="${b}"/>
    <path d="M52 92 Q66 88 72 96 M48 118 Q64 112 70 122 M148 92 Q134 88 128 96 M152 118 Q136 112 130 122 M90 60 Q100 70 110 60 M86 76 Q100 86 114 76" stroke="${DARK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="162" rx="38" ry="24" fill="${l}"/><ellipse cx="88" cy="160" rx="5" ry="6" fill="${DARK}"/><ellipse cx="112" cy="160" rx="5" ry="6" fill="${DARK}"/>`,
  hippo: (b, l) => `
    <circle cx="58" cy="58" r="14" fill="${b}"/><circle cx="142" cy="58" r="14" fill="${b}"/><circle cx="58" cy="58" r="6" fill="${l}"/><circle cx="142" cy="58" r="6" fill="${l}"/>
    <ellipse cx="100" cy="108" rx="64" ry="58" fill="${b}"/>
    <ellipse cx="100" cy="156" rx="72" ry="36" fill="${b}"/><ellipse cx="100" cy="160" rx="56" ry="24" fill="${l}"/>
    <ellipse cx="78" cy="146" rx="6" ry="8" fill="${DARK}" opacity=".7"/><ellipse cx="122" cy="146" rx="6" ry="8" fill="${DARK}" opacity=".7"/>`,
  singe: (b, l) => `
    <circle cx="36" cy="110" r="24" fill="${b}"/><circle cx="164" cy="110" r="24" fill="${b}"/><circle cx="36" cy="110" r="13" fill="${l}"/><circle cx="164" cy="110" r="13" fill="${l}"/>
    <circle cx="100" cy="112" r="64" fill="${b}"/>
    <path d="M100 90 Q72 66 58 96 Q50 128 70 150 Q100 176 130 150 Q150 128 142 96 Q128 66 100 90 Z" fill="${l}"/>
    <path d="M86 150 Q100 160 114 150" stroke="${DARK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="94" cy="136" r="3" fill="${DARK}"/><circle cx="106" cy="136" r="3" fill="${DARK}"/>`,
  // ---------- Les Montagnes Bleues ----------
  marmotte: (b, l) => `
    <circle cx="58" cy="70" r="13" fill="${b}"/><circle cx="142" cy="70" r="13" fill="${b}"/>
    <ellipse cx="100" cy="122" rx="64" ry="62" fill="${b}"/><ellipse cx="100" cy="150" rx="34" ry="24" fill="${l}"/>
    <ellipse cx="100" cy="136" rx="9" ry="6" fill="${DARK}"/>
    <rect x="92" y="148" width="8" height="14" rx="2" fill="#fff" stroke="${DARK}" stroke-width="2"/><rect x="100" y="148" width="8" height="14" rx="2" fill="#fff" stroke="${DARK}" stroke-width="2"/>`,
  ecureuil: (b, l) => `
    <path d="M150 180 Q206 150 182 84 Q168 50 140 70 Q170 90 160 126 Q150 156 150 180 Z" fill="${b}"/><path d="M160 150 Q186 120 172 88" stroke="${l}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".7"/>
    <path d="M56 78 L58 36 L66 30 L86 66 Z" fill="${b}"/><path d="M144 78 L142 36 L134 30 L114 66 Z" fill="${b}"/>
    <ellipse cx="100" cy="120" rx="60" ry="58" fill="${b}"/><ellipse cx="100" cy="148" rx="30" ry="22" fill="${l}"/>
    <ellipse cx="100" cy="136" rx="7" ry="5" fill="${DARK}"/>`,
  herisson: (b, l) => `
    ${Array.from({ length: 13 }, (_, i) => { const a = Math.PI + i / 12 * Math.PI; const x1 = 100 + Math.cos(a) * 60, y1 = 120 + Math.sin(a) * 56, x2 = 100 + Math.cos(a) * 94, y2 = 120 + Math.sin(a) * 88; const a2 = a + 0.13, x3 = 100 + Math.cos(a2) * 60, y3 = 120 + Math.sin(a2) * 56; return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${x3.toFixed(1)} ${y3.toFixed(1)} Z" fill="${b}"/>`; }).join('')}
    <ellipse cx="100" cy="122" rx="66" ry="60" fill="${b}"/>
    <ellipse cx="100" cy="136" rx="50" ry="44" fill="${l}"/>
    <circle cx="100" cy="150" r="9" fill="${DARK}"/>`,
  cerf: (b, l) => `
    <path d="M74 60 L58 18 M66 40 L46 34 M62 28 L72 12 M126 60 L142 18 M134 40 L154 34 M138 28 L128 12" stroke="#8A5A3C" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="44" cy="84" rx="24" ry="11" fill="${b}" transform="rotate(-22 44 84)"/><ellipse cx="156" cy="84" rx="24" ry="11" fill="${b}" transform="rotate(22 156 84)"/>
    <ellipse cx="100" cy="116" rx="56" ry="66" fill="${b}"/>
    <ellipse cx="100" cy="158" rx="32" ry="22" fill="${l}"/><ellipse cx="100" cy="148" rx="10" ry="7" fill="${DARK}"/>
    <circle cx="72" cy="80" r="4" fill="${l}"/><circle cx="130" cy="78" r="4" fill="${l}"/><circle cx="62" cy="130" r="4" fill="${l}"/>`,
};
SHAPES.oursblanc = SHAPES.ours;


// Yeux « kawaii » : pupilles sombres et brillantes, avec deux reflets (plus doux que des yeux ronds et blancs).
// patch : un rond clair derrière l'œil pour les animaux au visage foncé (mouton…).
const eyesOpen = (patch) => `
  <g class="eyes">
  ${patch ? `<ellipse cx="80" cy="108" rx="15" ry="16" fill="${patch}"/><ellipse cx="120" cy="108" rx="15" ry="16" fill="${patch}"/>` : ''}
  <ellipse cx="80" cy="108" rx="9.5" ry="11.5" fill="${DARK}"/><ellipse cx="120" cy="108" rx="9.5" ry="11.5" fill="${DARK}"/>
  <circle cx="83.5" cy="103.5" r="3.8" fill="#fff"/><circle cx="123.5" cy="103.5" r="3.8" fill="#fff"/>
  <circle cx="77" cy="113" r="1.7" fill="#fff" opacity=".85"/><circle cx="117" cy="113" r="1.7" fill="#fff" opacity=".85"/></g>`;
// Joues roses (sauf pour les animaux qui en ont déjà, ou dont le museau est à cet endroit).
const NO_CHEEKS = ['canard', 'grenouille', 'pingouin', 'tortue', 'elephant', 'poule', 'hippo', 'vache', 'zebre', 'girafe', 'ane', 'singe', 'crabe', 'herisson'];
const cheeks = `<ellipse cx="62" cy="130" rx="9" ry="6" fill="#F49AAE" opacity=".55"/><ellipse cx="138" cy="130" rx="9" ry="6" fill="#F49AAE" opacity=".55"/>`;

const eyesClosed = (l, lid = DARK) => `
  <path d="M66 106 Q78 118 90 106" stroke="${lid}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M110 106 Q122 118 134 106" stroke="${lid}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <text x="150" y="40" fill="${l}" font-size="26" font-weight="700" class="zz">z</text>
  <text x="168" y="20" fill="${l}" font-size="18" font-weight="700" class="zz zz2">z</text>`;

/** Couleurs naturelles d'un animal (les animaux ne dépendent plus du choix de l'enfant). */
export function animalColors(animal) {
  const a = ANIMALS[animal];
  if (!a) return PALETTES.corail;
  return a.colors || PALETTES[a.palette] || PALETTES.corail;
}

/**
 * @param {string} animal clé de ANIMALS (hibou, coq, canard…)
 * @param {object} opts { asleep, size, cls, label, colors:{body,belly} }
 */
export function animalSVG(animal, opts = {}) {
  const pal = opts.colors || (opts.palette && PALETTES[opts.palette]) || animalColors(animal);
  const shape = SHAPES[animal] || SHAPES.hibou;
  const size = opts.size || 200;
  const label = opts.label || '';
  const lid = opts.lid || (ANIMALS[animal] && ANIMALS[animal].lid) || DARK;
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="animal a-${animal} ${opts.cls || ''} ${opts.asleep ? 'asleep' : 'awake'}" viewBox="0 0 200 200" width="${size}" height="${size}" ${aria}>
    ${shape(pal.body, pal.belly)}
    ${NO_CHEEKS.indexOf(animal) < 0 ? cheeks : ''}
    ${opts.asleep ? eyesClosed(pal.belly, lid) : eyesOpen(opts.colors && opts.lid ? opts.colors.belly : (ANIMALS[animal] && ANIMALS[animal].eyePatch))}
  </svg>`;
}

export function moonSVG(size = 36, cut = '#1F2250', fill = '#F5C451') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="${fill}"/><circle cx="25" cy="13" r="13" fill="${cut}"/></svg>`;
}

// Réaction au toucher : quand l'animal est réveillé, il s'écrase, rebondit et lâche quelques étoiles.
// Les animaux endormis ne réagissent pas (pas de stimulation au moment du dodo).
const FX = [['★', '#F5C451'], ['♥', '#E98A9A'], ['✦', '#8C84D9'], ['★', '#5FB89A'], ['♥', '#6FA8DC'], ['✦', '#E8875B']];
document.addEventListener('pointerdown', (e) => {
  const a = e.target.closest && e.target.closest('.animal.awake');
  if (!a || a.closest('.parent')) return; // seulement sur l'écran de l'enfant
  a.classList.remove('squash');
  void a.offsetWidth; // relance l'animation si on retouche tout de suite
  a.classList.add('squash');
  a.addEventListener('animationend', () => a.classList.remove('squash'), { once: true });
  try { pop(); } catch (err) { /* pas de son si le navigateur le refuse */ }
  const r = a.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  FX.forEach(([ch, col], i) => {
    const s = document.createElement('span');
    s.className = 'fx-star';
    s.textContent = ch;
    s.style.left = cx + 'px';
    s.style.top = cy + 'px';
    s.style.setProperty('--a', (i * 60 + Math.random() * 20) + 'deg');
    s.style.setProperty('--r', (90 + Math.random() * 60) + 'px');
    s.style.setProperty('--c', col);
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 900);
  });
});

// Décor et mouvement adaptés à chaque moment : bulles au bain, gouttes sous la douche, il mange, il brosse les dents…
const SCENES = {
  bain: { cls: 'bob', fx: 'bulles', n: 7 },
  douche: { cls: 'bob', fx: 'gouttes', n: 10 },
  manger: { cls: 'chew', fx: 'manger', n: 1 },
  dents: { cls: 'wiggle', fx: 'etoiles', n: 6 },
  sortie: { cls: 'sway', fx: 'feuilles', n: 6 },
  reveil: { cls: 'wiggle', fx: 'rayons', n: 1 },
  libre: { cls: 'bob', fx: 'etoiles', n: 3 },
  jeu: { cls: 'hop', fx: 'notes', n: 4 },
  histoire: { cls: 'breathe', fx: 'notes', n: 3 },
  apprendre: { cls: 'hop', fx: 'etoiles', n: 4 },
  video: { cls: 'bob', fx: 'etoiles', n: 3 },
  calme: { cls: 'breathe', fx: 'etoiles', n: 3 },
  habiller: { cls: 'wiggle', fx: '', n: 0 },
  ecole: { cls: 'bob', fx: '', n: 0 },
  sieste: { cls: '', fx: '', n: 0 },
  dodo: { cls: '', fx: '', n: 0 },
};

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const FX_HTML = {
  bulles: (n) => range(n, (i) => `<span class="bulle" style="left:${8 + (i * 13) % 80}%;--s:${10 + (i * 7) % 18}px;animation-duration:${3 + (i % 3)}s;animation-delay:-${i * 0.6}s"></span>`),
  gouttes: (n) => range(n, (i) => `<span class="goutte" style="left:${6 + (i * 9) % 88}%;animation-duration:${1.6 + (i % 4) * 0.25}s;animation-delay:-${i * 0.35}s"></span>`),
  manger: () => '<span class="miette">🍎</span>',
  etoiles: (n) => range(n, (i) => `<span class="etoile" style="left:${10 + (i * 17) % 80}%;top:${8 + (i * 23) % 70}%;animation-delay:-${i * 0.7}s">✦</span>`),
  feuilles: (n) => range(n, (i) => `<span class="feuille" style="left:${(i * 19) % 90}%;animation-duration:${4 + (i % 3)}s;animation-delay:-${i * 0.9}s">🍃</span>`),
  rayons: () => '<span class="rayons"></span>',
  notes: (n) => range(n, (i) => `<span class="note" style="left:${20 + (i * 21) % 60}%;bottom:${20 + (i * 9) % 20}%;animation-delay:-${i}s">♪</span>`),
};

/** Renvoie la classe d'animation de l'animal et le décor (HTML) pour un moment donné. */
export function sceneFor(kind, { asleep = false } = {}) {
  const sc = SCENES[kind] || {};
  const build = FX_HTML[sc.fx];
  const html = !asleep && build && sc.n ? `<span class="scene scene-${sc.fx}" aria-hidden="true">${build(sc.n)}</span>` : '';
  return { cls: asleep ? '' : (sc.cls || ''), html };
}

export function icon(d, size = 24, extra = '') {
  // Les attributs de « extra » passent en premier : en HTML, le premier attribut en double l'emporte.
  return `<svg ${extra} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}
