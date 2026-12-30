import gsap from 'gsap'
import type { MemoryId } from '../../content/types'
import type { AudioEngine } from '../audio/audio-engine'
import type { CameraRig } from '../core/camera-rig'
import type { PostProcessing } from '../core/post-processing'
import type { Office } from '../scenes/office/office'

/** Lo que las secuencias necesitan para mover la experiencia. */
export interface DiveContext {
	office: Office
	rig: CameraRig
	post: PostProcessing
	audio: AudioEngine
	reducedMotion: boolean
	/** Cambia la escena visible en el momento en que la tapa la tinta. */
	showMemory: () => void
	showOffice: () => void
}

/** Tomas de cámara de la inmersión. */
const ABOVE_BASIN = [0, 3.35, 1.75] as const
const OVER_LIQUID = [0, 2.55, 0.16] as const
const AT_SURFACE = [0, 1.54, 0.03] as const

/**
 * Entrar a un recuerdo, como en el pensadero:
 * 1. el frasco vuela y vuelca su hebra de plata;
 * 2. la tinta se abre en el líquido y deja ver el recuerdo;
 * 3. la cámara se asoma, atraviesa la superficie y cae entre el humo;
 * 4. el recuerdo se arma alrededor.
 */
export function diveIn(context: DiveContext, id: MemoryId) {
	const { office, rig, post, audio } = context
	if (context.reducedMotion) return fadeThroughInk(context, 'showMemory')

	const vial = office.vials.get(id)!
	const { pensieve, strand } = office
	const pour = { head: 0, tail: 0, ink: 0, memory: 0 }
	const { effects } = post
	const timeline = gsap.timeline()

	timeline.eventCallback('onUpdate', () => {
		strand.draw(vial.mouth, pensieve.surfaceCenter, pour.head, pour.tail)
		if (pour.ink > 0) pensieve.addInk(pour.ink)
	})

	// 1. El frasco.
	timeline
		.call(() => audio.play('glass'))
		.to(
			vial.object.position,
			{ x: 0.36, y: 2.42, z: 0, duration: 1.3, ease: 'power2.inOut' },
			0,
		)
		.to(rig.shot.position, moveTo(ABOVE_BASIN, 2.6), 0.2)
		.to(rig.shot.target, moveTo([0, 1.5, 0], 2), 0.2)
		.to(rig.shift, { x: 0, y: 0, duration: 1 }, 0)
		.to(
			vial.cork.position,
			{ y: 0.5, x: 0.16, duration: 0.5, ease: 'power3.out' },
			1.05,
		)
		.set(vial.cork, { visible: false }, 1.55)
		.to(
			vial.object.rotation,
			{ z: 2.15, duration: 1, ease: 'power2.inOut' },
			1.2,
		)
		.to(pour, { head: 1, duration: 1, ease: 'power1.in' }, 1.95)
		.to(vial, { fill: -0.3, duration: 1.9, ease: 'power1.in' }, 1.95)
		.call(() => audio.play('pour'), undefined, 1.95)

	// 2. La tinta y el recuerdo en la superficie.
	timeline
		.call(() => pensieve.ripple(0.5, 0.5, 1), undefined, 2.95)
		.to(pour, { ink: 1, duration: 0.3 }, 2.9)
		.set(pensieve.fluid, { inkFade: 0.03 }, 2.9)
		.to(pensieve.fluid, { swirl: 3.4, duration: 1.6 }, 2.9)
		.to(pour, { tail: 1, duration: 0.9, ease: 'power1.in' }, 3.4)
		.to(pour, { memory: 1, duration: 1.8, ease: 'power1.inOut' }, 3.5)
		.to(pour, { ink: 0, duration: 0.4 }, 4.5)
		.to(
			vial.object.position,
			{ x: 1.9, y: 2.9, duration: 1.1, ease: 'power2.in' },
			4.1,
		)

	// 3. Asomarse, atravesar y caer.
	timeline
		.to(rig, { parallax: 0, duration: 1 }, 3.2)
		.to(rig.shot.position, moveTo(OVER_LIQUID, 1.9, 'power2.inOut'), 3.4)
		.to(rig.shot.target, moveTo([0, 1.5, 0.02], 1.9), 3.4)
		.to(rig.shot.position, moveTo(AT_SURFACE, 1.05, 'power3.in'), 5.3)
		.call(() => audio.play('plunge'), undefined, 5.9)
		.to(effects, { plunge: 1, duration: 0.55, ease: 'power2.in' }, 5.8)
		.to(effects, { ink: 1, duration: 0.6, ease: 'power2.in' }, 6)
		.fromTo(effects, { fall: 0 }, { fall: 7.5, duration: 4.6 }, 6)
		.to(effects, { plunge: 0, duration: 1.4 }, 6.6)
		.call(() => context.showMemory(), undefined, 6.7)

	// 4. El recuerdo se forma.
	timeline
		.set(effects, { memory: 1 }, 6.7)
		.to(effects, { ink: 0, duration: 2.4, ease: 'power1.inOut' }, 8.4)
		.call(() => audio.play('arrive'), undefined, 8.4)
		.to(rig, { parallax: 1, duration: 1.2 }, 9.2)
		.call(() => restoreBasin(office, id))

	return { timeline, memoryMix: () => pour.memory }
}

/** Salir: el humo vuelve a cerrarse y la cámara emerge del cuenco. */
export function riseOut(context: DiveContext) {
	const { rig, post, audio, office } = context
	if (context.reducedMotion) return fadeThroughInk(context, 'showOffice')

	const { effects } = post
	const timeline = gsap.timeline()
	timeline
		.call(() => audio.play('rise'))
		.to(rig, { parallax: 0, duration: 0.6 }, 0)
		.to(effects, { ink: 1, duration: 1.2, ease: 'power1.in' }, 0)
		.fromTo(
			effects,
			{ fall: 6 },
			{ fall: 0, duration: 2.6, ease: 'power1.in' },
			0,
		)
		.call(
			() => {
				context.showOffice()
				rig.shot.position.set(...AT_SURFACE)
				rig.shot.target.set(0, 1.49, 0.02)
				office.pensieve.ripple(0.5, 0.5, 1.4)
			},
			undefined,
			2,
		)
		.set(effects, { memory: 0 }, 2)
		.to(effects, { plunge: 1, duration: 0.3 }, 1.9)
		.to(effects, { plunge: 0, duration: 1 }, 2.3)
		.to(effects, { ink: 0, duration: 0.9 }, 2.2)
		.to(rig.shot.position, moveTo(ABOVE_BASIN, 1.5, 'power3.out'), 2.1)
	return { timeline, memoryMix: () => 0 }
}

/** Alternativa sin caída para quien pidió menos movimiento. */
function fadeThroughInk(
	context: DiveContext,
	change: 'showMemory' | 'showOffice',
) {
	const { effects } = context.post
	const memory = change === 'showMemory' ? 1 : 0
	const timeline = gsap
		.timeline()
		.to(effects, { ink: 1, duration: 0.6 })
		.call(() => context[change]())
		.set(effects, { memory })
		.to(effects, { ink: 0, duration: 0.8 })
	return { timeline, memoryMix: () => 0 }
}

/** Deja el pensadero y el frasco listos para la próxima vez. */
function restoreBasin(office: Office, id: MemoryId) {
	const vial = office.vials.get(id)!
	office.strand.mesh.visible = false
	office.pensieve.fluid.swirl = 0.35
	office.pensieve.fluid.inkFade = 0.5
	vial.object.position.copy(office.vialHome(id))
	vial.object.rotation.set(0, 0, 0)
	vial.cork.position.set(0, 0.195, 0)
	vial.cork.visible = true
	vial.fill = 1.15
}

export function moveTo(
	[x, y, z]: readonly [number, number, number],
	duration: number,
	ease = 'power2.inOut',
) {
	return { x, y, z, duration, ease } satisfies gsap.TweenVars
}
