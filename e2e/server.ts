import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize } from 'node:path'

const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' }

/** Serves the build in a subfolder, as GitHub Pages does. `stop` is the same as losing the internet. */
export async function serve() {
  let version = ''
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url!, 'http://x').pathname)
    try {
      if (!path.startsWith('/gymapp/')) throw new Error('outside')
      const file = normalize(path.slice('/gymapp'.length)).replace(/\/$/, '/index.html')
      let body = await readFile(join(import.meta.dirname, '../dist', file))
      if (file.endsWith('sw.js')) body = Buffer.concat([body, Buffer.from(version)])
      response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/gymapp/`,
    /** Puts a new version on the server. */
    release: () => void (version = `\n// ${Date.now()}`),
    stop: () => new Promise<void>((done) => {
      server.close(() => done())
      server.closeAllConnections()
    }),
  }
}
