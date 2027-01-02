import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { applyTheme } from './lib/theme.js'
import './index.css'

applyTheme()

const start = (saved) =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App restored={saved?.draft} />
    </StrictMode>,
  )
const hot = window.claude?.hot
if (hot?.ready) hot.ready(start)
else start(hot?.data)

// 스플래시는 페이지를 연 뒤 약 1.5초 보여 주고, 누르면 바로 닫습니다.
const splash = document.getElementById('splash')
if (splash) {
  const close = () => {
    splash.classList.add('hide')
    setTimeout(() => splash.remove(), 400)
  }
  splash.addEventListener('click', close, { once: true })
  setTimeout(close, Math.max(0, 1500 - performance.now()))
}

// 글꼴은 첫 화면을 막지 않도록 나중에 불러옵니다. 인터넷이 없으면 기기 글꼴로 보입니다.
for (const href of [
  'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
  'https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&display=swap',
]) {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.crossOrigin = 'anonymous'
  link.href = href
  document.head.append(link)
}

// 설치한 앱: 오프라인에서도 열리게 하고, 브라우저가 기록을 함부로 지우지 않도록 요청합니다.
if (import.meta.env.MODE === 'production' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {})
  navigator.storage?.persist?.().catch(() => {})
}
