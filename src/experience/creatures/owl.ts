import * as THREE from 'three'
import { loadModel, type Model } from './models'

const WING_BONES = ['LeftWing', 'RightWing']

/** Lechuza mensajera: posa, despega y vuela con la carta en las garras. */
export class Owl {
	readonly object = new THREE.Group()
	private body = new THREE.Group()
	private letter = createLetter()
	private mixer: THREE.AnimationMixer
	private idle: THREE.AnimationAction
	private fly: THREE.AnimationAction
	private wings: THREE.Object3D[]

	static async create() {
		return new Owl(await loadModel('owl'))
	}

	private constructor(model: Model) {
		paintSnowy(model.scene)
		this.body.add(model.scene, this.letter)
		this.body.scale.setScalar(1.55)
		this.object.add(this.body)

		this.mixer = new THREE.AnimationMixer(model.scene)
		const clip = (name: string) =>
			this.mixer.clipAction(
				THREE.AnimationClip.findByName(model.animations, name)!,
			)
		this.idle = clip('Idle')
		this.fly = clip('Fly')
		this.wings = WING_BONES.map((name) =>
			model.scene.getObjectByName(name)!,
		)
		this.idle.play()
		this.letter.visible = false
	}

	perch() {
		this.fly.fadeOut(0.4)
		this.idle.reset().fadeIn(0.4).play()
		this.body.rotation.set(0, 0, 0)
	}

	takeOff(withLetter: boolean) {
		this.letter.visible = withLetter
		this.idle.fadeOut(0.25)
		this.fly.reset().fadeIn(0.25).play()
	}

	/** Ubica a la lechuza sobre su ruta, mirando hacia donde avanza. */
	flyAlong(path: THREE.Curve<THREE.Vector3>, progress: number) {
		const position = path.getPointAt(progress)
		const direction = path.getTangentAt(Math.min(progress, 0.999))
		const ahead = path.getTangentAt(Math.min(progress + 0.04, 0.999))
		const turn = direction.x * ahead.z - direction.z * ahead.x

		this.object.position.copy(position)
		this.object.lookAt(position.clone().add(direction))
		this.body.rotation.z = THREE.MathUtils.clamp(turn * 4, -0.9, 0.9)
	}

	dropLetter() {
		this.letter.visible = false
	}

	update(dt: number) {
		this.mixer.update(dt)
		const isFlying = this.fly.getEffectiveWeight()
		const span = 1 + 0.7 * isFlying
		// El modelo trae alas cortas: en vuelo se despliegan más.
		for (const wing of this.wings) wing.scale.setScalar(span)
	}
}

/** Convierte el plumaje marrón en el blanco moteado de un búho nival. */
function paintSnowy(scene: THREE.Group) {
	scene.traverse((node) => {
		const mesh = node as THREE.Mesh
		if (!mesh.isMesh) return
		// Vuela: su sombra quedaría fija en la pared.
		mesh.castShadow = false
		mesh.frustumCulled = false
		mesh.geometry = mesh.geometry.clone()
		mesh.geometry.computeVertexNormals()

		const source = mesh.geometry.attributes.color!
		const painted = new Float32Array(source.count * 3)
		const color = new THREE.Color()
		const hsl = { h: 0, s: 0, l: 0 }
		for (let i = 0; i < source.count; i++) {
			color.fromBufferAttribute(source, i).getHSL(hsl)
			const isEye = hsl.s > 0.75 && hsl.l > 0.2
			const isPupil = hsl.l < 0.025
			if (!isEye && !isPupil) {
				const white = THREE.MathUtils.smoothstep(hsl.l, 0.03, 0.2)
				color.setRGB(0.16, 0.15, 0.15)
				color.lerp(new THREE.Color(0.56, 0.57, 0.6), white)
			}
			color.toArray(painted, i * 3)
		}
		mesh.geometry.setAttribute(
			'color',
			new THREE.BufferAttribute(painted, 3),
		)
		mesh.material = new THREE.MeshStandardMaterial({
			vertexColors: true,
			roughness: 0.8,
			side: THREE.DoubleSide,
		})
	})
}

/** Sobre de pergamino con lacre rojo, sujeto bajo las garras. */
function createLetter() {
	const letter = new THREE.Group()
	const paper = new THREE.Mesh(
		new THREE.BoxGeometry(0.17, 0.006, 0.11),
		new THREE.MeshStandardMaterial({ color: 0xd9c08f, roughness: 0.9 }),
	)
	const wax = new THREE.MeshStandardMaterial({
		color: 0x7a0d12,
		roughness: 0.35,
	})
	const seal = new THREE.Mesh(
		new THREE.CylinderGeometry(0.018, 0.02, 0.01, 16),
		wax,
	)
	seal.position.y = -0.006
	letter.add(paper, seal)
	letter.position.set(0, 0.03, 0.02)
	return letter
}
