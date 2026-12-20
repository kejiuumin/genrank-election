// 방송의 "광역 단위"(GenRank.com 카테고리). 그 안의 선거구는 카테고리의 측정 질문, 후보는 브랜드.
// nickname은 방송용 지명, color는 지도·막대 색.
export const PROVINCES = [
  { key: 'services-restaurant-brands', nickname: '배달특별시', color: '#e8590c' },
  { key: 'products-food-coffee', nickname: '카페인광역시', color: '#7b4b2a' },
  { key: 'products-food-instant', nickname: '야식도', color: '#e03131' },
  { key: 'products-food-snacks', nickname: '과자도', color: '#f08c00' },
  { key: 'products-food-softdrinks', nickname: '탄산도', color: '#1c7ed6' },
  { key: 'content-tv-kdramas', nickname: '정주행특별자치도', color: '#7048e8' },
  { key: 'content-film-korean', nickname: '천만광역시', color: '#495057' },
  { key: 'products-fashion-shoes', nickname: '운동화도', color: '#0b7285' },
  { key: 'products-food-beer', nickname: '치맥도', color: '#c99a06' },
];

// 지방선거: GenRank.com 지역 측정 질문(시도·시군구별 "OO 카페 추천해 줘")을 지역 선거구로 쓴다
export const LOCALS = [{ key: 'places-cafes', name: '카페 및 베이커리', nickname: '동네 카페 지방선거' }];
