const rain = new Audio('/sounds/rain.mp3')
rain.loop = true
rain.volume = 0

const creak = new Audio('/sounds/creak.mp3')
creak.volume = 0.7

const page = new Audio('/sounds/page.mp3')
page.volume = 0.6

const RAIN_VOLUME = 0.35
let started = false
let muted = false

function play(audio) {
  audio.currentTime = 0
  audio.play().catch(() => {}) // missing file or blocked sound: ignore quietly
}

export const playCreak = () => play(creak)
export const playPage = () => play(page)

// Called on the first tap on the door: rain fades in slowly
export function startAmbience() {
  if (started) return
  started = true
  rain.play().catch(() => {})
  const t0 = performance.now()
  function fade() {
    const p = Math.min((performance.now() - t0) / 3500, 1)
    rain.volume = RAIN_VOLUME * p
    if (p < 1) requestAnimationFrame(fade)
  }
  fade()
}

// A small mute button in the top-right corner
const btn = document.createElement('button')
btn.className = 'mute'
btn.textContent = '♪'
btn.setAttribute('aria-label', 'Mute or unmute sound')
btn.addEventListener('click', () => {
  muted = !muted
  for (const a of [rain, creak, page]) a.muted = muted
  btn.classList.toggle('off', muted)
})
document.body.appendChild(btn)