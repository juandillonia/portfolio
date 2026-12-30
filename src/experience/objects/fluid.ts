import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import advectFrag from '../shaders/fluid/advect.frag.glsl?raw'
import divergenceFrag from '../shaders/fluid/divergence.frag.glsl?raw'
import forceFrag from '../shaders/fluid/force.frag.glsl?raw'
import pressureFrag from '../shaders/fluid/pressure.frag.glsl?raw'
import projectFrag from '../shaders/fluid/project.frag.glsl?raw'
import splatFrag from '../shaders/fluid/splat.frag.glsl?raw'
import fullscreenVert from '../shaders/lib/fullscreen.vert.glsl?raw'

const NO_CHANGE = new THREE.Vector4(0, 0, 0, 0)
/** El líquido siempre conserva un velo mínimo de plata. */
const RESTING_DYE = new THREE.Vector4(0.12, 0, 0, 0)

/** Remolino del agua en reposo. */
const CALM_SWIRL = 0.35
/** En reposo, un paso cada dos cuadros. */
const CALM_STEP = 1 / 40

/** Una gota: dónde cae, con qué impulso y qué deja en el líquido. */
export interface Splat {
	x: number
	y: number
	pushX: number
	pushY: number
	silver: number
	ink: number
	radius: number
}

/** Dos texturas que se turnan: se lee de una mientras se escribe la otra. */
class DoubleBuffer {
	private front: THREE.WebGLRenderTarget
	private back: THREE.WebGLRenderTarget

	constructor(size: number) {
		this.front = createTarget(size)
		this.back = createTarget(size)
	}

	get read() {
		return this.front.texture
	}

	get write() {
		return this.back
	}

	swap() {
		;[this.front, this.back] = [this.back, this.front]
	}
}

function createTarget(size: number) {
	return new THREE.WebGLRenderTarget(size, size, {
		type: THREE.HalfFloatType,
		depthBuffer: false,
		minFilter: THREE.LinearFilter,
		magFilter: THREE.LinearFilter,
	})
}

/**
 * Simulación real de fluido (Navier-Stokes, método "stable fluids").
 *
 * Canales del tinte: r = plata, g = tinta negra, b = brillo reciente.
 */
export class FluidSimulation {
	/** Fuerza del remolino. Sube al volcar un recuerdo. */
	swirl = CALM_SWIRL
	/** Velocidad con la que se borra la tinta. */
	inkFade = 0.25

	private velocityBuffer: DoubleBuffer
	private pressureBuffer: DoubleBuffer
	private dyeBuffer: DoubleBuffer
	private divergence: THREE.WebGLRenderTarget
	private quad = new FullScreenQuad()
	private pending: Splat[] = []
	/** Tiempo que pasó desde el último paso. */
	private owed = 0
	private steps: Record<string, THREE.ShaderMaterial>

	constructor(
		private renderer: THREE.WebGLRenderer,
		size: number,
		private pressureIterations: number,
	) {
		this.velocityBuffer = new DoubleBuffer(size)
		this.pressureBuffer = new DoubleBuffer(size)
		this.dyeBuffer = new DoubleBuffer(size * 2)
		this.divergence = createTarget(size)

		const texel = new THREE.Vector2(1 / size, 1 / size)
		const step = (fragment: string, names: string[]) =>
			createStep(fragment, texel, names)
		this.steps = {
			advect: step(advectFrag, ['v', 'q', 'fade', 'rest']),
			force: step(forceFrag, ['v', 'swirl', 't']),
			splat: step(splatFrag, ['q', 'at', 'add', 'r']),
			divergence: step(divergenceFrag, ['v']),
			pressure: step(pressureFrag, ['q', 'v']),
			project: step(projectFrag, ['q', 'v']),
		}
		this.fillWithSilver()
	}

	get materials() {
		return Object.values(this.steps)
	}

	get dye() {
		return this.dyeBuffer.read
	}

	get velocity() {
		return this.velocityBuffer.read
	}

	splat(drop: Splat) {
		if (this.pending.length < 60) this.pending.push(drop)
	}

	update(elapsed: number, time: number) {
		this.owed += elapsed
		// En calma se mueve tan lento que alcanza con un cuadro por medio.
		const isCalm = this.swirl <= CALM_SWIRL && !this.pending.length
		if (isCalm && this.owed < CALM_STEP) return
		const dt = Math.min(this.owed, 1 / 30)
		this.owed = 0
		const previousTarget = this.renderer.getRenderTarget()

		this.addWanderingThreads(dt, time)
		this.pending.forEach((drop) => this.applySplat(drop))
		this.pending.length = 0

		this.run('force', this.velocityBuffer, {
			v: this.velocity,
			dt,
			swirl: this.swirl,
			t: time,
		})
		this.advect(this.velocityBuffer, dt, NO_CHANGE, NO_CHANGE)
		this.removeDivergence()
		const fade = new THREE.Vector4(0.22, this.inkFade, 1.4, 0)
		this.advect(this.dyeBuffer, dt, fade, RESTING_DYE)

		this.renderer.setRenderTarget(previousTarget)
	}

	/** Hebras de plata que afloran solas, como recuerdos sueltos. */
	private addWanderingThreads(dt: number, time: number) {
		const angle = time * 0.55
		const distance = 0.27 + 0.12 * Math.sin(time * 0.37)
		this.pending.push({
			x: 0.5 + Math.cos(angle) * distance,
			y: 0.5 + Math.sin(angle) * distance,
			pushX: -Math.sin(angle) * 0.05,
			pushY: Math.cos(angle) * 0.05,
			silver: dt * 2.2,
			ink: 0,
			radius: 0.022,
		})
		const inner = angle * 0.8 + 1
		this.pending.push({
			x: 0.5 - Math.cos(inner) * distance * 0.6,
			y: 0.5 - Math.sin(inner) * distance * 0.6,
			pushX: 0,
			pushY: 0,
			silver: dt * 1.8,
			ink: 0,
			radius: 0.016,
		})
	}

	private fillWithSilver() {
		const drops = 26
		for (let i = 0; i < drops; i++) {
			const angle = i * 2.4
			const distance = 0.06 + 0.36 * Math.sqrt(i / drops)
			this.splat({
				x: 0.5 + Math.cos(angle) * distance,
				y: 0.5 + Math.sin(angle) * distance,
				pushX: -Math.sin(angle) * 0.4,
				pushY: Math.cos(angle) * 0.4,
				silver: 0.75,
				ink: 0,
				radius: 0.035,
			})
		}
	}

	private applySplat(drop: Splat) {
		const at = new THREE.Vector2(drop.x, drop.y)
		if (drop.pushX || drop.pushY) {
			this.run('splat', this.velocityBuffer, {
				q: this.velocity,
				at,
				add: new THREE.Vector4(drop.pushX, drop.pushY, 0, 0),
				r: drop.radius * 1.6,
			})
		}
		const { silver, ink } = drop
		this.run('splat', this.dyeBuffer, {
			q: this.dye,
			at,
			add: new THREE.Vector4(silver, ink, silver + ink, 0),
			r: drop.radius,
		})
	}

	private advect(
		buffer: DoubleBuffer,
		dt: number,
		fade: THREE.Vector4,
		rest: THREE.Vector4,
	) {
		this.run('advect', buffer, {
			v: this.velocity,
			q: buffer.read,
			dt,
			fade,
			rest,
		})
	}

	/** Hace que el líquido no se comprima: de acá salen los remolinos. */
	private removeDivergence() {
		this.draw('divergence', this.divergence, { v: this.velocity })
		for (let i = 0; i < this.pressureIterations; i++) {
			this.run('pressure', this.pressureBuffer, {
				q: this.pressureBuffer.read,
				v: this.divergence.texture,
			})
		}
		this.run('project', this.velocityBuffer, {
			q: this.pressureBuffer.read,
			v: this.velocity,
		})
	}

	private run(
		step: string,
		buffer: DoubleBuffer,
		values: Record<string, unknown>,
	) {
		this.draw(step, buffer.write, values)
		buffer.swap()
	}

	private draw(
		step: string,
		target: THREE.WebGLRenderTarget,
		values: Record<string, unknown>,
	) {
		const material = this.steps[step]!
		for (const [name, value] of Object.entries(values)) {
			material.uniforms[name]!.value = value
		}
		this.quad.material = material
		this.renderer.setRenderTarget(target)
		this.quad.render(this.renderer)
	}
}

function createStep(
	fragmentShader: string,
	texel: THREE.Vector2,
	names: string[],
) {
	const uniforms: Record<string, THREE.IUniform> = {
		px: { value: texel },
		dt: { value: 0 },
	}
	for (const name of names) uniforms[name] = { value: null }
	return new THREE.ShaderMaterial({
		vertexShader: fullscreenVert,
		fragmentShader,
		uniforms,
		depthTest: false,
		depthWrite: false,
		blending: THREE.NoBlending,
	})
}
