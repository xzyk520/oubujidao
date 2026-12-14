// Embedded story games prepare their first scene while the host shows its opening card.
function waitForStoryStart(start) {
  if (window.parent === window || !new URLSearchParams(location.search).has('story-preview')) return false

  function receiveStart(event) {
    if (event.source !== window.parent || event.origin !== location.origin) return
    if (event.data?.type !== 'story-minigame:start') return
    window.removeEventListener('message', receiveStart)
    start()
  }

  window.addEventListener('message', receiveStart)
  window.parent.postMessage({ type: 'story-minigame:ready' }, location.origin)
  return true
}
