<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import ScrollView from './components/ScrollView.vue'
import ThresholdScreen from './components/ThresholdScreen.vue'
import WandGlow from './components/WandGlow.vue'
import { SCROLL_PATH, useJourney } from './composables/use-journey'

const { place } = useJourney()

const probe = document.createElement('canvas')
const canShow3d = probe.getContext('webgl2') !== null
if (location.pathname === SCROLL_PATH || !canShow3d) place.value = 'scroll'

/**
 * El 3D pesa: solo se descarga si hace falta. Mientras tanto ya se ve la
 * portada, y ya se puede tocar Lumos.
 */
const CastleView = defineAsyncComponent(
	() => import('./components/CastleView.vue'),
)
</script>

<template>
	<ScrollView v-if="place === 'scroll'" :can-show-3d="canShow3d" />
	<template v-else>
		<CastleView />
		<WandGlow />
		<Transition name="fade">
			<ThresholdScreen v-if="place === 'threshold'" />
		</Transition>
	</template>
</template>
