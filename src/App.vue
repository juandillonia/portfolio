<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue'
import { useJourney } from './composables/use-journey'
import { SCROLL_PATH } from './composables/use-journey'
import { loadPortfolio } from './content/api'
import ScrollView from './components/ScrollView.vue'

/** El 3D pesa: solo se descarga si hace falta. */
const CastleView = defineAsyncComponent(
	() => import('./components/CastleView.vue'),
)

const { place, loaded } = useJourney()
const canShow3d = ref(true)

onMounted(async () => {
	const probe = document.createElement('canvas')
	canShow3d.value = probe.getContext('webgl2') !== null
	const wantsScroll = location.pathname === SCROLL_PATH
	if (wantsScroll || !canShow3d.value) place.value = 'scroll'
	loaded.value = await loadPortfolio()
})
</script>

<template>
	<template v-if="loaded">
		<ScrollView v-if="place === 'scroll'" :can-show-3d="canShow3d" />
		<CastleView v-else />
	</template>
</template>
