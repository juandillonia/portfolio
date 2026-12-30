import * as THREE from 'three'
import { FOREST_GRADE } from '../../../core/grade'
import {
	createSkyLight,
	enableShadows,
	LightDimmer,
} from '../../../core/lights'
import { makeLevitable } from '../../../core/levitation'
import { magic } from '../../../core/magic'
import type { MaterialForge } from '../../../core/materials'
import type { Quality } from '../../../core/quality'
import { breathe } from '../../../core/breathe'
import { createCrowd } from '../../../core/crowd'
import { createRandom } from '../../../core/random'
import { Patronus } from '../../../creatures/patronus'
import { Roamer } from '../../../creatures/roamer'
import { createLightShaft, createMotes } from '../../../objects/atmosphere'
import { Lake } from '../../../objects/lake'
import { createTree } from '../../../objects/tree'
import noise from '../../../shaders/lib/noise.glsl?raw'
import skyVert from '../../../shaders/memories/enchanted-sky.vert.glsl?raw'
import nightFrag from '../../../shaders/memories/night-sky.frag.glsl?raw'
import type { Hobby } from '../../../../content/types'
import type { MemoryWorld } from '../../stage'
import { createCastle } from './castle'
import { createGrass, createGround, createRock, groundHeight } from './ground'

const TREE_COUNT = 54
const ROCK_COUNT = 24
/** El agua empieza un poco antes de la orilla, tapada por la tierra. */
const LAKE_START = -2.4
const LAKE_LENGTH = 170
const WATER_LEVEL = -0.12
/** Dónde está la luna, vista desde el claro. */
const MOON = new THREE.Vector3(0.12, 0.3, -1)
/** Separación entre los patronus cuando pasean sueltos. */
const HERD_SPACING = 2.3
/** Hasta dónde pueden ir detrás de la varita, desde el medio. */
const CLEARING_RADIUS = 4
/** Los patronus no se meten en el lago. */
const WATER_EDGE = -2.6
/** A esta distancia de su lugar, un patronus se acerca a la varita. */
const CURIOSITY = 2.4

/** Recuerdo de los hobbies: el bosque, el lago y un patronus por hobby. */
export class Forest implements MemoryWorld {
	readonly grade = FOREST_GRADE
	readonly scene = new THREE.Scene()
	readonly hotspots: THREE.Vector3[]
	/** Los carteles van a los pies, para no tapar a los patronus. */
	readonly labels: THREE.Vector3[]

	private patronuses: Patronus[] = []
	private roamers: Roamer[]
	private openStop: number | null = null
	private hoveredStop: number | null = null
	/** Punto del suelo al que apunta la varita. */
	private wandPoint = new THREE.Vector3(0, 0, 0)
	private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
	private patronusLight = new THREE.PointLight(0x8fc4ff, 0, 12, 1.4)
	private lake: Lake
	private dimmer!: LightDimmer

	constructor(
		private forge: MaterialForge,
		private quality: Quality,
		private hobbies: Hobby[],
	) {
		const middle = (hobbies.length - 1) / 2
		this.roamers = hobbies.map((_, index) => {
			const x = (index - middle) * HERD_SPACING
			return new Roamer(new THREE.Vector3(x, 0.05, -1.4), index)
		})
		this.hotspots = hobbies.map(() => new THREE.Vector3())
		this.labels = hobbies.map(() => new THREE.Vector3())
		this.scene.background = new THREE.Color(0x02050a)
		this.scene.fog = new THREE.FogExp2(0x0a1524, 0.05)
		this.lake = new Lake({
			width: 260,
			length: LAKE_LENGTH,
			level: WATER_LEVEL,
			moon: MOON,
			mirrorSize: quality.mirrorSize,
		})
	}

	/** Arma el bosque por partes, para no frenar la animación. */
	async build() {
		const { forge, quality } = this
		this.scene.add(createGround(forge))
		await breathe()
		this.scene.add(createGrass(quality))
		await breathe()
		await this.buildTrees()
		this.buildRocks()
		await breathe()
		enableShadows(this.scene)
		this.buildSky()
		this.patronusLight.userData.manual = true
		this.scene.add(
			this.patronusLight,
			new THREE.HemisphereLight(0x4a6a9c, 0x0a0f0a, 0.9),
			createSkyLight({
				from: [2.5, 9, -20],
				to: [0, 0, 0],
				color: 0x9fc2ff,
				intensity: 2.6,
				area: 15,
				shadowSize: quality.shadowSize,
			}),
			createMotes({
				count: 260,
				area: [26, 3, 22],
				center: [0, 1.4, -2],
				color: 0xc8f08a,
				size: 6,
				glow: 0.9,
			}),
		)
		this.dimmer = new LightDimmer(this.scene)
	}

	/** Los patronus se cargan aparte porque son modelos descargados. */
	async load() {
		const particles = this.quality.patronusParticles
		this.patronuses = await Promise.all(
			this.hobbies.map((hobby) =>
				Patronus.summon(hobby.patronus, particles),
			),
		)
		for (const patronus of this.patronuses) {
			this.scene.add(patronus.object)
		}
	}

	exploreShot(progress: number) {
		// Se camina por el claro, hacia la orilla del lago.
		const ahead = progress * 1.7
		return {
			position: new THREE.Vector3(0.3 * progress, 1.75, 6 - ahead),
			target: new THREE.Vector3(0, 1.35, -3 - ahead),
		}
	}

	/** Los patronus se mueven, así que la cámara mira al claro. */
	stopShot() {
		return {
			position: new THREE.Vector3(0, 1.6, 5.2),
			target: new THREE.Vector3(0, 1.2, -1.5),
		}
	}

	open(index: number | null) {
		this.openStop = index
	}

	hover(index: number | null) {
		this.hoveredStop = index
	}

	/** El patronus sigue a la varita, que abre anillos en el lago. */
	wave(ray: THREE.Ray) {
		this.lake.touch(ray)
		const hit = ray.intersectPlane(this.ground, new THREE.Vector3())
		if (!hit) return
		this.wandPoint.copy(hit).setY(0.05).clampLength(0, CLEARING_RADIUS)
		this.wandPoint.z = Math.max(this.wandPoint.z, WATER_EDGE)
	}

	update(dt: number) {
		this.dimmer.update()
		const lit = this.openStop ?? this.hoveredStop ?? 0
		this.patronuses.forEach((patronus, index) => {
			const roamer = this.roamers[index]!
			roamer.update(dt, this.chooseGoal(index))
			patronus.play(roamer.isRunning ? 'Run' : 'Idle')
			patronus.moveTo(roamer.position, roamer.heading)

			const isAway = this.openStop !== null && this.openStop !== index
			const wasHidden = patronus.presence < 0.01
			patronus.presence = THREE.MathUtils.damp(
				patronus.presence,
				isAway ? 0 : index === lit ? 1 : 0.7,
				1.6,
				dt,
			)
			if (wasHidden) patronus.resetTrail()
			// Una luz alcanza para todos: ilumina al elegido.
			patronus.light = index === lit ? this.patronusLight : null
			patronus.update(dt)
			this.hotspots[index]!.copy(roamer.position).setY(1.1)
			this.labels[index]!.copy(roamer.position).setY(-0.15)
		})
	}

	/** A dónde quiere ir un patronus, o `null` si pasea tranquilo. */
	private chooseGoal(index: number) {
		if (this.openStop === index) return this.wandPoint
		if (this.openStop !== null) return null
		const { home } = this.roamers[index]!
		const isCurious = home.distanceTo(this.wandPoint) < CURIOSITY
		return isCurious ? this.wandPoint : null
	}

	private buildSky() {
		const sky = new THREE.Mesh(
			new THREE.SphereGeometry(180, 32, 20),
			new THREE.ShaderMaterial({
				vertexShader: skyVert,
				fragmentShader: noise + nightFrag,
				side: THREE.BackSide,
				depthWrite: false,
				uniforms: { time: magic.time, light: magic.light },
			}),
		)
		const castle = createCastle()
		castle.position.set(-27, -0.6, -92)
		castle.rotation.y = 0.2
		this.lake.object.position.z = LAKE_START - LAKE_LENGTH / 2
		this.scene.add(sky, castle, this.lake.object)
	}

	private async buildTrees() {
		const bark = this.forge.create('bark', 2, 1)
		const random = createRandom(63)
		const variants = [1, 2, 3]
		const perVariant = TREE_COUNT / variants.length
		const slot = new THREE.Object3D()

		for (const [variant, seed] of variants.entries()) {
			await breathe()
			const matrices: THREE.Matrix4[] = []
			for (let i = 0; i < perVariant; i++) {
				const [x, z] = pickTreeSpot(random, i + variant)
				slot.position.set(x, groundHeight(x, z) - 0.1, z)
				slot.rotation.set(
					(random() - 0.5) * 0.12,
					random() * Math.PI * 2,
					(random() - 0.5) * 0.12,
				)
				slot.scale.setScalar(0.7 + random() * 0.7)
				slot.updateMatrix()
				matrices.push(slot.matrix.clone())
			}
			const near = createTree(seed)
			await breathe()
			this.scene.add(
				createCrowd({
					near,
					far: createTree(seed, true),
					farFrom: 13,
					material: bark,
					matrices,
					cell: 5,
				}),
			)
		}

		for (const x of [-7, -3.4, 4.2, 7.6]) {
			const shaft = createLightShaft(1.6, 12, 0x8db4e8, 0.09)
			shaft.position.set(x, 9.5, -5 - Math.abs(x) * 0.2)
			shaft.rotation.z = 0.12
			this.scene.add(shaft)
		}
	}

	/** Rocas sueltas por el claro: flotan con Wingardium Leviosa. */
	private buildRocks() {
		const material = this.forge.create('rock', 1, 1)
		const random = createRandom(29)
		const shapes = [1, 2, 3].map(createRock)
		for (let i = 0; i < ROCK_COUNT; i++) {
			const side = i % 2 ? 1 : -1
			const x = side * (1.8 + random() * 5)
			const z = 2.5 - random() * 9
			const rock = new THREE.Mesh(shapes[i % shapes.length], material)
			const size = 0.1 + random() * random() * 0.5
			rock.position.set(x, groundHeight(x, z) + size * 0.2, z)
			rock.rotation.set(random() * 0.6, random() * 6, 0)
			rock.scale.set(1, 0.62, 0.85).multiplyScalar(size)
			this.scene.add(makeLevitable(rock, 0.8 + random() * 1.4))
		}
	}
}

/** Los árboles encierran el claro sin tapar ni la cámara ni la luna. */
function pickTreeSpot(random: () => number, index: number) {
	const side = index % 2 ? 1 : -1
	const z = 8 - random() * 13.5
	const clearance = z > 2 ? 3.6 : 4.4
	const x = side * (clearance + Math.pow(random(), 1.6) * 15)
	return [x, z] as const
}
