import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import pkg from './package.json' with { type: 'json' }

// 휴대폰용 페이지는 파일 하나로 올리므로 JS와 CSS를 HTML 안에 넣습니다.
const singleFile = () => ({
  name: 'single-file',
  enforce: 'post',
  // claude.ai 페이지에서는 manifest가 쓰이지 않으므로 뺍니다.
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/\s*<!-- pwa:start -->[\s\S]*?<!-- pwa:end -->/, ''),
  },
  generateBundle(_, bundle) {
    const html = bundle['index.html']
    for (const [name, file] of Object.entries(bundle)) {
      if (name.endsWith('.js')) {
        const code = file.code.replace(/<\/script/g, '<\\/script')
        html.source = html.source.replace(/\s*<script type="module"[^>]*src="[^"]*"><\/script>/, '')
        html.source = html.source.replace('</body>', () => `<script type="module">${code}</script>\n  </body>`)
        delete bundle[name]
      } else if (name.endsWith('.css')) {
        html.source = html.source.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${file.source}</style>`)
        delete bundle[name]
      }
    }
  },
})

// localStorage는 주소(포트 포함)별로 저장되므로 포트를 고정합니다.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), mode === 'phone' && singleFile()],
  // 설정 화면에 보여 줄 버전. package.json의 번호를 그대로 씁니다.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  publicDir: mode === 'phone' ? false : 'public',
  server: { port: 5173, strictPort: true },
}))
