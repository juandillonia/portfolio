<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useJourney } from '../../composables/use-journey'
import { useLanguage } from '../../composables/use-language'
import AppIcon from '../ui/AppIcon.vue'
import AboutStop from './AboutStop.vue'
import ArrowButton from './ArrowButton.vue'
import ExperienceStop from './ExperienceStop.vue'
import HobbyStop from './HobbyStop.vue'
import ProjectStop from './ProjectStop.vue'

const { memoryId, stop, stopCount, portfolio, openStop, closeStop } =
	useJourney()
const { text } = useLanguage()

const page = ref<HTMLElement>()
/** Mientras el pergamino se va, sigue mostrando lo último que se leyó. */
const current = ref(stop.value ?? 0)
const isFirst = computed(() => current.value === 0)
const isLast = computed(() => current.value === stopCount.value - 1)

watch(stop, (index) => {
	if (index === null) return
	current.value = index
	page.value!.scrollTop = 0
})
</script>

<template>
	<div class="sheet parchment" @wheel.stop>
		<div ref="page" class="sheet__page" aria-live="polite">
			<ExperienceStop
				v-if="memoryId === 'experience'"
				:job="portfolio.experiences[current]!"
			/>
			<ProjectStop
				v-else-if="memoryId === 'projects'"
				:project="portfolio.projects[current]!"
			/>
			<HobbyStop
				v-else-if="memoryId === 'hobbies'"
				:hobby="portfolio.hobbies[current]!"
			/>
			<AboutStop v-else :stop="current" />
		</div>

		<footer class="sheet__footer">
			<ArrowButton
				direction="left"
				:label="text.previous"
				:disabled="isFirst"
				@click="openStop(current - 1)"
			/>
			<ArrowButton
				direction="right"
				:label="text.next"
				:disabled="isLast"
				@click="openStop(current + 1)"
			/>
			<button
				type="button"
				class="button button--secondary sheet__close"
				@click="closeStop"
			>
				<AppIcon name="close" />
				{{ text.close }}
			</button>
		</footer>
	</div>
</template>

<style scoped src="../../styles/parchment.css"></style>
<style scoped>
.sheet {
	position: absolute;
	top: calc(50% + 1.75rem);
	right: var(--edge);
	translate: 0 -50%;
	display: flex;
	flex-direction: column;
	width: min(48vw, 46rem);
	max-height: calc(100dvh - 7.5rem);
	padding: clamp(1.5rem, 3.2vw, 3rem);
	pointer-events: auto;
}

.sheet__page {
	overflow-y: auto;
	min-height: 0;
	padding-right: 0.75rem;
	scrollbar-width: thin;
	scrollbar-color: rgb(80 48 16 / 55%) transparent;
}

.sheet__footer {
	display: flex;
	gap: 0.75rem;
	align-items: center;
	padding-top: 1.25rem;
}

.sheet__close {
	margin-left: auto;
}

@media (max-width: 899px) {
	.sheet {
		inset: auto 0.5rem calc(0.5rem + env(safe-area-inset-bottom));
		translate: none;
		width: auto;
		max-height: 60dvh;
		padding: 1.5rem 1.25rem 1.1rem;
	}
}
</style>
