// Stand-ins for the YouTube, SoundCloud and Spotify player SDKs. They draw a
// still card and report play/pause, which is all the bottom player listens to.
(() => {
  function card(host, provider, detail) {
    const el = document.createElement('div')
    el.style.cssText = 'height:100%;display:grid;place-content:center;gap:4px;text-align:center;' +
      'background:linear-gradient(135deg,#23262d,#3a3f4a);color:#d7dae0;font:500 13px system-ui'
    const state = document.createElement('small')
    state.textContent = 'Paused'
    el.append(`${provider} player`, state)
    el.title = detail || ''
    host.replaceWith(el)
    return { el, playing: value => { state.textContent = value ? 'Playing' : 'Paused' } }
  }

  if (location.pathname !== '/design-embeds/soundcloud.html') {
    window.YT = {
      Player: function (target, { videoId, events }) {
        const view = card(target, 'YouTube', videoId)
        const set = value => { view.playing(value); events.onStateChange({ data: value ? 1 : 2 }) }
        this.playVideo = () => set(true)
        this.pauseVideo = () => set(false)
        this.destroy = () => view.el.remove()
        setTimeout(() => events.onReady(), 50)
      },
    }

    const Events = { READY: 'ready', PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', ERROR: 'error', PLAY_PROGRESS: 'progress' }
    window.SC = {
      Widget: Object.assign(iframe => {
        const listeners = {}
        const set = value => {
          iframe.contentWindow?.postMessage({ designPlaying: value }, location.origin)
          listeners[value ? 'play' : 'pause']?.()
        }
        return {
          bind: (name, fn) => { listeners[name] = fn; if (name === 'ready') setTimeout(fn, 50) },
          unbind: name => { delete listeners[name] },
          seekTo() {}, play: () => set(true), pause: () => set(false),
        }
      }, { Events }),
    }

    const spotify = {
      createController(target, { uri }, ready) {
        const view = card(target, 'Spotify', uri)
        const listeners = {}
        const set = value => {
          view.playing(value)
          listeners.playback_update?.({ data: { playingURI: uri, isBuffering: false, isPaused: !value, duration: 372000, position: 1000 } })
        }
        ready({
          addListener: (name, fn) => { listeners[name] = fn; if (name === 'ready') setTimeout(fn, 50) },
          resume: () => set(true), pause: () => set(false), destroy: () => view.el.remove(),
        })
      },
    }

    const sdk = document.currentScript.src.split('?')[1]
    if (sdk === 'youtube') window.onYouTubeIframeAPIReady?.()
    if (sdk === 'spotify') window.onSpotifyIframeApiReady?.(spotify)
  } else {
    const view = card(document.body.firstElementChild, 'SoundCloud')
    addEventListener('message', event => view.playing(event.data.designPlaying))
  }
})()
