<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
import { useWalkKeys } from '../composables/use-walk-keys'
import { Experience } from '../experience/experience'
import LetterScreen from './letter/LetterScreen.vue'
import MemoryScreen from './memory/MemoryScreen.vue'
import OfficeHotspots from './OfficeHotspots.vue'
import SpeedMeter from './SpeedMeter.vue'
import SpellBook from './SpellBook.vue'
import TopBar from './TopBar.vue'
import WandLayer from './wand/WandLayer.vue'

const canvas = ref<HTMLCanvasElement>()
const {
	place,
	experience,
	content,
	audio,
	isReady,
	isBookOpen,
	closeBook,
	goBack,
} = useJourney()
const { text } = useLanguage()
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
	experience.value = new Experience(canvas.value!, content, audio)
	window.addEventListener('resize', handleResize)
	window.addEventListener('keydown', handleKey)
	await experience.value.load()
	isReady.value = true
})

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
				v-if="place === 'traveling' && isReady"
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
