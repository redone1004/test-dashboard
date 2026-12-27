window.FC = window.FC || {};

/* 치이카와 느낌의 작은 캐릭터들 (인라인 SVG, 외부 이미지 없음) */
FC.mascot = (() => {
  const line = '#6B5560';
  const shadow = '<ellipse cx="50" cy="93" rx="26" ry="3.5" fill="#6B5560" opacity=".12"/>';
  const face = (y = 57) => `
    <circle cx="39" cy="${y}" r="3.4" fill="${line}"/><circle cx="61" cy="${y}" r="3.4" fill="${line}"/>
    <circle cx="40" cy="${y - 1}" r="1" fill="#fff"/><circle cx="62" cy="${y - 1}" r="1" fill="#fff"/>
    <ellipse cx="30" cy="${y + 7}" rx="5.5" ry="3.4" fill="#FFB3C6"/><ellipse cx="70" cy="${y + 7}" rx="5.5" ry="3.4" fill="#FFB3C6"/>`;
  const body = (fill) => `<path d="M50 22C78 22 89 46 85 67C83 83 68 91 50 91C32 91 17 83 15 67C11 46 22 22 50 22Z" fill="${fill}" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/>`;

  const art = {
    /* 치이카와: 동그란 흰 몸, 작은 귀, 볼터치 */
    chiikawa: () => `${shadow}
      <circle cx="31" cy="27" r="9.5" fill="#fff" stroke="${line}" stroke-width="2.5"/>
      <circle cx="69" cy="27" r="9.5" fill="#fff" stroke="${line}" stroke-width="2.5"/>
      <circle cx="31" cy="27" r="4" fill="#FFD3DE"/><circle cx="69" cy="27" r="4" fill="#FFD3DE"/>
      ${body('#fff')}${face(57)}
      <path d="M46.5 63Q50 67 53.5 63" fill="none" stroke="${line}" stroke-width="2.2" stroke-linecap="round"/>`,

    /* 하치와레: 뾰족한 귀, 파란 머리 무늬 */
    hachiware: () => `${shadow}
      <path d="M20 40L22 12L44 26Z" fill="#fff" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M80 40L78 12L56 26Z" fill="#fff" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M25 33L26 20L37 27Z" fill="#9CCBF0"/><path d="M75 33L74 20L63 27Z" fill="#9CCBF0"/>
      ${body('#fff')}
      <path d="M50 24C36 24 28 33 26 44C36 40 44 40 50 48C56 40 64 40 74 44C72 33 64 24 50 24Z" fill="#9CCBF0"/>
      ${face(59)}
      <path d="M45 65Q50 71 55 65Z" fill="#E0647F" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>`,

    /* 우사기: 길쭉한 귀, 노란 몸, 큰 입 */
    usagi: () => `${shadow}
      <ellipse cx="35" cy="17" rx="8" ry="17" fill="#FFF3B0" stroke="${line}" stroke-width="2.5"/>
      <ellipse cx="65" cy="17" rx="8" ry="17" fill="#FFF3B0" stroke="${line}" stroke-width="2.5"/>
      <ellipse cx="35" cy="18" rx="3.5" ry="10" fill="#FFD3DE"/><ellipse cx="65" cy="18" rx="3.5" ry="10" fill="#FFD3DE"/>
      ${body('#FFF3B0')}
      <circle cx="38" cy="56" r="3.6" fill="${line}"/><circle cx="62" cy="56" r="3.6" fill="${line}"/>
      <circle cx="39" cy="55" r="1.1" fill="#fff"/><circle cx="63" cy="55" r="1.1" fill="#fff"/>
      <ellipse cx="28" cy="64" rx="5.5" ry="3.4" fill="#FFB3C6"/><ellipse cx="72" cy="64" rx="5.5" ry="3.4" fill="#FFB3C6"/>
      <path d="M40 63Q50 78 60 63Z" fill="#E0647F" stroke="${line}" stroke-width="2.2" stroke-linejoin="round"/>`,
  };

  /* crown: 왕관 색(없으면 안 씀) */
  const crownArt = (color) => `<path d="M41 24L42 9L47 16L50 6L53 16L58 9L59 24Z" fill="${color}" stroke="${line}" stroke-width="2" stroke-linejoin="round"/>`;

  return (kind = 'chiikawa', size = 64, crown = '') =>
    `<svg class="mascot" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false">${art[kind]()}${crown ? crownArt(crown) : ''}</svg>`;
})();
