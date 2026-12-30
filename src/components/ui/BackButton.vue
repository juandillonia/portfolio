<script setup lang="ts">
import { computed } from 'vue'
import { useJourney } from '../../composables/use-journey'
import { useLanguage } from '../../composables/use-language'
import AppIcon from './AppIcon.vue'

/** Siempre arriba a la izquierda, y dice a dónde lleva. */
const { place, stop, goBack } = useJourney()
const { text } = useLanguage()

const destination = computed(() => {
	if (place.value === 'scroll') return text.value.backTo.castle
	if (place.value === 'letter') return text.value.backTo.office
	if (place.value !== 'memory') return ''
	return stop.value === null
		? text.value.backTo.office
		: text.value.backTo.memory
})
</script>

<template>
	<button
		v-if="destination"
		type="button"
		class="button button--secondary back"
		:aria-label="`${text.back} ${destination}`"
		@click="goBack"
	>
		<AppIcon name="back" />
		<span>
			{{ text.back }}
			<span class="back__destination">{{ destination }}</span>
		</span>
	</button>
</template>

<style scoped>
.back {
	padding-inline: 0.9rem 1.2rem;
	font-weight: 600;
}

@media (width < 40rem) {
	.back__destination {
		display: none;
	}
}
</style>
