# 보안

## 취약점 알리기
이 저장소의 GitHub **Security → Report a vulnerability**(비공개 신고)로 알려 주세요. 공개 이슈에는 적지 말아 주세요.

## 이 사이트가 지키는 것
| 위험 | 막는 방법 |
|---|---|
| GenRank.com API 키 유출 | 키는 로컬 `.env`(커밋 제외)와 GitHub Actions Secret에만 둔다. 브라우저로 가는 코드·자료에는 키가 없다(사이트는 미리 받아 둔 정적 JSON만 읽음). 배포 전 검사(`scripts/validate.mjs`)가 자료 폴더에서 키 모양 문자열을 찾으면 배포를 막는다. |
| 의존성 코드가 키를 훔침 | 키는 API를 부르는 두 단계에만 건네고, 그 스크립트는 Node 내장 모듈만 쓴다. CI는 `npm ci --ignore-scripts`로 설치 스크립트를 실행하지 않는다. |
| 공급망(액션·패키지) 변조 | GitHub 액션을 커밋 해시로 고정, 작업별 최소 권한, `npm audit`, Dependabot. |
| AI 답변에 섞인 악성 내용(XSS) | 답변은 HTML을 실행하지 않는 마크다운 렌더러로 보여 준다. 링크는 http·https만 허용하고(수집 단계와 화면 두 번 거름), 외부 이미지는 불러오지 않는다. |
| 외부 스크립트 삽입 | 배포판 CSP: 스크립트·스타일·글꼴·자료 모두 같은 출처만(`'self'`), 인라인 스크립트·스타일 금지, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`. 글꼴도 직접 배포(외부 CDN 없음). |
| 외부 링크를 통한 창 탈취 | 모든 외부 링크 `rel="noreferrer noopener nofollow"`, 리퍼러 정책 `strict-origin-when-cross-origin`. |
| 개인정보 | 로그인·쿠키·분석 도구·입력 저장 없음. 검색어는 브라우저 안에서만 쓰고 어디에도 보내지 않는다. |

## 저장소 설정
- 비밀 값 스캔 + 키를 올리려 하면 push 차단
- 취약점 비공개 신고
- Dependabot 취약점 알림·보안 업데이트 PR
- `main` 브랜치 보호: 강제 push·삭제 금지(관리자 포함)

## 한계
GitHub Pages는 응답 헤더를 바꿀 수 없어 CSP를 `<meta>`로 넣는다. 그래서 `frame-ancestors`(다른 사이트가 iframe으로 감싸기 금지)는 적용되지 않는다. 이 사이트에는 로그인·입력 폼이 없어 클릭재킹 피해 여지는 작다.
