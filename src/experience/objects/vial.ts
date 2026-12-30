import * as THREE from 'three'
import { magic } from '../core/magic'
import noise from '../shaders/lib/noise.glsl?raw'
import glassFrag from '../shaders/objects/glass.frag.glsl?raw'
import smokeFrag from '../shaders/objects/vial-smoke.frag.glsl?raw'
import smokeVert from '../shaders/objects/vial-smoke.vert.glsl?raw'

/** Perfil [radio, altura] del vidrio. */
const GLASS_PROFILE = [
	[0, -0.15],
	[0.06, -0.15],
	[0.078, -0.135],
	[0.082, -0.05],
	[0.078, 0.04],
	[0.055, 0.085],
	[0.03, 0.11],
	[0.028, 0.16],
	[0.038, 0.168],
	[0.038, 0.18],
	[0.027, 0.182],
]

/** Boca del frasco, en coordenadas locales: de ahí sale la hebra. */
const MOUTH = new THREE.Vector3(0, 0.18, 0)

/** Frasco de cristal con un recuerdo adentro. */
export class Vial {
	readonly object = new THREE.Group()
	readonly cork: THREE.Mesh
	/** 1 = lleno, 0 = vacío. */
	fill = 1.15
	isHovered = false

	private smoke: THREE.ShaderMaterial
	private glass: THREE.ShaderMaterial
	private glow = 1

	constructor(color: number, seed: number) {
		const tint = new THREE.Color(color)
		this.glass = new THREE.ShaderMaterial({
			vertexShader: smokeVert,
			fragmentShader: glassFrag,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide,
			uniforms: { color: { value: tint }, glow: { value: 1 } },
		})
		this.smoke = new THREE.ShaderMaterial({
			vertexShader: smokeVert,
			fragmentShader: noise + smokeFrag,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			uniforms: {
				time: magic.time,
				seed: { value: seed },
				fill: { value: this.fill },
				glow: { value: 1 },
				color: { value: tint },
			},
		})
		this.cork = new THREE.Mesh(
			new THREE.CylinderGeometry(0.029, 0.024, 0.055, 14),
			new THREE.MeshStandardMaterial({ color: 0x6b4626, roughness: 1 }),
		)
		this.cork.position.y = 0.195
		this.addParts()
	}

	get mouth() {
		return this.object.localToWorld(MOUTH.clone())
	}

	update(dt: number) {
		const target = this.isHovered ? 2.4 : 1
		this.glow = THREE.MathUtils.damp(this.glow, target, 6, dt)
		this.smoke.uniforms.glow!.value = this.glow
		this.smoke.uniforms.fill!.value = this.fill
		this.glass.uniforms.glow!.value = this.glow
	}

	private addParts() {
		const outline = GLASS_PROFILE.map(([x, y]) => new THREE.Vector2(x, y))
		const inside = outline
			.slice(0, 7)
			.map((point) => new THREE.Vector2(point.x * 0.88, point.y * 0.95))
		const smoke = new THREE.Mesh(
			new THREE.LatheGeometry(inside, 24),
			this.smoke,
		)
		const glass = new THREE.Mesh(
			new THREE.LatheGeometry(outline, 32),
			this.glass,
		)
		glass.renderOrder = 2

		const collar = new THREE.Mesh(
			new THREE.TorusGeometry(0.031, 0.005, 8, 28),
			new THREE.MeshStandardMaterial({
				color: 0xc9a45c,
				metalness: 1,
				roughness: 0.3,
			}),
		)
		collar.rotation.x = Math.PI / 2
		collar.position.y = 0.115
		this.object.add(smoke, glass, collar, this.cork)
	}
}
