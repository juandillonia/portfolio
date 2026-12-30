import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HALL_GRADE } from '../../core/grade'
import {
	createFireLight,
	createSkyLight,
	enableShadows,
	LightDimmer,
} from '../../core/lights'
import { breathe, createPacer } from '../../core/breathe'
import { createCrowd } from '../../core/crowd'
import { magic } from '../../core/magic'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import { createRandom } from '../../core/random'
import { mergeStatic } from '../../core/static-scene'
import { createMotes } from '../../objects/atmosphere'
import { createCandelabra, IRON } from '../../objects/candelabra'
import { Candles, type CandleSpot } from '../../objects/candles'
import { createBeam, createBoard } from '../../objects/carpentry'
import {
	createArchFrame,
	createTracery,
	createTube,
	createWindow,
} from '../../objects/gothic'
import { turnSmooth } from '../../objects/lathe'
import noise from '../../shaders/lib/noise.glsl?raw'
import skyFrag from '../../shaders/memories/enchanted-sky.frag.glsl?raw'
import skyVert from '../../shaders/memories/enchanted-sky.vert.glsl?raw'
import type { Experience } from '../../../content/types'
import type { MemoryWorld } from '../stage'
import { Banner } from './banner'

const HALL_WIDTH = 13
const WALL_HEIGHT = 8.5
const ROOF_PEAK = 13
/** Distancia entre un estandarte y el siguiente. */
const STOP_SPACING = 5.5
/** Los estandartes cuelgan a un lado y al otro, girados hacia el medio. */
const BANNER_SIDE = 2.1
const BANNER_TURN = 0.38
const BANNER_HEIGHT = 3.1
const BAY_LENGTH = 4.5
/** La cámara se queda a esta distancia del estandarte. */
const VIEW_DISTANCE = 5.4

/** Recuerdo de la experiencia laboral: un estandarte por cada trabajo. */
export class GreatHall implements MemoryWorld {
	readonly grade = HALL_GRADE
	readonly scene = new THREE.Scene()
	hotspots!: THREE.Vector3[]

	private stops: number
	private banners: Banner[] = []
	private candles!: Candles
	private travelingLights = new THREE.Group()
	private dimmer!: LightDimmer
	private length: number

	constructor(
		private forge: MaterialForge,
		environment: THREE.Texture,
		private quality: Quality,
		private experiences: Experience[],
	) {
		this.stops = experiences.length
		this.length = this.stops * STOP_SPACING + 22
		this.scene.background = new THREE.Color(0x02040a)
		this.scene.fog = new THREE.FogExp2(0x060d18, 0.026)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.35
	}

	/** Arma el salón por partes, para no frenar la animación. */
	async build() {
		this.buildShell()
		await breathe()
		await this.buildBays()
		await breathe()
		this.buildRoof()
		await breathe()
		this.buildTables()
		await breathe()
		this.candles = this.buildFloatingCandles()
		enableShadows(this.scene)
		for (const [index, job] of this.experiences.entries()) {
			await breathe()
			const banner = new Banner(job.company, index)
			const side = index % 2 ? 1 : -1
			banner.object.position.set(
				side * BANNER_SIDE,
				BANNER_HEIGHT,
				-index * STOP_SPACING,
			)
			banner.object.rotation.y = -side * BANNER_TURN
			this.scene.add(banner.object)
			this.banners.push(banner)
		}
		this.hotspots = this.banners.map(({ object }) =>
			object.position.clone().setY(BANNER_HEIGHT + 0.6),
		)
		this.addLights(this.quality)
		this.dimmer = new LightDimmer(this.scene)
	}

	exploreShot(progress: number) {
		const z = -progress * STOP_SPACING
		return {
			position: new THREE.Vector3(0, 2.2, z + 8),
			target: new THREE.Vector3(0, 2.9, z - 3),
		}
	}

	stopShot(index: number) {
		return this.banners[index]!.closeShot(VIEW_DISTANCE)
	}

	open(index: number | null) {
		this.banners.forEach((banner, i) => (banner.isOpen = i === index))
	}

	hover(index: number | null) {
		this.banners.forEach((banner, i) => (banner.isHovered = i === index))
	}

	/** La varita levanta viento y la tela se hunde donde apunta. */
	wave(ray: THREE.Ray) {
		for (const banner of this.banners) banner.blow(ray)
	}

	followCamera(camera: THREE.PerspectiveCamera) {
		this.travelingLights.position.z = camera.position.z - 6
	}

	update(dt: number) {
		this.dimmer.update()
		this.candles.update()
		for (const banner of this.banners) banner.update(dt)
	}

	private get centerZ() {
		return 10 - this.length / 2
	}

	private buildShell() {
		const shell = new THREE.Group()
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(HALL_WIDTH, this.length),
			this.forge.create('flag', 4, this.length / 3.2),
		)
		floor.rotation.x = -Math.PI / 2
		floor.position.z = this.centerZ
		shell.add(floor)

		const wallMaterial = this.forge.create('stone', this.length / 4.4, 2.2)
		for (const side of [-1, 1]) {
			const wall = new THREE.Mesh(
				new THREE.PlaneGeometry(this.length, WALL_HEIGHT),
				wallMaterial,
			)
			wall.rotation.y = -side * (Math.PI / 2)
			wall.position.set(
				(side * HALL_WIDTH) / 2,
				WALL_HEIGHT / 2,
				this.centerZ,
			)
			shell.add(wall)
		}
		this.scene.add(mergeStatic(shell))
		this.buildEnd()
		this.buildSky()
	}

	/** Fondo del salón: el gran ventanal y la mesa alta. */
	private buildEnd() {
		const z = 10 - this.length
		const carved = this.forge.create('carved', 0.5, 0.5)
		const wood = this.forge.create('wood')
		const end = new THREE.Mesh(
			new THREE.PlaneGeometry(HALL_WIDTH, ROOF_PEAK + 2),
			this.forge.create('stone', 3, 3.4),
		)
		end.position.set(0, (ROOF_PEAK + 2) / 2, z)
		const window = createWindow(5, 9, [0.6, 6.2])
		window.position.set(0, 2.2, z + 0.05)
		const frame = new THREE.Mesh(createArchFrame(5, 9, 0.35, 0.3), carved)
		frame.position.copy(window.position)
		const tracery = new THREE.Mesh(createTracery(5, 9, 0.09), carved)
		tracery.position.copy(window.position).setZ(z + 0.16)

		const dais = new THREE.Mesh(
			new THREE.BoxGeometry(HALL_WIDTH, 0.4, 4.4),
			this.forge.create('flag', 4, 1.4),
		)
		dais.position.set(0, 0.2, z + 2.2)
		const table = new THREE.Mesh(createBoard(0.95, 8.4, 0.1), wood)
		table.position.set(0, 1.22, z + 2.4)
		table.rotation.set(Math.PI / 2, 0, Math.PI / 2)
		const front = new THREE.Mesh(createBoard(8.2, 0.8, 0.08), wood)
		front.position.set(0, 0.8, z + 2.7)
		const lights = [-1, 1].map((side) => {
			const candelabra = createCandelabra(2.1, 6, side + 4)
			candelabra.position.set(side * 4.9, 0.4, z + 2.9)
			return candelabra
		})
		this.scene.add(end, window, frame, tracery, dais, table, front)
		this.scene.add(...lights, createFireLight(0, 3.4, z + 3.8, 45, 13))
	}

	private buildSky() {
		const sky = new THREE.Mesh(
			new THREE.BoxGeometry(80, 60, this.length + 90),
			new THREE.ShaderMaterial({
				vertexShader: skyVert,
				fragmentShader: noise + skyFrag,
				side: THREE.BackSide,
				depthWrite: false,
				uniforms: { time: magic.time, light: magic.light },
			}),
		)
		sky.position.z = this.centerZ
		this.scene.add(sky)
	}

	/** Ventanales, columnas y antorchas que se repiten a lo largo. */
	private async buildBays() {
		const pace = createPacer()
		const carved = this.forge.create('carved', 1, 6)
		const frame = createArchFrame(1.9, 5.2, 0.2, 0.2)
		const tracery = createTracery(1.9, 5.2)
		const column = createColumn()
		const sconces = { [-1]: createSconce(-1), [1]: createSconce(1) }
		const bays = new THREE.Group()
		const torches: CandleSpot[] = []

		const bayCount = Math.floor(this.length / BAY_LENGTH)
		for (let bay = 0; bay <= bayCount; bay++) {
			await pace()
			const z = 10 - bay * BAY_LENGTH
			for (const side of [-1, 1] as const) {
				const wallX = side * (HALL_WIDTH / 2 - 0.03)
				const pillar = new THREE.Mesh(column, carved)
				pillar.position.set(wallX, 0, z)
				bays.add(pillar)

				const middle = z - BAY_LENGTH / 2
				const pane = createWindow(1.9, 5.2, [99, 99])
				pane.position.set(wallX, 2.5, middle)
				pane.rotation.y = -side * (Math.PI / 2)
				this.scene.add(pane)
				for (const [geometry, out] of [
					[frame, 0],
					[tracery, 0.07],
				] as const) {
					const stone = new THREE.Mesh(geometry, carved)
					stone.position.set(wallX - side * out, 2.5, middle)
					stone.rotation.copy(pane.rotation)
					bays.add(stone)
				}
				const torch = new THREE.Mesh(sconces[side], IRON)
				torch.position.set(wallX - side * 0.28, 2.6, z)
				bays.add(torch)
				torches.push({
					position: new THREE.Vector3(wallX - side * 0.62, 2.62, z),
					height: 0.03,
					seed: ((bay * 2 + side) * 0.23 + 1) % 1,
				})
			}
		}
		await breathe()
		this.scene.add(
			mergeStatic(bays),
			new Candles(torches, { flameSize: 0.62 }).group,
		)
	}

	/** Armadura de roble abierta: entre las vigas se ve el cielo. */
	private buildRoof() {
		const wood = this.forge.create('wood')
		const roof = new THREE.Group()
		const truss = createTruss()
		const bayCount = Math.floor(this.length / BAY_LENGTH)
		for (let bay = 0; bay <= bayCount; bay++) {
			const mesh = new THREE.Mesh(truss, wood)
			mesh.position.z = 10 - bay * BAY_LENGTH
			roof.add(mesh)
		}
		// Correas: las vigas largas que unen una armadura con otra.
		for (const side of [-1, 1]) {
			for (const height of [0.02, 0.36, 0.7]) {
				const x = side * (HALL_WIDTH / 2) * (1 - height)
				const y = WALL_HEIGHT + height * (ROOF_PEAK - WALL_HEIGHT)
				const purlin = createBeam(
					[x, y, 10],
					[x, y, 10 - this.length],
					0.16,
				)
				roof.add(new THREE.Mesh(purlin, wood))
			}
		}
		this.scene.add(mergeStatic(roof))
	}

	private buildTables() {
		const wood = this.forge.create('wood')
		const furniture = new THREE.Group()
		const spots: CandleSpot[] = []
		const places: THREE.Vector3[] = []
		const random = createRandom(31)
		const long = this.length - 9
		const start = 6.5
		const addWood = (
			geometry: THREE.BufferGeometry,
			x: number,
			y: number,
			z: number,
		) => {
			const mesh = new THREE.Mesh(geometry, wood)
			mesh.position.set(x, y, z)
			furniture.add(mesh)
		}
		const middle = start - long / 2
		for (const x of [-4.7, -2.75, 2.75, 4.7]) {
			const top = createBoard(0.95, long, 0.09).rotateX(Math.PI / 2)
			addWood(top, x, 0.82, middle)
			for (const offset of [-0.75, 0.75]) {
				const bench = createBoard(0.3, long, 0.06)
				bench.rotateX(Math.PI / 2)
				addWood(bench, x + offset, 0.46, middle)
			}
			for (let z = start - 0.5; z > start - long; z -= 2.6) {
				addWood(createBoard(0.7, 0.78, 0.1), x, 0.39, z)
				for (const offset of [-0.75, 0.75]) {
					addWood(createBoard(0.24, 0.44, 0.07), x + offset, 0.22, z)
				}
			}
			for (let z = start - 0.6; z > start - long + 1; z -= 1.7) {
				spots.push({
					position: new THREE.Vector3(x, 0.865, z + random() * 0.8),
					height: 0.14 + random() * 0.16,
					seed: random(),
				})
			}
			for (let z = start - 0.3; z > start - long + 0.4; z -= 0.72) {
				for (const side of [-1, 1]) {
					places.push(new THREE.Vector3(x + side * 0.3, 0.866, z))
				}
			}
		}
		this.scene.add(
			mergeStatic(furniture),
			new Candles(spots).group,
			...createTableware(places),
		)
	}

	private buildFloatingCandles() {
		const random = createRandom(77)
		const spots: CandleSpot[] = []
		const count = 60 + this.stops * 45
		for (let i = 0; i < count; i++) {
			spots.push({
				position: new THREE.Vector3(
					(random() - 0.5) * (HALL_WIDTH - 2),
					5.2 + random() * 3.4,
					9 - random() * (this.length - 4),
				),
				height: 0.2 + random() * 0.25,
				seed: random(),
			})
		}
		const candles = new Candles(spots, { floating: true, flameSize: 0.2 })
		this.scene.add(
			candles.group,
			createMotes({
				count: 600,
				area: [HALL_WIDTH, 8, this.length],
				center: [0, 4, this.centerZ],
				color: 0xffcf90,
			}),
		)
		return candles
	}

	/** Las luces acompañan a la cámara: así alcanza con pocas. */
	private addLights(quality: Quality) {
		// Las velas flotantes, como una sola luz que baja del techo.
		const ceiling = createSkyLight({
			from: [5, 16, this.centerZ + 5],
			to: [0, 0, this.centerZ],
			color: 0xffc58c,
			intensity: 0.9,
			area: this.length / 2 + 2,
			shadowSize: quality.shadowSize,
		})
		this.scene.add(
			ceiling,
			new THREE.HemisphereLight(0x3d5688, 0x3a2010, 0.6),
		)
		this.travelingLights.add(
			createFireLight(-3.4, 5.2, 2.5, 75, 18),
			createFireLight(3.4, 5.2, -2, 75, 18),
			createFireLight(-2.4, 5.2, -10, 80, 19),
		)
		this.scene.add(this.travelingLights)
	}
}

/** Columna adosada: base, fuste con molduras y ménsula para la viga. */
function createColumn() {
	return turnSmooth(
		[
			[0.4, 0],
			[0.4, 0.22],
			[0.3, 0.34],
			[0.32, 0.42],
			[0.22, 0.56],
			[0.2, 2],
			[0.19, 5.4],
			[0.2, 6.3],
			[0.28, 6.42],
			[0.24, 6.5],
			[0.3, 6.8],
			[0.42, 7.05],
			[0.42, 7.2],
			[0, 7.2],
		],
		20,
	)
}

/** Una armadura completa, de pared a pared. */
function createTruss() {
	const half = HALL_WIDTH / 2
	const rise = ROOF_PEAK - WALL_HEIGHT
	const slope = (x: number) => WALL_HEIGHT + rise * (1 - x / half)
	const parts: THREE.BufferGeometry[] = []
	for (const side of [-1, 1]) {
		const hammer = 3.7
		const at = (x: number, y: number) => [side * x, y, 0] as const
		parts.push(
			// La viga inclinada del techo y el pie sobre la pared.
			createBeam(at(half, WALL_HEIGHT), at(0, ROOF_PEAK), 0.28, 0.24),
			createBeam(at(half, 7.2), at(half, WALL_HEIGHT), 0.3, 0.26),
			// La ménsula que avanza y el poste que carga arriba.
			createBeam(at(half, 7.9), at(hammer - 0.3, 7.9), 0.28, 0.26),
			createBeam(at(hammer, 7.6), at(hammer, slope(hammer)), 0.24, 0.24),
			createBrace(side, half - 0.1, 6.2, hammer + 0.1, 7.8),
			createBrace(side, hammer, 8.3, 0.25, 11.1),
		)
		// Remate tallado que cuelga del poste.
		const pendant = turnSmooth(
			[
				[0, 0],
				[0.07, 0.1],
				[0.05, 0.18],
				[0.15, 0.32],
				[0.13, 0.44],
				[0, 0.46],
			],
			12,
		)
		parts.push(pendant.translate(side * hammer, 7.18, 0))
	}
	parts.push(
		createBeam([-2.1, 11.2, 0], [2.1, 11.2, 0], 0.22, 0.22),
		createBeam([0, 11.2, 0], [0, ROOF_PEAK, 0], 0.18, 0.18),
	)
	return mergeGeometries(parts)
}

/** Puntal curvo, de abajo contra la pared hacia arriba y al centro. */
function createBrace(
	side: number,
	x: number,
	y: number,
	toX: number,
	toY: number,
) {
	const points = Array.from({ length: 9 }, (_, i) => {
		const angle = (i / 8) * (Math.PI / 2)
		return new THREE.Vector3(
			side * (toX + (x - toX) * Math.cos(angle)),
			y + (toY - y) * Math.sin(angle),
			0,
		)
	})
	return createTube(points, 0.11, 20)
}

/** Brazo de hierro que sostiene el cuenco de una antorcha. */
function createSconce(side: number) {
	const arm = createTube(
		[
			new THREE.Vector3(side * 0.25, -0.35, 0),
			new THREE.Vector3(side * 0.02, -0.42, 0),
			new THREE.Vector3(-side * 0.28, -0.25, 0),
			new THREE.Vector3(-side * 0.34, -0.1, 0),
		],
		0.022,
	)
	const bowl = turnSmooth(
		[
			[0, -0.12],
			[0.08, -0.11],
			[0.15, -0.02],
			[0.17, 0.06],
			[0.14, 0.05],
			[0, 0],
		],
		18,
	)
	return mergeGeometries([arm, bowl.translate(-side * 0.34, 0, 0)])
}

/** Platos y copas de oro, un lugar al lado del otro. */
function createTableware(places: THREE.Vector3[]) {
	const gold = new THREE.MeshStandardMaterial({
		color: 0xc9983f,
		metalness: 1,
		roughness: 0.3,
	})
	const slot = new THREE.Object3D()
	return [
		{ profile: PLATE, turns: 20, outward: 0 },
		{ profile: GOBLET, turns: 14, outward: 0.2 },
	].map(({ profile, turns, outward }) => {
		const matrices = places.map((place, i) => {
			const inward = place.x > 0 ? -1 : 1
			slot.position.copy(place)
			slot.position.z += outward * inward
			slot.rotation.y = i * 1.3
			slot.updateMatrix()
			return slot.matrix.clone()
		})
		return createCrowd({
			near: turnSmooth(profile, turns, 2),
			far: turnSmooth(profile, 8, 1),
			farFrom: 6,
			material: gold,
			matrices,
			cell: 5,
		})
	})
}

const PLATE = [
	[0, 0.004],
	[0.08, 0.004],
	[0.1, 0.016],
	[0.14, 0.022],
	[0.14, 0.028],
	[0, 0.012],
] as const

const GOBLET = [
	[0, 0],
	[0.042, 0.004],
	[0.036, 0.014],
	[0.01, 0.03],
	[0.016, 0.055],
	[0.01, 0.075],
	[0.04, 0.1],
	[0.048, 0.135],
	[0.042, 0.175],
	[0.036, 0.15],
	[0, 0.11],
] as const
