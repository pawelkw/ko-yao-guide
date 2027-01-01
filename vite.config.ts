import { defineConfig, type Plugin } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))

function offlineManifest(): Plugin {
  return {
    name: 'offline-manifest',
    apply: 'build',
    closeBundle() {
      const all = walk('dist')
        .map((f) => relative('dist', f))
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('.DS_Store'))
        .sort()
        .map((f) => {
          const body = readFileSync(join('dist', f))
          // Must match how browsers write the URL, where "@" stays as it is: the map asks for light@2x.png.
          const url = encodeURI(f)
          return [url, createHash('sha256').update(body).digest('hex').slice(0, 12), body.length]
        })
      const scanner = ([f]: (string | number)[]) => /^ocr\/|^assets\/ocr\.worker|\.wasm$/.test(String(f))
      let sw = readFileSync('dist/sw.js', 'utf8')
      for (const [mark, files] of [['/*FILES*/[]', all.filter((f) => !scanner(f))], ['/*PACK*/[]', all.filter(scanner)]] as const) {
        if (!files.length || !sw.includes(mark)) throw new Error(`sw.js: nothing to put at ${mark}`)
        sw = sw.replace(mark, JSON.stringify(files))
      }
      writeFileSync('dist/sw.js', sw)
    },
  }
}

export default defineConfig({
  // Relative, so the same build works on a GitHub Pages project path or a custom domain.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  worker: { format: 'es' },
  plugins: [offlineManifest()],
})
