<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import ScrollView from './components/ScrollView.vue'
import ThresholdScreen from './components/ThresholdScreen.vue'
import { SCROLL_PATH, useJourney } from './composables/use-journey'
import { loadPortfolio } from './content/api'

const { place, loaded } = useJourney()

const probe = document.createElement('canvas')
const canShow3d = probe.getContext('webgl2') !== null
if (location.pathname === SCROLL_PATH || !canShow3d) place.value = 'scroll'

const content = loadPortfolio().then((result) => (loaded.value = result))

/**
 * El 3D pesa: solo se descarga si hace falta, a la vez que el contenido.
 * Mientras tanto ya se ve la portada.
 */
const CastleView = defineAsyncComponent({
	loader: async () => {
		const view = import('./components/CastleView.vue')
		await content
		return view
	},
	loadingComponent: ThresholdScreen,
	delay: 0,
})
</script>

<template>
	<ScrollView v-if="place === 'scroll'" :can-show-3d="canShow3d" />
	<CastleView v-else />
</template>
