import { describe, expect, it, vi } from 'vitest'
import { handleConnect } from '../../src/mcp/tools/connect.js'
import type { ToolContext } from '../../src/mcp/context.js'
import type { Driver } from '../../src/core/types.js'

function setup() {
  const create = vi.fn().mockResolvedValue({ id: 'app-session' })
  const ctx = { sessions: { create }, drivers: new Map(), launches: new Map() } as unknown as ToolContext
  const driver = {
    connect: vi.fn().mockResolvedValue(undefined),
    snapshot: vi.fn().mockResolvedValue({ platform: 'macos', elements: [], timestamp: 0 }),
  } as unknown as Driver
  return { ctx, create, driver }
}

describe('explicit macOS app targets', () => {
  it.each(['app:Easy Terminal', 'app: Easy Terminal ', 'Easy Terminal'])(
    'passes the actual app name to the driver and session for %s', async (target) => {
      const { ctx, create, driver } = setup()
      await handleConnect({ target, pid: 91159 }, ctx, () => driver)
      const expected = { appName: 'Easy Terminal', pid: 91159 }
      expect(driver.connect).toHaveBeenCalledWith(expected)
      expect(create).toHaveBeenCalledWith(expect.objectContaining({ platform: 'macos', target: expected }))
    },
  )

  it('normalizes record-only sessions without constructing an AX driver', async () => {
    const { ctx, create } = setup()
    const factory = vi.fn()
    await handleConnect({ target: 'app:Easy Terminal', record: true }, ctx, factory)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ target: { appName: 'Easy Terminal' } }))
    expect(factory).not.toHaveBeenCalled()
  })

  it.each(['app:', 'app:   '])('rejects an empty app selector before creating a session: %s', async (target) => {
    const { ctx, create, driver } = setup()
    await expect(handleConnect({ target }, ctx, () => driver)).rejects.toThrow('requires an app name')
    expect(create).not.toHaveBeenCalled()
  })

  it.each(['app:sim:Example', 'app:https://Example', 'app:pid:123'])(
    'keeps an explicit app selector macOS-scoped: %s', async (target) => {
      const { ctx, driver } = setup()
      await handleConnect({ target }, ctx, () => driver)
      expect(driver.connect).toHaveBeenCalledWith({ appName: target.slice(4) })
    },
  )
})
