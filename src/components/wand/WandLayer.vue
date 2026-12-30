<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useJourney } from '../../composables/use-journey'
import {
	recognizeGesture,
	strokeLength,
	type Point,
} from '../../experience/spells/gesture-recognizer'
import { SPELLS, type SpellId } from '../../experience/spells/spells'
import { SparkTrail } from './spark-trail'

/** Cuánto queda en pantalla el nombre del hechizo. */
const NAME_TIME = 2200
/** Un trazo más corto que esto (en píxeles) es un toque. */
const TAP_LENGTH = 14

const { experience, castSpell, place, openStop } = useJourney()
const surface = ref<HTMLElement>()
const drawing = ref<HTMLCanvasElement>()
const wand = ref<SVGElement>()
const spellName = ref('')

const hasMouse = matchMedia('(hover: hover) and (pointer: fine)').matches
let trail: SparkTrail
let stroke: Point[] | null = null
let typed = ''
let nameTimer = 0

function cast(id: SpellId) {
	const spell = SPELLS.find((item) => item.id === id)!
	spellName.value = spell.incantation
	clearTimeout(nameTimer)
	nameTimer = window.setTimeout(() => (spellName.value = ''), NAME_TIME)
	castSpell(id)
}

function handleMove(event: PointerEvent) {
	const { clientX: x, clientY: y } = event
	experience.value?.setPointer(
		(x / innerWidth) * 2 - 1,
		1 - (y / innerHeight) * 2,
	)
	if (hasMouse && wand.value) {
		// La varita se inclina según la mitad de la pantalla en que está.
		const tilt = (x / innerWidth - 0.5) * -34
		wand.value.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`
		if (!stroke && Math.random() < 0.25) experience.value?.spark(x, y)
	}
	if (stroke) {
		stroke.push({ x, y })
		trail.draw(x, y)
	}
}

function startStroke(event: PointerEvent) {
	surface.value!.setPointerCapture(event.pointerId)
	// En pantallas táctiles no hubo movimiento previo.
	handleMove(event)
	stroke = [{ x: event.clientX, y: event.clientY }]
	trail.begin(event.clientX, event.clientY)
}

function endStroke() {
	if (!stroke) return
	const isTap = strokeLength(stroke) < TAP_LENGTH
	const spell = recognizeGesture(stroke)
	stroke = null
	trail.end(spell !== null)
	if (spell) cast(spell)
	if (isTap && place.value === 'memory') touch()
}

/** Un toque hace ondas en el recuerdo y abre lo que haya ahí. */
function touch() {
	const index = experience.value!.touchMemory()
	if (index !== null) openStop(index)
}

/** También se puede lanzar un hechizo escribiéndolo. */
function handleKey(event: KeyboardEvent) {
	const target = event.target as HTMLElement
	if (target.matches('input:not([type=checkbox]), textarea')) return
	if (event.key.length !== 1) return
	typed = (typed + event.key.toLowerCase()).slice(-12)
	const spell = SPELLS.find(({ keyword }) => typed.endsWith(keyword))
	if (!spell) return
	typed = ''
	cast(spell.id)
}

onMounted(() => {
	trail = new SparkTrail(drawing.value!)
	window.addEventListener('pointermove', handleMove)
	window.addEventListener('keydown', handleKey)
	document.documentElement.classList.toggle('has-wand', hasMouse)
})
onBeforeUnmount(() => {
	trail.dispose()
	clearTimeout(nameTimer)
	window.removeEventListener('pointermove', handleMove)
	window.removeEventListener('keydown', handleKey)
	document.documentElement.classList.remove('has-wand')
})
</script>

<template>
	<div class="wand-layer">
		<div
			ref="surface"
			class="wand-layer__surface"
			aria-hidden="true"
			@pointerdown="startStroke"
			@pointerup="endStroke"
			@pointercancel="endStroke"
		>
			<canvas ref="drawing" class="wand-layer__drawing" hidden />
		</div>
		<Transition name="spell">
			<p v-if="spellName" class="wand-layer__name" role="status">
				{{ spellName }}
			</p>
		</Transition>
	</div>
	<Teleport v-if="hasMouse" to="body">
		<!-- La punta de la varita está en el origen del dibujo. -->
		<svg
			v-show="place !== 'scroll'"
			ref="wand"
			class="wand"
			viewBox="0 0 120 170"
			aria-hidden="true"
		>
			<defs>
				<linearGradient id="wand-wood" x1="0" y1="1" x2="1" y2="0">
					<stop offset="0" stop-color="#2a160a" />
					<stop offset="0.5" stop-color="#8a5a30" />
					<stop offset="1" stop-color="#3a2010" />
				</linearGradient>
				<radialGradient id="wand-tip">
					<stop offset="0" stop-color="#fff" />
					<stop
						offset="0.25"
						stop-color="#bfe0ff"
						stop-opacity="0.8"
					/>
					<stop offset="1" stop-color="#6fb0ff" stop-opacity="0" />
				</radialGradient>
			</defs>
			<path
				fill="url(#wand-wood)"
				d="M1 1 3.4.2 66 86.6l3.6-.6 3 4.4-1.4 3.4 17.4 24.6c2.6
				4 1.6 8.6-2 10.8-3.4 2-7.6.8-10-2.8L60.2 101.4l-3.4-.4-3-4.4
				1.8-3.2z"
			/>
			<circle r="17" fill="url(#wand-tip)" />
		</svg>
	</Teleport>
</template>

<style scoped>
.wand-layer,
.wand-layer__surface {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}

.wand-layer__drawing {
	width: 100%;
	height: 100%;
	pointer-events: none;
}

.wand-layer__surface {
	touch-action: none;
}

.wand-layer__name {
	position: absolute;
	inset: 20% 0 auto;
	text-align: center;
	pointer-events: none;
	font: italic 400 clamp(2rem, 6vw, 4rem) / 1.1 var(--font-old);
	color: #fff;
	text-shadow:
		0 0 1rem rgb(130 190 255 / 90%),
		0 0 3rem rgb(90 150 230 / 90%);
}

.wand {
	/* Fuera de la vista hasta el primer movimiento del mouse. */
	transform: translate(-100vw, 0);
	position: fixed;
	top: 0;
	left: 0;
	z-index: 20;
	width: 120px;
	height: 170px;
	overflow: visible;
	transform-origin: 0 0;
	pointer-events: none;
	/* En su propia capa se mueve sin volver a dibujarse. */
	will-change: transform;
}

.spell-enter-active,
.spell-leave-active {
	transition:
		opacity 0.7s,
		filter 0.7s,
		letter-spacing 1.4s;
}

.spell-enter-from {
	opacity: 0;
	filter: blur(14px);
	letter-spacing: 0.3em;
}

.spell-leave-to {
	opacity: 0;
	filter: blur(18px);
	letter-spacing: 0.15em;
}
</style>
