import gsap from 'gsap'
import * as THREE from 'three'
import type { MemoryId, Portfolio } from '../content/types'
import './core/safe-light'
import type { AudioEngine } from './audio/audio-engine'
import { CameraRig, type Shot } from './core/camera-rig'
import { createEnvironment } from './core/environment'
import { updateLevitation } from './core/levitation'
import { SpellLights } from './core/lights'
import { captureReflections } from './core/reflections'
import { HIDDEN_IN_WATER } from './core/layers'
import { magic } from './core/magic'
import { MaterialForge } from './core/materials'
import { Pace } from './core/pace'
import { PostProcessing } from './core/post-processing'
import { detectQuality, type Quality } from './core/quality'
import { updatePointScale } from './core/screen'
import { gpuDone, haste } from './core/breathe'
import { rehearse } from './core/rehearsal'
import { compileMaterials } from './core/warm-up'
import { createMemory } from './scenes/memories/create-memory'
import { Office } from './scenes/office/office'
import type { MemoryWorld, Stage } from './scenes/stage'
import { diveIn, moveTo, riseOut, type DiveContext } from './sequences/dive'
import { sendOwl } from './sequences/owl-post'
import { SpellCaster } from './spells/spell-caster'
import type { SpellId } from './spells/spells'
import { WandSparks } from './spells/wand-sparks'

/** Lugares del despacho que llevan una etiqueta en pantalla. */
export type HotspotId = MemoryId | 'owl' | `stop-${number}` | 'detail'

const HOME_SHOT = { position: [0, 2.15, 5.1], target: [0, 1.75, 0] } as const
const DARK_SHOT = { position: [0, 1.9, 5.7], target: [0, 1.9, 0] } as const
/** Toma de la lechuza, medida desde su percha. */
const OWL_SHOT = {
	position: new THREE.Vector3(-1.25, 0.43, 2.15),
	target: new THREE.Vector3(-0.15, 0.23, -0.15),
}
/** Hasta dónde se puede caminar en el despacho (metros). */
const OFFICE_WALK = { min: -0.5, max: 2.2, speed: 2.2 }
const PREVIEW_SIZE = 512
/** Segundos desde Lumos hasta que se puede tocar algo. */
const USABLE_AFTER = 0.7
/** Dentro de un recuerdo la mirada sigue mucho más a la varita. */
const MEMORY_FREEDOM = 7
/** Distancia entre la varita y un objeto para poder tocarlo (metros). */
const TOUCH_REACH = 1.05
/** Etiquetas más lejanas que esto no se muestran. */
const LABEL_DISTANCE = 13
/** Duración a la que se apunta: 60 cuadros por segundo. */
const GOOD_FRAME = 16
/**
 * Separación mínima entre cuadros (ms). En pantallas de 120 Hz o más se
 * dibuja uno de cada dos: más no se nota, y calienta el equipo.
 */
const MIN_FRAME_GAP = 9.5
const MIN_PIXEL_RATIO = 0.6

function gpuNameOf(renderer: THREE.WebGLRenderer) {
	const gl = renderer.getContext()
	const info = gl.getExtension('WEBGL_debug_renderer_info')
	const name = info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER
	return String(gl.getParameter(name))
}

/**
 * Fachada de todo lo 3D. La interfaz (Vue) solo habla con esta clase:
 * le pide entrar, salir, lanzar hechizos o mandar la lechuza.
 */
export class Experience {
	private readonly quality: Quality
	private readonly reducedMotion = matchMedia(
		'(prefers-reduced-motion: reduce)',
	).matches

	private renderer: THREE.WebGLRenderer
	private forge: MaterialForge
	private environment: THREE.Texture
	private reflector: THREE.PMREMGenerator
	private post: PostProcessing
	private rig = new CameraRig()
	private office: Office
	private caster: SpellCaster
	private sparks = new WandSparks(magic.time)

	private stage: Stage
	private memories = new Map<MemoryId, Promise<MemoryWorld>>()
	private memory: MemoryWorld | null = null
	/** El recuerdo que la persona eligió y todavía se está armando. */
	private awaited: Promise<MemoryWorld> | null = null
	private spellLights = new Map<Stage, SpellLights>()
	private preview = new THREE.WebGLRenderTarget(PREVIEW_SIZE, PREVIEW_SIZE)
	private previewCamera = new THREE.PerspectiveCamera(60, 1, 0.05, 400)

	private sequence: gsap.core.Timeline | null = null
	private memoryMix = () => 0
	/** Hasta dónde se caminó dentro del recuerdo, o en el despacho. */
	private progress = 0
	private officeStride = 0
	private openStop: number | null = null
	private hoveredStop: number | null = null
	/** Avisa qué detalle (una habilidad) está bajo la varita. */
	onDetail: (index: number | null) => void = () => {}

	private hotspots = new Map<HotspotId, HTMLElement>()
	private raycaster = new THREE.Raycaster()
	private pointer = new THREE.Vector2()
	private seen = new THREE.Vector3()
	private lastFrame = 0
	private pixelRatio: number
	private pace = new Pace()
	/** Cómo devolver cada cosa que se resignó para ir más rápido. */
	private sacrifices: (() => void)[] = []
	/** Recuerdos que se están preparando ahora mismo. */
	private loading = 0
	/** Cuándo se pudo ver el despacho (ms desde que abrió la página). */
	private readyAt = 0
	/** Qué se está preparando, para el medidor de `?medir`. */
	private step = 'inicio, antes de Lumos'
	private isPaused = false

	constructor(
		canvas: HTMLCanvasElement,
		/** Llega de la API: recién hace falta para armar los recuerdos. */
		private content: Promise<Portfolio>,
		private audio: AudioEngine,
	) {
		this.renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: false,
			powerPreference: 'high-performance',
		})
		this.quality = detectQuality(gpuNameOf(this.renderer))
		this.renderer.shadowMap.enabled = true
		this.renderer.shadowMap.type = THREE.PCFShadowMap
		// El color final lo resuelve el último paso de imagen.
		this.renderer.toneMapping = THREE.NoToneMapping
		this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace
		// Revisar cada shader obliga a esperarlo: solo sirve al desarrollar.
		this.renderer.debug.checkShaderErrors = import.meta.env.DEV
		this.previewCamera.layers.enable(HIDDEN_IN_WATER)
		this.pixelRatio = Math.min(
			window.devicePixelRatio,
			this.quality.maxPixelRatio,
		)

		this.forge = new MaterialForge(this.renderer, this.quality.textureSize)
		this.reflector = new THREE.PMREMGenerator(this.renderer)
		this.environment = createEnvironment(
			this.reflector,
			this.quality.reflectionSize,
		)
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
		await Promise.all([
			this.renderer.compileAsync(this.office.scene, this.rig.camera),
			this.forge.finish(),
			compileMaterials(this.renderer, [
				...this.post.materials,
				...this.office.pensieve.materials,
				this.sparks.material,
			]),
		])
		// El primer dibujo es el más lento: se espera antes de mostrarlo.
		this.frame(performance.now())
		await gpuDone(this.renderer)
		this.readyAt = performance.now()
		this.renderer.setAnimationLoop((now) => this.frame(now))
		// Lo demás se prepara de fondo, desde antes de Lumos.
		void this.prepareRest()
	}

	/** Lumos: la luz revela la sala y las velas se encienden de a una. */
	begin() {
		gsap.timeline()
			.to(magic.lumos, { value: 1, duration: 0.6 })
			.to(magic.light, { value: 1, duration: 2.8 }, 0.2)
			.to(magic.flame, { value: 1, duration: 2.6 }, 0.2)
			.call(() => this.audio.play('fire'), undefined, 0.3)
			.to(magic.lumos, { value: 0.35, duration: 1.6 }, 2.4)
		this.sequence = gsap
			.timeline()
			.to(
				this.rig.shot.position,
				moveTo(HOME_SHOT.position, 3.2, 'power2.out'),
				0,
			)
			.to(this.rig.shot.target, moveTo(HOME_SHOT.target, 3.2), 0)
		// Con la primera luz ya se puede elegir: la cámara llega sola.
		return gsap.delayedCall(USABLE_AFTER, () => {}).then()
	}

	/**
	 * Entra al recuerdo y avisa cuando ya se puede recorrer. La animación
	 * arranca enseguida; si el recuerdo no llega a tiempo, espera ahí.
	 */
	async enterMemory(id: MemoryId) {
		this.sequence?.kill()
		this.progress = 0
		this.officeStride = 0
		this.openMemoryStop(null)

		const { timeline, memoryMix } = diveIn(this.diveContext(), id)
		this.memoryMix = memoryMix
		this.sequence = timeline
		this.awaited = this.loadMemory(id)
		void this.awaited.then((memory) => {
			this.memory = memory
			this.awaited = null
			haste.value = false
			timeline.play()
		})
		await timeline.then()
		this.memoryMix = () => 0
		this.office.pensieve.showMemory(null, 0)
	}

	async leaveMemory() {
		if (!this.memory) return
		this.openMemoryStop(null)
		const { timeline } = riseOut(this.diveContext())
		this.sequence = timeline
		await timeline.then()
		this.memory = null
		// La cámara termina de acomodarse sola: ya se puede elegir otro.
		void this.goHome()
	}

	/** Vuelve a la toma general del despacho. */
	goHome() {
		this.sequence?.kill()
		this.sequence = gsap
			.timeline()
			.to(this.rig.shot.position, moveTo(HOME_SHOT.position, 1.8), 0)
			.to(this.rig.shot.target, moveTo(HOME_SHOT.target, 1.8), 0)
			.to(this.rig.shift, { x: 0, y: 0, duration: 1.4 }, 0)
			.to(this.rig, { parallax: 1, freedom: 1, duration: 1 }, 0)
		return this.sequence.then()
	}

	/** Se acerca a la percha, dejando lugar para el pergamino. */
	approachOwl() {
		this.sequence?.kill()
		this.officeStride = 0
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

	/** Camina hacia el pensadero, o se aleja. */
	walkOffice(distance: number) {
		const { min, max, speed } = OFFICE_WALK
		const wanted = this.officeStride + distance * speed
		this.officeStride = THREE.MathUtils.clamp(wanted, min, max)
	}

	/** Camina por el recuerdo: de 0 a la última parada. */
	setProgress(progress: number) {
		this.progress = progress
	}

	/** Abre algo del recuerdo, o lo cierra con `null` para explorar. */
	openMemoryStop(index: number | null) {
		this.openStop = index
		this.memory?.open(index)
		this.memory?.hover(null)
		this.hoveredStop = null
		const isReading = index !== null
		const shift = isReading ? this.panelShift() : { x: 0, y: 0 }
		gsap.to(this.rig.shift, { ...shift, duration: 1.4 })
		gsap.to(this.rig, {
			freedom: isReading ? 1 : MEMORY_FREEDOM,
			duration: 1.4,
		})
		if (isReading) this.audio.play('glass')
	}

	/** Toca el recuerdo con la varita. Devuelve la parada tocada, si hay. */
	touchMemory() {
		const { wand, touch } = this.post
		touch.set(wand.x, wand.y, 0)
		return this.stopUnderWand()
	}

	/** Resalta una parada desde su etiqueta (mouse o teclado). */
	highlightStop(index: number | null) {
		this.hoveredStop = index
		this.memory?.hover(index)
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
		this.post.wand.set((x + 1) / 2, (y + 1) / 2)
	}

	/** Chispa de la varita, en píxeles de la pantalla. */
	spark(x: number, y: number) {
		this.sparks.emit(x, y)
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
		this.sparks.resize(width, height, this.pixelRatio)
		updatePointScale(height, this.pixelRatio)
		this.office.resize(width, height)
	}

	private frame(now: number) {
		const elapsed = now - this.lastFrame
		if (elapsed < MIN_FRAME_GAP) return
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
			this.placeOfficeLabels()
		} else {
			this.exploreMemory()
		}
		this.post.touch.z += dt
		this.stage.update(dt)
		this.post.setGrade(this.stage.grade)
		this.post.focus = this.focusDistance(dt)
		this.post.render(this.stage.scene, this.rig.camera)
		this.sparks.render(this.renderer)
	}

	/** El foco sigue a lo que mira la cámara, con la demora de un lente. */
	private focusDistance(dt: number) {
		const { position, target } = this.rig.shot
		const wanted = Math.max(position.distanceTo(target), 0.4)
		return THREE.MathUtils.damp(this.post.focus, wanted, 5, dt)
	}

	private placeCamera(dt: number) {
		if (this.stage === this.memory && this.memory) {
			this.approach(this.memoryShot(this.memory), dt)
			this.memory.followCamera?.(this.rig.camera)
		}
		this.rig.stride = THREE.MathUtils.damp(
			this.rig.stride,
			this.officeStride,
			6,
			dt,
		)
		this.rig.applyShot()
		const parallax = this.rig.parallax
		if (this.reducedMotion) this.rig.parallax = 0
		this.rig.finish(dt, magic.time.value)
		this.rig.parallax = parallax
	}

	private memoryShot(memory: MemoryWorld) {
		if (this.openStop !== null) return memory.stopShot(this.openStop)
		return memory.exploreShot(this.progress)
	}

	/** Lleva la cámara hacia una toma, sin saltos. */
	private approach({ position, target }: Shot, dt: number) {
		const pace = this.reducedMotion ? 30 : 4
		const step = 1 - Math.exp(-dt * pace)
		this.rig.shot.position.lerp(position, step)
		this.rig.shot.target.lerp(target, step)
	}

	/** El recuerdo reacciona a la varita y muestra qué se puede tocar. */
	private exploreMemory() {
		const { memory } = this
		if (!memory) return
		const { ray } = this.raycaster
		memory.wave(ray)

		if (this.openStop === null) {
			const stop = this.stopUnderWand()
			if (stop !== null && stop !== this.hoveredStop) {
				this.highlightStop(stop)
			} else if (stop === null && this.hoveredStop !== null) {
				this.highlightStop(null)
			}
		}
		const labels = memory.labels ?? memory.hotspots
		labels.forEach((point, index) =>
			this.placeLabel(`stop-${index}`, point),
		)
		const detail = memory.detailAt?.(ray) ?? null
		this.onDetail(detail?.index ?? null)
		if (detail) this.placeLabel('detail', detail.point)
	}

	/** Parada más cercana a la línea de la varita, si está a mano. */
	private stopUnderWand() {
		if (!this.memory || this.openStop !== null) return null
		const { ray } = this.raycaster
		let nearest: number | null = null
		let best = TOUCH_REACH
		this.memory.hotspots.forEach((point, index) => {
			const distance = ray.distanceToPoint(point)
			if (distance < best) {
				best = distance
				nearest = index
			}
		})
		return nearest
	}

	/** Dibuja el recuerdo que se adivina dentro del pensadero. */
	private renderPreview(dt: number) {
		const mix = this.memoryMix()
		if (!this.memory || mix <= 0) return
		this.memory.update(dt)
		this.aimPreview(this.memory)
		this.renderer.setRenderTarget(this.preview)
		this.renderer.render(this.memory.scene, this.previewCamera)
		this.renderer.setRenderTarget(null)
		this.office.pensieve.showMemory(this.preview.texture, mix)
	}

	private aimPreview(memory: MemoryWorld) {
		const { position, target } = memory.exploreShot(0)
		this.previewCamera.position.copy(position)
		this.previewCamera.lookAt(target)
	}

	private placeOfficeLabels() {
		const point = new THREE.Vector3()
		for (const [id, vial] of this.office.vials) {
			vial.object.getWorldPosition(point)
			point.y -= 0.3
			this.placeLabel(id, point)
		}
		point.copy(this.office.owlHome)
		point.y -= 0.32
		this.placeLabel('owl', point)
	}

	/** Lleva una etiqueta a donde se ve su objeto en pantalla. */
	private placeLabel(id: HotspotId, point: THREE.Vector3) {
		const element = this.hotspots.get(id)
		if (!element) return
		const { camera } = this.rig
		const distance = camera.position.distanceTo(point)
		const seen = this.seen.copy(point).project(camera)
		const x = ((seen.x + 1) / 2) * window.innerWidth
		const y = ((1 - seen.y) / 2) * window.innerHeight
		element.style.transform = `translate(${x}px, ${y}px)`
		const isHidden = seen.z > 1 || distance > LABEL_DISTANCE
		element.style.visibility = isHidden ? 'hidden' : 'visible'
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
			this.loading++
			const memory = this.buildMemory(id).finally(() => this.loading--)
			this.memories.set(id, memory)
		}
		return this.memories.get(id)!
	}

	private async buildMemory(id: MemoryId) {
		this.step = `armar ${id}`
		// Las tapas y los estandartes se dibujan con esta letra.
		await document.fonts.load('700 40px Cinzel')
		const memory = await createMemory(
			id,
			await this.content,
			this.forge,
			this.environment,
			this.quality,
		)
		this.lightsOf(memory)
		this.aimPreview(memory)
		this.step = `texturas de ${id}`
		await this.forge.finish()
		const { scene } = memory
		// Un lugar sin reflejos usa otros shaders: se le prestan los del
		// despacho, apagados, para no compilar dos veces.
		const intensity = scene.environmentIntensity
		if (!scene.environment) {
			scene.environment = this.environment
			scene.environmentIntensity = 0
		}
		this.step = `ensayar ${id}`
		await rehearse(this.renderer, scene, this.previewCamera, this.post.film)
		this.step = `reflejos de ${id}`
		// Cada lugar se refleja a sí mismo en sus metales y sus pisos.
		const { environment } = await captureReflections(
			this.renderer,
			this.reflector,
			memory.scene,
			this.previewCamera.position,
			this.quality.reflectionSize,
		)
		scene.environment = environment
		scene.environmentIntensity = intensity
		this.step = ''
		return memory
	}

	/** Los reflejos del despacho y los cuatro recuerdos, de a poco. */
	private async prepareRest() {
		this.loading++
		this.step = 'reflejos del despacho'
		await this.office.reflectRoom(
			this.reflector,
			this.quality.reflectionSize,
		)
		this.step = ''
		this.loading--
		await this.preloadMemories()
	}

	private async preloadMemories() {
		await compileMaterials(this.renderer, this.post.smokeMaterials)
		const ids: MemoryId[] = ['experience', 'projects', 'hobbies', 'about']
		for (const id of ids) {
			// El que eligió la persona va primero.
			await this.awaited
			await this.loadMemory(id)
		}
	}

	private diveContext(): DiveContext {
		return {
			office: this.office,
			rig: this.rig,
			post: this.post,
			audio: this.audio,
			reducedMotion: this.reducedMotion,
			waitForMemory: (timeline) => {
				if (this.memory) return
				haste.value = true
				timeline.pause()
			},
			showMemory: () => {
				const memory = this.memory!
				this.stage = memory
				Object.assign(this.rig.shift, { x: 0, y: 0 })
				const { position, target } = memory.exploreShot(0)
				this.rig.shot.position.copy(position)
				this.rig.shot.target.copy(target)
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
		if (this.loading > 0) return this.pace.reset()
		const verdict = this.pace.judge(elapsed)
		if (verdict?.slow) this.lowerQuality(verdict.frame)
		else if (verdict) this.recoverQuality()
	}

	/** Datos para el medidor de `?medir`. */
	describe() {
		const { width, height } = this.renderer.domElement
		return {
			gpu: gpuNameOf(this.renderer),
			quality: this.quality.name,
			readyIn: this.readyAt / 1000,
			size: `${width}x${height}`,
			lowered: this.sacrifices.length,
			activity: this.step || (this.memory ? 'recuerdo' : 'despacho'),
		}
	}

	private lowerQuality(frame: number) {
		// Primero se resignan efectos; la nitidez, después.
		const restoreEffect = this.post.simplify()
		if (restoreEffect) {
			this.sacrifices.push(restoreEffect)
			return
		}
		if (this.pixelRatio <= MIN_PIXEL_RATIO) return
		const before = this.pixelRatio
		// El costo va con la cantidad de píxeles: ancho por alto.
		const ideal = THREE.MathUtils.clamp(
			Math.sqrt(GOOD_FRAME / frame),
			0.6,
			0.9,
		)
		this.setPixelRatio(Math.max(MIN_PIXEL_RATIO, before * ideal))
		this.sacrifices.push(() => this.setPixelRatio(before))
	}

	/** Devuelve lo último que se resignó: quizás fue un tirón pasajero. */
	private recoverQuality() {
		const restore = this.sacrifices.pop()
		if (!restore) return
		restore()
		this.pace.countRecovery()
	}

	private setPixelRatio(pixelRatio: number) {
		this.pixelRatio = pixelRatio
		this.resize()
	}
}
