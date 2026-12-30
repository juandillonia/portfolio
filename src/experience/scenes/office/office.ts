import * as THREE from 'three'
import { createFireLight, LightDimmer } from '../../core/lights'
import { makeLevitable } from '../../core/levitation'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import { Owl } from '../../creatures/owl'
import { createMotes } from '../../objects/atmosphere'
import type { Candles } from '../../objects/candles'
import { MemoryStrand } from '../../objects/memory-strand'
import { Pensieve } from '../../objects/pensieve'
import { Vial } from '../../objects/vial'
import type { MemoryId } from '../../../content/types'
import type { Stage } from '../stage'
import {
	type Armillary,
	createDesk,
	createFloatingCandles,
	createPerch,
	createRuneCircle,
	createSmallVials,
} from './furniture'
import { layoutFor, type OfficeLayout } from './layout'
import { buildRoom } from './room'

/** Altura del escalón donde se apoya el pensadero. */
const DAIS_HEIGHT = 0.3

const VIAL_COLORS: Record<MemoryId, number> = {
	experience: 0x6fb4ff,
	projects: 0xffb45e,
	hobbies: 0x74e6b0,
	about: 0xc79bff,
}
/** Altura del travesaño donde se apoya la lechuza. */
const PERCH_HEIGHT = 1.52

/** Despacho circular: el punto de partida de toda la experiencia. */
export class Office implements Stage {
	readonly scene = new THREE.Scene()
	readonly pensieve: Pensieve
	readonly strand = new MemoryStrand()
	readonly vials = new Map<MemoryId, Vial>()
	/** Donde se posa la lechuza. */
	readonly owlHome = new THREE.Vector3()
	owl: Owl | null = null

	private candles: Candles
	private armillary: Armillary
	private dimmer: LightDimmer
	private windowMaterial: THREE.ShaderMaterial
	private perch = createPerch()
	private layout = layoutFor(1, 0)

	constructor(
		renderer: THREE.WebGLRenderer,
		forge: MaterialForge,
		quality: Quality,
		environment: THREE.Texture,
	) {
		this.scene.background = new THREE.Color(0x020306)
		this.scene.fog = new THREE.FogExp2(0x070b14, 0.028)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.32

		const { room, windowMaterial } = buildRoom(forge)
		this.windowMaterial = windowMaterial

		this.pensieve = new Pensieve(renderer, forge, quality)
		this.pensieve.group.position.y = DAIS_HEIGHT

		this.candles = createFloatingCandles()
		const { desk, armillary } = createDesk(forge)
		desk.position.set(-3.35, 0, -0.75)
		desk.rotation.y = 0.75
		this.armillary = armillary

		this.scene.add(
			room,
			this.pensieve.group,
			this.strand.mesh,
			this.candles.group,
			desk,
			this.perch,
			createSmallVials(),
			createRuneCircle(DAIS_HEIGHT),
			createMotes({
				count: 420,
				area: [10, 6, 10],
				center: [0, 3, 0],
				color: 0xffd9a0,
			}),
		)
		this.addVials()
		this.addLights(quality)
		this.dimmer = new LightDimmer(this.scene)
		this.arrange(this.layout)
	}

	/** Acomoda los objetos según la forma de la pantalla. */
	resize(width: number, height: number) {
		const layout = layoutFor(width, height)
		if (layout !== this.layout) this.arrange(layout)
	}

	async loadOwl() {
		this.owl = await Owl.create()
		this.owl.object.position.copy(this.owlHome)
		this.owl.object.rotation.y = -0.65
		this.scene.add(this.owl.object)
	}

	/** Abre (1) o cierra (0) el ventanal principal. */
	setWindowOpen(amount: number) {
		this.windowMaterial.uniforms.open!.value = amount
	}

	/** Posición de reposo de un frasco. */
	vialHome(id: MemoryId) {
		return new THREE.Vector3(...this.layout.vials[id])
	}

	update(dt: number) {
		this.dimmer.update()
		this.candles.update()
		this.armillary.update(dt)
		this.pensieve.update(dt)
		this.owl?.update(dt)
		for (const vial of this.vials.values()) vial.update(dt)
	}

	private arrange(layout: OfficeLayout) {
		this.layout = layout
		for (const [id, vial] of this.vials) {
			vial.object.position.copy(this.vialHome(id))
		}
		this.perch.position.set(...layout.perch)
		this.owlHome.copy(this.perch.position)
		this.owlHome.y += PERCH_HEIGHT
		this.owl?.object.position.copy(this.owlHome)
	}

	private addVials() {
		const colors = Object.entries(VIAL_COLORS) as [MemoryId, number][]
		colors.forEach(([id, color], index) => {
			const vial = new Vial(color, index + 1)
			this.vials.set(id, vial)

			// El frasco cuelga de un grupo propio que lo hace flotar.
			const holder = new THREE.Group()
			holder.add(vial.object)
			makeLevitable(holder, 0.45)
			this.scene.add(holder)
		})
	}

	private addLights(quality: Quality) {
		const moon = new THREE.DirectionalLight(0x8fb4ff, 1.7)
		moon.position.set(1.6, 7.5, -8)
		moon.castShadow = true
		moon.shadow.mapSize.setScalar(quality.shadowSize)
		moon.shadow.bias = -0.0006
		moon.shadow.normalBias = 0.03
		const frame = moon.shadow.camera
		frame.left = frame.bottom = -5
		frame.right = frame.top = 5
		frame.far = 22

		this.scene.add(
			moon,
			new THREE.HemisphereLight(0x2c4166, 0x1c1008, 0.55),
			createFireLight(-3.2, 2.6, 1.2, 9),
			createFireLight(3.4, 3.1, 1.4, 9),
			createFireLight(-3.2, 3.8, -3.2, 10),
			createFireLight(3.3, 3.8, -3.2, 10),
		)
	}
}
