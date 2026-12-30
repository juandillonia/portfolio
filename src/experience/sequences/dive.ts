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
	/** Pausa la animación si el recuerdo todavía se está armando. */
	waitForMemory: (timeline: gsap.core.Timeline) => void
	/** Cambia la escena visible en el momento en que la tapa la tinta. */
	showMemory: () => void
	showOffice: () => void
}

/** Velocidad general: con 1 la inmersión dura casi 13 segundos. */
const PACE = 1.6
/** La segunda vez ya se conoce la escena: va más rápido. */
const PACE_AGAIN = 2.4
const RISE_PACE = 1.6
let hasDived = false
/** Cuánto suben los otros frascos para despejar el pensadero. */
const MAKE_ROOM = 2.2

/** Tomas de cámara de la inmersión. */
const BY_THE_VIAL = [0, 2.3, 4.05] as const
const ABOVE_BASIN = [0, 3.35, 1.75] as const
const OVER_LIQUID = [0, 2.55, 0.16] as const
const AT_SURFACE = [0, 1.54, 0.03] as const

/**
 * Entrar a un recuerdo, como en el pensadero:
 * 1. el frasco se acerca, salta el tapón y vuelca su hebra de plata;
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
	const timeline = gsap.timeline().timeScale(hasDived ? PACE_AGAIN : PACE)
	hasDived = true

	timeline.eventCallback('onUpdate', () => {
		strand.draw(vial.mouth, pensieve.surfaceCenter, pour.head, pour.tail)
		if (pour.ink > 0) pensieve.addInk(pour.ink)
	})

	// 1. El frasco: se acerca a la cámara, se destapa y se vuelca.
	const { stopper } = vial
	const sealed = stopper.position.y
	timeline
		.call(() => audio.play('glass'))
		.to(
			vial.object.position,
			{ x: 0, y: 2.15, z: 2.5, duration: 1.2, ease: 'power2.out' },
			0,
		)
		.to(rig.shot.position, moveTo(BY_THE_VIAL, 1.4, 'power2.out'), 0)
		.to(rig.shot.target, moveTo([0, 2.2, 0], 1.4, 'power2.out'), 0)
		.to(rig.shift, { x: 0, y: 0, duration: 1 }, 0)
		.to(stopper.rotation, { y: 7, duration: 0.65, ease: 'power1.in' }, 1.1)
		.to(
			stopper.position,
			{ y: sealed + 0.02, duration: 0.6, ease: 'power1.in' },
			1.15,
		)
		.call(
			() => {
				vial.open()
				audio.play('pop')
			},
			undefined,
			1.75,
		)
		.to(
			stopper.position,
			{ y: sealed + 0.62, x: 0.3, duration: 0.8, ease: 'power3.out' },
			1.75,
		)
		.to(stopper.rotation, { z: 9, x: 5, duration: 0.8 }, 1.75)
		.set(stopper, { visible: false }, 2.55)
		.to(
			vial.object.position,
			{ x: 0.42, y: 2.42, z: 0, duration: 1.1, ease: 'power2.inOut' },
			2.6,
		)
		.to(rig.shot.position, moveTo(ABOVE_BASIN, 1.9), 2.6)
		.to(rig.shot.target, moveTo([0, 1.5, 0], 1.7), 2.6)
		.to(
			vial.object.rotation,
			{ z: 2.15, duration: 1, ease: 'power2.inOut' },
			3.3,
		)
		.to(pour, { head: 1, duration: 1, ease: 'power1.in' }, 4)
		.to(vial, { fill: 0, duration: 1.9, ease: 'power1.in' }, 4)
		.call(() => audio.play('pour'), undefined, 4)

	for (const other of office.vials.values()) {
		if (other === vial) continue
		const y = other.object.position.y + MAKE_ROOM
		timeline.to(
			other.object.position,
			{ y, duration: 1.5, ease: 'power2.in' },
			2.2,
		)
	}

	// 2. La tinta y el recuerdo en la superficie.
	timeline
		.addPause(5.5, () => {
			timeline.play()
			context.waitForMemory(timeline)
		})
		.call(() => pensieve.ripple(0.5, 0.5, 1), undefined, 5)
		.to(pour, { ink: 1, duration: 0.3 }, 4.95)
		.set(pensieve.fluid, { inkFade: 0.03 }, 4.95)
		.to(pensieve.fluid, { swirl: 3.4, duration: 1.6 }, 4.95)
		.to(pour, { tail: 1, duration: 0.9, ease: 'power1.in' }, 5.45)
		.to(pour, { memory: 1, duration: 1.8, ease: 'power1.inOut' }, 5.55)
		.to(pour, { ink: 0, duration: 0.4 }, 6.55)
		.to(
			vial.object.position,
			{ x: 1.9, y: 2.9, duration: 1.1, ease: 'power2.in' },
			6.15,
		)

	// 3. Asomarse, atravesar y caer.
	timeline
		.to(rig, { parallax: 0, duration: 1 }, 5.25)
		.to(rig.shot.position, moveTo(OVER_LIQUID, 1.9, 'power2.inOut'), 5.45)
		.to(rig.shot.target, moveTo([0, 1.5, 0.02], 1.9), 5.45)
		.to(rig.shot.position, moveTo(AT_SURFACE, 1.05, 'power3.in'), 7.35)
		.call(() => audio.play('plunge'), undefined, 7.95)
		.to(effects, { plunge: 1, duration: 0.55, ease: 'power2.in' }, 7.85)
		.to(effects, { ink: 1, duration: 0.6, ease: 'power2.in' }, 8.05)
		.fromTo(effects, { fall: 0 }, { fall: 7.5, duration: 4.6 }, 8.05)
		.to(effects, { plunge: 0, duration: 1.4 }, 8.65)
		.call(() => context.showMemory(), undefined, 8.75)

	// 4. El recuerdo se forma.
	timeline
		.set(effects, { memory: 1 }, 8.75)
		.to(effects, { ink: 0, duration: 2.4, ease: 'power1.inOut' }, 10.45)
		.call(() => audio.play('arrive'), undefined, 10.45)
		.to(rig, { parallax: 1, duration: 1.2 }, 11.25)
		.call(() => restoreBasin(office))

	return { timeline, memoryMix: () => pour.memory }
}

/** Salir: el humo vuelve a cerrarse y la cámara emerge del cuenco. */
export function riseOut(context: DiveContext) {
	const { rig, post, audio, office } = context
	if (context.reducedMotion) return fadeThroughInk(context, 'showOffice')

	const { effects } = post
	const timeline = gsap.timeline().timeScale(RISE_PACE)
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
	const timeline = gsap.timeline()
	timeline
		.to(effects, { ink: 1, duration: 0.6 })
		.addPause('>', () => {
			timeline.play()
			if (memory) context.waitForMemory(timeline)
		})
		.call(() => context[change]())
		.set(effects, { memory })
		.to(effects, { ink: 0, duration: 0.8 })
	return { timeline, memoryMix: () => 0 }
}

/** Deja el pensadero y los frascos listos para la próxima vez. */
function restoreBasin(office: Office) {
	office.strand.mesh.visible = false
	office.pensieve.fluid.swirl = 0.35
	office.pensieve.fluid.inkFade = 0.5
	for (const [id, vial] of office.vials) {
		vial.object.position.copy(office.vialHome(id))
		vial.reset()
	}
}

export function moveTo(
	[x, y, z]: readonly [number, number, number],
	duration: number,
	ease = 'power2.inOut',
) {
	return { x, y, z, duration, ease } satisfies gsap.TweenVars
}
