import gsap from 'gsap'
import * as THREE from 'three'
import type { AudioEngine } from '../audio/audio-engine'
import type { SpellLights } from '../core/lights'
import { magic } from '../core/magic'
import type { PostProcessing } from '../core/post-processing'
import type { Quality } from '../core/quality'
import { Patronus } from '../creatures/patronus'
import type { SpellId } from './spells'

const FLASH_COLORS: Record<SpellId, [number, number, number]> = {
	lumos: [0.75, 0.85, 1],
	nox: [0.05, 0.05, 0.12],
	incendio: [1, 0.42, 0.1],
	leviosa: [0.6, 0.5, 1],
	patronum: [0.45, 0.7, 1],
	accio: [0.95, 0.8, 0.4],
	finite: [0.7, 0.75, 0.8],
}

/** Lo que se ve en este momento: ahí ocurre la magia. */
export interface SpellView {
	scene: THREE.Scene
	camera: THREE.Camera
	lights: SpellLights
}

/** Aplica los efectos de cada hechizo sobre el estado mágico global. */
export class SpellCaster {
	private patronus: Patronus | null = null
	private isPatronusRunning = false

	constructor(
		private post: PostProcessing,
		private audio: AudioEngine,
		private quality: Quality,
		private getView: () => SpellView,
	) {}

	cast(spell: SpellId) {
		this.flash(FLASH_COLORS[spell])
		this.audio.speak(spell)
		this.effects[spell]()
	}

	update(dt: number) {
		if (this.isPatronusRunning) this.patronus?.update(dt)
	}

	private effects: Record<SpellId, () => void> = {
		lumos: () => {
			this.audio.play('spell')
			gsap.to(magic.lumos, { value: 1, duration: 0.8 })
			gsap.to(magic.light, { value: 1, duration: 1.6 })
			gsap.to(magic.flame, { value: 1, duration: 2 })
		},
		nox: () => {
			this.audio.play('spell')
			gsap.to(magic.lumos, { value: 0, duration: 0.4 })
			gsap.to(magic.light, { value: 0.12, duration: 1.2 })
			gsap.to(magic.flame, { value: 0, duration: 1 })
		},
		incendio: () => {
			this.audio.play('fire')
			gsap.timeline()
				.to(magic.flame, { value: 2.6, duration: 0.5 })
				.to(magic.flame, { value: 1, duration: 3.5, ease: 'power2.in' })
			gsap.to(magic.light, { value: 1, duration: 1 })
		},
		leviosa: () => {
			this.audio.play('spell')
			gsap.killTweensOf(magic.levitate)
			gsap.timeline()
				.to(magic.levitate, {
					value: 1,
					duration: 2.2,
					ease: 'power2.out',
				})
				.to(magic.levitate, {
					value: 0,
					duration: 2.4,
					ease: 'bounce.out',
					delay: 6,
				})
		},
		patronum: () => {
			this.audio.play('patronus')
			void this.releasePatronus()
		},
		accio: () => this.audio.play('spell'),
		finite: () => {
			this.audio.play('spell')
			gsap.killTweensOf([magic.levitate, magic.flame, magic.light])
			gsap.to(magic.levitate, { value: 0, duration: 1 })
			gsap.to(magic.light, { value: 1, duration: 1 })
			gsap.to(magic.flame, { value: 1, duration: 1 })
			gsap.to(magic.lumos, { value: 0, duration: 1 })
		},
	}

	private flash([red, green, blue]: [number, number, number]) {
		const { flash } = this.post
		flash.set(red, green, blue, 0)
		gsap.timeline()
			.to(flash, { w: 0.4, duration: 0.1 })
			.to(flash, { w: 0, duration: 0.9, ease: 'power2.out' })
	}

	/** Un ciervo de plata nace en la varita y galopa alrededor. */
	private async releasePatronus() {
		if (this.isPatronusRunning) return
		this.isPatronusRunning = true
		this.patronus ??= await Patronus.summon(
			'stag',
			this.quality.patronusParticles,
			0.85,
		)
		const stag = this.patronus
		const { scene, camera, lights } = this.getView()
		stag.light = lights.patronus
		const path = createChargePath(camera)
		const run = { progress: 0 }
		const place = () => {
			const position = path.getPointAt(run.progress)
			const direction = path.getTangentAt(run.progress)
			stag.moveTo(position, Math.atan2(direction.x, direction.z))
		}
		scene.add(stag.object)
		place()
		stag.resetTrail()

		await gsap
			.timeline()
			.to(run, {
				progress: 1,
				duration: 8.5,
				ease: 'sine.inOut',
				onUpdate: place,
			})
			.fromTo(stag, { presence: 0 }, { presence: 1, duration: 1.3 }, 0)
			.to(stag, { presence: 0, duration: 1.8 }, 6.7)
		scene.remove(stag.object)
		this.isPatronusRunning = false
	}
}

/** Recorrido en espiral frente a la cámara, relativo a donde mira. */
function createChargePath(camera: THREE.Camera) {
	const forward = camera.getWorldDirection(new THREE.Vector3()).setY(0)
	forward.normalize()
	const right = new THREE.Vector3(-forward.z, 0, forward.x)
	const floor = camera.position.y - 1.75
	const at = (ahead: number, sideways: number, height: number) =>
		camera.position
			.clone()
			.addScaledVector(forward, ahead)
			.addScaledVector(right, sideways)
			.setY(floor + height)
	return new THREE.CatmullRomCurve3([
		at(1.8, 0.7, 0.6),
		at(3.6, 1.9, 0.45),
		at(6.2, 1.8, 0.7),
		at(7, -0.6, 1),
		at(5.6, -2.3, 0.8),
		at(3.4, -1.7, 0.5),
		at(2.7, 0.2, 0.45),
		at(3.8, 2.1, 0.8),
		at(6.6, 3, 1.6),
	])
}
