import * as THREE from 'three'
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

const STOP_SPACING = 6.5
const AISLE_WIDTH = 5.4
const CASE_HEIGHT = 6.4
const CASE_LENGTH = 3.6
const CASE_GAP = 0.55
const ROWS = 11
const VIEW_DISTANCE = 3.5
const BOOK_HEIGHT = 1.95

/** Recuerdo de los proyectos: una biblioteca con un libro por proyecto. */
export class Library implements MemoryWorld {
	readonly scene = new THREE.Scene()
	readonly stops: number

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
			book.object.position.set(0, BOOK_HEIGHT, this.stopZ(index))
			makeLevitable(book.object, 0.35)
			this.scene.add(book.object)
			return book
		})
		this.addLights()
		this.dimmer = new LightDimmer(this.scene)
	}

	placeCamera(camera: THREE.PerspectiveCamera, progress: number) {
		const z = this.stopZ(progress) + VIEW_DISTANCE
		this.travelingLights.position.z = this.stopZ(progress)
		// Entre libro y libro la cámara pasa por el costado.
		const between = Math.sin((progress % 1) * Math.PI)
		const side = Math.floor(progress) % 2 ? 1 : -1
		camera.position.set(side * between * 1.5, 2.55 + between * 0.35, z)
		camera.lookAt(side * between * 0.5, BOOK_HEIGHT, z - VIEW_DISTANCE)
	}

	setActiveStop(index: number) {
		this.books.forEach((book, i) => (book.isOpen = i === index))
	}

	update(dt: number) {
		this.dimmer.update()
		this.candles.update()
		for (const book of this.books) book.update(dt)
	}

	private stopZ(index: number) {
		return -index * STOP_SPACING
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
		for (let i = 0; i < this.stops * 16; i++) {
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
		for (let i = 0; i < this.stops; i++) {
			const shaft = createLightShaft(1.5, 6, 0xffc98a, 0.1)
			shaft.position.set(0, 7.4, this.stopZ(i) - 0.4)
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
