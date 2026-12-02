/** Flat illustration for the home hero: a desk with a laptop (showing a chart), a coffee cup and a stack of books. Replace with a photo by adding public/hero.jpg and CSS if you prefer. */
export function HeroArt() {
  return (
    <svg className="hero__art" viewBox="0 0 1200 520" preserveAspectRatio="xMinYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0B3048" /><stop offset="1" stopColor="#0d5560" /></linearGradient>
        <radialGradient id="glow" cx=".28" cy=".25" r=".6"><stop offset="0" stopColor="#F4B942" stopOpacity=".38" /><stop offset="1" stopColor="#F4B942" stopOpacity="0" /></radialGradient>
        <linearGradient id="scr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f3a52" /><stop offset="1" stopColor="#0a2233" /></linearGradient>
      </defs>
      <rect width="1200" height="520" fill="url(#bg)" />
      <rect width="1200" height="520" fill="url(#glow)" />
      <g opacity=".1" fill="#fff"><circle cx="980" cy="90" r="70" /><circle cx="1090" cy="170" r="34" /><circle cx="880" cy="190" r="22" /></g>
      {/* window frame */}
      <g stroke="#ffffff" strokeOpacity=".08" strokeWidth="6" fill="none"><rect x="40" y="36" width="380" height="250" rx="10" /><path d="M230 36v250M40 161h380" /></g>
      {/* desk */}
      <rect x="0" y="420" width="1200" height="100" fill="#12354a" />
      <rect x="0" y="416" width="1200" height="8" fill="#2a5a73" />
      {/* books */}
      <g transform="translate(36 0)">
        <rect x="0" y="372" width="190" height="44" rx="5" fill="#008F83" />
        <rect x="14" y="378" width="162" height="6" rx="3" fill="#ffffff" opacity=".35" />
        <rect x="12" y="332" width="170" height="42" rx="5" fill="#F4B942" />
        <rect x="26" y="340" width="120" height="6" rx="3" fill="#0B3048" opacity=".35" />
        <rect x="26" y="296" width="150" height="38" rx="5" fill="#FAF9F4" transform="rotate(-3 100 315)" />
        <rect x="40" y="306" width="90" height="5" rx="2.5" fill="#0B3048" opacity=".35" transform="rotate(-3 100 315)" />
      </g>
      {/* laptop */}
      <g transform="translate(150 62) scale(.85)">
        <rect x="40" y="160" width="400" height="244" rx="16" fill="#e8eef2" />
        <rect x="54" y="174" width="372" height="216" rx="8" fill="url(#scr)" />
        <g transform="translate(86 205)">
          <rect x="0" y="86" width="34" height="60" rx="4" fill="#008F83" /><rect x="52" y="52" width="34" height="94" rx="4" fill="#4fd1c5" />
          <rect x="104" y="20" width="34" height="126" rx="4" fill="#F4B942" /><rect x="156" y="66" width="34" height="80" rx="4" fill="#008F83" />
          <rect x="208" y="36" width="34" height="110" rx="4" fill="#4fd1c5" />
          <rect x="262" y="8" width="50" height="8" rx="4" fill="#ffffff" opacity=".6" /><rect x="262" y="26" width="38" height="8" rx="4" fill="#ffffff" opacity=".35" /><rect x="262" y="44" width="46" height="8" rx="4" fill="#ffffff" opacity=".35" />
        </g>
        <path d="M0 404h480l-24 16H24z" fill="#cfd9df" />
        <rect x="190" y="404" width="100" height="6" rx="3" fill="#aebbc3" />
      </g>
      {/* coffee */}
      <g transform="translate(560 0)">
        <ellipse cx="80" cy="414" rx="84" ry="14" fill="#0a2233" opacity=".55" />
        <ellipse cx="80" cy="406" rx="76" ry="12" fill="#FAF9F4" />
        <path d="M30 330h100l-8 70c-1 8-8 14-16 14H54c-8 0-15-6-16-14z" fill="#FAF9F4" />
        <path d="M130 345c26 0 34 14 30 28s-18 22-34 22" fill="none" stroke="#FAF9F4" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="80" cy="332" rx="50" ry="8" fill="#6b3f26" />
        <rect x="36" y="362" width="88" height="14" fill="#008F83" opacity=".9" />
        <g fill="none" stroke="#FAF9F4" strokeWidth="5" strokeLinecap="round" opacity=".55"><path d="M62 306c-12-14 10-22 0-38" /><path d="M92 308c-12-14 10-22 0-38" /></g>
      </g>
    </svg>
  );
}
