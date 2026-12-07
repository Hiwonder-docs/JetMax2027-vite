import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { transformSync } from 'esbuild'

const source = readFileSync(new URL('../docs/.vitepress/theme/useStableAnchor.ts', import.meta.url), 'utf8')
const { code } = transformSync(source, { loader: 'ts', format: 'cjs' })
const page = 'https://wiki.hiwonder.com/projects/JetMax2027/en/orin-nano/docs/2.%20Robotic%20Arm%20Basic%20Control%20Manual.html'
const anchor = '_2-1-bus-servo-control-node'

function setup(hash = `#${anchor}`) {
  const frames = new Map()
  const timers = new Map()
  const windowEvents = new Map()
  const documentEvents = new Map()
  const observers = []
  let nextId = 1
  let mounted
  let unmounted
  let contentUpdated
  let headingTop = 640
  const location = new URL(page + hash)
  const route = { path: location.pathname }
  const doc = {}
  const target = {
    isConnected: true,
    closest: (selector) => selector === '.vp-doc' ? doc : null,
    getBoundingClientRect: () => ({ top: headingTop - window.scrollY })
  }
  function add(events, name, callback) {
    if (!events.has(name)) events.set(name, new Set())
    events.get(name).add(callback)
  }
  const window = {
    scrollY: 0,
    innerHeight: 800,
    getComputedStyle: () => ({ paddingTop: '0px' }),
    scrollTo: ({ top }) => { window.scrollY = top },
    requestAnimationFrame: (callback) => { const id = nextId++; frames.set(id, callback); return id },
    cancelAnimationFrame: (id) => frames.delete(id),
    setTimeout: (callback) => { const id = nextId++; timers.set(id, callback); return id },
    clearTimeout: (id) => timers.delete(id),
    addEventListener: (name, callback) => add(windowEvents, name, callback),
    removeEventListener: (name, callback) => windowEvents.get(name)?.delete(callback)
  }
  class Element {
    constructor(href) { this.href = href }
    closest(selector) {
      if (selector === 'a[href]') return this
      if (selector === '.vp-doc') return doc
      return null
    }
    hasAttribute() { return false }
    getAttribute() { return this.href }
  }
  class HTMLImageElement extends Element {}
  const document = {
    documentElement: { scrollHeight: 10000 },
    getElementById: (id) => id === anchor ? target : null,
    fonts: { ready: Promise.resolve() },
    addEventListener: (name, callback) => add(documentEvents, name, callback),
    removeEventListener: (name, callback) => documentEvents.get(name)?.delete(callback)
  }
  class ResizeObserver {
    constructor(callback) { this.callback = callback; observers.push(this) }
    observe() { this.active = true }
    disconnect() { this.active = false }
  }
  const module = { exports: {} }
  runInNewContext(code, {
    module, exports: module.exports, window, document, location, URL,
    Element, HTMLImageElement, ResizeObserver,
    require(name) {
      if (name === 'vue') return {
        nextTick: (callback) => Promise.resolve().then(callback),
        onMounted: (callback) => { mounted = callback },
        onBeforeUnmount: (callback) => { unmounted = callback }
      }
      if (name === 'vitepress') return {
        useRoute: () => route,
        getScrollOffset: () => 80,
        onContentUpdated: (callback) => { contentUpdated = callback }
      }
      throw new Error(`Unexpected module: ${name}`)
    }
  })
  module.exports.useStableAnchor()
  const dispatch = (events, name, event) => {
    for (const callback of events.get(name) || []) callback(event)
  }
  return {
    window, location, document, target, route, mounted: () => mounted(),
    unmounted: () => unmounted(), contentUpdated: () => contentUpdated(),
    moveHeading: (top) => { headingTop = top },
    resize: () => observers.filter((observer) => observer.active).forEach((observer) => observer.callback()),
    dispatch: (name, event) => dispatch(windowEvents, name, event),
    clickAnchor: () => dispatch(documentEvents, 'click', { button: 0, target: new Element(`#${anchor}`) }),
    imageLoaded: () => dispatch(documentEvents, 'load', { target: new HTMLImageElement() }),
    expire: () => [...timers.values()].forEach((callback) => callback()),
    listenerCount: () => [...windowEvents.values(), ...documentEvents.values()].reduce((sum, set) => sum + set.size, 0),
    async flush() {
      await Promise.resolve()
      await Promise.resolve()
      for (const [id, callback] of frames) { frames.delete(id); callback() }
    }
  }
}

test('direct chapter URL uses the same header offset as VitePress', async () => {
  const env = setup()
  env.mounted()
  await env.flush()
  assert.equal(env.window.scrollY, 560)
})

test('corrects cached image and font layout shifts after the first jump', async () => {
  const env = setup()
  env.mounted()
  await env.flush()
  env.moveHeading(790)
  env.resize()
  env.imageLoaded()
  await env.flush()
  assert.equal(env.window.scrollY, 710)
})

test('wheel, touch and keyboard scrolling cancel further corrections', async () => {
  for (const [name, event] of [['wheel', {}], ['touchstart', {}], ['pointerdown', {}], ['keydown', { key: 'PageDown' }]]) {
    const env = setup()
    env.mounted()
    await env.flush()
    env.dispatch(name, event)
    env.window.scrollY = 1000
    env.moveHeading(790)
    env.resize()
    env.imageLoaded()
    await env.flush()
    assert.equal(env.window.scrollY, 1000, name)
  }
})

test('clicking the same chapter again restarts alignment without a hashchange', async () => {
  const env = setup()
  env.mounted()
  await env.flush()
  env.dispatch('wheel', {})
  env.window.scrollY = 2000
  env.clickAnchor()
  await env.flush()
  assert.equal(env.window.scrollY, 560)
})

test('new page content restarts positioning; missing and malformed hashes do nothing', async () => {
  const env = setup()
  env.mounted()
  await env.flush()
  env.location.hash = '#missing'
  env.contentUpdated()
  await env.flush()
  assert.equal(env.window.scrollY, 560)
  env.location.hash = `#${anchor}`
  env.moveHeading(1100)
  env.contentUpdated()
  await env.flush()
  assert.equal(env.window.scrollY, 1020)
  const malformed = setup('#%E0%A4%A')
  malformed.mounted()
  await malformed.flush()
  assert.equal(malformed.window.scrollY, 0)
})

test('correction expires, respects page scroll limits and cleans up listeners', async () => {
  const env = setup()
  env.moveHeading(9990)
  env.mounted()
  await env.flush()
  assert.equal(env.window.scrollY, 9200)
  env.expire()
  env.window.scrollY = 1000
  env.imageLoaded()
  await env.flush()
  assert.equal(env.window.scrollY, 1000)
  env.unmounted()
  assert.equal(env.listenerCount(), 0)
})
