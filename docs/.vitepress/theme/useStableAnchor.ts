import { nextTick, onBeforeUnmount, onMounted } from 'vue'
import { getScrollOffset, onContentUpdated, useRoute } from 'vitepress'

// Image dimensions prevent most shifts. Correct the remaining shifts caused by
// cached images, fonts and kit filtering after VitePress's initial anchor jump.
export function useStableAnchor() {
  const route = useRoute()
  let observer: ResizeObserver | null = null
  let frame = 0
  let timeout = 0
  let activeTarget: HTMLElement | null = null
  let activeUrl = ''
  let mounted = false

  function stop() {
    observer?.disconnect()
    observer = null
    window.cancelAnimationFrame(frame)
    window.clearTimeout(timeout)
    frame = 0
    timeout = 0
    activeTarget = null
  }

  function align() {
    frame = 0
    const target = activeTarget
    if (!target?.isConnected || location.href !== activeUrl) {
      stop()
      return
    }
    if (target.closest('[hidden]')) return

    const padding = Number.parseFloat(window.getComputedStyle(target).paddingTop) || 0
    const top = window.scrollY + target.getBoundingClientRect().top - getScrollOffset() + padding
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const destination = Math.max(0, Math.min(top, maxScroll))
    if (Math.abs(window.scrollY - destination) > 1) {
      window.scrollTo({ top: destination, left: 0, behavior: 'instant' })
    }
  }

  function scheduleAlign() {
    if (activeTarget && !frame) frame = window.requestAnimationFrame(align)
  }

  function start() {
    if (!mounted) return
    stop()
    if (!location.hash) return

    let target: HTMLElement | null
    try {
      target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    } catch {
      return
    }
    const doc = target?.closest('.vp-doc')
    if (!target || !doc) return

    activeTarget = target
    activeUrl = location.href
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleAlign)
      observer.observe(doc)
    }
    scheduleAlign()
    // A correction belongs to this navigation only, never to later reading.
    timeout = window.setTimeout(stop, 5000)
  }

  function afterContentUpdated() {
    if (mounted) void nextTick(start)
  }

  function handleAnchorClick(event: MouseEvent) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (!link || link.hasAttribute('download') || link.hasAttribute('target')) return
    const url = new URL(link.getAttribute('href')!, location.href)
    // Also handle clicking the same anchor again, which emits no hashchange.
    if (url.origin === location.origin && url.pathname === route.path && url.hash) {
      void nextTick(start)
    }
  }

  function handleImageLoad(event: Event) {
    if (event.target instanceof HTMLImageElement && event.target.closest('.vp-doc')) scheduleAlign()
  }

  function handleKeydown(event: KeyboardEvent) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stop()
  }

  onContentUpdated(afterContentUpdated)
  onMounted(() => {
    mounted = true
    window.addEventListener('hashchange', start)
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('pointerdown', stop, { passive: true })
    window.addEventListener('keydown', handleKeydown)
    document.addEventListener('click', handleAnchorClick)
    document.addEventListener('load', handleImageLoad, true)
    document.fonts?.ready.then(scheduleAlign)
    afterContentUpdated()
  })
  onBeforeUnmount(() => {
    mounted = false
    stop()
    window.removeEventListener('hashchange', start)
    window.removeEventListener('wheel', stop)
    window.removeEventListener('touchstart', stop)
    window.removeEventListener('pointerdown', stop)
    window.removeEventListener('keydown', handleKeydown)
    document.removeEventListener('click', handleAnchorClick)
    document.removeEventListener('load', handleImageLoad, true)
  })
}
