import * as THREE from 'three'
import { MIRROR_GRADE } from '../../core/grade'
import { createFireLight, LightDimmer } from '../../core/lights'
import { makeLevitable } from '../../core/levitation'
import { magic } from '../../core/magic'
import type { MaterialForge } from '../../core/materials'
import { createRandom } from '../../core/random'
import { pointScale } from '../../core/screen'
import { createLightShaft, createMotes } from '../../objects/atmosphere'
import { Candles, type CandleSpot } from '../../objects/candles'
import {
	createArchFrame,
	createTube,
	createWindow,
	traceLancet,
} from '../../objects/gothic'
import noise from '../../shaders/lib/noise.glsl?raw'
import mirrorFrag from '../../shaders/memories/mirror.frag.glsl?raw'
import plainVert from '../../shaders/memories/plain.vert.glsl?raw'
import starsFrag from '../../shaders/memories/stars.frag.glsl?raw'
import starsVert from '../../shaders/memories/stars.vert.glsl?raw'
import { Armillary } from '../office/furniture'
import { PHOTO_URL } from '../../../content/photo'
import type { MemoryWorld } from '../stage'
import { MagicBook } from './magic-book'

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

	private dimmer: LightDimmer
	/** 0 = solo niebla, 1 = la constelación de habilidades completa. */
	private reveal = { value: 0 }
	private openStop: number | null = null
	private hoveredStop: number | null = null
	private armillary = new Armillary()
	private studies: MagicBook
	private stars: THREE.Vector3[] = []
	/** Cuánto se formó la foto dentro del espejo. */
	private face = { value: 0 }
	/** Onda en el vidrio: punto tocado y fuerza. */
	private ripple = { value: new THREE.Vector3(0.5, 0.5, 0) }
	private glass = new THREE.Plane(new THREE.Vector3(0, 0, 1), -MIRROR_Z)

	constructor(
		private forge: MaterialForge,
		environment: THREE.Texture,
		skillCount: number,
		studiesTitle: string,
	) {
		this.scene.background = new THREE.Color(0x020306)
		this.scene.fog = new THREE.FogExp2(0x070a12, 0.05)
		this.scene.environment = environment
		this.scene.environmentIntensity = 0.55

		this.buildRoom()
		this.buildMirror()
		this.buildConstellation(skillCount)
		this.buildCandles()
		this.studies = new MagicBook(studiesTitle, 4)
		this.studies.object.position.copy(this.hotspots[STUDIES_STOP]!)
		this.studies.object.rotation.y = -0.5
		this.buildPedestal()
		this.scene.add(this.studies.object)
		this.scene.add(
			new THREE.HemisphereLight(0x3b4c74, 0x2a1609, 0.8),
			createFireLight(-2.6, 1.9, -0.9, 14, 9),
			createFireLight(2.6, 1.9, -0.9, 14, 9),
			createFireLight(0, 3.2, 3, 10, 10),
		)
		this.dimmer = new LightDimmer(this.scene)
	}

	exploreShot(progress: number) {
		return {
			position: new THREE.Vector3((progress - 1) * 0.6, 1.9, 5),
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
			new THREE.CylinderGeometry(0.24, 0.32, y - 0.8, 10),
			this.forge.create('carved', 1, 1),
		)
		pedestal.position.set(x, (y - 0.8) / 2, z)
		this.armillary.object.position.set(x, y, z)
		makeLevitable(this.armillary.object, 0.7)
		makeLevitable(this.studies.object, 0.4)
		this.scene.add(pedestal, this.armillary.object)
	}

	private buildRoom() {
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(16, 16),
			this.forge.create('flag', 5, 5),
		)
		floor.rotation.x = -Math.PI / 2
		const wall = new THREE.Mesh(
			new THREE.PlaneGeometry(16, 9),
			this.forge.create('stone', 4, 4),
		)
		wall.position.set(0, 4.5, -3.5)
		this.scene.add(floor, wall)

		const carved = this.forge.create('carved', 1, 5)
		const column = new THREE.CylinderGeometry(0.24, 0.3, 7, 14)
		for (const x of [-5.6, -3.1, 3.1, 5.6]) {
			const pillar = new THREE.Mesh(column, carved)
			pillar.position.set(x, 3.5, -3.2)
			this.scene.add(pillar)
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
			this.scene.add(pane, frame, shaft)
		}
		const arch = Array.from({ length: 13 }, (_, i) => {
			const x = (i / 6 - 1) * 3.1
			const rise = Math.pow(1 - Math.abs(x) / 3.1, 0.6) * 2.3
			return new THREE.Vector3(x, 5.4 + rise, -3.2)
		})
		this.scene.add(new THREE.Mesh(createTube(arch, 0.16, 40), carved))
		this.scene.add(
			createMotes({
				count: 500,
				area: [9, 5, 8],
				center: [0, 2.6, 0],
				color: 0xbfd6ff,
			}),
		)
	}

	private buildMirror() {
		const gold = new THREE.MeshStandardMaterial({
			color: 0xb98a3e,
			metalness: 1,
			roughness: 0.32,
		})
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
		mirror.add(glass)
		for (const [thickness, depth] of [
			[0.1, 0.2],
			[0.24, 0.1],
		] as const) {
			const frame = createArchFrame(
				MIRROR_WIDTH,
				MIRROR_HEIGHT,
				thickness,
				depth,
			)
			mirror.add(new THREE.Mesh(frame, gold))
		}
		mirror.add(createOrnaments(gold))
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
						side * (1.55 + random() * 1.2),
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

function loadPortrait() {
	const portrait = new THREE.TextureLoader().load(PHOTO_URL)
	portrait.colorSpace = THREE.SRGBColorSpace
	return portrait
}

/** Hojas y volutas doradas alrededor del marco. */
function createOrnaments(gold: THREE.Material) {
	const ornaments = new THREE.Group()
	const outline = traceLancet(
		new THREE.Path(),
		MIRROR_WIDTH + 0.42,
		MIRROR_HEIGHT + 0.3,
	)
	const leaf = new THREE.SphereGeometry(1, 12, 8)
	const points = outline.getSpacedPoints(58)
	points.forEach((point, i) => {
		if (point.y < 0.05) return
		const next = points[(i + 1) % points.length]!
		const angle = Math.atan2(next.y - point.y, next.x - point.x)
		const mesh = new THREE.Mesh(leaf, gold)
		mesh.position.set(point.x, point.y, 0.13)
		mesh.rotation.z = angle + (i % 2 ? 0.7 : -0.7)
		mesh.scale.set(0.095, 0.036, 0.035)
		ornaments.add(mesh)
	})
	for (const side of [-1, 1]) {
		const foot = new THREE.Mesh(leaf, gold)
		foot.scale.set(0.2, 0.3, 0.26)
		foot.position.set(side * (MIRROR_WIDTH / 2 + 0.12), -0.3, 0.1)
		ornaments.add(foot)
	}
	const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), gold)
	crown.position.set(0, MIRROR_HEIGHT + 0.55, 0.12)
	crown.scale.set(0.7, 1.5, 0.5)
	ornaments.add(crown)
	return ornaments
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
