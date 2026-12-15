/**
 * Hafif savaş temalı ses efektleri. Harici dosya yok: hepsi WebAudio ile sentezlenir.
 * Tarayıcılar sesi kullanıcı etkileşiminden önce engeller; ilk dokunuşta bağlam açılır.
 */
const MUTE_KEY = 'akritas.muted'

let ctx: AudioContext | null = null
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1'

function audio(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx ??= new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function isMuted() {
  return muted
}
export function setMuted(value: boolean) {
  muted = value
  localStorage.setItem(MUTE_KEY, value ? '1' : '0')
}

// ---- yapı taşları

function tone(c: AudioContext, opts: { freq: number; to?: number; start?: number; dur: number; type?: OscillatorType; gain?: number; lowpass?: number }) {
  const t0 = c.currentTime + (opts.start ?? 0)
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = opts.type ?? 'sine'
  osc.frequency.setValueAtTime(opts.freq, t0)
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + opts.dur)
  const peak = opts.gain ?? 0.2
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur)
  let node: AudioNode = osc
  if (opts.lowpass) {
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = opts.lowpass
    osc.connect(f)
    node = f
  }
  node.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + opts.dur + 0.05)
}

function noise(c: AudioContext, opts: { start?: number; dur: number; gain?: number; freq: number }) {
  const t0 = c.currentTime + (opts.start ?? 0)
  const len = Math.max(1, Math.floor(c.sampleRate * opts.dur))
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = opts.freq
  const g = c.createGain()
  g.gain.value = opts.gain ?? 0.2
  src.connect(f).connect(g).connect(c.destination)
  src.start(t0)
}

/** Savaş davulu vuruşu */
function drum(c: AudioContext, start = 0, gain = 0.5) {
  tone(c, { freq: 150, to: 45, start, dur: 0.28, gain })
  noise(c, { start, dur: 0.06, gain: gain * 0.25, freq: 1500 })
}

/** Boru / zurna benzeri tiz-pırıltılı nota */
function horn(c: AudioContext, freq: number, start: number, dur: number, gain = 0.13) {
  tone(c, { freq, start, dur, type: 'sawtooth', gain, lowpass: 1800 })
  tone(c, { freq: freq * 2, start, dur: dur * 0.8, type: 'triangle', gain: gain * 0.4 })
}

// ---- dışa açık efektler

/** İki piyon çarpıştı: metal şakırtısı + darbe */
export function playClash() {
  const c = audio()
  if (!c) return
  noise(c, { dur: 0.18, gain: 0.35, freq: 3200 })
  tone(c, { freq: 880, to: 600, dur: 0.22, type: 'square', gain: 0.07, lowpass: 3000 })
  tone(c, { freq: 1320, to: 900, dur: 0.18, type: 'square', gain: 0.05, lowpass: 3500 })
  drum(c, 0.02, 0.45)
}

/** Sur kapısı yıkıldı: ağır taş gürültüsü */
export function playBreach() {
  const c = audio()
  if (!c) return
  noise(c, { dur: 0.5, gain: 0.4, freq: 600 })
  tone(c, { freq: 90, to: 40, dur: 0.45, gain: 0.5 })
  drum(c, 0.12, 0.45)
}

/** Bir ilçe fethedildi: davul + kısa zafer borusu */
export function playCapture() {
  const c = audio()
  if (!c) return
  drum(c, 0, 0.55)
  drum(c, 0.16, 0.4)
  horn(c, 392, 0.12, 0.2)
  horn(c, 523, 0.3, 0.38)
}

/** Bir ilçe kaybedildi: boğuk davul + inen minör nota */
export function playLoss() {
  const c = audio()
  if (!c) return
  drum(c, 0, 0.6)
  horn(c, 262, 0.14, 0.3, 0.11)
  horn(c, 208, 0.42, 0.55, 0.11)
}

export function playCorrect() {
  const c = audio()
  if (!c) return
  tone(c, { freq: 660, dur: 0.12, type: 'triangle', gain: 0.18 })
  tone(c, { freq: 990, start: 0.09, dur: 0.22, type: 'triangle', gain: 0.18 })
}

export function playWrong() {
  const c = audio()
  if (!c) return
  tone(c, { freq: 200, to: 110, dur: 0.32, type: 'sawtooth', gain: 0.12, lowpass: 700 })
}

/** Maç zaferi: davul ritmi + üç notalı fanfar */
export function playVictory() {
  const c = audio()
  if (!c) return
  for (let i = 0; i < 3; i++) drum(c, i * 0.2, 0.45)
  horn(c, 392, 0.65, 0.22)
  horn(c, 523, 0.88, 0.22)
  horn(c, 659, 1.11, 0.22)
  horn(c, 784, 1.34, 0.7, 0.15)
}

/** Maç yenilgisi: yavaş davul + alçalan boru */
export function playDefeat() {
  const c = audio()
  if (!c) return
  drum(c, 0, 0.55)
  drum(c, 0.5, 0.45)
  horn(c, 330, 0.8, 0.4, 0.1)
  horn(c, 262, 1.2, 0.4, 0.1)
  horn(c, 196, 1.6, 0.9, 0.1)
}

export function playDraw() {
  const c = audio()
  if (!c) return
  drum(c, 0, 0.45)
  horn(c, 330, 0.3, 0.5, 0.1)
}

/** Tarayıcının ses kısıtını ilk dokunuşta kaldırır. */
export function unlockAudioOnFirstGesture() {
  const unlock = () => {
    audio()
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
}
