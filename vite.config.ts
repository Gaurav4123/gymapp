import { createHash } from 'node:crypto'
import { globSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Writes sw.js with the list of all files in the build. */
function offline(): Plugin {
  let out = ''
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (config) => void (out = resolve(config.root, config.build.outDir)),
    closeBundle() {
      const files = globSync('**/*', { cwd: out }).filter((f) => f !== 'sw.js' && f !== 'social.png' && !f.startsWith('.') && statSync(join(out, f)).isFile()).sort()
      const list = Object.fromEntries(files.map((f) => [f, createHash('sha256').update(readFileSync(join(out, f))).digest('hex').slice(0, 12)]))
      const plan = new Set(JSON.parse(readFileSync('src/data/core.json', 'utf8')))
      const core = files.filter((f) => plan.has(f) || !/^(posters|data\/(clips|rigs|equipment))\//.test(f))
      writeFileSync(join(out, 'sw.js'), readFileSync('scripts/sw.template.js', 'utf8').replace('__FILES__', () => JSON.stringify(list)).replace('__CORE__', () => JSON.stringify(core)))
    },
  }
}

export default defineConfig({
  // Relative addresses, so the build also works in a subfolder of a site.
  base: './',
  plugins: [react(), offline()],
  build: { chunkSizeWarningLimit: 1500 },
})
