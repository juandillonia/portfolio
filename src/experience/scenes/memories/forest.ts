import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { LightDimmer } from '../../core/lights'
import { magic } from '../../core/magic'
import type { MaterialForge } from '../../core/materials'
import type { Quality } from '../../core/quality'
import { createRandom } from '../../core/random'
import { Patronus } from '../../creatures/patronus'
import { createLightShaft, createMotes } from '../../objects/atmosphere'
import { createTube } from '../../objects/gothic'
import noise from '../../shaders/lib/noise.glsl?raw'
import skyVert from '../../shaders/memories/enchanted-sky.vert.glsl?raw'
import nightFrag from '../../shaders/memories/night-sky.frag.glsl?raw'
import waterFrag from '../../shaders/memories/water.frag.glsl?raw'
import type { Hobby } from '../../../content/types'
import type { MemoryWorld } from '../stage'

const SHORE_Z = -9
const TREE_COUNT = 90
/** Elipse por la que corre cada patronus, frente a la cámara. */
const RUN_WIDTH = 2.1
const RUN_DEPTH = 1.5
const RUN_SPEED = 0.62

/** Recuerdo de los hobbies: el bosque, el lago y un patronus por hobby. */
export class Forest implements MemoryWorld {
	readonly scene = new THREE.Scene()
	readonly stops: number

	private patronuses: Patronus[] = []
	private patronusLight = new THREE.PointLight(0x8fc4ff, 0, 12, 1.4)
	private activeStop = 0
	private dimmer: LightDimmer

	constructor(
		private forge: MaterialForge,
		private quality: Quality,
		private hobbies: Hobby[],
	) {
		this.stops = hobbies.length
		this.scene.background = new THREE.Color(0x02050a)
		this.scene.fog = new THREE.FogExp2(0x0a1524, 0.05)
		this.buildSky()
		this.buildGround()
		this.buildTrees()
		this.patronusLight.userData.manual = true
		this.scene.add(
			this.patronusLight,
			new THREE.HemisphereLight(0x4a6a9c, 0x0a0f0a, 1.3),
			createMoonlight(),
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

	placeCamera(camera: THREE.PerspectiveCamera, progress: number) {
		const sway = progress / Math.max(1, this.stops - 1) - 0.5
		camera.position.set(sway * 3.4, 1.65, 5.6 - Math.abs(sway) * 0.6)
		camera.lookAt(sway * -0.6, 1.35, -3)
	}

	setActiveStop(index: number) {
		this.activeStop = index
	}

	update(dt: number) {
		this.dimmer.update()
		const time = magic.time.value
		this.patronuses.forEach((patronus, index) => {
			const isActive = index === this.activeStop
			const wasHidden = patronus.presence < 0.01
			const speed = isActive ? 1.1 : 2.2
			patronus.presence = THREE.MathUtils.damp(
				patronus.presence,
				isActive ? 1 : 0,
				speed,
				dt,
			)
			const angle = -time * RUN_SPEED + index * 2.1
			patronus.moveTo(
				new THREE.Vector3(
					0.35 + Math.cos(angle) * RUN_WIDTH,
					0.05,
					-0.4 + Math.sin(angle) * RUN_DEPTH,
				),
				// Mira hacia donde avanza por la elipse.
				Math.atan2(
					Math.sin(angle) * RUN_WIDTH,
					-Math.cos(angle) * RUN_DEPTH,
				),
			)
			if (wasHidden && isActive) patronus.resetTrail()
			// Una luz alcanza para todos: solo uno está a la vista.
			patronus.light = isActive ? this.patronusLight : null
			patronus.update(dt)
		})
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
		const lake = new THREE.Mesh(
			new THREE.PlaneGeometry(260, 160),
			new THREE.ShaderMaterial({
				vertexShader: skyVert,
				fragmentShader: noise + waterFrag,
				uniforms: { time: magic.time, light: magic.light },
			}),
		)
		lake.rotation.x = -Math.PI / 2
		lake.position.set(0, -0.12, SHORE_Z - 76)

		// Montañas al otro lado del lago, apenas recortadas en la niebla.
		const ridge = new THREE.Shape()
		const random = createRandom(4)
		ridge.moveTo(-110, -2)
		for (let x = -110; x <= 110; x += 5) {
			const valley = 1 - Math.exp(-((x - 12) ** 2) / 500)
			ridge.lineTo(x, 3 + valley * (7 + random() * 7))
		}
		ridge.lineTo(110, -2)
		const mountains = new THREE.Mesh(
			new THREE.ShapeGeometry(ridge),
			new THREE.MeshBasicMaterial({ color: 0x050a13, fog: false }),
		)
		mountains.position.z = -105
		this.scene.add(sky, lake, mountains)
	}

	private buildGround() {
		const geometry = new THREE.PlaneGeometry(60, 34, 120, 68)
		geometry.rotateX(-Math.PI / 2)
		const position = geometry.attributes.position!
		for (let i = 0; i < position.count; i++) {
			const x = position.getX(i)
			const z = position.getZ(i) + 7
			position.setY(i, groundHeight(x, z))
			position.setZ(i, z)
		}
		geometry.computeVertexNormals()
		const ground = new THREE.Mesh(
			geometry,
			this.forge.create('earth', 14, 8),
		)
		ground.receiveShadow = true
		this.scene.add(ground, createGrass(this.quality))
	}

	private buildTrees() {
		const bark = this.forge.create('bark', 2, 5)
		const random = createRandom(63)
		const variants = [1, 2, 3].map(createTreeGeometry)
		const perVariant = TREE_COUNT / variants.length
		const slot = new THREE.Object3D()

		variants.forEach((geometry, variant) => {
			const trees = new THREE.InstancedMesh(geometry, bark, perVariant)
			for (let i = 0; i < perVariant; i++) {
				const [x, z] = pickTreeSpot(random, i + variant)
				slot.position.set(x, groundHeight(x, z) - 0.2, z)
				slot.rotation.set(
					(random() - 0.5) * 0.12,
					random() * Math.PI * 2,
					(random() - 0.5) * 0.12,
				)
				slot.scale.setScalar(0.75 + random() * 0.75)
				slot.updateMatrix()
				trees.setMatrixAt(i, slot.matrix)
			}
			trees.castShadow = true
			trees.frustumCulled = false
			this.scene.add(trees)
		})

		for (const x of [-7, -3.4, 4.2, 7.6]) {
			const shaft = createLightShaft(1.6, 12, 0x8db4e8, 0.09)
			shaft.position.set(x, 9.5, -5 - Math.abs(x) * 0.2)
			shaft.rotation.z = 0.12
			this.scene.add(shaft)
		}
	}
}

/** Lomadas suaves que bajan hasta la orilla del lago. */
function groundHeight(x: number, z: number) {
	const hills =
		0.22 * Math.sin(x * 0.45 + 1) * Math.cos(z * 0.4) +
		0.1 * Math.sin(x * 1.3 + z)
	const clearing = Math.exp(-(x * x + z * z) / 22)
	const beach = THREE.MathUtils.smoothstep(-z, -SHORE_Z - 3.5, -SHORE_Z + 1)
	const sides = THREE.MathUtils.smoothstep(Math.abs(x), 6, 22) * 1.3
	return (hills + sides) * (1 - clearing) * (1 - beach) - beach * 0.45
}

/** Los árboles encierran el claro sin tapar ni la cámara ni la luna. */
function pickTreeSpot(random: () => number, index: number) {
	const side = index % 2 ? 1 : -1
	const z = 12 - random() * 20
	const clearance = z > 2 ? 3.6 : 4.9
	const x = side * (clearance + Math.pow(random(), 1.4) * 17)
	return [x, z] as const
}

/** Tronco alto y retorcido con raíces y ramas desnudas. */
function createTreeGeometry(seed: number) {
	const random = createRandom(seed * 17)
	const parts: THREE.BufferGeometry[] = []
	const bend = () => (random() - 0.5) * 0.9
	const spine = [0, 3, 6, 9, 13].map(
		(y) => new THREE.Vector3(y ? bend() : 0, y, y ? bend() : 0),
	)
	parts.push(taper(createTube(spine, 0.34, 28), 13, 0.7))

	for (let i = 0; i < 5; i++) {
		const angle = (i / 5) * Math.PI * 2 + random()
		const x = Math.cos(angle)
		const z = Math.sin(angle)
		const root = [
			new THREE.Vector3(x * 0.1, 0.9, z * 0.1),
			new THREE.Vector3(x * 0.42, 0.3, z * 0.42),
			new THREE.Vector3(x * 1.1, -0.1, z * 1.1),
		]
		parts.push(createTube(root, 0.13, 8))
	}
	const curve = new THREE.CatmullRomCurve3(spine)
	for (let i = 0; i < 9; i++) {
		const from = curve.getPoint(0.35 + random() * 0.6)
		const angle = random() * Math.PI * 2
		const reach = 1.4 + random() * 2
		const x = Math.cos(angle) * reach
		const z = Math.sin(angle) * reach
		const branch = [
			from,
			from.clone().add(new THREE.Vector3(x * 0.5, 0.3, z * 0.5)),
			from.clone().add(new THREE.Vector3(x, 0.9 + random(), z)),
		]
		parts.push(createTube(branch, 0.05, 10))
	}
	return mergeGeometries(parts)
}

/** Afina un tubo vertical a medida que sube. */
function taper(geometry: THREE.BufferGeometry, height: number, amount: number) {
	const position = geometry.attributes.position!
	for (let i = 0; i < position.count; i++) {
		const up = position.getY(i) / height
		const scale = 1 - amount * up
		position.setX(i, position.getX(i) * scale)
		position.setZ(i, position.getZ(i) * scale)
	}
	geometry.computeVertexNormals()
	return geometry
}

function createGrass(quality: Quality) {
	const count = quality.name === 'high' ? 9000 : 3000
	const random = createRandom(8)
	const blade = new THREE.ConeGeometry(0.012, 0.34, 3, 1)
	blade.translate(0, 0.17, 0)
	const material = new THREE.MeshStandardMaterial({
		color: 0x1d2b1c,
		roughness: 0.9,
	})
	const grass = new THREE.InstancedMesh(blade, material, count)
	const slot = new THREE.Object3D()
	for (let i = 0; i < count; i++) {
		const x = (random() - 0.5) * 26
		const z = 7 - random() * 14
		slot.position.set(x, groundHeight(x, z) - 0.03, z)
		slot.rotation.set(random() - 0.5, random() * 6, random() - 0.5)
		slot.scale.setScalar(0.5 + random() * 1.1)
		slot.updateMatrix()
		grass.setMatrixAt(i, slot.matrix)
	}
	grass.frustumCulled = false
	return grass
}

function createMoonlight() {
	const moon = new THREE.DirectionalLight(0x9fc2ff, 2.2)
	moon.position.set(2.5, 7, -20)
	return moon
}
