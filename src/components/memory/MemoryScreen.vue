<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useJourney } from '../../composables/use-journey'
import { useLanguage } from '../../composables/use-language'
import { HAS_KEYBOARD } from '../../composables/use-walk-keys'
import type { HotspotId } from '../../experience/experience'
import ArrowButton from './ArrowButton.vue'
import MemorySheet from './MemorySheet.vue'

/** Cuánto se avanza por cada unidad de la rueda del mouse. */
const WHEEL_STEP = 0.0025
/** En estos recuerdos hay que caminar para llegar a todo. */
const LONG_MEMORIES = ['experience', 'projects']

const {
	memoryId,
	stop,
	steps,
	stopCount,
	portfolio,
	experience,
	openStop,
	closeStop,
	walk,
	leaveMemory,
} = useJourney()
const { text, translate } = useLanguage()

/** Habilidad bajo la varita, en el espejo. */
const detail = ref<number | null>(null)

/** Nombre de cada objeto que se puede tocar. */
const labels = computed(() => {
	const { experiences, projects, hobbies } = portfolio.value
	switch (memoryId.value) {
		case 'experience':
			return experiences.map((job) => job.company)
		case 'projects':
			return projects.map((project) => translate(project.name))
		case 'hobbies':
			return hobbies.map((hobby) => translate(hobby.name))
		default:
			return [text.value.whoIAm, text.value.skills, text.value.education]
	}
})

const skills = computed(() =>
	portfolio.value.skills.flatMap((group) => translate(group.items)),
)
const canWalk = computed(() => LONG_MEMORIES.includes(memoryId.value ?? ''))

const hint = computed(() => {
	if (stop.value === null) {
		const invitation = text.value.memoryHints[memoryId.value!]
		if (!HAS_KEYBOARD) return invitation
		return `${invitation}. ${text.value.walkKeys}`
	}
	if (memoryId.value === 'hobbies') return text.value.patronusHint
	const isStars = memoryId.value === 'about' && stop.value === 1
	return isStars ? text.value.starsHint : ''
})

/** Le pide al 3D que mantenga la etiqueta pegada a su objeto. */
function track(id: HotspotId) {
	return (element: Element | ComponentPublicInstance | null) =>
		experience.value?.trackHotspot(id, element as HTMLElement | null)
}

function handleWheel(event: WheelEvent) {
	walk(event.deltaY * WHEEL_STEP)
}

function handleKey(event: KeyboardEvent) {
	const isReading = stop.value !== null
	if (event.key === 'Escape') {
		if (isReading) closeStop()
		else void leaveMemory()
	}
	if (!isReading) return
	if (event.key === 'ArrowRight') openStop(stop.value! + 1)
	if (event.key === 'ArrowLeft') openStop(stop.value! - 1)
}

onMounted(() => {
	window.addEventListener('wheel', handleWheel, { passive: true })
	window.addEventListener('keydown', handleKey)
	experience.value!.onDetail = (index) => (detail.value = index)
})
onBeforeUnmount(() => {
	window.removeEventListener('wheel', handleWheel)
	window.removeEventListener('keydown', handleKey)
	experience.value!.onDetail = () => {}
})
</script>

<template>
	<section class="memory" :aria-label="text.memories[memoryId!]">
		<div class="memory__labels" :class="{ 'is-hidden': stop !== null }">
			<div
				v-for="(label, index) in labels"
				:key="index"
				:ref="track(`stop-${index}`)"
				class="memory__spot"
			>
				<button
					type="button"
					class="label memory__label"
					:tabindex="stop === null ? 0 : -1"
					@click="openStop(index)"
					@focus="experience?.highlightStop(index)"
				>
					{{ label }}
				</button>
			</div>
		</div>

		<div
			v-show="detail !== null"
			:ref="track('detail')"
			class="memory__spot"
		>
			<p class="label memory__detail">{{ skills[detail ?? 0] }}</p>
		</div>

		<Transition name="sheet">
			<MemorySheet v-if="stop !== null" />
		</Transition>

		<footer class="memory__footer" :class="{ 'is-reading': stop !== null }">
			<p v-if="hint" class="label memory__hint">{{ hint }}</p>
			<div v-if="stop === null" class="memory__actions">
				<template v-if="canWalk">
					<ArrowButton
						direction="down"
						:label="text.walkBack"
						:disabled="steps <= 0"
						@click="walk(-1)"
					/>
					<ArrowButton
						direction="up"
						:label="text.walkOn"
						:disabled="steps >= stopCount - 1"
						@click="walk(1)"
					/>
				</template>
				<button
					type="button"
					class="silver-button"
					@click="leaveMemory"
				>
					{{ text.leaveMemory }}
				</button>
			</div>
		</footer>
	</section>
</template>

<style scoped>
.memory {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

.memory__labels {
	transition: opacity 0.5s;
}

.memory__labels.is-hidden {
	opacity: 0;
}

.memory__spot {
	position: absolute;
	top: 0;
	left: 0;
	width: 0;
	height: 0;
	/* En su propia capa se mueve sin volver a dibujarse. */
	will-change: transform;
}

.memory__label {
	position: absolute;
	transform: translate(-50%, -50%);
	pointer-events: auto;
}

.is-hidden .memory__label {
	pointer-events: none;
}

.memory__detail {
	position: absolute;
	transform: translate(-50%, -3.4rem);
}

.memory__footer {
	position: absolute;
	inset: auto var(--edge) calc(1.25rem + env(safe-area-inset-bottom));
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem 1.5rem;
}

.memory__actions {
	display: flex;
	gap: 0.75rem;
	margin-left: auto;
	pointer-events: auto;
}

@media (max-width: 899px) {
	.memory__footer {
		justify-content: center;
	}

	/* Mientras se lee, el pergamino ocupa la parte de abajo. */
	.memory__footer.is-reading {
		inset: calc(4rem + env(safe-area-inset-top)) var(--edge) auto;
	}

	.memory__hint {
		white-space: normal;
		text-align: center;
	}

	.memory__actions {
		margin: 0 auto;
	}
}

.sheet-enter-active,
.sheet-leave-active {
	transition:
		opacity 0.6s,
		filter 0.6s,
		transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.sheet-enter-from,
.sheet-leave-to {
	opacity: 0;
	filter: blur(14px);
	transform: translateY(2rem) scale(0.96);
}
</style>
