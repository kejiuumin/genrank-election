import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 글꼴도 사이트 안에서 받는다 (외부 CDN 없음). 쓰는 글자 조각만 내려받는 동적 서브셋
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
