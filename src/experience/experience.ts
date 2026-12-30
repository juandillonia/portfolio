import gsap from 'gsap'
import * as THREE from 'three'
import type { MemoryId, Portfolio } from '../content/types'
import { AudioEngine } from './audio/audio-engine'
import { CameraRig } from './core/camera-rig'
import { createEnvironment } from './core/environment'
import { updateLevitation } from './core/levitation'
import { SpellLights } from './core/lights'
import { magic } from './core/magic'
import { MaterialForge } from './core/materials'
import { PostProcessing } from './core/post-processing'
import { detectQuality } from './core/quality'
import { updatePointScale } from './core/screen'
import { createMemory } from './scenes/memories/create-memory'
import { Office } from './scenes/office/office'
import type { MemoryWorld, Stage } from './scenes/stage'
import { diveIn, moveTo, riseOut, type DiveContext } from './sequences/dive'
import { sendOwl } from './sequences/owl-post'
import { SpellCaster } from './spells/spell-caster'
import type { SpellId } from './spells/spells'

/** Lugares del despacho que llevan una etiqueta en pantalla. */
export type HotspotId = MemoryId | 'owl'

const HOME_SHOT = { position: [0, 2.15, 5.1], target: [0, 1.75, 0] } as const
const DARK_SHOT = { position: [0, 1.9, 5.7], target: [0, 1.9, 0] } as const
/** Toma de la lechuza, medida desde su percha. */
const OWL_SHOT = {
	position: new THREE.Vector3(-1.25, 0.43, 2.15),
	target: new THREE.Vector3(-0.15, 0.23, -0.15),
}
const PREVIEW_SIZE = 512
/** Si un cuadro tarda más que esto (ms), se baja la resolución. */
const SLOW_FRAME = 26

/**
 * Fachada de todo lo 3D. La interfaz (Vue) solo habla con esta clase:
 * le pide entrar, salir, lanzar hechizos o mandar la lechuza.
 */
export class Experience {
	readonly audio = new AudioEngine()
	private readonly quality = detectQuality()
	private readonly reducedMotion = matchMedia(
		'(prefers-reduced-motion: reduce)',
	).matches

	private renderer: THREE.WebGLRenderer
	private forge: MaterialForge
	private environment: THREE.Texture
	private post: PostProcessing
	private rig = new CameraRig()
	private office: Office
	private caster: SpellCaster

	private stage: Stage
	private memories = new Map<MemoryId, Promise<MemoryWorld>>()
	private memory: MemoryWorld | null = null
	private spellLights = new Map<Stage, SpellLights>()
	private preview = new THREE.WebGLRenderTarget(PREVIEW_SIZE, PREVIEW_SIZE)
	private previewCamera = new THREE.PerspectiveCamera(60, 1, 0.05, 400)

	private sequence: gsap.core.Timeline | null = null
	private memoryMix = () => 0
	/** Progreso pedido por el scroll y progreso suavizado de la cámara. */
	private targetProgress = 0
	private progress = 0

	private hotspots = new Map<HotspotId, HTMLElement>()
	private raycaster = new THREE.Raycaster()
	private pointer = new THREE.Vector2()
	private lastFrame = 0
	private pixelRatio: number
	private frameCosts: number[] = []
	private isPaused = false

	constructor(
		canvas: HTMLCanvasElement,
		private portfolio: Portfolio,
	) {
		this.renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: false,
			powerPreference: 'high-performance',
		})
		this.renderer.shadowMap.enabled = true
		this.renderer.shadowMap.type = THREE.PCFShadowMap
		// El color final lo resuelve el último paso de imagen.
		this.renderer.toneMapping = THREE.NoToneMapping
		this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
		this.pixelRatio = Math.min(
			window.devicePixelRatio,
			this.quality.maxPixelRatio,
		)

		this.forge = new MaterialForge(this.renderer, this.quality.textureSize)
		this.environment = createEnvironment(this.renderer)
		this.post = new PostProcessing(this.renderer, this.quality)
		this.office = new Office(
			this.renderer,
			this.forge,
			this.quality,
			this.environment,
		)
		this.stage = this.office
		this.caster = new SpellCaster(
			this.post,
			this.audio,
			this.quality,
			() => ({
				scene: this.stage.scene,
				camera: this.rig.camera,
				lights: this.lightsOf(this.stage),
			}),
		)
		this.lightsOf(this.office)
		this.rig.shot.position.set(...DARK_SHOT.position)
		this.rig.shot.target.set(...DARK_SHOT.target)
	}

	/** Prepara el despacho. Al terminar ya se puede encender la varita. */
	async load() {
		this.resize()
		// Sin un modelo se puede seguir: la visita no debe trabarse.
		await this.office.loadOwl().catch(console.warn)
		await this.renderer.compileAsync(this.office.scene, this.rig.camera)
		this.renderer.setAnimationLoop((now) => this.frame(now))
	}

	/** Lumos: la luz revela la sala y las velas se encienden de a una. */
	begin() {
		this.audio.play('spell')
		const timeline = gsap.timeline()
		timeline
			.to(magic.lumos, { value: 1, duration: 1.2 })
			.to(magic.light, { value: 1, duration: 4.5 }, 0.9)
			.to(magic.flame, { value: 1, duration: 4 }, 0.9)
			.call(() => this.audio.play('fire'), undefined, 1.1)
			.to(
				this.rig.shot.position,
				moveTo(HOME_SHOT.position, 4.8, 'power2.inOut'),
				0.4,
			)
			.to(this.rig.shot.target, moveTo(HOME_SHOT.target, 4.8), 0.4)
			.to(magic.lumos, { value: 0.35, duration: 2 }, 4)
		this.sequence = timeline
		// Los recuerdos se arman en segundo plano, mientras se mira la sala.
		void timeline.then(() => this.preloadMemories())
		return timeline.then()
	}

	/** Entra al recuerdo y avisa cuando ya se puede recorrer. */
	async enterMemory(id: MemoryId) {
		const memory = await this.loadMemory(id)
		this.memory = memory
		this.targetProgress = 0
		this.progress = 0
		memory.setActiveStop(0)

		const { timeline, memoryMix } = diveIn(this.diveContext(memory), id)
		this.memoryMix = memoryMix
		this.sequence = timeline
		await timeline.then()
		this.memoryMix = () => 0
		this.office.pensieve.showMemory(null, 0)
	}

	async leaveMemory() {
		if (!this.memory) return
		const { timeline } = riseOut(this.diveContext(this.memory))
		this.sequence = timeline
		await timeline.then()
		this.memory = null
		await this.goHome()
	}

	/** Vuelve a la toma general del despacho. */
	goHome() {
		this.sequence = gsap
			.timeline()
			.to(this.rig.shot.position, moveTo(HOME_SHOT.position, 1.8), 0)
			.to(this.rig.shot.target, moveTo(HOME_SHOT.target, 1.8), 0)
			.to(this.rig.shift, { x: 0, y: 0, duration: 1.4 }, 0)
			.to(this.rig, { parallax: 1, duration: 1 }, 0)
		return this.sequence.then()
	}

	/** Se acerca a la percha, dejando lugar para el pergamino. */
	approachOwl() {
		this.audio.play('owl')
		const home = this.office.owlHome
		const position = home.clone().add(OWL_SHOT.position).toArray()
		const target = home.clone().add(OWL_SHOT.target).toArray()
		this.sequence = gsap
			.timeline()
			.to(this.rig.shot.position, moveTo(position, 2), 0)
			.to(this.rig.shot.target, moveTo(target, 2), 0)
			.to(this.rig.shift, { ...this.panelShift(), duration: 2 }, 0)
		return this.sequence.then()
	}

	/** La lechuza parte con la carta mientras la cámara la sigue. */
	async dispatchOwl() {
		const flight = sendOwl(this.office, this.audio)
		await this.goHome()
		this.sequence = flight
		return flight
	}

	/** Punto del recorrido, de 0 a la cantidad de paradas menos una. */
	setProgress(progress: number) {
		this.targetProgress = progress
		this.memory?.setActiveStop(Math.round(progress))
	}

	/** Corre la imagen para que el panel de texto no tape la escena. */
	makeRoomForPanel() {
		gsap.to(this.rig.shift, { ...this.panelShift(), duration: 1.6 })
	}

	cast(spell: SpellId) {
		this.caster.cast(spell)
	}

	/** Apura la animación en curso. */
	hurry() {
		this.sequence?.timeScale(6)
	}

	setPointer(x: number, y: number) {
		this.pointer.set(x, y)
		this.rig.setPointer(x, y)
	}

	highlightVial(id: MemoryId | null) {
		for (const [vialId, vial] of this.office.vials) {
			vial.isHovered = vialId === id
		}
	}

	/** Mantiene un elemento de la interfaz pegado a un objeto 3D. */
	trackHotspot(id: HotspotId, element: HTMLElement | null) {
		if (element) this.hotspots.set(id, element)
		else this.hotspots.delete(id)
	}

	setPaused(paused: boolean) {
		this.isPaused = paused
	}

	resize() {
		const { innerWidth: width, innerHeight: height } = window
		this.renderer.setPixelRatio(this.pixelRatio)
		this.renderer.setSize(width, height, false)
		this.post.resize(width, height, this.pixelRatio)
		this.rig.resize(width, height)
		updatePointScale(height, this.pixelRatio)
		this.office.resize(width, height)
	}

	private frame(now: number) {
		const elapsed = now - this.lastFrame
		this.lastFrame = now
		if (this.isPaused) return
		const dt = Math.min(elapsed / 1000, 0.05)
		magic.time.value += dt
		this.adaptResolution(elapsed)

		this.placeCamera(dt)
		this.raycaster.setFromCamera(this.pointer, this.rig.camera)
		this.lightsOf(this.stage).followWand(this.raycaster.ray)
		updateLevitation()
		this.caster.update(dt)

		if (this.stage === this.office) {
			this.office.pensieve.stir(this.raycaster.ray)
			this.renderPreview(dt)
			this.placeHotspots()
		}
		this.stage.update(dt)
		this.post.render(this.stage.scene, this.rig.camera)
	}

	private placeCamera(dt: number) {
		if (this.stage === this.memory && this.memory) {
			const ease = this.reducedMotion ? 30 : 3.2
			this.progress = THREE.MathUtils.damp(
				this.progress,
				this.targetProgress,
				ease,
				dt,
			)
			this.memory.placeCamera(this.rig.camera, this.progress)
		} else {
			this.rig.applyShot()
		}
		const parallax = this.rig.parallax
		if (this.reducedMotion) this.rig.parallax = 0
		this.rig.finish(dt, magic.time.value)
		this.rig.parallax = parallax
	}

	/** Dibuja el recuerdo que se adivina dentro del pensadero. */
	private renderPreview(dt: number) {
		const mix = this.memoryMix()
		if (!this.memory || mix <= 0) return
		this.memory.update(dt)
		this.memory.placeCamera(this.previewCamera, 0)
		this.renderer.setRenderTarget(this.preview)
		this.renderer.render(this.memory.scene, this.previewCamera)
		this.renderer.setRenderTarget(null)
		this.office.pensieve.showMemory(this.preview.texture, mix)
	}

	private placeHotspots() {
		const point = new THREE.Vector3()
		for (const [id, element] of this.hotspots) {
			if (id === 'owl') {
				point.copy(this.office.owlHome)
				point.y -= 0.32
			} else {
				this.office.vials.get(id)!.object.getWorldPosition(point)
				point.y -= 0.3
			}
			point.project(this.rig.camera)
			const x = ((point.x + 1) / 2) * window.innerWidth
			const y = ((1 - point.y) / 2) * window.innerHeight
			element.style.transform = `translate(${x}px, ${y}px)`
		}
	}

	private lightsOf(stage: Stage) {
		let lights = this.spellLights.get(stage)
		if (!lights) {
			lights = new SpellLights(stage.scene)
			this.spellLights.set(stage, lights)
		}
		return lights
	}

	private loadMemory(id: MemoryId) {
		if (!this.memories.has(id)) {
			this.memories.set(id, this.buildMemory(id))
		}
		return this.memories.get(id)!
	}

	private async buildMemory(id: MemoryId) {
		const memory = await createMemory(
			id,
			this.portfolio,
			this.forge,
			this.environment,
			this.quality,
		)
		this.lightsOf(memory)
		memory.placeCamera(this.previewCamera, 0)
		await this.renderer.compileAsync(memory.scene, this.previewCamera)
		return memory
	}

	private async preloadMemories() {
		const ids: MemoryId[] = ['experience', 'projects', 'hobbies', 'about']
		for (const id of ids) {
			await new Promise((resolve) => setTimeout(resolve, 400))
			await this.loadMemory(id)
		}
	}

	private diveContext(memory: MemoryWorld): DiveContext {
		return {
			office: this.office,
			rig: this.rig,
			post: this.post,
			audio: this.audio,
			reducedMotion: this.reducedMotion,
			showMemory: () => {
				this.stage = memory
				Object.assign(this.rig.shift, this.panelShift())
			},
			showOffice: () => {
				this.stage = this.office
				Object.assign(this.rig.shift, { x: 0, y: 0 })
			},
		}
	}

	/** Panel a la derecha en pantallas anchas, abajo en las angostas. */
	private panelShift() {
		const isWide = window.innerWidth >= 900
		return isWide ? { x: 0.2, y: 0 } : { x: 0, y: 0.24 }
	}

	/** Si el dispositivo no llega, resigna nitidez antes que fluidez. */
	private adaptResolution(elapsed: number) {
		if (elapsed > 200) return
		this.frameCosts.push(elapsed)
		if (this.frameCosts.length < 90) return
		const total = this.frameCosts.reduce((sum, cost) => sum + cost, 0)
		const average = total / this.frameCosts.length
		this.frameCosts.length = 0
		if (average > SLOW_FRAME && this.pixelRatio > 0.65) {
			this.pixelRatio = Math.max(0.65, this.pixelRatio * 0.82)
			this.resize()
		}
	}
}
