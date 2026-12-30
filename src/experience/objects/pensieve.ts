import * as THREE from 'three'
import { magic } from '../core/magic'
import type { MaterialForge } from '../core/materials'
import type { Quality } from '../core/quality'
import noise from '../shaders/lib/noise.glsl?raw'
import liquidFrag from '../shaders/pensieve/liquid.frag.glsl?raw'
import liquidVert from '../shaders/pensieve/liquid.vert.glsl?raw'
import { FluidSimulation } from './fluid'
import { carve, turn } from './lathe'
import { createRuneTexture } from './runes'
import { WaveSurface } from './waves'

/** Altura del líquido y radio de su superficie, en metros. */
export const SURFACE_Y = 1.2
export const SURFACE_RADIUS = 0.945

/** Cuenco ancho y bajo, con un labio plano donde van las runas. */
const BOWL_PROFILE = [
	[0.93, 1.05],
	[0.94, 1.2],
	[0.955, 1.262],
	[0.985, 1.284],
	[1.2, 1.29],
	[1.25, 1.278],
	[1.266, 1.25],
	[1.255, 1.218],
	[1.215, 1.196],
	[1.185, 1.17],
	[1.2, 1.145],
	[1.185, 1.118],
	[1.13, 1.09],
	[1.02, 1.0],
	[0.84, 0.89],
	[0.6, 0.8],
	[0.4, 0.755],
	[0.3, 0.72],
] as const
const FOOT_PROFILE = [
	[0.29, 0.74],
	[0.37, 0.72],
	[0.385, 0.69],
	[0.35, 0.665],
	[0.24, 0.64],
	[0.215, 0.59],
	[0.21, 0.34],
	[0.24, 0.29],
	[0.36, 0.265],
	[0.385, 0.235],
	[0.37, 0.205],
	[0.44, 0.18],
	[0.6, 0.12],
	[0.66, 0.085],
	[0.66, 0.0],
] as const
/** Gajos tallados en la panza del cuenco y columnitas en el pie. */
const FLUTES = 28
const COLUMNS = 8

/** El pensadero: cuenco de piedra, runas de plata y agua simulada. */
export class Pensieve {
	readonly group = new THREE.Group()
	readonly fluid: FluidSimulation

	private waves: WaveSurface
	private liquid: THREE.ShaderMaterial
	private runes: THREE.MeshStandardMaterial
	private glow = new THREE.PointLight(0x9fd0ff, 0, 7, 1.6)
	private lastStir = new THREE.Vector2(0.5, 0.5)
	private nextDrop = 2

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
		this.waves = new WaveSurface(renderer, quality.waveSize)
		this.runes = createRuneMaterial()
		this.liquid = createLiquidMaterial(
			quality.waveSize,
			this.runes.emissiveMap!,
		)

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

	/** Shaders de las simulaciones, para compilarlos de antemano. */
	get materials() {
		return [...this.fluid.materials, this.waves.material]
	}

	/** Golpea el agua en (x, y), con coordenadas de 0 a 1. */
	ripple(x: number, y: number, strength: number) {
		this.waves.drop(x, y, 0.045, strength * 0.5)
	}

	/** Lo que refleja el agua. */
	setSurroundings(cube: THREE.CubeTexture) {
		this.liquid.uniforms.surroundings!.value = cube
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
			this.waves.drop(x, y, 0.022, Math.min(moved * 3, 0.16))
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
		const sway = 0.5 + Math.sin(angle * 3.1) * 0.02
		this.waves.drop(sway, 0.5, 0.03, 0.1 * amount)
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
		this.dripSlowly(dt)
		this.waves.update(dt)
		this.liquid.uniforms.waves!.value = this.waves.heights
		this.liquid.uniforms.dye!.value = this.fluid.dye
		this.liquid.uniforms.vel!.value = this.fluid.velocity
		this.liquid.uniforms.power!.value = power
		this.glow.intensity = (5 + flicker) * power
		this.runes.emissiveIntensity =
			(0.9 + 0.5 * Math.sin(time * 0.9)) * power
	}

	/** Cada tanto cae una gota y los anillos recorren el cuenco. */
	private dripSlowly(dt: number) {
		this.nextDrop -= dt
		if (this.nextDrop > 0) return
		this.nextDrop = 1.6 + Math.random() * 2.6
		const angle = Math.random() * Math.PI * 2
		const distance = Math.random() * 0.36
		this.waves.drop(
			0.5 + Math.cos(angle) * distance,
			0.5 + Math.sin(angle) * distance,
			0.016,
			0.3,
		)
	}

	private addStone(forge: MaterialForge) {
		const stone = forge.create('carved', 6, 1.2, {
			color: 0x8d9499,
			side: THREE.DoubleSide,
		})
		const bowl = carve(turn(BOWL_PROFILE, FLUTES * 10), (angle, y) => {
			// Los gajos nacen bajo el labio y se cierran en el pie.
			const depth =
				THREE.MathUtils.smoothstep(y, 0.74, 0.84) *
				(1 - THREE.MathUtils.smoothstep(y, 1.06, 1.11))
			return 1 - 0.075 * depth * valley(angle, FLUTES)
		})
		const foot = carve(turn(FOOT_PROFILE, COLUMNS * 16), (angle, y) => {
			const shaft =
				THREE.MathUtils.smoothstep(y, 0.27, 0.33) *
				(1 - THREE.MathUtils.smoothstep(y, 0.6, 0.65))
			return 1 - 0.3 * shaft * valley(angle, COLUMNS)
		})
		for (const geometry of [bowl, foot]) {
			this.group.add(new THREE.Mesh(geometry, stone))
		}
	}

	private addSilver() {
		// Las runas corren por el labio, a la vista de quien se asoma.
		const lip = new THREE.RingGeometry(1.0, 1.185, 160, 1)
		const uv = lip.attributes.uv!
		for (let i = 0; i < uv.count; i++) {
			const turnAround = (i % 161) / 160
			uv.setXY(i, turnAround * 2, i > 160 ? 1 : 0)
		}
		const band = new THREE.Mesh(lip, this.runes)
		band.rotation.x = -Math.PI / 2
		band.position.y = 1.293
		this.group.add(band)

		const silver = new THREE.MeshStandardMaterial({
			color: 0xaab2b8,
			metalness: 1,
			roughness: 0.3,
		})
		for (const [radius, thickness, y] of [
			[0.985, 0.013, 1.29],
			[1.2, 0.012, 1.29],
			[1.268, 0.01, 1.248],
			[1.2, 0.009, 1.145],
		] as const) {
			const rim = new THREE.Mesh(
				new THREE.TorusGeometry(radius, thickness, 12, 160),
				silver,
			)
			rim.rotation.x = Math.PI / 2
			rim.position.y = y
			this.group.add(rim)
		}
	}

	private addLiquid() {
		const surface = new THREE.Mesh(createDisk(), this.liquid)
		surface.rotation.x = -Math.PI / 2
		surface.position.y = SURFACE_Y
		surface.castShadow = false
		this.group.add(surface)
	}
}

/** 0 en el lomo de cada gajo y 1 en el surco que lo separa del otro. */
function valley(angle: number, count: number) {
	return Math.pow(1 - Math.abs(Math.sin((angle * count) / 2)), 1.6)
}

/** Disco con vértices de sobra para que las ondas lo deformen. */
function createDisk() {
	return new THREE.RingGeometry(0.0001, SURFACE_RADIUS, 96, 48)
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

function createLiquidMaterial(waveSize: number, runes: THREE.Texture) {
	return new THREE.ShaderMaterial({
		vertexShader: liquidVert,
		fragmentShader: noise + liquidFrag,
		uniforms: {
			dye: { value: null },
			vel: { value: null },
			mem: { value: null },
			memMix: { value: 0 },
			power: { value: 1 },
			waves: { value: null },
			wavePx: {
				value: new THREE.Vector2(1 / waveSize, 1 / waveSize),
			},
			runes: { value: runes },
			surroundings: { value: new THREE.CubeTexture() },
			time: magic.time,
		},
	})
}
