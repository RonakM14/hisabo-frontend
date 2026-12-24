(() => {
  const tabs = [...document.querySelectorAll('.tools-tabs button')]
  const tools = document.getElementById('tools')
  const toolStage = tools.querySelector('.tools-stage')
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')))
  const art = panels.map(panel => panel.querySelector('img'))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const edge = .08
  const stride = (1 - 2 * edge) / (tabs.length - 1)
  let selectedTool = -1
  let toolDistance = 0
  let toolPosition = -1

  function displayTool(position) {
    if (position === toolPosition) return
    toolPosition = position
    const index = Math.round(position)
    if (index !== selectedTool) {
      selectedTool = index
      tabs.forEach((button, i) => {
        const active = index === i
        button.setAttribute('aria-selected', String(active))
        button.tabIndex = active ? 0 : -1
        panels[i].inert = !active
        panels[i].hidden = false
      })
    }
    panels.forEach((panel, i) => {
      const offset = i - position
      const fade = Math.min(1, Math.max(0, (.71 - Math.abs(offset)) / .42))
      art[i].style.opacity = String(fade * fade * (3 - 2 * fade))
      art[i].style.transform = 'translateY(' + offset * 12 + '%) scale(' + (1 - Math.abs(offset) * .08) + ')'
      if (i === index) {
        const copy = panel.lastElementChild
        copy.style.transform = 'translateY(' + offset * 28 + 'px)'
        copy.style.opacity = String(Math.max(.65, fade))
      }
    })
  }

  // Native scroll is the timeline. Reversing direction needs no catch-up.
  function followTools() {
    if (!toolDistance) return
    const progress = -tools.getBoundingClientRect().top / toolDistance
    const position = Math.max(0, Math.min(tabs.length - 1, (progress - edge) / stride))
    displayTool(reduced.matches ? Math.round(position) : position)
  }

  function layoutTools() {
    // Preserve access to all links at high zoom and on very short screens.
    const fits = toolStage.offsetHeight <= innerHeight + 1
    tools.classList.toggle('scroll-tools', fits && !document.body.classList.contains('premium-still'))
    toolDistance = tools.offsetHeight - toolStage.offsetHeight
    if (toolDistance) followTools()
    else displayTool(Math.max(0, selectedTool))
  }

  function chooseTool(index, keyboard = false) {
    if (!toolDistance) displayTool(index)
    else {
      const top = scrollY + tools.getBoundingClientRect().top + toolDistance * (edge + index * stride)
      window.scrollTo({top, behavior:keyboard || reduced.matches ? 'instant' : 'smooth'})
      if (keyboard || reduced.matches) followTools()
    }
    if (keyboard) tabs[index].focus({preventScroll:true})
  }
  tabs.forEach((tab, i) => {
    tab.onclick = event => chooseTool(i, event.detail === 0)
    tab.onkeydown = event => {
      const index = {Home:0, End:tabs.length-1, ArrowLeft:i-1, ArrowRight:i+1}[event.key]
      if (index === undefined) return
      event.preventDefault()
      chooseTool((index + tabs.length) % tabs.length, true)
    }
  })
  displayTool(0)
  layoutTools()
  addEventListener('scroll', followTools, {passive:true})
  addEventListener('resize', layoutTools)
  new ResizeObserver(layoutTools).observe(toolStage)
  new MutationObserver(layoutTools).observe(document.body, {attributes:true, attributeFilter:['class']})
  reduced.addEventListener('change', layoutTools)

  const steps = [...document.querySelectorAll('.walk-copy article')]
  const images = document.querySelectorAll('.walk-images img')
  const still = () => document.body.classList.contains('premium-still') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  const narrow = matchMedia('(max-width: 800px)')
  let current = -1
  function track() {
    if (narrow.matches) return
    const index = steps.findIndex(step => step.getBoundingClientRect().bottom > innerHeight / 2)
    const next = index < 0 ? steps.length - 1 : index
    if (current === next) return
    current = next
    images.forEach((image,i) => image.classList.toggle('current', i === current))
  }
  track()
  addEventListener('scroll', track, {passive:true})
  addEventListener('resize', track)

  const section = document.getElementById('moments')
  const stage = section.querySelector('.moments-stage')
  const dots = stage.querySelector('.moment-dots')
  const moments = [...section.querySelectorAll('[data-moment]')].map(button => ({
    button,
    copy: document.getElementById(button.getAttribute('aria-controls')),
    panel: document.getElementById(button.dataset.moment),
    image: document.getElementById(button.dataset.moment).querySelector('img')
  }))
  const last = moments.length - 1
  const clamp = value => Math.min(1, Math.max(0, value))
  let activeMoment = -1
  let previousPosition = -1
  let travel = 0

  function renderMoment(position) {
    const index = Math.round(position)
    if (activeMoment !== index) {
      activeMoment = index
      moments.forEach(({button, copy, panel}, i) => {
        const selected = index === i
        button.setAttribute('aria-expanded', String(selected))
        button.setAttribute('aria-disabled', String(selected))
        copy.hidden = !selected
        panel.inert = !selected
        panel.setAttribute('aria-hidden', String(!selected))
        panel.hidden = false
      })
    }
    // All transforms depend on the same scroll coordinate, including on reversal.
    const frame = still() ? index : position
    if (previousPosition === frame) return
    previousPosition = frame
    moments.forEach(({image}, i) => {
      const offset = i - frame
      const fade = clamp((.68 - Math.abs(offset)) / .36)
      image.style.opacity = String(fade * fade * (3 - 2 * fade))
      image.style.transform = 'translateY(' + offset * 7 + '%) scale(' + (1 - Math.abs(offset) * .08) + ')'
    })
  }

  // Track the entire pinned distance, even while the first and last cards hold.
  // Keep one continuous angle so reversing at the end never wraps to zero.
  let progress = 0
  let target = 0
  let animation = 0
  let previousTime = 0
  function paintMonth() {
    dots.style.transform = 'rotate(' + progress * 360 + 'deg)'
    renderMoment(clamp((progress - .1) / .8) * last)
  }

  function easeMonth(time) {
    const elapsed = Math.min(64, time - previousTime)
    previousTime = time
    progress += (target - progress) * (1 - Math.exp(-elapsed / 100))
    if (Math.abs(target - progress) < .0001) progress = target
    paintMonth()
    animation = progress === target ? 0 : requestAnimationFrame(easeMonth)
  }

  function followMonth() {
    if (!travel) return
    const bounds = section.getBoundingClientRect()
    target = clamp(-bounds.top / travel)
    if (target === progress && !animation) return
    // Reduced motion follows the finger directly, with no momentum after release.
    if (still() || bounds.top >= innerHeight || bounds.bottom <= 0) {
      cancelAnimationFrame(animation)
      animation = 0
      progress = target
      paintMonth()
    } else if (!animation) {
      previousTime = performance.now()
      animation = requestAnimationFrame(easeMonth)
    }
  }

  function measureMonth() {
    cancelAnimationFrame(animation)
    animation = 0
    section.classList.toggle('scroll-month', !document.body.classList.contains('premium-still'))
    travel = section.offsetHeight - stage.offsetHeight
    previousPosition = -1
    if (travel) {
      progress = target = clamp(-section.getBoundingClientRect().top / travel)
      paintMonth()
    } else renderMoment(Math.max(0, activeMoment))
  }

  moments.forEach(({button}, i) => {
    button.onclick = () => {
      if (!travel) return renderMoment(i)
      const start = scrollY + section.getBoundingClientRect().top
      window.scrollTo({top:start + travel * (.1 + .8 * i / last), behavior:still() ? 'instant' : 'smooth'})
    }
  })
  measureMonth()
  addEventListener('scroll', followMonth, {passive:true})
  new ResizeObserver(measureMonth).observe(stage)
  new MutationObserver(measureMonth).observe(document.body, {attributes:true, attributeFilter:['class']})
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', measureMonth)

  const dialog = document.getElementById('example')
  const sample = dialog.querySelector('iframe')
  document.querySelectorAll('[data-example]').forEach(button => {
    button.onclick = () => {
      document.getElementById('example-title').textContent = button.closest('article')?.querySelector('h2').textContent || button.textContent
      sample.src = '/inside?sample=' + button.dataset.example + (still() ? '&motion=off' : '')
      dialog.showModal()
    }
  })
  dialog.onclose = () => sample.removeAttribute('src')
})()
