import * as THREE from 'three'
import { breathe } from '../../core/breathe'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MIRROR_GRADE } from '../../core/grade'
import {
	createFireLight,
	createKeyLight,
	enableShadows,
	LightDimmer,
} from '../../core/lights'
import { makeLevitable } from '../../core/levitation'
import { magic } from '../../core/magic'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import { createRandom } from '../../core/random'
import { pointScale } from '../../core/screen'
import { mergeStatic } from '../../core/static-scene'
import { createLightShaft, createMotes } from '../../objects/atmosphere'
import { Candles, type CandleSpot } from '../../objects/candles'
import {
	createArchFrame,
	createTracery,
	createTube,
	createWindow,
	traceLancet,
} from '../../objects/gothic'
import noise from '../../shaders/lib/noise.glsl?raw'
import mirrorFrag from '../../shaders/memories/mirror.frag.glsl?raw'
import plainVert from '../../shaders/memories/plain.vert.glsl?raw'
import starsFrag from '../../shaders/memories/stars.frag.glsl?raw'
import starsVert from '../../shaders/memories/stars.vert.glsl?raw'
import { turnSmooth } from '../../objects/lathe'
import { Armillary } from '../office/furniture'
import { PHOTO_URL } from '../../../content/photo'
import type { MemoryWorld } from '../stage'
import { createPageLight, MagicBook } from './magic-book'
import { createMirrorFrame } from './mirror-frame'

const MIRROR_WIDTH = 1.9
const MIRROR_HEIGHT = 3.7
const MIRROR_BASE = 0.55
const MIRROR_Z = -2.6
/** Qué abre cada parada. */
const MIRROR_STOP = 0
const SKILLS_STOP = 1
const STUDIES_STOP = 2
/** Qué tan cerca de una estrella hay que apuntar para nombrarla. */
const STAR_REACH = 0.13

/** Recuerdo "sobre mí": un espejo que muestra algo más que el reflejo. */
export class MirrorRoom implements MemoryWorld {
	readonly grade = MIRROR_GRADE
	readonly scene = new THREE.Scene()
	readonly hotspots = [
		new THREE.Vector3(0, 2.5, MIRROR_Z + 0.2),
		new THREE.Vector3(-2.1, 1.75, -0.3),
		new THREE.Vector3(2.1, 1.75, -0.3),
	]

	/** El cartel del espejo va al pie, para no tapar la cara. */
	readonly labels = [
		new THREE.Vector3(0, 0.75, MIRROR_Z + 0.2),
		...this.hotspots.slice(1),
	]

	private dimmer!: LightDimmer
	/** 0 = solo niebla, 1 = la constelación de habilidades completa. */
	private reveal = { value: 0 }
	private openStop: number | null = null
	private hoveredStop: number | null = null
	private armillary = new Armillary()
	private studies!: MagicBook
	private pageLight = createPageLight()
	private stars: THREE.Vector3[] = []
	/** Cuánto se formó la foto dentro del espejo. */
	private face = { value: 0 }
	/** Onda en el vidrio: punto tocado y fuerza. */
	private ripple = { value: new THREE.Vector3(0.5, 0.5, 0) }
	private glass = new THREE.Plane(new THREE.Vector3(0, 0, 1), -MIRROR_Z)

	constructor(
		private forge: MaterialForge,
		environment: THREE.Texture,
		private quality: Quality,
		private skillCount: number,
		private studiesTitle: string,
	) {
		this.scene.background = new THREE.Color(0x020306)
		this.scene.fog = new THREE.FogExp2(0x070a12, 0.05)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.55
	}

	/** Arma la sala por partes, para no frenar la animación. */
	async build() {
		const { quality } = this
		this.buildRoom()
		await breathe()
		this.buildMirror()
		await breathe()
		enableShadows(this.scene)
		this.buildConstellation(this.skillCount)
		this.buildCandles()
		this.studies = new MagicBook(this.studiesTitle, 4)
		this.studies.object.position.copy(this.hotspots[STUDIES_STOP]!)
		this.studies.object.rotation.y = -0.5
		this.buildPedestal()
		this.scene.add(this.studies.object)
		const key = createKeyLight({
			from: [-3.4, 6.2, 3.6],
			to: [0.3, 1.4, MIRROR_Z],
			color: 0xffc891,
			intensity: 62,
			angle: 0.8,
			shadowSize: quality.shadowSize,
			isFire: true,
		})
		const moon = createKeyLight({
			from: [4.6, 6.4, -2.6],
			to: [0.6, 0, 1.2],
			color: 0x9dbcff,
			intensity: 80,
			angle: 0.7,
			shadowSize: quality.shadowSize,
		})
		this.scene.add(
			this.pageLight,
			key,
			key.target,
			moon,
			moon.target,
			new THREE.HemisphereLight(0x3b4c74, 0x2a1609, 0.45),
			createFireLight(-2.6, 1.9, -0.9, 14, 9),
			createFireLight(2.6, 1.9, -0.9, 14, 9),
		)
		this.dimmer = new LightDimmer(this.scene)
	}

	exploreShot(progress: number) {
		return {
			// Se camina hacia el espejo.
			position: new THREE.Vector3(0, 1.9, 5 - progress * 1.1),
			target: new THREE.Vector3(0, 2, MIRROR_Z),
		}
	}

	stopShot(index: number) {
		if (index === STUDIES_STOP) return this.studies.closeShot(2.6)
		// Las habilidades se ven como estrellas dentro del espejo.
		const distance = index === SKILLS_STOP ? 3.9 : 4.6
		return {
			position: new THREE.Vector3(0.3, 2, MIRROR_Z + distance),
			target: new THREE.Vector3(0, 2.4, MIRROR_Z),
		}
	}

	open(index: number | null) {
		this.openStop = index
		this.studies.isOpen = index === STUDIES_STOP
		if (index === MIRROR_STOP) this.ripple.value.set(0.5, 0.55, 1)
	}

	hover(index: number | null) {
		this.hoveredStop = index
		this.studies.isHovered = index === STUDIES_STOP
	}

	/** La plata del espejo se mueve como agua donde pasa la varita. */
	wave(ray: THREE.Ray) {
		this.studies.lookToward(ray)
		const hit = ray.intersectPlane(this.glass, new THREE.Vector3())
		if (!hit) return
		const x = hit.x / MIRROR_WIDTH + 0.5
		const y = (hit.y - MIRROR_BASE) / MIRROR_HEIGHT
		if (x < 0 || x > 1 || y < 0 || y > 1) return
		this.ripple.value.set(x, y, 1)
	}

	/** Estrella que está bajo la varita: una habilidad. */
	detailAt(ray: THREE.Ray) {
		if (this.openStop !== SKILLS_STOP) return null
		const distances = this.stars.map((star) => ray.distanceToPoint(star))
		const nearest = Math.min(...distances)
		if (nearest > STAR_REACH) return null
		const index = distances.indexOf(nearest)
		return { index, point: this.stars[index]! }
	}

	update(dt: number) {
		this.dimmer.update()
		this.studies.update(dt)
		this.studies.shine(this.pageLight)
		const isCharged =
			this.openStop === SKILLS_STOP || this.hoveredStop === SKILLS_STOP
		this.armillary.update(dt * (isCharged ? 9 : 1.5))

		const { damp } = THREE.MathUtils
		const target = this.openStop === SKILLS_STOP ? 1 : 0.18
		this.reveal.value = damp(this.reveal.value, target, 1.1, dt)
		this.face.value = damp(this.face.value, this.wantedFace(), 1.3, dt)
		this.ripple.value.z = damp(this.ripple.value.z, 0, 0.9, dt)
	}

	/** De lejos se adivina, al acercarse se ve bien. */
	private wantedFace() {
		if (this.openStop === SKILLS_STOP) return 0
		if (this.openStop === MIRROR_STOP) return 1
		return this.hoveredStop === MIRROR_STOP ? 0.95 : 0.62
	}

	/** Columna baja donde gira la esfera de las habilidades. */
	private buildPedestal() {
		const { x, y, z } = this.hotspots[SKILLS_STOP]!
		const pedestal = new THREE.Mesh(
			createPedestal(y - 0.8),
			this.forge.create('carved', 1, 1),
		)
		pedestal.position.set(x, 0, z)
		this.armillary.object.position.set(x, y, z)
		makeLevitable(this.armillary.object, 0.7)
		makeLevitable(this.studies.object, 0.4)
		this.scene.add(pedestal, this.armillary.object)
	}

	private buildRoom() {
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(16, 18),
			this.forge.create('flag', 5, 5),
		)
		floor.rotation.x = -Math.PI / 2
		const wall = new THREE.Mesh(
			new THREE.PlaneGeometry(16, 9),
			this.forge.create('stone', 4, 2.6),
		)
		wall.position.set(0, 4.5, -3.5)
		const decor = new THREE.Group()
		decor.add(floor, wall)
		for (const side of [-1, 1]) {
			const flank = new THREE.Mesh(
				new THREE.PlaneGeometry(16, 9),
				wall.material,
			)
			flank.position.set(side * 7, 4.5, 4.5)
			flank.rotation.y = -side * (Math.PI / 2)
			decor.add(flank)
		}

		const carved = this.forge.create('carved', 1, 5)
		const column = createClusteredColumn()
		for (const x of [-5.6, -3.1, 3.1, 5.6]) {
			const pillar = new THREE.Mesh(column, carved)
			pillar.position.set(x, 0, -3.2)
			decor.add(pillar)
		}
		for (const x of [-4.35, 4.35]) {
			const pane = createWindow(1.3, 4, [x > 0 ? -1 : 1, 3])
			pane.position.set(x, 1.6, -3.47)
			const frame = new THREE.Mesh(
				createArchFrame(1.3, 4, 0.18, 0.18),
				carved,
			)
			frame.position.copy(pane.position)
			const shaft = createLightShaft(1.1, 5.5, 0x7fa8e0, 0.12)
			shaft.position.set(x, 4.8, -3.2)
			shaft.rotation.set(-0.7, 0, x > 0 ? -0.2 : 0.2)
			const tracery = new THREE.Mesh(createTracery(1.3, 4), carved)
			tracery.position.copy(pane.position).setZ(-3.4)
			decor.add(frame, tracery)
			this.scene.add(pane, shaft)
		}
		// Bóveda de crucería: un arco de frente y dos que vienen hacia acá.
		for (const [toX, toZ] of [
			[3.1, -3.2],
			[5.6, 4],
			[1.2, 4],
		] as const) {
			for (const side of [-1, 1]) {
				const rib = createRib(side * -3.1, side * toX, toZ)
				decor.add(new THREE.Mesh(rib, carved))
			}
		}
		// Dos escalones levantan el espejo del piso.
		for (const [level, size] of [
			[0, 1],
			[1, 0.86],
		] as const) {
			const step = new THREE.Mesh(
				new THREE.BoxGeometry(5 * size, 0.09, 2.1 * size),
				this.forge.create('flag', 2, 1),
			)
			step.position.set(0, 0.045 + level * 0.09, MIRROR_Z)
			decor.add(step)
		}
		this.scene.add(
			mergeStatic(decor),
			createMotes({
				count: 500,
				area: [9, 5, 8],
				center: [0, 2.6, 0],
				color: 0xbfd6ff,
			}),
		)
	}

	private buildMirror() {
		const mirror = new THREE.Group()
		const outline = traceLancet(
			new THREE.Shape(),
			MIRROR_WIDTH,
			MIRROR_HEIGHT,
		)
		const surface = new THREE.ShapeGeometry(outline, 32)
		mapUvToSize(surface, MIRROR_WIDTH, MIRROR_HEIGHT)
		const glass = new THREE.Mesh(
			surface,
			new THREE.ShaderMaterial({
				vertexShader: plainVert,
				fragmentShader: noise + mirrorFrag,
				uniforms: {
					time: magic.time,
					light: magic.light,
					reveal: this.reveal,
					ripple: this.ripple,
					face: this.face,
					portrait: { value: loadPortrait() },
				},
			}),
		)
		glass.position.z = 0.04
		mirror.add(glass, createMirrorFrame(MIRROR_WIDTH, MIRROR_HEIGHT))
		mirror.position.set(0, MIRROR_BASE, MIRROR_Z)
		this.scene.add(mirror)
	}

	/** Una estrella por habilidad, unidas como en un mapa del cielo. */
	private buildConstellation(count: number) {
		const random = createRandom(42)
		const stars: THREE.Vector3[] = []
		for (let i = 0; i < count; i++) {
			const angle = i * 2.4
			const distance = Math.sqrt((i + 0.6) / count)
			stars.push(
				new THREE.Vector3(
					Math.cos(angle) * distance * 0.76,
					MIRROR_BASE + 1.72 + Math.sin(angle) * distance * 1.35,
					MIRROR_Z + 0.09 + random() * 0.05,
				),
			)
		}
		this.stars = stars
		const seeds = new Float32Array(stars.map(() => random()))
		const geometry = new THREE.BufferGeometry().setFromPoints(stars)
		geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1))
		const points = new THREE.Points(
			geometry,
			new THREE.ShaderMaterial({
				vertexShader: starsVert,
				fragmentShader: starsFrag,
				uniforms: { time: magic.time, pointScale, reveal: this.reveal },
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
			}),
		)

		const lines = new THREE.LineSegments(
			new THREE.BufferGeometry().setFromPoints(linkNearest(stars)),
			new THREE.LineBasicMaterial({
				color: 0x7fb0e8,
				transparent: true,
				blending: THREE.AdditiveBlending,
				depthWrite: false,
			}),
		)
		lines.onBeforeRender = () => {
			const visible = Math.max(0, this.reveal.value - 0.35)
			lines.material.opacity = visible * 0.6
		}
		this.scene.add(points, lines)
	}

	private buildCandles() {
		const random = createRandom(9)
		const spots: CandleSpot[] = []
		for (const side of [-1, 1]) {
			for (let i = 0; i < 13; i++) {
				spots.push({
					position: new THREE.Vector3(
						side * (1.95 + random() * 0.95),
						0,
						MIRROR_Z + 0.35 + random() * 1.3,
					),
					height: 0.15 + random() * 0.5,
					seed: random(),
				})
			}
		}
		this.scene.add(new Candles(spots).group)
	}
}

/** Pedestal torneado para la esfera de las habilidades. */
function createPedestal(height: number) {
	return turnSmooth(
		[
			[0, 0],
			[0.34, 0],
			[0.34, 0.09],
			[0.25, 0.15],
			[0.27, 0.2],
			[0.15, 0.3],
			[0.13, height * 0.6],
			[0.17, height - 0.18],
			[0.27, height - 0.1],
			[0.28, height - 0.03],
			[0.26, height],
			[0, height],
		],
		28,
	)
}

/** Haz de cinco columnitas, con basa y capitel compartidos. */
function createClusteredColumn() {
	const parts: THREE.BufferGeometry[] = []
	for (let i = 0; i < 5; i++) {
		const angle = (i / 4) * Math.PI
		const shaft = new THREE.CylinderGeometry(0.085, 0.085, 5.2, 12)
		shaft.translate(Math.cos(angle) * 0.19, 2.7, Math.sin(angle) * 0.19)
		parts.push(shaft)
	}
	const base = turnSmooth(
		[
			[0.42, 0],
			[0.42, 0.24],
			[0.33, 0.34],
			[0.36, 0.42],
			[0.24, 0.52],
		],
		24,
	)
	const capital = turnSmooth(
		[
			[0.24, 5.1],
			[0.31, 5.18],
			[0.27, 5.26],
			[0.34, 5.5],
			[0.42, 5.6],
			[0.42, 5.72],
			[0, 5.72],
		],
		24,
	)
	const core = new THREE.CylinderGeometry(0.17, 0.17, 5.2, 12)
	parts.push(base, capital, core.translate(0, 2.7, 0))
	return mergeGeometries(parts)
}

/** Nervadura que sube desde una columna y cae en otro apoyo. */
function createRib(fromX: number, toX: number, toZ: number) {
	const points = Array.from({ length: 13 }, (_, i) => {
		const along = i / 12
		const closeness = 1 - Math.abs(along * 2 - 1)
		return new THREE.Vector3(
			THREE.MathUtils.lerp(fromX, toX, along),
			5.6 + Math.pow(closeness, 0.6) * 2.4,
			THREE.MathUtils.lerp(-3.2, toZ, along),
		)
	})
	return createTube(points, 0.13, 40)
}

function loadPortrait() {
	const portrait = new THREE.TextureLoader().load(PHOTO_URL)
	portrait.colorSpace = THREE.SRGBColorSpace
	return portrait
}

function mapUvToSize(
	geometry: THREE.BufferGeometry,
	width: number,
	height: number,
) {
	const uv = geometry.attributes.uv!
	for (let i = 0; i < uv.count; i++) {
		uv.setXY(i, uv.getX(i) / width + 0.5, uv.getY(i) / height)
	}
}

/** Pares de puntos: cada estrella con su vecina anterior más cercana. */
function linkNearest(stars: THREE.Vector3[]) {
	const pairs: THREE.Vector3[] = []
	stars.forEach((star, i) => {
		const earlier = stars.slice(0, i)
		if (!earlier.length) return
		const nearest = earlier.reduce((best, other) =>
			other.distanceTo(star) < best.distanceTo(star) ? other : best,
		)
		pairs.push(star, nearest)
	})
	return pairs
}
