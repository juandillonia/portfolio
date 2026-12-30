import type { Language } from '../../content/types'
import { SPELLS, type SpellId } from '../spells/spells'

/** Voces de los hechizos, en `public/voces/<idioma>/<hechizo>.mp3`. */
const VOICES = `${import.meta.env.BASE_URL}voces`

/** Efectos disponibles. Se sintetizan: no usan archivos de audio. */
export type SoundName =
	| 'glass'
	| 'pop'
	| 'pour'
	| 'plunge'
	| 'arrive'
	| 'rise'
	| 'spell'
	| 'fire'
	| 'patronus'
	| 'owl'
	| 'wings'
	| 'seal'

/** Notas de la caja de música de fondo, en Hz (re menor, propias). */
const MELODY = [293.7, 349.2, 440, 466.2, 587.3, 698.5, 880]

interface ToneOptions {
	from: number
	to?: number
	duration: number
	volume: number
	type?: OscillatorType
	delay?: number
}

interface NoiseOptions {
	from: number
	to: number
	duration: number
	volume: number
	q?: number
	delay?: number
}

export class AudioEngine {
	isMuted = true
	private context: AudioContext | null = null
	private output!: GainNode
	private reverb!: ConvolverNode
	private noise!: AudioBuffer
	private melodyTimer = 0
	private language: Language = 'es'
	private voices = new Map<string, AudioBuffer>()

	/** Los navegadores solo permiten sonido después de un clic. */
	setMuted(muted: boolean) {
		this.isMuted = muted
		if (!muted && !this.context) this.start()
		if (!this.context) return
		void this.context.resume()
		const now = this.context.currentTime
		this.output.gain.setTargetAtTime(muted ? 0 : 0.8, now, 0.3)
	}

	/** Cambia el idioma en el que se pronuncian los hechizos. */
	setLanguage(language: Language) {
		this.language = language
		if (this.context) void this.loadVoices()
	}

	play(name: SoundName) {
		if (this.isMuted || !this.context) return
		this.recipes[name]()
	}

	/** Pronuncia el hechizo, con el eco del castillo. */
	speak(spell: SpellId) {
		const voice = this.voices.get(`${this.language}/${spell}`)
		if (this.isMuted || !this.context || !voice) return
		const source = this.context.createBufferSource()
		source.buffer = voice
		const echo = this.context.createGain()
		echo.gain.value = 0.35
		source.connect(this.output)
		source.connect(echo).connect(this.reverb)
		source.start()
	}

	private async loadVoices() {
		const isFirst = this.voices.size === 0
		const download = async (id: SpellId) => {
			const name = `${this.language}/${id}`
			if (this.voices.has(name)) return
			const response = await fetch(`${VOICES}/${name}.mp3`)
			const data = await response.arrayBuffer()
			this.voices.set(name, await this.context!.decodeAudioData(data))
			// Lumos se lanza al entrar, antes de que su voz esté lista.
			if (isFirst && id === 'lumos') this.speak(id)
		}
		// Si falta una voz, el hechizo funciona igual, en silencio.
		const downloads = SPELLS.map(({ id }) => download(id))
		await Promise.allSettled(downloads)
	}

	private recipes: Record<SoundName, () => void> = {
		glass: () => {
			this.tone({ from: 2093, duration: 1.4, volume: 0.05 })
			this.tone({ from: 3136, duration: 1, volume: 0.03, delay: 0.06 })
		},
		pop: () => {
			this.tone({ from: 240, to: 620, duration: 0.09, volume: 0.3 })
			this.hiss({ from: 3200, to: 700, duration: 1.8, volume: 0.09 })
			this.chime(6, 0.08, 0.03)
		},
		pour: () => {
			this.hiss({ from: 900, to: 2600, duration: 2, volume: 0.05, q: 6 })
			this.chime(5, 0.17, 0.025)
		},
		plunge: () => {
			this.hiss({ from: 1800, to: 90, duration: 2.6, volume: 0.5 })
			this.tone({ from: 130, to: 34, duration: 3.4, volume: 0.32 })
		},
		arrive: () => {
			this.hiss({ from: 200, to: 900, duration: 2.6, volume: 0.09 })
			this.chime(4, 0.32, 0.03)
		},
		rise: () => {
			this.hiss({ from: 110, to: 2200, duration: 2.3, volume: 0.32 })
			this.tone({ from: 40, to: 160, duration: 2.2, volume: 0.2 })
		},
		spell: () => {
			this.hiss({ from: 600, to: 5200, duration: 0.6, volume: 0.13 })
			this.chime(3, 0.07, 0.04)
		},
		fire: () => {
			this.hiss({ from: 260, to: 1200, duration: 1.3, volume: 0.35 })
		},
		patronus: () => {
			for (const [i, note] of [293.7, 440, 587.3, 880].entries()) {
				this.tone({
					from: note,
					duration: 5,
					volume: 0.045,
					delay: i * 0.22,
				})
			}
			this.hiss({ from: 400, to: 3600, duration: 3, volume: 0.1 })
		},
		owl: () => {
			for (const delay of [0, 0.32, 0.5]) {
				this.tone({
					from: 390,
					to: 335,
					duration: 0.3,
					volume: 0.14,
					delay,
				})
			}
		},
		wings: () => {
			for (let i = 0; i < 9; i++) {
				this.hiss({
					from: 520,
					to: 160,
					duration: 0.24,
					volume: 0.16 - i * 0.014,
					delay: i * 0.36,
				})
			}
		},
		seal: () => {
			this.tone({ from: 120, to: 50, duration: 0.25, volume: 0.35 })
		},
	}

	private start() {
		this.context = new AudioContext()
		const { sampleRate, destination } = this.context
		this.output = this.context.createGain()
		this.output.gain.value = 0
		this.output.connect(destination)

		this.noise = this.context.createBuffer(1, sampleRate * 3, sampleRate)
		const samples = this.noise.getChannelData(0)
		for (let i = 0; i < samples.length; i++) {
			samples[i] = Math.random() * 2 - 1
		}
		this.reverb = this.createStoneReverb()
		this.reverb.connect(this.output)
		this.startWind()
		this.scheduleMelody()
		void this.loadVoices()
	}

	/** Eco de una sala de piedra: ruido que se apaga en tres segundos. */
	private createStoneReverb() {
		const context = this.context!
		const length = context.sampleRate * 3
		const impulse = context.createBuffer(2, length, context.sampleRate)
		for (let channel = 0; channel < 2; channel++) {
			const data = impulse.getChannelData(channel)
			for (let i = 0; i < length; i++) {
				const decay = Math.pow(1 - i / length, 3.2)
				data[i] = (Math.random() * 2 - 1) * decay
			}
		}
		const reverb = context.createConvolver()
		reverb.buffer = impulse
		return reverb
	}

	private startWind() {
		const context = this.context!
		const wind = context.createBufferSource()
		wind.buffer = this.noise
		wind.loop = true
		const filter = context.createBiquadFilter()
		filter.type = 'bandpass'
		filter.frequency.value = 260
		filter.Q.value = 0.8
		const gusts = context.createOscillator()
		gusts.frequency.value = 0.07
		const gustDepth = context.createGain()
		gustDepth.gain.value = 130
		gusts.connect(gustDepth).connect(filter.frequency)
		const volume = context.createGain()
		volume.gain.value = 0.045
		wind.connect(filter).connect(volume).connect(this.output)
		wind.start()
		gusts.start()
	}

	/** Cada tanto suena una nota suelta, como una caja de música lejana. */
	private scheduleMelody() {
		clearTimeout(this.melodyTimer)
		const wait = 1400 + Math.random() * 3200
		this.melodyTimer = window.setTimeout(() => {
			if (!this.isMuted && !document.hidden) {
				const note = MELODY[Math.floor(Math.random() * MELODY.length)]!
				this.tone({ from: note, duration: 3, volume: 0.028 })
				this.tone({ from: note * 2, duration: 1.6, volume: 0.009 })
			}
			this.scheduleMelody()
		}, wait)
	}

	private chime(count: number, gap: number, volume: number) {
		for (let i = 0; i < count; i++) {
			const note = MELODY[(i * 2 + 1) % MELODY.length]! * 2
			this.tone({ from: note, duration: 1.8, volume, delay: i * gap })
		}
	}

	private tone(options: ToneOptions) {
		const context = this.context!
		const { from, to = from, duration, volume, delay = 0 } = options
		const start = context.currentTime + delay
		const oscillator = context.createOscillator()
		oscillator.type = options.type ?? 'sine'
		oscillator.frequency.setValueAtTime(from, start)
		oscillator.frequency.exponentialRampToValueAtTime(to, start + duration)
		oscillator.connect(this.envelope(start, duration, volume))
		oscillator.start(start)
		oscillator.stop(start + duration)
	}

	private hiss(options: NoiseOptions) {
		const context = this.context!
		const { from, to, duration, volume, q = 0.9, delay = 0 } = options
		const start = context.currentTime + delay
		const source = context.createBufferSource()
		source.buffer = this.noise
		source.loop = true
		const filter = context.createBiquadFilter()
		filter.type = 'bandpass'
		filter.Q.value = q
		filter.frequency.setValueAtTime(from, start)
		filter.frequency.exponentialRampToValueAtTime(to, start + duration)
		source.connect(filter).connect(this.envelope(start, duration, volume))
		source.start(start)
		source.stop(start + duration)
	}

	/** Sube rápido, se apaga lento y deja una cola de eco. */
	private envelope(start: number, duration: number, volume: number) {
		const gain = this.context!.createGain()
		const attack = Math.min(0.12, duration * 0.2)
		gain.gain.setValueAtTime(0.0001, start)
		gain.gain.exponentialRampToValueAtTime(volume, start + attack)
		gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
		gain.connect(this.output)
		gain.connect(this.reverb)
		return gain
	}
}
