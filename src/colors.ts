/** 투표소(AI) 색: /models 순서대로. 모두 흰 글자 또는 남색 글자와 대비 4.5:1 이상이 나오는 진하기 */
export const STATION_COLORS = ['#3b5bdb', '#03c75a', '#c2410c', '#7950f2', '#1098ad', '#26803a'];

const DARK_INK = '#08112a';

/** WCAG 상대 휘도 */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** 이 바탕색 위에 얹을 글자색: 흰색과 남색 중 대비가 큰 쪽 */
export const inkOn = (bg: string) => (contrast(bg, '#ffffff') >= contrast(bg, DARK_INK) ? '#ffffff' : DARK_INK);
