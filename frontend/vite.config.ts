import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'path'
import askAncientArchHandler from '../api/ask-ancient-arch'

function readRequestBody(req: IncomingMessage) {
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = []

    req.on('data', (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    })

    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf8'))
    })

    req.on('error', reject)
  })
}

function createJsonResponse(res: ServerResponse) {
  let statusCode = 200

  return {
    status(code: number) {
      statusCode = code
      return this
    },
    setHeader(name: string, value: string) {
      res.setHeader(name, value)
    },
    json(body: unknown) {
      res.statusCode = statusCode
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
      }
      res.end(JSON.stringify(body))
    },
  }
}

function askAncientArchDevApi() {
  return {
    name: 'ask-ancient-arch-dev-api',
    configureServer(server: { middlewares: { use: (handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void | Promise<void>) => void } }) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/ask-ancient-arch')) {
          next()
          return
        }

        try {
          const rawBody = await readRequestBody(req)
          await askAncientArchHandler(
            {
              method: req.method,
              body: rawBody,
            },
            createJsonResponse(res),
          )
        } catch (error) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(
            JSON.stringify({
              error: 'Local dev API failed.',
              detail: error instanceof Error ? error.message : 'Unknown error.',
            }),
          )
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const rootEnv = loadEnv(mode, path.resolve(__dirname, '..'), '')

  for (const [key, value] of Object.entries(rootEnv)) {
    if (key.startsWith('DEEPSEEK_') && !process.env[key]) {
      process.env[key] = value
    }
  }

  return {
    envDir: '..',
    plugins: [react(), askAncientArchDevApi()],

    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return

            if (id.includes('mapbox-gl')) return 'mapbox'
            if (id.includes('three')) return 'three'
            if (id.includes('d3')) return 'd3'
            if (id.includes('gsap')) return 'gsap'

            if (
              id.includes('react') ||
              id.includes('react-dom')
            ) {
              return 'react'
            }

            return 'vendor'
          },
        },
      },
    },

    server: {
      port: 5173,
      open: true,
    },
  }
})
