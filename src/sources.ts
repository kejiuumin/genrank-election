/** 출처 유형(GenRank.com 분류)을 7묶음으로 */
export const GROUPS: { key: string; label: string; color: string; types: string[]; nick: string }[] = [
  { key: 'dir', label: '지도·맛집 목록', color: '#2f9e44', types: ['directory'], nick: '지도·목록파' },
  { key: 'portal', label: '포털·블로그', color: '#03c75a', types: ['portal'], nick: '블로그파' },
  { key: 'social', label: 'SNS·영상', color: '#e64980', types: ['social'], nick: '유튜브·SNS파' },
  { key: 'comm', label: '커뮤니티', color: '#f59f00', types: ['community'], nick: '커뮤니티파' },
  { key: 'media', label: '언론·공공·백과', color: '#4c7dff', types: ['media', 'public', 'reference'], nick: '언론·공공파' },
  { key: 'shop', label: '쇼핑', color: '#ae3ec9', types: ['shopping'], nick: '쇼핑파' },
  { key: 'other', label: '기타 웹사이트', color: '#868e96', types: ['other'], nick: '잡식파' },
];


/** 출처 유형 하나가 속한 묶음 */
export const groupOf = (type: string | null) => GROUPS.find((g) => type && g.types.includes(type)) ?? GROUPS[GROUPS.length - 1];
