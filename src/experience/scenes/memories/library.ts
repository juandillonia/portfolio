import * as THREE from 'three'
import { LIBRARY_GRADE } from '../../core/grade'
import { createFireLight, LightDimmer } from '../../core/lights'
import { makeLevitable } from '../../core/levitation'
import type { MaterialForge } from '../../core/materials'
import { createRandom } from '../../core/random'
import { createLightShaft, createMotes } from '../../objects/atmosphere'
import { createShelvedBooks, type Shelf } from '../../objects/books'
import { Candles, type CandleSpot } from '../../objects/candles'
import { createArchFrame, createTube, createWindow } from '../../objects/gothic'
import type { Project } from '../../../content/types'
import type { MemoryWorld } from '../stage'
import { MagicBook } from './magic-book'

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
	readonly hotspots: THREE.Vector3[]

	private stops: number
	private books: MagicBook[]
	private candles!: Candles
	private travelingLights = new THREE.Group()
	private dimmer: LightDimmer
	private length: number

	constructor(
		private forge: MaterialForge,
		environment: THREE.Texture,
		projects: Project[],
	) {
		this.stops = projects.length
		this.length = this.stops * STOP_SPACING + 12
		this.scene.background = new THREE.Color(0x040302)
		this.scene.fog = new THREE.FogExp2(0x0d0a08, 0.045)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.45

		this.buildShell()
		this.buildBookcases()
		this.buildCandles()
		this.books = projects.map((project, index) => {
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
			return book
		})
		this.hotspots = this.books.map(({ object }) => object.position)
		this.addLights()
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
		for (const book of this.books) book.update(dt)
	}

	private get centerZ() {
		return 7 - this.length / 2
	}

	private buildShell() {
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(AISLE_WIDTH + 2, this.length),
			this.forge.create('wood', 2, this.length / 3, { roughness: 0.7 }),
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
		this.scene.add(floor, wall, pane, frame)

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
		const step = CASE_LENGTH + CASE_GAP
		for (let z = 7; z > endZ; z -= step) {
			const mesh = new THREE.Mesh(rib, carved)
			mesh.position.z = z + CASE_GAP / 2
			this.scene.add(mesh)
		}
	}

	private buildBookcases() {
		const wood = this.forge.create('wood', 1, 3)
		const shelves: Shelf[] = []
		const step = CASE_LENGTH + CASE_GAP
		for (let z = 7 - step / 2; z > 7 - this.length; z -= step) {
			for (const side of [-1, 1]) {
				const bookcase = createTallCase(wood, shelves, side, z)
				this.scene.add(bookcase)
			}
		}
		this.scene.add(createShelvedBooks(shelves, 99))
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

	private addLights() {
		this.scene.add(new THREE.HemisphereLight(0x3a3f5c, 0x3a1d08, 0.7))
		// Las luces acompañan a la cámara: así alcanza con pocas.
		this.travelingLights.add(
			createFireLight(-1.7, 3.7, 1.6, 30, 9),
			createFireLight(1.7, 3.9, -2.6, 30, 9),
			createFireLight(-1.7, 3.7, -7.5, 30, 9),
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
		const geometry = new THREE.BoxGeometry(width, height, thickness)
		const board = new THREE.Mesh(geometry, wood)
		board.position.set(x, y, boardZ)
		group.add(board)
	}
	const middle = CASE_HEIGHT / 2
	addBoard(CASE_LENGTH, CASE_HEIGHT, 0.05, 0, middle, 0)
	addBoard(0.14, CASE_HEIGHT, 0.5, -CASE_LENGTH / 2, middle, depth / 2)
	addBoard(0.14, CASE_HEIGHT, 0.5, CASE_LENGTH / 2, middle, depth / 2)
	addBoard(CASE_LENGTH + 0.3, 0.2, 0.6, 0, CASE_HEIGHT, depth / 2)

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
