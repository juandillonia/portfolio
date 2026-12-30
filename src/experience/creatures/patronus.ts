import * as THREE from 'three'
import { magic } from '../core/magic'
import { createRandom } from '../core/random'
import { pointScale } from '../core/screen'
import ghostFrag from '../shaders/creatures/ghost.frag.glsl?raw'
import ghostVert from '../shaders/creatures/ghost.vert.glsl?raw'
import wispsFrag from '../shaders/creatures/wisps.frag.glsl?raw'
import wispsVert from '../shaders/creatures/wisps.vert.glsl?raw'
import noise from '../shaders/lib/noise.glsl?raw'
import { loadModel, type Model, type ModelName } from './models'

const SILVER_BLUE = 0x5fa8ff
/** Cuántas posiciones pasadas se recuerdan para la estela. */
const TRAIL_LENGTH = 24
const TRAIL_INTERVAL = 0.035
/** Alto del ciervo: los animales más chicos llevan menos partículas. */
const STAG_HEIGHT = 2.16

/** Un patronus: animal de luz con cuerpo de humo y estela de partículas. */
export class Patronus {
	/** Se agrega a la escena; el animal se mueve con `moveTo`. */
	readonly object = new THREE.Group()
	/** 0 = deshecho en humo, 1 = formado por completo. */
	presence = 0
	/**
	 * Luz que proyecta sobre el lugar. La pone la escena, porque sumar una
	 * luz nueva en pleno hechizo obligaría a recompilar los materiales.
	 */
	light: THREE.PointLight | null = null

	private animal = new THREE.Group()
	private mixer: THREE.AnimationMixer
	private actions = new Map<string, THREE.AnimationAction>()
	private skeleton: THREE.Skeleton
	private uniforms: Record<string, THREE.IUniform>
	private trail: THREE.Vector4[]
	private sinceTrail = 0
	private current: THREE.AnimationAction | null = null

	static async summon(kind: ModelName, particles: number, scale = 1) {
		const model = await loadModel(kind)
		const box = new THREE.Box3().setFromObject(model.scene, true)
		const share = Math.min(1, (box.max.y / STAG_HEIGHT) ** 2)
		return new Patronus(model, Math.round(particles * share), scale)
	}

	private constructor(model: Model, particles: number, scale: number) {
		this.trail = Array.from(
			{ length: TRAIL_LENGTH },
			() => new THREE.Vector4(),
		)
		this.uniforms = {
			time: magic.time,
			pointScale,
			presence: { value: 0 },
			color: { value: new THREE.Color(SILVER_BLUE) },
			boneTexture: { value: null },
			rootInverse: { value: new THREE.Matrix4() },
			trail: { value: this.trail },
			size: { value: 34 },
			spread: { value: 0.9 },
			animalScale: { value: scale },
		}

		const skinned = this.dressAsGhost(model.scene)
		this.skeleton = skinned.skeleton
		this.skeleton.computeBoneTexture()
		this.uniforms.boneTexture!.value = this.skeleton.boneTexture

		this.animal.add(model.scene)
		this.animal.scale.setScalar(scale)
		this.object.add(this.animal, this.createWisps(skinned, particles))

		this.mixer = new THREE.AnimationMixer(model.scene)
		for (const clip of model.animations) {
			this.actions.set(clip.name, this.mixer.clipAction(clip))
		}
		this.play('Run')
	}

	/** Cambia de paso. Repetir el mismo no hace nada. */
	play(name: 'Run' | 'Idle' | 'Walk', fade = 0.35) {
		const next = this.actions.get(name) ?? this.actions.get('Run')!
		if (next === this.current) return
		this.current?.fadeOut(fade)
		next.reset().fadeIn(fade).play()
		this.current = next
	}

	moveTo(position: THREE.Vector3, heading: number) {
		this.animal.position.copy(position)
		this.animal.rotation.y = heading
	}

	/** Olvida la estela: se usa al aparecer en un lugar nuevo. */
	resetTrail() {
		const { position, rotation } = this.animal
		for (const point of this.trail) {
			point.set(position.x, position.y, position.z, rotation.y)
		}
	}

	update(dt: number) {
		this.object.visible = this.presence > 0.002
		if (this.light && !this.object.visible) this.light.intensity = 0
		if (!this.object.visible) return

		this.mixer.update(dt)
		this.recordTrail(dt)
		this.animal.updateMatrixWorld(true)
		this.skeleton.update()
		this.uniforms.presence!.value = this.presence
		this.uniforms.rootInverse!.value.copy(this.animal.matrixWorld).invert()

		if (!this.light) return
		this.light.position.copy(this.animal.position)
		this.light.position.y += 1.2
		this.light.intensity = this.presence * 16
	}

	private recordTrail(dt: number) {
		this.sinceTrail += dt
		if (this.sinceTrail > TRAIL_INTERVAL) {
			this.sinceTrail = 0
			this.trail.unshift(this.trail.pop()!)
		}
		const { position, rotation } = this.animal
		// El giro se guarda sin saltos de 360 grados entre muestras.
		const previous = this.trail[1]!.w
		const turn = Math.PI * 2
		const laps = Math.round((previous - rotation.y) / turn)
		const heading = rotation.y + laps * turn
		this.trail[0]!.set(position.x, position.y, position.z, heading)
	}

	/** Reemplaza los materiales por luz y devuelve la malla principal. */
	private dressAsGhost(scene: THREE.Group) {
		const ghost = new THREE.ShaderMaterial({
			vertexShader: ghostVert,
			fragmentShader: noise + ghostFrag,
			uniforms: this.uniforms,
			transparent: true,
			blending: THREE.AdditiveBlending,
		})
		let main: THREE.SkinnedMesh | null = null
		scene.traverse((node) => {
			const mesh = node as THREE.SkinnedMesh
			if (!mesh.isSkinnedMesh) return
			mesh.geometry = mesh.geometry.clone()
			mesh.geometry.computeVertexNormals()
			mesh.material = ghost
			mesh.frustumCulled = false
			const size = mesh.geometry.attributes.position!.count
			const largest = main?.geometry.attributes.position!.count ?? 0
			if (size > largest) main = mesh
		})
		return main! as THREE.SkinnedMesh
	}

	private createWisps(mesh: THREE.SkinnedMesh, count: number) {
		const wisps = new THREE.Points(
			sampleSkin(mesh.geometry, count),
			new THREE.ShaderMaterial({
				vertexShader: noise + wispsVert,
				fragmentShader: wispsFrag,
				uniforms: this.uniforms,
				defines: { TRAIL: TRAIL_LENGTH },
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
			}),
		)
		wisps.frustumCulled = false
		return wisps
	}
}

/** Reparte puntos sobre la piel, cada uno atado a los huesos cercanos. */
function sampleSkin(source: THREE.BufferGeometry, count: number) {
	const random = createRandom(count)
	const index = source.index!
	const position = source.attributes.position!
	const joints = source.attributes.skinIndex!
	const weights = source.attributes.skinWeight!

	const positions = new Float32Array(count * 3)
	const skinIndex = new Float32Array(count * 4)
	const skinWeight = new Float32Array(count * 4)
	const seeds = new Float32Array(count)
	const corners = [0, 1, 2].map(() => new THREE.Vector3())
	const point = new THREE.Vector3()

	for (let i = 0; i < count; i++) {
		const triangle = Math.floor(random() * (index.count / 3)) * 3
		const ids = [0, 1, 2].map((corner) => index.getX(triangle + corner))
		corners.forEach((corner, k) =>
			corner.fromBufferAttribute(position, ids[k]!),
		)

		let u = random()
		let v = random()
		if (u + v > 1) {
			u = 1 - u
			v = 1 - v
		}
		point
			.copy(corners[0]!)
			.multiplyScalar(1 - u - v)
			.addScaledVector(corners[1]!, u)
			.addScaledVector(corners[2]!, v)
		point.toArray(positions, i * 3)

		const nearest = u > 0.5 ? ids[1]! : v > 0.5 ? ids[2]! : ids[0]!
		for (let k = 0; k < 4; k++) {
			skinIndex[i * 4 + k] = joints.getComponent(nearest, k)
			skinWeight[i * 4 + k] = weights.getComponent(nearest, k)
		}
		seeds[i] = random()
	}

	const geometry = new THREE.BufferGeometry()
	const add = (name: string, data: Float32Array, size: number) =>
		geometry.setAttribute(name, new THREE.BufferAttribute(data, size))
	add('position', positions, 3)
	add('skinIndex', skinIndex, 4)
	add('skinWeight', skinWeight, 4)
	add('seed', seeds, 1)
	return geometry
}
