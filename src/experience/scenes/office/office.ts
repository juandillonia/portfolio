import * as THREE from 'three'
import { OFFICE_GRADE } from '../../core/grade'
import {
	createFireLight,
	createKeyLight,
	enableShadows,
	LightDimmer,
} from '../../core/lights'
import { makeLevitable } from '../../core/levitation'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import { captureReflections } from '../../core/reflections'
import { mergeStatic } from '../../core/static-scene'
import { Owl } from '../../creatures/owl'
import { createMotes } from '../../objects/atmosphere'
import { createCandelabra } from '../../objects/candelabra'
import type { Candles } from '../../objects/candles'
import { MemoryStrand } from '../../objects/memory-strand'
import { Pensieve } from '../../objects/pensieve'
import { Vial } from '../../objects/vial'
import type { VialShape } from '../../objects/vial-shapes'
import type { MemoryId } from '../../../content/types'
import type { Stage } from '../stage'
import {
	type Armillary,
	createDesk,
	createFloatingCandles,
	createPerch,
	createRuneCircle,
	createShelvedVials,
} from './furniture'
import type { SilverInstrument } from './instruments'
import { layoutFor, type OfficeLayout } from './layout'
import { buildRoom } from './room'
import { createTelescope } from './telescope'

/** Altura del escalón donde se apoya el pensadero. */
const DAIS_HEIGHT = 0.3

/** Forma y color de la pócima que guarda cada recuerdo. */
const POTIONS: Record<MemoryId, { shape: VialShape; color: number }> = {
	experience: { shape: 'flask', color: 0x2f7fd8 },
	projects: { shape: 'decanter', color: 0xe88a1e },
	hobbies: { shape: 'amphora', color: 0x1fae70 },
	about: { shape: 'phial', color: 0x8a4fe0 },
}
/** Altura del travesaño donde se apoya la lechuza. */
const PERCH_HEIGHT = 1.52

/** Despacho circular: el punto de partida de toda la experiencia. */
export class Office implements Stage {
	readonly grade = OFFICE_GRADE
	readonly scene = new THREE.Scene()
	readonly pensieve: Pensieve
	readonly strand = new MemoryStrand()
	readonly vials = new Map<MemoryId, Vial>()
	/** Donde se posa la lechuza. */
	readonly owlHome = new THREE.Vector3()
	owl: Owl | null = null

	private candles: Candles
	private armillary: Armillary
	private instrument: SilverInstrument
	private dimmer: LightDimmer
	private windowMaterial: THREE.ShaderMaterial
	private perch = createPerch()
	private layout = layoutFor(1, 0)

	constructor(
		private renderer: THREE.WebGLRenderer,
		forge: MaterialForge,
		quality: Quality,
		environment: THREE.Texture,
	) {
		this.scene.background = new THREE.Color(0x020306)
		this.scene.fog = new THREE.FogExp2(0x070b14, 0.028)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.32

		const { room, windowMaterial, vialShelves } = buildRoom(forge)
		this.windowMaterial = windowMaterial

		this.pensieve = new Pensieve(renderer, forge, quality)
		this.pensieve.group.position.y = DAIS_HEIGHT

		this.candles = createFloatingCandles()
		const { desk, armillary, instrument } = createDesk(forge)
		desk.position.set(-3.35, 0, -0.75)
		desk.rotation.y = 0.75
		this.armillary = armillary
		this.instrument = instrument

		const telescope = createTelescope(forge.create('wood', 0.3, 1))
		telescope.position.set(3.7, 0, -2.5)
		telescope.rotation.y = 0.5
		const lights = [-1, 1].map((side) => {
			const candelabra = createCandelabra(1.9, 5, side + 2)
			candelabra.position.set(side * 1.95, 0, -4.7)
			return candelabra
		})

		this.scene.add(
			mergeStatic(room),
			this.pensieve.group,
			this.strand.mesh,
			this.candles.group,
			desk,
			this.perch,
			mergeStatic(telescope),
			...lights,
			createShelvedVials(vialShelves),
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
		enableShadows(this.scene)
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

	/** El agua, los frascos y los metales reflejan la sala. */
	reflectRoom(size: number) {
		const eye = this.pensieve.surfaceCenter
		eye.y += 0.75
		const { cube, environment } = captureReflections(
			this.renderer,
			this.scene,
			eye,
			size,
		)
		this.scene.environment = environment
		this.pensieve.setSurroundings(cube)
		for (const vial of this.vials.values()) vial.setSurroundings(cube)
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
		this.instrument.update(dt)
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
		const ids = Object.keys(POTIONS) as MemoryId[]
		ids.forEach((id, index) => {
			const { shape, color } = POTIONS[id]
			const vial = new Vial(shape, color, index + 1)
			this.vials.set(id, vial)

			// El frasco cuelga de un grupo propio que lo hace flotar.
			const holder = new THREE.Group()
			holder.add(vial.object)
			makeLevitable(holder, 0.45)
			this.scene.add(holder, vial.burst.object)
		})
	}

	private addLights(quality: Quality) {
		const moon = createKeyLight({
			from: [1.4, 7.6, -7.4],
			to: [-0.4, 0, 1.2],
			color: 0x9dbcff,
			intensity: 210,
			angle: 0.6,
			shadowSize: quality.shadowSize,
		})
		// Una araña de velas invisible, arriba: la luz cálida principal.
		const chandelier = createKeyLight({
			from: [-1.6, 6, 2.6],
			to: [0.2, 0.6, -0.8],
			color: 0xffbd80,
			intensity: 150,
			angle: 0.95,
			shadowSize: quality.shadowSize,
			isFire: true,
		})
		this.scene.add(
			moon,
			moon.target,
			chandelier,
			chandelier.target,
			new THREE.HemisphereLight(0x33486a, 0x1c1209, 0.4),
			createFireLight(-2, 1.9, -4.3, 7, 8),
			createFireLight(2, 1.9, -4.3, 7, 8),
			createFireLight(-3.4, 1.7, -0.2, 5, 7),
		)
	}
}
