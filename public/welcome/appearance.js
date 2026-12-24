// Share the light appearance with the workspace and its embedded samples in this tab.
(() => {
  const root = document.documentElement
  const page = new URL(location.href)
  if (page.pathname.startsWith('/inside') && !page.searchParams.has('sample') ||
      page.pathname.startsWith('/ledger')) return
  const onLanding = page.pathname === '/welcome/index.html'
  const valid = value => value === 'jade' || value === 'linen'
  let saved
  try { saved = sessionStorage.getItem('hisabo.appearance') } catch {}
  const requested = page.searchParams.get('look')

  function apply(look) {
    root.dataset.look = look
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta && root.dataset.theme !== 'dark') meta.content = look === 'linen' ? '#faf6ec' : '#eef2f3'
    if (!onLanding) return
    try { sessionStorage.setItem('hisabo.appearance', look) } catch {}
    document.querySelectorAll('iframe').forEach(frame => {
      frame.contentWindow?.postMessage({type:'hisabo-look', look}, location.origin)
    })
  }
  apply(onLanding && valid(requested) ? requested : valid(saved) ? saved : 'jade')

  if (!onLanding) {
    window.addEventListener('message', event => {
      if (event.origin === location.origin && event.source === parent &&
          event.data?.type === 'hisabo-look' && valid(event.data.look)) apply(event.data.look)
    })
    return
  }

  document.addEventListener('DOMContentLoaded', () => {
    const switcher = document.querySelector('#appearance')
    switcher.value = root.dataset.look
    switcher.onchange = () => {
      const url = new URL(location.href)
      url.searchParams.set('look', switcher.value)
      history.replaceState(history.state, '', url)
      apply(switcher.value)
    }
    document.querySelectorAll('iframe').forEach(frame => {
      frame.addEventListener('load', () => frame.contentWindow?.postMessage(
        {type:'hisabo-look',look:root.dataset.look},location.origin))
    })
  })
})()
