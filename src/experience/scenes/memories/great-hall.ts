import * as THREE from 'three'
import { HALL_GRADE } from '../../core/grade'
import { createFireLight, LightDimmer } from '../../core/lights'
import { magic } from '../../core/magic'
import type { MaterialForge } from '../../core/materials'
import { createRandom } from '../../core/random'
import { createMotes } from '../../objects/atmosphere'
import { Candles, type CandleSpot } from '../../objects/candles'
import { createArchFrame, createTube, createWindow } from '../../objects/gothic'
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
	readonly hotspots: THREE.Vector3[]

	private stops: number
	private banners: Banner[]
	private candles: Candles
	private travelingLights = new THREE.Group()
	private dimmer: LightDimmer
	private length: number

	constructor(
		private forge: MaterialForge,
		environment: THREE.Texture,
		experiences: Experience[],
	) {
		this.stops = experiences.length
		this.length = this.stops * STOP_SPACING + 22
		this.scene.background = new THREE.Color(0x02040a)
		this.scene.fog = new THREE.FogExp2(0x060d18, 0.026)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.35

		this.buildShell()
		this.buildTables()
		this.candles = this.buildFloatingCandles()
		this.banners = experiences.map((job, index) => {
			const banner = new Banner(job.company, index)
			const side = index % 2 ? 1 : -1
			banner.object.position.set(
				side * BANNER_SIDE,
				BANNER_HEIGHT,
				-index * STOP_SPACING,
			)
			banner.object.rotation.y = -side * BANNER_TURN
			this.scene.add(banner.object)
			return banner
		})
		this.hotspots = this.banners.map(({ object }) =>
			object.position.clone().setY(BANNER_HEIGHT + 0.6),
		)
		this.addLights()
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
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(HALL_WIDTH, this.length),
			this.forge.create('flag', 5, this.length / 2.6),
		)
		floor.rotation.x = -Math.PI / 2
		floor.position.z = this.centerZ
		this.scene.add(floor)

		const wallMaterial = this.forge.create('stone', this.length / 4, 3)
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
			this.scene.add(wall)
		}

		const end = new THREE.Mesh(
			new THREE.PlaneGeometry(HALL_WIDTH, ROOF_PEAK + 2),
			this.forge.create('stone', 4, 5),
		)
		end.position.set(0, (ROOF_PEAK + 2) / 2, 10 - this.length)
		const endWindow = createWindow(5, 9, [0.6, 6.2])
		endWindow.position.set(0, 2.2, 10.05 - this.length)
		const endFrame = new THREE.Mesh(
			createArchFrame(5, 9, 0.35, 0.3),
			this.forge.create('carved', 0.5, 0.5),
		)
		endFrame.position.copy(endWindow.position)
		this.scene.add(end, endWindow, endFrame)

		this.buildSky()
		this.buildBays()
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

	/** Ventanales, columnas y arcos que se repiten a lo largo del salón. */
	private buildBays() {
		const carved = this.forge.create('carved', 1, 6)
		const frame = createArchFrame(1.9, 5.2, 0.2, 0.2)
		const column = new THREE.CylinderGeometry(0.2, 0.26, WALL_HEIGHT, 12)
		const rib = createTube(createRoofArch(), 0.17, 48)

		const bays = Math.floor(this.length / BAY_LENGTH)
		for (let bay = 0; bay <= bays; bay++) {
			const z = 10 - bay * BAY_LENGTH
			const arch = new THREE.Mesh(rib, carved)
			arch.position.z = z
			this.scene.add(arch)

			for (const side of [-1, 1]) {
				const wallX = side * (HALL_WIDTH / 2 - 0.03)
				const pillar = new THREE.Mesh(column, carved)
				pillar.position.set(wallX, WALL_HEIGHT / 2, z)

				const pane = createWindow(1.9, 5.2, [side * -0.5, 3.9])
				const border = new THREE.Mesh(frame, carved)
				const windowGroup = new THREE.Group()
				windowGroup.add(pane, border)
				windowGroup.position.set(wallX, 2.5, z - BAY_LENGTH / 2)
				windowGroup.rotation.y = -side * (Math.PI / 2)
				this.scene.add(pillar, windowGroup)
			}
		}
	}

	private buildTables() {
		const wood = this.forge.create('wood', 1, this.length / 3)
		const spots: CandleSpot[] = []
		const random = createRandom(31)
		for (const x of [-4.7, -2.75, 2.75, 4.7]) {
			const table = new THREE.Mesh(
				new THREE.BoxGeometry(0.95, 0.09, this.length - 8),
				wood,
			)
			table.position.set(x, 0.82, this.centerZ)
			this.scene.add(table)
			for (const offset of [-0.75, 0.75]) {
				const bench = new THREE.Mesh(
					new THREE.BoxGeometry(0.3, 0.06, this.length - 8),
					wood,
				)
				bench.position.set(x + offset, 0.46, this.centerZ)
				this.scene.add(bench)
			}
			for (let z = 6; z > 14 - this.length; z -= 1.7) {
				spots.push({
					position: new THREE.Vector3(x, 0.86, z + random() * 0.8),
					height: 0.14 + random() * 0.16,
					seed: random(),
				})
			}
		}
		this.scene.add(new Candles(spots).group)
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
	private addLights() {
		this.scene.add(new THREE.HemisphereLight(0x3d5688, 0x3a2010, 1.1))
		this.travelingLights.add(
			createFireLight(-3.6, 5.2, 3.5, 60, 17),
			createFireLight(3.6, 5.2, 0.5, 60, 17),
			createFireLight(-3.6, 5.2, -6, 60, 17),
			createFireLight(3.6, 5.2, -10, 60, 17),
		)
		this.scene.add(this.travelingLights)
	}
}

/** Curva ojival que une las dos paredes por encima del salón. */
function createRoofArch() {
	const half = HALL_WIDTH / 2
	const points: THREE.Vector3[] = []
	for (let i = 0; i <= 20; i++) {
		const x = (i / 10 - 1) * half
		const closeness = 1 - Math.abs(x) / half
		const rise = Math.pow(closeness, 0.62) * (ROOF_PEAK - WALL_HEIGHT)
		points.push(new THREE.Vector3(x, WALL_HEIGHT - 0.4 + rise, 0))
	}
	return points
}
