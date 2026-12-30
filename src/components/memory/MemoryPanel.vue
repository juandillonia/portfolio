<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useJourney } from '../../composables/use-journey'
import { useLanguage } from '../../composables/use-language'
import AboutStop from './AboutStop.vue'
import ExperienceStop from './ExperienceStop.vue'
import HobbyStop from './HobbyStop.vue'
import ProjectStop from './ProjectStop.vue'

/** Tiempo mínimo entre dos pasos con la rueda del mouse. */
const WHEEL_PAUSE = 900
const SWIPE_DISTANCE = 60

const { memoryId, stop, stopCount, portfolio, goToStop, leaveMemory } =
	useJourney()
const { text } = useLanguage()

const panel = ref<HTMLElement>()
let lastWheel = 0
let touchStart = 0

const title = computed(() =>
	memoryId.value ? text.value.memories[memoryId.value] : '',
)

function handleWheel(event: WheelEvent) {
	// Si el texto no entra, la rueda primero lo recorre.
	const box = panel.value!
	const isOverPanel = box.contains(event.target as Node)
	const goesDown = event.deltaY > 0
	const canScroll = goesDown
		? box.scrollTop + box.clientHeight < box.scrollHeight - 2
		: box.scrollTop > 2
	if (isOverPanel && canScroll) {
		lastWheel = event.timeStamp
		return
	}
	if (event.timeStamp - lastWheel < WHEEL_PAUSE) return
	if (Math.abs(event.deltaY) < 8) return
	lastWheel = event.timeStamp
	goToStop(stop.value + (goesDown ? 1 : -1))
}

function handleKey(event: KeyboardEvent) {
	if (event.key === 'ArrowRight') goToStop(stop.value + 1)
	if (event.key === 'ArrowLeft') goToStop(stop.value - 1)
	if (event.key === 'Escape') void leaveMemory()
}

function handleSwipe(event: TouchEvent) {
	const distance = event.changedTouches[0]!.clientX - touchStart
	if (Math.abs(distance) < SWIPE_DISTANCE) return
	goToStop(stop.value + (distance < 0 ? 1 : -1))
}

onMounted(() => {
	window.addEventListener('wheel', handleWheel, { passive: true })
	window.addEventListener('keydown', handleKey)
})
onBeforeUnmount(() => {
	window.removeEventListener('wheel', handleWheel)
	window.removeEventListener('keydown', handleKey)
})
</script>

<template>
	<section class="memory" :aria-label="title">
		<div
			ref="panel"
			class="memory__panel"
			@touchstart.passive="touchStart = $event.touches[0]!.clientX"
			@touchend.passive="handleSwipe"
		>
			<Transition name="smoke" mode="out-in">
				<div :key="`${memoryId}-${stop}`" aria-live="polite">
					<ExperienceStop
						v-if="memoryId === 'experience'"
						:job="portfolio.experiences[stop]!"
					/>
					<ProjectStop
						v-else-if="memoryId === 'projects'"
						:project="portfolio.projects[stop]!"
					/>
					<HobbyStop
						v-else-if="memoryId === 'hobbies'"
						:hobby="portfolio.hobbies[stop]!"
					/>
					<AboutStop v-else :stop="stop" />
				</div>
			</Transition>
		</div>

		<footer class="memory__footer">
			<button
				type="button"
				class="memory__arrow"
				:disabled="stop === 0"
				:aria-label="text.previous"
				@click="goToStop(stop - 1)"
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="m14.5 5-7 7 7 7" />
				</svg>
			</button>
			<span class="memory__count">
				{{ stop + 1 }} {{ text.stopOf }} {{ stopCount }}
			</span>
			<button
				type="button"
				class="memory__arrow"
				:disabled="stop === stopCount - 1"
				:aria-label="text.next"
				@click="goToStop(stop + 1)"
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="m9.5 5 7 7-7 7" />
				</svg>
			</button>
			<button
				type="button"
				class="silver-button memory__leave"
				@click="leaveMemory"
			>
				{{ text.leaveMemory }}
			</button>
		</footer>
	</section>
</template>

<style scoped>
/* El texto no va en una tarjeta: flota en la tinta del borde. */
.memory {
	position: absolute;
	inset: 0 0 0 auto;
	display: flex;
	flex-direction: column;
	justify-content: center;
	gap: 1.75rem;
	width: min(46vw, 44rem);
	padding: 4.5rem var(--edge) 2rem 6rem;
	background: linear-gradient(
		to left,
		rgb(4 8 12 / 94%) 35%,
		rgb(4 8 12 / 72%) 65%,
		transparent
	);
	pointer-events: none;
}

.memory__panel,
.memory__footer {
	pointer-events: auto;
}

.memory__panel {
	overflow-y: auto;
	max-height: 72vh;
	padding-right: 0.75rem;
	scrollbar-width: thin;
	scrollbar-color: rgb(156 199 240 / 35%) transparent;
}

.memory__footer {
	display: flex;
	align-items: center;
	gap: 0.5rem;
}

.memory__count {
	min-width: 4rem;
	text-align: center;
	font-variant-numeric: lining-nums tabular-nums;
	color: var(--silver-dim);
}

.memory__arrow {
	width: 2.75rem;
	height: 2.75rem;
	border-radius: 50%;
	transition: background 0.3s;
}

.memory__arrow:hover:not(:disabled) {
	background: rgb(80 130 180 / 35%);
}

.memory__arrow:disabled {
	opacity: 0.25;
}

.memory__arrow svg {
	display: block;
	width: 1.6rem;
	margin: auto;
	fill: none;
	stroke: currentcolor;
	stroke-width: 1.6;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.memory__leave {
	margin-left: auto;
}

.smoke-enter-active,
.smoke-leave-active {
	transition:
		opacity 0.5s,
		filter 0.5s,
		transform 0.5s;
}

.smoke-enter-from,
.smoke-leave-to {
	opacity: 0;
	filter: blur(12px);
	transform: translateY(10px);
}

@media (max-width: 899px) {
	.memory {
		inset: auto 0 0;
		width: auto;
		gap: 0.6rem;
		padding: 5rem var(--edge) calc(0.75rem + env(safe-area-inset-bottom));
		background: linear-gradient(
			to top,
			rgb(4 8 12 / 95%) 62%,
			rgb(4 8 12 / 70%) 82%,
			transparent
		);
	}

	.memory__panel {
		max-height: 42vh;
	}
}
</style>
