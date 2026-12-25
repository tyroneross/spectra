import { z } from 'zod'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BrowserManager } from '../cdp/browser.js'
import { CdpConnection } from '../cdp/connection.js'
import { TargetDomain } from '../cdp/target.js'

export const recipeSchema = z
  .object({
    url: z
      .string()
      .url()
      .refine((value) => {
        const u = new URL(value)
        return (
          u.protocol === 'http:' &&
          ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) &&
          !u.username &&
          !u.password &&
          !u.search &&
          !u.hash
        )
      }, 'Use a local HTTP URL without credentials, query or fragment')
      .transform((value) => new URL(value).href),
    viewport: z
      .object({ width: z.number().int().min(64).max(4096), height: z.number().int().min(64).max(4096) })
      .strict(),
    landmarks: z.array(z.string().min(1).max(500)).min(1).max(50),
    // Assertions only: navigation and clicks can perform irreversible application actions.
    steps: z
      .array(z.object({ selector: z.string().min(1).max(500) }).strict())
      .max(50)
      .default([]),
    masks: z.array(z.string().min(1).max(500)).max(50).default([]),
    sourcePaths: z.array(z.string().min(1)).max(100).default([]),
  })
  .strict()
export type Recipe = z.output<typeof recipeSchema>

export async function replay(recipe: Recipe): Promise<{
  png: Buffer
  text: string
  masks: Array<{ x: number; y: number; width: number; height: number }>
}> {
  const profile = await mkdtemp(join(tmpdir(), 'spectra-recipe-'))
  const browser = new BrowserManager(),
    conn = new CdpConnection({ timeoutMs: 10000 })
  try {
    await conn.connect(await browser.launch({ headless: true, port: 0, userDataDir: profile }))
    const target = new TargetDomain(conn),
      id = await target.createPage('about:blank'),
      session = await target.attach(id)
    const send = <T = unknown>(method: string, params?: Record<string, unknown>) =>
      conn.send<T>(method, params, session)
    const origin = new URL(recipe.url).origin
    let blocked = false
    conn.on('Fetch.requestPaused', (event) => {
      const e = event as { requestId: string; request: { url: string; method: string } }
      let allowed = false
      try {
        allowed = new URL(e.request.url).origin === origin && ['GET', 'HEAD'].includes(e.request.method)
      } catch {
        /* blocked */
      }
      if (!allowed) blocked = true
      void send(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest', {
        requestId: e.requestId,
        ...(allowed ? {} : { errorReason: 'BlockedByClient' }),
      }).catch(() => {})
    })
    await send('Page.enable')
    await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] })
    await send('Emulation.setDeviceMetricsOverride', {
      ...recipe.viewport,
      deviceScaleFactor: 1,
      mobile: false,
    })
    const loaded = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        conn.off('Page.loadEventFired', done)
        reject(new Error('Page load timed out'))
      }, 10000)
      const done = () => {
        clearTimeout(timer)
        conn.off('Page.loadEventFired', done)
        resolve()
      }
      conn.on('Page.loadEventFired', done)
    })
    const [navigation] = await Promise.all([
      send<{ errorText?: string }>('Page.navigate', { url: recipe.url }),
      loaded,
    ])
    if (navigation.errorText) throw new Error(`Navigation failed: ${navigation.errorText}`)
    const deadline = Date.now() + 2500
    for (;;) {
      const result = await send<{
        result: {
          value?: {
            url: string
            text: string
            missing: string[]
            masks: Array<{ x: number; y: number; width: number; height: number }>
            login: boolean
            missingMask: boolean
          }
        }
        exceptionDetails?: unknown
      }>('Runtime.evaluate', {
        expression: `(() => {
        const selectors = ${JSON.stringify(recipe.steps.map((s) => s.selector))};
        const masks = ${JSON.stringify(recipe.masks)};
        const regions = masks.map(s => [...document.querySelectorAll(s)]);
        const nodes = [...new Set(regions.flat())];
        const boxes = nodes.map(e => {
          const {x,y,width,height} = e.getBoundingClientRect();
          return {x,y,width,height};
        });
        const old = nodes.map(e=>e.getAttribute('style'));
        let text;
        try {
          for (const e of nodes) e.style.setProperty('display','none','important');
          text = document.body?.innerText || '';
        } finally {
          nodes.forEach((e,i)=>old[i]===null?e.removeAttribute('style'):e.setAttribute('style',old[i]));
        }
        return {url:location.href,text,missing:selectors.filter(s => !document.querySelector(s)),
          masks:boxes,missingMask:regions.some(r=>!r.length),login:!!document.querySelector('input[type=password]')};
      })()`,
        returnByValue: true,
      })
      if (result.exceptionDetails || !result.result.value)
        throw new Error('Unable to inspect page or mask selector')
      const page = result.result.value
      if (blocked || new URL(page.url).origin !== origin || page.url !== recipe.url || page.login)
        throw new Error('Replay stopped: login, redirect or disallowed request detected')
      if (
        (page.missingMask || page.missing.length || recipe.landmarks.some((l) => !page.text.includes(l))) &&
        Date.now() < deadline
      ) {
        await new Promise((resolve) => setTimeout(resolve, 100))
        continue
      }
      if (page.missingMask) throw Error('Missing mask selector')
      for (const [i, step] of recipe.steps.entries())
        if (page.missing.includes(step.selector))
          throw new Error(`Step ${i + 1} missing selector: ${step.selector}`)
      for (const landmark of recipe.landmarks)
        if (!page.text.includes(landmark)) throw new Error(`Missing landmark: ${landmark}`)
      const shot = await send<{ data: string }>('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: false,
      })
      if (blocked) throw Error('Disallowed request during capture')
      return { png: Buffer.from(shot.data, 'base64'), text: page.text, masks: page.masks }
    }
  } finally {
    await conn.close().catch(() => {})
    await browser.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
}
