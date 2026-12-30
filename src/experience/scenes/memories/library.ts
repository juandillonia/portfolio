import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { LIBRARY_GRADE } from '../../core/grade'
import {
	createFireLight,
	createSkyLight,
	enableShadows,
	LightDimmer,
} from '../../core/lights'
import { breathe, createPacer } from '../../core/breathe'
import { makeLevitable } from '../../core/levitation'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import { createRandom } from '../../core/random'
import { mergeStatic } from '../../core/static-scene'
import { createLightShaft, createMotes } from '../../objects/atmosphere'
import { createShelvedBooks, type Shelf } from '../../objects/books'
import { Candles, type CandleSpot } from '../../objects/candles'
import { createBeam, createBoard } from '../../objects/carpentry'
import { IRON } from '../../objects/candelabra'
import {
	createArchFrame,
	createTracery,
	createTube,
	createWindow,
} from '../../objects/gothic'
import { turnSmooth } from '../../objects/lathe'
import { createRug } from '../../objects/rug'
import type { Project } from '../../../content/types'
import type { MemoryWorld } from '../stage'
import { createPageLight, MagicBook } from './magic-book'

const STOP_SPACING = 3.1
/** Los libros flotan a un lado y al otro del pasillo. */
const BOOK_SIDE = 0.95
const BOOK_TURN = 0.42
const AISLE_WIDTH = 5.4
const CASE_HEIGHT = 6.4
const CASE_LENGTH = 3.6
const CASE_GAP = 0.55
const ROWS = 11
const VIEW_DISTANCE = 2.7
const BOOK_HEIGHT = 1.95

/** Recuerdo de los proyectos: una biblioteca con un libro por proyecto. */
export class Library implements MemoryWorld {
	readonly grade = LIBRARY_GRADE
	readonly scene = new THREE.Scene()
	hotspots!: THREE.Vector3[]

	private stops: number
	private books: MagicBook[] = []
	private candles!: Candles
	private pageLight = createPageLight()
	private travelingLights = new THREE.Group()
	private dimmer!: LightDimmer
	private length: number

	constructor(
		private forge: MaterialForge,
		environment: THREE.Texture,
		private quality: Quality,
		private projects: Project[],
	) {
		this.stops = projects.length
		this.length = this.stops * STOP_SPACING + 12
		this.scene.background = new THREE.Color(0x040302)
		this.scene.fog = new THREE.FogExp2(0x0d0a08, 0.045)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.45
	}

	/** Arma la biblioteca por partes, para no frenar la animación. */
	async build() {
		this.buildShell()
		await breathe()
		await this.buildBookcases()
		await breathe()
		this.buildCandles()
		enableShadows(this.scene)
		for (const [index, project] of this.projects.entries()) {
			await breathe()
			const book = new MagicBook(project.name.es, index)
			const side = index % 2 ? 1 : -1
			book.object.position.set(
				side * BOOK_SIDE,
				BOOK_HEIGHT + (index % 3) * 0.12,
				-index * STOP_SPACING,
			)
			book.object.rotation.y = -side * BOOK_TURN
			makeLevitable(book.object, 0.35)
			this.scene.add(book.object)
			this.books.push(book)
		}
		this.hotspots = this.books.map(({ object }) => object.position)
		this.addLights(this.quality)
		this.dimmer = new LightDimmer(this.scene)
	}

	exploreShot(progress: number) {
		const z = -progress * STOP_SPACING
		return {
			position: new THREE.Vector3(0, 2.3, z + 4.4),
			target: new THREE.Vector3(0, 2, z - 3),
		}
	}

	stopShot(index: number) {
		return this.books[index]!.closeShot(VIEW_DISTANCE)
	}

	open(index: number | null) {
		this.books.forEach((book, i) => (book.isOpen = i === index))
	}

	hover(index: number | null) {
		this.books.forEach((book, i) => (book.isHovered = i === index))
	}

	/** Los libros se inclinan para ver pasar la varita. */
	wave(ray: THREE.Ray) {
		for (const book of this.books) book.lookToward(ray)
	}

	followCamera(camera: THREE.PerspectiveCamera) {
		this.travelingLights.position.z = camera.position.z - 3.5
	}

	update(dt: number) {
		this.dimmer.update()
		this.candles.update()
		for (const book of this.books) {
			book.update(dt)
			book.shine(this.pageLight)
		}
	}

	private get centerZ() {
		return 7 - this.length / 2
	}

	private buildShell() {
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(AISLE_WIDTH + 2, this.length),
			this.forge.create('wood', 2.6, this.length / 2.4),
		)
		floor.rotation.x = -Math.PI / 2
		floor.position.z = this.centerZ
		const wall = new THREE.Mesh(
			new THREE.PlaneGeometry(AISLE_WIDTH + 2, 11),
			this.forge.create('stone', 2, 3),
		)
		const endZ = 7 - this.length
		wall.position.set(0, 5.5, endZ)
		const pane = createWindow(2.6, 6.4, [0.3, 4.7])
		pane.position.set(0, 1.2, endZ + 0.05)
		const frame = new THREE.Mesh(
			createArchFrame(2.6, 6.4, 0.25, 0.25),
			this.forge.create('carved', 0.6, 0.6),
		)
		frame.position.copy(pane.position)
		const tracery = new THREE.Mesh(
			createTracery(2.6, 6.4, 0.07),
			this.forge.create('carved', 0.6, 0.6),
		)
		tracery.position.copy(pane.position).setZ(endZ + 0.13)
		const rug = createRug(1.9, this.length - 3)
		rug.position.set(0, 0.012, this.centerZ)
		this.scene.add(floor, rug, wall, pane, frame, tracery)

		const carved = this.forge.create('carved', 1, 5)
		const half = AISLE_WIDTH / 2 + 0.3
		const arch = Array.from({ length: 13 }, (_, i) => {
			const x = (i / 6 - 1) * half
			const rise = Math.pow(1 - Math.abs(x) / half, 0.6) * 2.6
			return new THREE.Vector3(x, CASE_HEIGHT + rise, 0)
		})
		const rib = createTube(arch, 0.13, 40)
		const vault = new THREE.Mesh(
			new THREE.PlaneGeometry(AISLE_WIDTH + 2, this.length),
			this.forge.create('stone', 2, this.length / 4),
		)
		vault.rotation.x = Math.PI / 2
		vault.position.set(0, CASE_HEIGHT + 2.7, this.centerZ)
		this.scene.add(vault)
		const ribs = new THREE.Group()
		const step = CASE_LENGTH + CASE_GAP
		for (let z = 7; z > endZ; z -= step) {
			const mesh = new THREE.Mesh(rib, carved)
			mesh.position.z = z + CASE_GAP / 2
			ribs.add(mesh)
		}
		this.scene.add(mergeStatic(ribs))
	}

	private async buildBookcases() {
		const pace = createPacer()
		const lanterns = { [-1]: createLantern(-1), [1]: createLantern(1) }
		const wood = this.forge.create('wood')
		const furniture = new THREE.Group()
		const shelves: Shelf[] = []
		const flames: CandleSpot[] = []
		const step = CASE_LENGTH + CASE_GAP
		let number = 0
		for (let z = 7 - step / 2; z > 7 - this.length; z -= step) {
			await pace()
			for (const side of [-1, 1] as const) {
				const bookcase = createTallCase(wood, shelves, side, z)
				furniture.add(bookcase)

				// Entre una estantería y la otra, un farol de hierro.
				const x = side * (AISLE_WIDTH / 2 - 0.2)
				const lantern = new THREE.Mesh(lanterns[side], IRON)
				lantern.position.set(x, 2.75, z - step / 2)
				furniture.add(lantern)
				flames.push({
					position: new THREE.Vector3(x, 2.62, z - step / 2),
					height: 0.13,
					seed: (number * 0.31) % 1,
				})
				// Cada tanto, una escalera apoyada en los estantes.
				if (number++ % 3 === 1) {
					const ladder = new THREE.Mesh(createLadder(side), wood)
					ladder.position.set(0, 0, z + 0.4)
					furniture.add(ladder)
				}
			}
		}
		await breathe()
		this.scene.add(mergeStatic(furniture))
		await breathe()
		this.scene.add(
			// Los libros van primero: tapan casi todo el mueble de atrás.
			createShelvedBooks([...shelves, ...this.floorPiles()], 99),
			new Candles(flames, { flameSize: 0.2 }).group,
		)
	}

	/**
	 * Libros apilados en el piso, que ya no entraban en ningún lado. Una pila
	 * es un estante parado: su ancho va hacia arriba.
	 */
	private floorPiles() {
		const random = createRandom(57)
		const piles: Shelf[] = []
		for (let z = 4; z > 8 - this.length; z -= 1.9) {
			const side = random() < 0.5 ? -1 : 1
			const tall = 0.15 + random() * 0.4
			const matrix = new THREE.Matrix4().makeBasis(
				new THREE.Vector3(0, 1, 0),
				new THREE.Vector3(0, 0, -side),
				new THREE.Vector3(-side, 0, 0),
			)
			matrix.setPosition(side * 2, tall / 2 + 0.01, z)
			piles.push({ matrix, width: tall, height: 0.36 })
		}
		return piles
	}

	private buildCandles() {
		const random = createRandom(13)
		const spots: CandleSpot[] = []
		for (let i = 0; i < this.stops * 10; i++) {
			const side = random() < 0.5 ? -1 : 1
			spots.push({
				position: new THREE.Vector3(
					side * (0.9 + random() * 1.3),
					3.3 + random() * 2.6,
					5 - random() * (this.length - 3),
				),
				height: 0.14 + random() * 0.2,
				seed: random(),
			})
		}
		this.candles = new Candles(spots, { floating: true, flameSize: 0.16 })
		this.scene.add(
			this.candles.group,
			createMotes({
				count: 700,
				area: [AISLE_WIDTH, 6, this.length],
				center: [0, 3, this.centerZ],
				color: 0xffc67a,
				glow: 0.7,
			}),
		)
	}

	private addLights(quality: Quality) {
		const above = createSkyLight({
			from: [3, 16, this.centerZ + 9],
			to: [0, 0, this.centerZ],
			color: 0xffc58c,
			intensity: 0.8,
			area: this.length / 2 + 2,
			shadowSize: quality.shadowSize,
		})
		this.scene.add(
			this.pageLight,
			above,
			new THREE.HemisphereLight(0x3a3f5c, 0x3a1d08, 0.45),
		)
		// Las luces acompañan a la cámara: así alcanza con pocas.
		this.travelingLights.add(
			createFireLight(-1.5, 3.7, 0.8, 38, 10),
			createFireLight(1.5, 3.9, -6, 38, 11),
		)
		this.scene.add(this.travelingLights)
		for (const { x, z } of this.hotspots) {
			const shaft = createLightShaft(1.1, 6, 0xffc98a, 0.1)
			shaft.position.set(x, 7.4, z - 0.2)
			this.scene.add(shaft)
		}
	}
}

/** Estantería que llega casi hasta el techo. */
function createTallCase(
	wood: THREE.Material,
	shelves: Shelf[],
	side: number,
	z: number,
) {
	const group = new THREE.Group()
	const depth = 0.4
	const addBoard = (
		width: number,
		height: number,
		thickness: number,
		x: number,
		y: number,
		boardZ: number,
	) => {
		const board = new THREE.Mesh(plank(width, height, thickness), wood)
		board.position.set(x, y, boardZ)
		group.add(board)
	}
	const middle = CASE_HEIGHT / 2
	addBoard(CASE_LENGTH, CASE_HEIGHT, 0.05, 0, middle, 0)
	for (const end of [-1, 1]) {
		const x = (end * CASE_LENGTH) / 2
		addBoard(0.16, CASE_HEIGHT, 0.5, x, middle, depth / 2)
		// Media columna torneada al frente de cada lateral.
		const pilaster = new THREE.Mesh(createPilaster(), wood)
		pilaster.position.set(x, 0, depth + 0.07)
		group.add(pilaster)
	}
	// Zócalo y cornisa escalonada.
	addBoard(CASE_LENGTH + 0.3, 0.16, 0.62, 0, 0.08, depth / 2 + 0.02)
	addBoard(CASE_LENGTH + 0.24, 0.1, 0.6, 0, CASE_HEIGHT, depth / 2)
	addBoard(CASE_LENGTH + 0.34, 0.08, 0.7, 0, CASE_HEIGHT + 0.09, depth / 2)
	addBoard(CASE_LENGTH + 0.44, 0.06, 0.8, 0, CASE_HEIGHT + 0.16, depth / 2)

	group.position.set((side * (AISLE_WIDTH + 0.9)) / 2, 0, z)
	group.rotation.y = -side * (Math.PI / 2)
	group.updateMatrixWorld(true)

	const spacing = (CASE_HEIGHT - 0.3) / ROWS
	for (let row = 0; row < ROWS; row++) {
		const y = 0.15 + row * spacing
		addBoard(CASE_LENGTH, 0.04, depth, 0, y, depth / 2)
		const local = new THREE.Matrix4().makeTranslation(0, y + 0.02, 0.26)
		shelves.push({
			matrix: local.premultiply(group.matrixWorld),
			width: CASE_LENGTH - 0.2,
			height: spacing - 0.05,
		})
	}
	return group
}

/** Tabla con la veta en el sentido más largo. */
function plank(width: number, height: number, depth: number) {
	if (height >= width) return createBoard(width, height, depth)
	return createBoard(height, width, depth).rotateZ(Math.PI / 2)
}

function createPilaster() {
	return turnSmooth(
		[
			[0.09, 0.16],
			[0.09, 0.36],
			[0.06, 0.42],
			[0.075, 0.5],
			[0.05, 0.6],
			[0.045, 3],
			[0.05, CASE_HEIGHT - 0.6],
			[0.08, CASE_HEIGHT - 0.5],
			[0.06, CASE_HEIGHT - 0.4],
			[0.1, CASE_HEIGHT - 0.2],
			[0.1, CASE_HEIGHT],
		],
		14,
		3,
	)
}

/** Escalera de biblioteca, recostada contra los estantes. */
function createLadder(side: number) {
	const footX = side * 1.75
	const topX = side * 2.55
	const top = 4.6
	const parts = [-0.24, 0.24].map((z) =>
		createBeam([footX, 0, z], [topX, top, z], 0.05, 0.07),
	)
	for (let y = 0.35; y < top - 0.1; y += 0.34) {
		const x = THREE.MathUtils.lerp(footX, topX, y / top)
		parts.push(createBeam([x, y, -0.24], [x, y, 0.24], 0.035))
	}
	return mergeGeometries(parts)
}

/** Farol: jaula de hierro que cuelga de un brazo curvo. */
function createLantern(side: number) {
	const parts: THREE.BufferGeometry[] = []
	const toWall = side * 0.45
	parts.push(
		createTube(
			[
				new THREE.Vector3(toWall, 0.1, 0),
				new THREE.Vector3(toWall * 0.6, 0.42, 0),
				new THREE.Vector3(0, 0.42, 0),
				new THREE.Vector3(0, 0.26, 0),
			],
			0.014,
		),
	)
	for (let i = 0; i < 6; i++) {
		const angle = (i / 6) * Math.PI * 2
		const x = Math.cos(angle)
		const z = Math.sin(angle)
		parts.push(
			createTube(
				[
					new THREE.Vector3(0, 0.26, 0),
					new THREE.Vector3(x * 0.08, 0.2, z * 0.08),
					new THREE.Vector3(x * 0.1, 0.02, z * 0.1),
					new THREE.Vector3(x * 0.07, -0.14, z * 0.07),
				],
				0.006,
				12,
			),
		)
	}
	const pan = turnSmooth(
		[
			[0, -0.2],
			[0.03, -0.18],
			[0.08, -0.15],
			[0.09, -0.13],
			[0, -0.14],
		],
		16,
		3,
	)
	parts.push(pan)
	return mergeGeometries(parts)
}
