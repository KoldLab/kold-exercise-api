import { OpenAPIHono } from '@hono/zod-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import { logger } from 'hono/logger'
import { prettyJSON } from 'hono/pretty-json'
import { Home } from './pages/home'
import { Routes } from '#common/types'
import type { HTTPException } from 'hono/http-exception'
import { cors } from 'hono/cors'
import { promises as fs } from 'fs'
import path from 'path'
export class App {
  private app: OpenAPIHono
  constructor(routes: Routes[]) {
    this.app = new OpenAPIHono()
    this.initializeApp(routes)
  }
  private async initializeApp(routes: Routes[]) {
    try {
      this.initializeGlobalMiddleware()
      this.initializeRoutes(routes)
      this.initializeSwaggerUI()
      this.initializeRouteFallback()
      this.initializeErrorHandler()
    } catch (error) {
      console.error('Failed to initialize application:', error)
      throw new Error('Failed to initialize application')
    }
  }

  private initializeRoutes(routes: Routes[]) {
    // Register media proxy first to avoid conflicts with OpenAPI routes
    this.initializeMediaProxy()

    routes.forEach((route) => {
      route.initRoutes()
      this.app.route('/api/v1', route.controller)
    })
    this.app.route('/', Home)
    this.initializeHealthRoute()
  }

  private initializeHealthRoute() {
    this.app.get('/health', (c) => {
      return c.json(
        {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime()
        },
        200
      )
    })
  }

  private initializeMediaProxy() {
    // OPTIONS handler for CORS preflight
    this.app.options('/api/v1/media/:filename', (c) => {
      c.res.headers.set('Access-Control-Allow-Origin', '*')
      c.res.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
      c.res.headers.set('Access-Control-Allow-Headers', '*')
      return c.body(null, 204)
    })

    // Proxy route for GIFs with CORS headers - serves from local files first, then CDN
    this.app.get('/api/v1/media/:filename', async (c) => {
      const filename = c.req.param('filename')

      // Validate filename to prevent path traversal
      if (!filename || filename.includes('..') || filename.includes('/') || !filename.endsWith('.gif')) {
        return c.json({ success: false, message: 'Invalid filename' }, 400)
      }

      // Set CORS headers
      c.res.headers.set('Access-Control-Allow-Origin', '*')
      c.res.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS')
      c.res.headers.set('Access-Control-Allow-Headers', '*')
      c.res.headers.set('Content-Type', 'image/gif')
      c.res.headers.set('Cache-Control', 'public, max-age=31536000, immutable')

      // Try to serve from local media folder first
      const mediaPath = path.resolve(process.cwd(), 'media', filename)
      try {
        const fileData = await fs.readFile(mediaPath)
        return c.body(fileData)
      } catch {
        // Exercise images are served directly from the public-domain free-exercise-db
        // CDN (jsDelivr) via each record's gifUrl; this local-media route has no
        // external fallback dependency.
        return c.json({ success: false, message: 'Media not found' }, 404)
      }
    })
  }

  private initializeGlobalMiddleware() {
    this.app.use(
      cors({
        origin: '*',
        allowMethods: ['GET', 'OPTIONS']
      })
    )

    this.app.use(logger())
    this.app.use(prettyJSON())
    this.app.use(async (c, next) => {
      const start = Date.now()
      await next()
      const end = Date.now()
      c.res.headers.set('X-Response-Time', `${end - start}ms`)
    })

    // this.app.use(authMiddleware)
  }

  private initializeSwaggerUI(): void {
    // OpenAPI documentation for v1
    this.app.doc31('/swagger', (c) => {
      const { protocol: urlProtocol, hostname, port } = new URL(c.req.url)
      const protocol = c.req.header('x-forwarded-proto') ? `${c.req.header('x-forwarded-proto')}:` : urlProtocol

      return {
        openapi: '3.1.0',
        info: {
          version: '1.0.0',
          title: 'Kold Exercise API',
          description: `A fast, developer-friendly exercise database API serving the **public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db)** dataset (~870 exercises with images, target muscles, equipment, and step-by-step instructions). Built for the KoldGeneration Workout app.`
        },
        servers: [
          {
            url: `${protocol}//${hostname}${port ? `:${port}` : ''}`,
            description: 'Kold Exercise API — public-domain dataset (free-exercise-db, Unlicense)'
          }
        ]
      }
    })

    // API Documentation UI
    this.app.get(
      '/docs',
      Scalar({
        pageTitle: 'Kold Exercise API',
        theme: 'kepler',
        isEditable: false,
        layout: 'modern',
        darkMode: true,
        hideDownloadButton: true,
        hideDarkModeToggle: true,
        url: '/swagger',
        defaultOpenAllTags: true,
        hideClientButton: true,
        metaData: {
          applicationName: 'Kold Exercise API',
          author: 'KoldLab',
          creator: 'KoldLab',
          publisher: 'KoldLab',
          ogType: 'website',
          robots: 'index follow',
          description: `A fast exercise database API serving the public-domain free-exercise-db dataset (~870 exercises with images, target muscles, equipment, and instructions).`
        }
      })
    )
  }

  private initializeRouteFallback() {
    this.app.notFound((c) => {
      return c.json(
        {
          success: false,
          message: 'Route not found. See the API docs at /docs'
        },
        404
      )
    })
  }
  private initializeErrorHandler() {
    this.app.onError((err, c) => {
      const error = err as HTTPException
      console.log(error)
      return c.json({ success: false, message: error.message }, error.status || 500)
    })
  }
  public getApp() {
    return this.app
  }
}
