import * as THREE from 'three'
import { magic } from '../../core/magic'
import { createMotes } from '../../objects/atmosphere'

const WIDTH = 0.78
const HEIGHT = 1.08
const PAGE_COUNT = 7
/** Giro de la tapa cuando el libro está abierto, en radianes. */
const FULL_TURN = Math.PI - 0.32
const COVERS = [
	'#3c0f12',
	'#10283a',
	'#17301f',
	'#38230d',
	'#291338',
	'#1d2226',
]
const GOLD = '#d6a84e'

/**
 * Luz que sale de las páginas. Alcanza con una para todos los libros, porque
 * se abre uno por vez: cada luz de más encarece toda la escena.
 */
export function createPageLight() {
	const light = new THREE.PointLight(0xffd08a, 0, 5, 1.6)
	light.userData.manual = true
	return light
}

/**
 * Libro encantado. Cerrado muestra su tapa; al abrirse, las hojas pasan
 * solas y sale luz de adentro.
 */
export class MagicBook {
	readonly object = new THREE.Group()
	isOpen = false
	isHovered = false

	private openness = 0
	/** Hacia dónde se inclina, siguiendo la varita. */
	private lean = new THREE.Vector2()
	private wantedLean = new THREE.Vector2()
	/** Todo gira alrededor del lomo, que está en x = 0. */
	private frontCover = new THREE.Group()
	private backCover = new THREE.Group()
	private pages: THREE.Mesh[] = []
	private book = new THREE.Group()
	private sparks: THREE.Points

	constructor(
		title: string,
		private index: number,
	) {
		this.buildCovers(title)
		this.buildPages()
		this.sparks = createMotes({
			count: 90,
			area: [1.5, 1.6, 0.9],
			center: [0, 0.1, 0.5],
			color: 0xffc768,
			size: 7,
			glow: 1.3,
		})
		this.book.add(this.frontCover, this.backCover)
		this.object.add(this.book, this.sparks)
	}

	update(dt: number) {
		const time = magic.time.value + this.index * 2
		// Al apuntarle se entreabre; al tocarlo se abre del todo.
		const target = this.isOpen ? 1 : this.isHovered ? 0.22 : 0
		this.lean.lerp(this.wantedLean, 1 - Math.exp(-dt * 4))
		this.openness = THREE.MathUtils.damp(this.openness, target, 2.4, dt)
		const open = this.openness

		// La tapa delantera gira alrededor del lomo, hacia quien mira.
		this.frontCover.rotation.y = -open * FULL_TURN
		this.frontCover.position.z = (1 - open) * 0.11
		this.backCover.rotation.y = -open * 0.16
		this.turnPages(open, time)

		// Cerrado o abierto, el libro queda centrado.
		this.book.position.x = (-(1 - open) * WIDTH) / 2
		this.book.position.y = Math.sin(time * 0.8) * 0.045
		this.book.rotation.set(
			-0.12 - open * 0.42 + this.lean.y,
			(1 - open) * (0.3 + Math.sin(time * 0.5) * 0.2) + this.lean.x,
			Math.sin(time * 0.6) * 0.03,
		)
		this.sparks.visible = open > 0.05
		this.sparks.scale.setScalar(0.4 + open * 0.6)
	}

	/** Pone la luz de las páginas delante de este libro, si está abierto. */
	shine(light: THREE.PointLight) {
		if (this.openness < 0.02) return
		light.position.set(0, 0.25, 0.95)
		this.object.localToWorld(light.position)
		light.intensity = this.openness * 0.75
	}

	lookToward(ray: THREE.Ray) {
		const near = ray.closestPointToPoint(
			this.object.position,
			new THREE.Vector3(),
		)
		const local = this.object.worldToLocal(near)
		const closeness = Math.max(0, 1 - local.length() / 1.8)
		this.wantedLean
			.set(local.x, -local.y)
			.clampLength(0, 1)
			.multiplyScalar(closeness * 0.7)
	}

	/** Toma de frente y un poco desde arriba, para ver las hojas. */
	closeShot(distance: number) {
		const target = this.object.position.clone()
		const facing = this.object.getWorldDirection(new THREE.Vector3())
		const position = target.clone().addScaledVector(facing, distance)
		position.y += 0.6
		return { position, target }
	}

	private turnPages(open: number, time: number) {
		this.pages.forEach((page, i) => {
			const rest = i / (PAGE_COUNT - 1)
			// Una hoja a la vez viaja de un lado al otro.
			const cycle = (time * 0.16 + rest) % 1
			const turned = THREE.MathUtils.smootherstep(cycle, 0.35, 0.65)
			const angle = THREE.MathUtils.lerp(0.24, FULL_TURN - 0.08, turned)
			page.rotation.y = -open * angle
			bendPage(page, Math.sin(turned * Math.PI) * open)
		})
	}

	private buildCovers(title: string) {
		const color = COVERS[this.index % COVERS.length]!
		const art = createCoverArt(title, color)
		const leather = new THREE.MeshStandardMaterial({
			color,
			roughness: 0.55,
		})
		const front = new THREE.MeshStandardMaterial({
			map: art,
			roughness: 0.5,
			metalness: 0.15,
			emissive: 0xffffff,
			emissiveMap: art,
			emissiveIntensity: 0.1,
		})
		const shape = new THREE.BoxGeometry(WIDTH, HEIGHT, 0.03)
		const paper = new THREE.MeshStandardMaterial({
			color: 0xcdb68a,
			roughness: 0.95,
		})
		const block = new THREE.BoxGeometry(WIDTH - 0.05, HEIGHT - 0.06, 0.05)

		// Orden de caras de la caja: +x, -x, +y, -y, +z, -z.
		const sides = [leather, leather, leather, leather]
		const frontMesh = new THREE.Mesh(shape, [...sides, front, leather])
		const backMesh = new THREE.Mesh(shape, leather)
		const frontBlock = new THREE.Mesh(block, paper)
		const backBlock = new THREE.Mesh(block, paper)
		for (const mesh of [frontMesh, backMesh, frontBlock, backBlock]) {
			mesh.position.x = WIDTH / 2
		}
		frontBlock.position.z = -0.03
		backBlock.position.z = 0.03
		this.frontCover.add(frontMesh, frontBlock)
		this.backCover.add(backMesh, backBlock)
	}

	private buildPages() {
		const paper = new THREE.MeshStandardMaterial({
			map: createPageArt(),
			color: 0xcbb488,
			roughness: 0.95,
			side: THREE.DoubleSide,
			emissive: 0xffc070,
			emissiveIntensity: 0.03,
		})
		for (let i = 0; i < PAGE_COUNT; i++) {
			const sheet = new THREE.PlaneGeometry(
				WIDTH - 0.07,
				HEIGHT - 0.08,
				12,
				1,
			)
			sheet.translate((WIDTH - 0.07) / 2, 0, 0)
			const page = new THREE.Mesh(sheet, paper)
			page.position.z = 0.055
			this.pages.push(page)
			this.book.add(page)
		}
	}
}

/** Curva la hoja mientras pasa, como papel de verdad. */
function bendPage(page: THREE.Mesh, amount: number) {
	const position = page.geometry.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const along = position.getX(i) / WIDTH
		position.setZ(i, Math.sin(along * Math.PI * 0.9) * 0.16 * amount)
	}
	position.needsUpdate = true
}

function createCanvas(width: number, height: number) {
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	return { canvas, pen: canvas.getContext('2d')! }
}

function toTexture(canvas: HTMLCanvasElement) {
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 8
	return texture
}

/** Tapa de cuero con marco, rombo y título dorados. */
function createCoverArt(title: string, color: string) {
	const { canvas, pen } = createCanvas(512, 708)
	pen.fillStyle = color
	pen.fillRect(0, 0, 512, 708)
	pen.strokeStyle = GOLD
	pen.fillStyle = GOLD
	pen.lineWidth = 7
	pen.strokeRect(28, 28, 456, 652)
	pen.lineWidth = 2
	pen.strokeRect(44, 44, 424, 620)

	for (const [x, y] of [
		[44, 44],
		[468, 44],
		[44, 664],
		[468, 664],
	] as const) {
		pen.beginPath()
		pen.arc(x, y, 46, 0, Math.PI * 2)
		pen.stroke()
	}
	pen.save()
	pen.translate(256, 470)
	for (let i = 0; i < 4; i++) {
		pen.rotate(Math.PI / 4)
		pen.strokeRect(-58, -58, 116, 116)
	}
	pen.beginPath()
	pen.arc(0, 0, 26, 0, Math.PI * 2)
	pen.fill()
	pen.restore()

	pen.textAlign = 'center'
	pen.textBaseline = 'middle'
	const words = title.toUpperCase().split(' ')
	let size = 74
	const fits = () => {
		pen.font = `700 ${size}px Cinzel, serif`
		return words.every((word) => pen.measureText(word).width < 380)
	}
	while (!fits()) size -= 3
	const top = 210 - ((words.length - 1) * size * 1.1) / 2
	words.forEach((word, row) =>
		pen.fillText(word, 256, top + row * size * 1.1),
	)
	return toTexture(canvas)
}

/** Hoja con renglones manuscritos y un diagrama de hechizo. */
function createPageArt() {
	const { canvas, pen } = createCanvas(256, 356)
	pen.fillStyle = '#fff'
	pen.fillRect(0, 0, 256, 356)
	pen.strokeStyle = 'rgba(60, 34, 12, 0.55)'
	pen.lineWidth = 1.6
	for (let y = 40; y < 330; y += 13) {
		if (y > 110 && y < 220) continue
		pen.beginPath()
		for (let x = 26; x < 230; x += 4) {
			pen.lineTo(x, y + Math.sin(x * 0.9 + y) * 2.4)
		}
		pen.stroke()
	}
	pen.beginPath()
	pen.arc(128, 165, 40, 0, Math.PI * 2)
	pen.moveTo(128, 125)
	pen.lineTo(163, 185)
	pen.lineTo(93, 185)
	pen.closePath()
	pen.stroke()
	return toTexture(canvas)
}
