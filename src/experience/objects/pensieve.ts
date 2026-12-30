import * as THREE from 'three'
import { magic } from '../core/magic'
import type { MaterialForge } from '../core/materials'
import type { Quality } from '../core/quality'
import noise from '../shaders/lib/noise.glsl?raw'
import liquidFrag from '../shaders/pensieve/liquid.frag.glsl?raw'
import liquidVert from '../shaders/pensieve/liquid.vert.glsl?raw'
import { FluidSimulation } from './fluid'
import { createRuneTexture } from './runes'

/** Altura del líquido y radio de su superficie, en metros. */
export const SURFACE_Y = 1.2
export const SURFACE_RADIUS = 0.92

/** Perfiles [radio, altura] que se giran para formar la piedra. */
const BOWL_PROFILE = [
	[0, 0.98],
	[0.45, 1.0],
	[0.75, 1.07],
	[0.9, 1.16],
	[0.95, 1.25],
	[0.965, 1.285],
	[1.0, 1.3],
	[1.09, 1.3],
	[1.135, 1.28],
	[1.15, 1.24],
	[1.13, 1.2],
	[1.09, 1.18],
	[1.08, 1.09],
	[1.02, 0.99],
	[0.86, 0.87],
	[0.62, 0.78],
	[0.44, 0.73],
	[0.36, 0.68],
]
const FOOT_PROFILE = [
	[0.36, 0.7],
	[0.42, 0.67],
	[0.42, 0.63],
	[0.33, 0.59],
	[0.27, 0.5],
	[0.25, 0.36],
	[0.28, 0.24],
	[0.38, 0.16],
	[0.52, 0.12],
	[0.56, 0.08],
	[0.56, 0.0],
]

/** El pensadero: cuenco de piedra, runas de plata y líquido simulado. */
export class Pensieve {
	readonly group = new THREE.Group()
	readonly fluid: FluidSimulation

	private liquid: THREE.ShaderMaterial
	private runes: THREE.MeshStandardMaterial
	private glow = new THREE.PointLight(0x9fd0ff, 0, 7, 1.6)
	private lastStir = new THREE.Vector2(0.5, 0.5)

	constructor(
		renderer: THREE.WebGLRenderer,
		forge: MaterialForge,
		quality: Quality,
	) {
		this.fluid = new FluidSimulation(
			renderer,
			quality.fluidSize,
			quality.fluidIterations,
		)
		this.liquid = createLiquidMaterial()
		this.runes = createRuneMaterial()

		this.addStone(forge)
		this.addSilver()
		this.addLiquid()

		this.glow.userData.manual = true
		this.glow.position.y = 1.55
		this.group.add(this.glow)
	}

	/** Punto del mundo donde está el centro de la superficie. */
	get surfaceCenter() {
		const center = this.group.position.clone()
		center.y += SURFACE_Y
		return center
	}

	/** Onda circular que nace en (x, y), con coordenadas de 0 a 1. */
	ripple(x: number, y: number, strength: number) {
		const now = magic.time.value
		this.liquid.uniforms.ripple!.value.set(x, y, now, strength)
	}

	/** Remueve el líquido si el rayo del puntero pasa por encima. */
	stir(ray: THREE.Ray) {
		const center = this.surfaceCenter
		const distance = (center.y - ray.origin.y) / ray.direction.y
		if (!(distance > 0)) return

		const hit = ray.at(distance, new THREE.Vector3()).sub(center)
		if (Math.hypot(hit.x, hit.z) > SURFACE_RADIUS * 0.95) return

		const x = 0.5 + hit.x / SURFACE_RADIUS / 2
		const y = 0.5 - hit.z / SURFACE_RADIUS / 2
		const moveX = x - this.lastStir.x
		const moveY = y - this.lastStir.y
		const moved = Math.hypot(moveX, moveY)
		if (moved > 0.004 && moved < 0.3) {
			this.fluid.splat({
				x,
				y,
				pushX: moveX * 5,
				pushY: moveY * 5,
				silver: 0.12,
				ink: 0,
				radius: 0.03,
			})
		}
		this.lastStir.set(x, y)
	}

	/** Tinta negra que cae desde el frasco, con `amount` de 0 a 1. */
	addInk(amount: number) {
		const angle = magic.time.value * 5
		this.fluid.splat({
			x: 0.5 + Math.cos(angle) * 0.03,
			y: 0.5 + Math.sin(angle) * 0.03,
			pushX: Math.cos(angle * 1.7) * 1.1 * amount,
			pushY: Math.sin(angle * 1.7) * 1.1 * amount,
			silver: 0.05 * amount,
			ink: 0.5 * amount,
			radius: 0.06,
		})
	}

	/** Muestra el recuerdo dentro del líquido, visible entre la tinta. */
	showMemory(texture: THREE.Texture | null, mix: number) {
		this.liquid.uniforms.mem!.value = texture
		this.liquid.uniforms.memMix!.value = texture ? mix : 0
	}

	update(dt: number) {
		const time = magic.time.value
		const power = 0.25 + 0.75 * magic.light.value
		const flicker = 0.8 * Math.sin(time * 1.7) + 0.5 * Math.sin(time * 4.1)

		this.fluid.update(dt, time)
		this.liquid.uniforms.dye!.value = this.fluid.dye
		this.liquid.uniforms.vel!.value = this.fluid.velocity
		this.liquid.uniforms.power!.value = power
		this.glow.intensity = (5 + flicker) * power
		this.runes.emissiveIntensity =
			(0.9 + 0.5 * Math.sin(time * 0.9)) * power
	}

	private addStone(forge: MaterialForge) {
		const stone = forge.create('carved', 5, 1.5, {
			side: THREE.DoubleSide,
		})
		const footStone = forge.create('carved', 3, 1, { flatShading: true })
		const bowl = new THREE.Mesh(lathe(BOWL_PROFILE, 96), stone)
		const foot = new THREE.Mesh(lathe(FOOT_PROFILE, 12), footStone)
		const petals = createPetals(stone)

		for (const mesh of [bowl, foot, petals]) {
			mesh.castShadow = true
			mesh.receiveShadow = true
			this.group.add(mesh)
		}
	}

	private addSilver() {
		const band = new THREE.Mesh(
			new THREE.CylinderGeometry(1.118, 1.1, 0.085, 96, 1, true),
			this.runes,
		)
		band.position.y = 1.225
		this.group.add(band)

		const silver = new THREE.MeshStandardMaterial({
			color: 0xb9c2cc,
			metalness: 1,
			roughness: 0.26,
		})
		for (const [radius, thickness] of [
			[0.985, 0.014],
			[1.1, 0.011],
		] as const) {
			const rim = new THREE.Mesh(
				new THREE.TorusGeometry(radius, thickness, 10, 120),
				silver,
			)
			rim.rotation.x = Math.PI / 2
			rim.position.y = 1.3
			this.group.add(rim)
		}
	}

	private addLiquid() {
		const surface = new THREE.Mesh(
			new THREE.CircleGeometry(SURFACE_RADIUS, 96),
			this.liquid,
		)
		surface.rotation.x = -Math.PI / 2
		surface.position.y = SURFACE_Y
		this.group.add(surface)
	}
}

function lathe(profile: number[][], segments: number) {
	const points = profile.map(([x, y]) => new THREE.Vector2(x, y))
	return new THREE.LatheGeometry(points, segments)
}

/** Gajos tallados bajo el labio del cuenco. */
function createPetals(stone: THREE.Material) {
	const count = 20
	const sphere = new THREE.SphereGeometry(1, 14, 10)
	const petals = new THREE.InstancedMesh(sphere, stone, count)
	const slot = new THREE.Object3D()
	for (let i = 0; i < count; i++) {
		const angle = (i / count) * Math.PI * 2
		slot.position.set(Math.cos(angle) * 0.86, 0.93, Math.sin(angle) * 0.86)
		slot.rotation.set(0, -angle, -0.72)
		slot.scale.set(0.055, 0.25, 0.125)
		slot.updateMatrix()
		petals.setMatrixAt(i, slot.matrix)
	}
	return petals
}

function createRuneMaterial() {
	const texture = createRuneTexture()
	return new THREE.MeshStandardMaterial({
		color: 0x565a60,
		metalness: 0.85,
		roughness: 0.38,
		emissive: 0x9fd4ff,
		emissiveMap: texture,
		bumpMap: texture,
		bumpScale: -2,
	})
}

function createLiquidMaterial() {
	return new THREE.ShaderMaterial({
		vertexShader: liquidVert,
		fragmentShader: noise + liquidFrag,
		uniforms: {
			dye: { value: null },
			vel: { value: null },
			mem: { value: null },
			memMix: { value: 0 },
			power: { value: 1 },
			ripple: { value: new THREE.Vector4(0, 0, -10, 0) },
			time: magic.time,
		},
	})
}
