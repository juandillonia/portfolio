<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
import { useWalkKeys } from '../composables/use-walk-keys'
import { Experience } from '../experience/experience'
import LetterScreen from './letter/LetterScreen.vue'
import MemoryScreen from './memory/MemoryScreen.vue'
import OfficeHotspots from './OfficeHotspots.vue'
import SpeedMeter from './SpeedMeter.vue'
import SpellBook from './SpellBook.vue'
import ThresholdScreen from './ThresholdScreen.vue'
import TopBar from './TopBar.vue'
import WandLayer from './wand/WandLayer.vue'

const canvas = ref<HTMLCanvasElement>()
const { place, experience, portfolio, isReady, isBookOpen, closeBook, goBack } =
	useJourney()
const { text, language } = useLanguage()
useWalkKeys()

/** Con `?medir` en la dirección se ve qué tan fluido va. */
const isMeasuring = new URLSearchParams(location.search).has('medir')

function handleResize() {
	experience.value?.resize()
}

function handleKey(event: KeyboardEvent) {
	if (event.key === 'Escape') goBack()
}

onMounted(async () => {
	// Las tapas y los estandartes se dibujan con esta letra.
	await document.fonts.load('700 40px Cinzel')
	experience.value = new Experience(canvas.value!, portfolio.value)
	experience.value.audio.setLanguage(language.value)
	window.addEventListener('resize', handleResize)
	window.addEventListener('keydown', handleKey)
	await experience.value.load()
	isReady.value = true
})

/** La voz de los hechizos habla el idioma del sitio. */
watch(language, (value) => experience.value?.audio.setLanguage(value))

onBeforeUnmount(() => {
	window.removeEventListener('resize', handleResize)
	window.removeEventListener('keydown', handleKey)
	experience.value?.setPaused(true)
})
</script>

<template>
	<main class="castle">
		<canvas ref="canvas" class="castle__canvas" aria-hidden="true" />
		<WandLayer />

		<Transition name="fade">
			<ThresholdScreen v-if="place === 'threshold'" />
		</Transition>
		<OfficeHotspots />
		<Transition name="fade">
			<MemoryScreen v-if="place === 'memory'" />
		</Transition>
		<Transition name="fade">
			<LetterScreen v-if="place === 'letter'" />
		</Transition>
		<Transition name="fade">
			<SpellBook v-if="isBookOpen" @close="closeBook" />
		</Transition>

		<TopBar />
		<SpeedMeter v-if="isMeasuring && experience" :experience="experience" />
		<Transition name="fade">
			<button
				v-if="place === 'traveling'"
				class="button button--secondary castle__skip"
				type="button"
				@click="experience?.hurry()"
			>
				{{ text.skip }}
			</button>
		</Transition>
	</main>
</template>

<style scoped>
.castle {
	position: fixed;
	inset: 0;
	overflow: hidden;
}

.castle__canvas {
	display: block;
	width: 100%;
	height: 100%;
}

.castle__skip {
	position: absolute;
	right: var(--edge);
	bottom: calc(var(--edge) + env(safe-area-inset-bottom));
}
</style>
