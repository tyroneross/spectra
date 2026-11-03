import { afterEach, describe, expect, it } from 'vitest'
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const directories: string[] = []
const children: ChildProcess[] = []
afterEach(async () => {
  await Promise.all(children.splice(0).map(child => new Promise<void>(done => {
    if (child.exitCode !== null || child.signalCode !== null) return done()
    child.once('exit', () => done()); child.kill('SIGTERM')
  })))
  await Promise.all(directories.splice(0).map(path => rm(path, { recursive: true, force: true })))
})

describe('shared Claude/Codex storyline launch contract', () => {
  it('routes Claude storyline requests and exposes the same default skill to Codex', async () => {
    const router = await readFile(join(root, 'commands/spectra.md'), 'utf8')
    const skill = await readFile(join(root, 'skills/story-builder/SKILL.md'), 'utf8')
    const codex = JSON.parse(await readFile(join(root, '.codex-plugin/plugin.json'), 'utf8'))
    const claude = JSON.parse(await readFile(join(root, '.claude-plugin/plugin.json'), 'utf8'))
    expect(claude.name).toBe(codex.name)
    expect(codex.skills).toBe('./skills')
    expect(router).toMatch(/show, draft, edit, or reorder.*spectra:story-builder/)
    expect(skill).toContain('node <Spectra-package-root>/bin/spectra storyline <absolute-campaign-directory>')
    expect(skill).toContain('For show/edit/reorder requests, stop at the editor.')
    expect(await readFile(join(root, 'agents/marketing-planner.md'), 'utf8')).toContain('default Storyline Workbench')
  })

  it('launches the packed editor from another project and saves campaign files', async () => {
    const scratch = await mkdtemp(join(tmpdir(), 'spectra-packed-storyline-')); directories.push(scratch)
    const packed = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', scratch], {
      cwd: root, encoding: 'utf8', timeout: 30_000,
    }))[0]
    const paths = packed.files.map((file: { path: string }) => file.path)
    expect(paths).toEqual(expect.arrayContaining([
      'templates/storyline-workbench.html', 'templates/page-editor.mjs', 'dist/storyline/workbench.js',
      'skills/story-builder/SKILL.md', 'commands/spectra.md',
      '.claude-plugin/plugin.json', '.codex-plugin/plugin.json', 'plugin.json',
    ]))
    execFileSync('tar', ['-xzf', join(scratch, packed.filename), '-C', scratch])
    const packageRoot = join(scratch, 'package')
    // Reuse installed dependencies without installing anything or running postinstall hooks.
    await symlink(join(root, 'node_modules'), join(packageRoot, 'node_modules'), 'dir')
    const caller = join(scratch, 'unrelated-project'), campaign = join(caller, '.spectra/campaigns/test')
    await mkdir(caller)
    const child = spawn(process.execPath, [join(packageRoot, 'bin/spectra'), 'storyline', campaign], {
      cwd: caller, stdio: ['ignore', 'pipe', 'pipe'],
    }); children.push(child)
    const url = await new Promise<string>((done, reject) => {
      let output = '', errors = ''
      const timer = setTimeout(() => reject(new Error('Workbench startup timed out: ' + errors)), 15_000)
      child.stdout!.on('data', chunk => {
        output += chunk.toString(); const match = output.match(/Spectra storyline editor: (http:\/\/127\.0\.0\.1:\d+\/)/)
        if (match) { clearTimeout(timer); done(match[1]) }
      })
      child.stderr!.on('data', chunk => { errors += chunk.toString() })
      child.once('error', error => { clearTimeout(timer); reject(error) })
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`Workbench exited ${code}: ${errors}`)) })
    })
    expect(await (await fetch(url)).text()).toContain('Spectra Storyline Workbench')
    const initial = await (await fetch(url + 'api/narrative')).json()
    expect(initial.narrative.beats).toEqual([])
    const narrative = { ...initial.narrative, title: 'Package verification', beats: [
      { id: 'proof', role: 'Proof', time: '', message: 'Verify the shared editor', description: '', purpose: '' },
    ] }
    const response = await fetch(url + 'api/narrative', {
      method: 'PUT', headers: { Origin: new URL(url).origin, 'Content-Type': 'application/json', 'If-Match': initial.revision },
      body: JSON.stringify(narrative),
    })
    expect(response.status).toBe(200)
    expect(JSON.parse(await readFile(join(campaign, 'narrative.json'), 'utf8')).title).toBe('Package verification')
    expect(await readFile(join(campaign, 'narrative.md'), 'utf8')).toContain('Verify the shared editor')
  }, 30_000)
})
