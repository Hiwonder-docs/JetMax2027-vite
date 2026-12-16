import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { compileScript, parse } from '@vue/compiler-sfc'
import { transformSync } from 'esbuild'
import * as vue from 'vue'
import { renderToString } from 'vue/server-renderer'

const theme = new URL('../docs/.vitepress/theme/', import.meta.url)

function loadModule(source, imports) {
  const module = { exports: {} }
  const { code } = transformSync(source, { loader: 'ts', format: 'cjs' })
  runInNewContext(code, {
    module, exports: module.exports,
    require(name) {
      if (name in imports) return imports[name]
      throw new Error(`Unexpected import: ${name}`)
    }
  })
  return module.exports
}

const versions = loadModule(readFileSync(new URL('kitVersions.ts', theme), 'utf8'), {})

async function renderSwitcher(version, screenMenu) {
  const filename = 'VersionSwitcher.vue'
  const source = readFileSync(new URL(filename, theme), 'utf8')
  const { descriptor } = parse(source, { filename })
  const compiled = compileScript(descriptor, { id: 'test-version-switcher', inlineTemplate: true })
  const base = `/projects/JetMax2027/en/${version}/`
  const component = loadModule(compiled.content, {
    vue,
    vitepress: {
      useData: () => ({ site: vue.ref({ base }) }),
      useRoute: () => ({ path: `${base}docs/example.html` })
    },
    './kitVersions': versions
  }).default
  return renderToString(vue.createSSRApp({ render: () => vue.h(component, { screenMenu }) }))
}

test('desktop menu identifies Latest and links to the hardware user manuals', async () => {
  const html = await renderSwitcher('latest', false)
  assert.match(html, /aria-label="Version: Latest"/)
  assert.match(html, /id="version-switcher-desktop"/)
  assert.match(html, /href="\/projects\/JetMax2027\/en\/orin-nano\/docs\/1\.%20JetMax%20User%20Manual\.html" target="_self"/)
  assert.match(html, /href="\/projects\/JetMax2027\/en\/raspberrypi\/docs\/1\.%20JetMax%20User%20Manual\.html" target="_self"/)
})

test('mobile menu has its own controls and identifies the active Orin Nano version', async () => {
  const html = await renderSwitcher('orin-nano', true)
  assert.match(html, /class="version-switcher-list is-mobile"/)
  assert.match(html, /id="version-switcher-mobile"/)
  assert.match(html, /aria-controls="version-switcher-mobile"/)
  assert.match(html, /aria-label="Version: Jetson Orin Nano"/)
  assert.match(html, /href="\/projects\/JetMax2027\/en\/latest\/" target="_self"/)
})

test('the homepage chooser offers tutorial versions and excludes the Latest landing page', () => {
  assert.equal(versions.kitVersions.length, 2)
  assert.equal(versions.kitVersions[0].id, 'orin-nano')
  assert.equal(versions.kitVersions[1].id, 'raspberrypi')
  assert.ok(!versions.kitVersions.some(({ id }) => id === 'latest'))
  const home = readFileSync(new URL('../content/latest/docs/index.md', import.meta.url), 'utf8')
  assert.match(home, /<KitVersionGuide\s*\/>/)
  const dialog = readFileSync(new URL('KitVersionDialog.vue', theme), 'utf8')
  assert.match(dialog, /Choose your JetMax2027 version/)
  assert.match(dialog, /window\.location\.assign/)
})
