import * as THREE from 'three'
import { magic } from '../core/magic'
import noise from '../shaders/lib/noise.glsl?raw'
import contentFrag from '../shaders/potions/content.frag.glsl?raw'
import glassFrag from '../shaders/potions/glass.frag.glsl?raw'
import potionVert from '../shaders/potions/potion.vert.glsl?raw'
import { VialBurst } from './vial-burst'
import {
	createContentGeometry,
	createGlassGeometry,
	createStopper,
	createTrim,
	mouthOf,
	VIAL_DESIGNS,
	type VialShape,
} from './vial-shapes'

/** Tamaño del frasco en la sala, en relación a sus planos. */
const SCALE = 1.35
/** Media altura de la panza: de ahí sale el nivel del líquido. */
const BELLY = 0.19

const METALS = {
	gold: new THREE.MeshStandardMaterial({
		color: 0xc8a050,
		metalness: 1,
		roughness: 0.28,
	}),
	silver: new THREE.MeshStandardMaterial({
		color: 0xc9d0d6,
		metalness: 1,
		roughness: 0.24,
	}),
}

/** Pócima con un recuerdo adentro. */
export class Vial {
	readonly object = new THREE.Group()
	readonly stopper: THREE.Group
	/** Vapor de la apertura. Va suelto en la escena, no pegado al frasco. */
	readonly burst: VialBurst
	/** 1 = lleno, 0 = vacío. */
	fill = 1
	isHovered = false

	private content: THREE.ShaderMaterial
	private glass: THREE.ShaderMaterial
	private glow = 1
	private mouthHeight: number
	/** Vaivén del líquido: inclinación, velocidad y última posición. */
	private slosh = new THREE.Vector2()
	private sloshSpeed = new THREE.Vector2()
	private lastPosition: THREE.Vector3 | null = null

	constructor(shape: VialShape, color: number, seed: number) {
		const tint = new THREE.Color(color)
		const design = VIAL_DESIGNS[shape]
		this.mouthHeight = mouthOf(shape)
		this.glass = new THREE.ShaderMaterial({
			vertexShader: potionVert,
			fragmentShader: glassFrag,
			transparent: true,
			depthWrite: false,
			uniforms: {
				color: { value: tint },
				glow: { value: 1 },
				surroundings: { value: new THREE.CubeTexture() },
			},
		})
		this.content = new THREE.ShaderMaterial({
			vertexShader: potionVert,
			fragmentShader: noise + contentFrag,
			side: THREE.DoubleSide,
			uniforms: {
				time: magic.time,
				seed: { value: seed },
				color: { value: tint },
				glow: { value: 1 },
				level: { value: 1 },
				center: { value: new THREE.Vector3() },
				slosh: { value: this.slosh },
				bubbles: { value: design.bubbles },
			},
		})
		this.burst = new VialBurst(tint, design.temper)

		this.stopper = createStopper(shape, METALS)
		this.stopper.position.y = this.mouthHeight
		const glass = new THREE.Mesh(createGlassGeometry(shape), this.glass)
		glass.renderOrder = 2
		this.object.add(
			new THREE.Mesh(createContentGeometry(shape), this.content),
			glass,
			createTrim(shape, METALS),
			this.stopper,
		)
		this.object.scale.setScalar(SCALE)
	}

	/** Boca del frasco en el mundo: de ahí sale la hebra. */
	get mouth() {
		const mouth = new THREE.Vector3(0, this.mouthHeight, 0)
		return this.object.localToWorld(mouth)
	}

	setSurroundings(cube: THREE.CubeTexture) {
		this.glass.uniforms.surroundings!.value = cube
	}

	/** Salta el tapón y escapa lo que estaba guardado. */
	open() {
		this.burst.start(this.mouth)
		this.sloshSpeed.set(3, -2)
	}

	/** Vuelve a quedar cerrado y lleno. */
	reset() {
		this.fill = 1
		this.object.rotation.set(0, 0, 0)
		this.stopper.position.set(0, this.mouthHeight, 0)
		this.stopper.rotation.set(0, 0, 0)
		this.stopper.visible = true
	}

	update(dt: number) {
		this.burst.update(dt)
		this.sway(dt)
		const target = this.isHovered ? 1.9 : 1
		this.glow = THREE.MathUtils.damp(this.glow, target, 6, dt)
		const glow = this.glow + this.burst.strength * 1.5
		this.glass.uniforms.glow!.value = glow
		const { uniforms } = this.content
		uniforms.glow!.value = glow
		uniforms.level!.value = (this.fill * 1.7 - 1) * BELLY * SCALE
		this.object.getWorldPosition(uniforms.center!.value)
	}

	/** El líquido se atrasa cuando el frasco se mueve y después se calma. */
	private sway(dt: number) {
		const position = this.object.getWorldPosition(new THREE.Vector3())
		const last = this.lastPosition ?? position
		this.sloshSpeed.x += (last.x - position.x) * 9
		this.sloshSpeed.y += (last.z - position.z) * 9
		this.lastPosition = position
		if (this.isHovered) this.sloshSpeed.x += Math.sin(position.y * 90) * dt

		this.sloshSpeed.addScaledVector(this.slosh, -90 * dt)
		this.sloshSpeed.multiplyScalar(Math.exp(-2.2 * dt))
		this.slosh.addScaledVector(this.sloshSpeed, dt)
		this.slosh.clampLength(0, 0.45)
	}
}
