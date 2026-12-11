// Inline the built JS and CSS into one self-contained HTML file (single-file preview).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const html = readFileSync('dist/index.html', 'utf8')
const js = html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]
const css = html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]
const jsCode = readFileSync(`dist/${js}`, 'utf8').replace(/<\/script/gi, '<\\/script')
const cssCode = readFileSync(`dist/${css}`, 'utf8')
let out = html
  .replace(/<script type="module" crossorigin src="[^"]+"><\/script>/, '')
  .replace(/<link rel="stylesheet" crossorigin href="[^"]+">/, () => `<style>${cssCode}</style>`)
  .replace('</body>', () => `<script type="module">${jsCode}</script>\n  </body>`)
mkdirSync('dist-single', { recursive: true })
writeFileSync('dist-single/index.html', out)
console.log('dist-single/index.html', out.length)
