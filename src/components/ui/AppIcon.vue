<script setup lang="ts">
/** Dibujos de los botones, en una grilla de 24 × 24. */
const ICONS = {
	back: 'M19.5 12h-15m6-6-6 6 6 6',
	left: 'm14.5 5-7 7 7 7',
	right: 'm9.5 5 7 7-7 7',
	up: 'm5 14.5 7-7 7 7',
	down: 'm5 9.5 7 7 7-7',
	close: 'm6 6 12 12m0-12L6 18',
	letter: 'M3.5 6h17v12.5h-17zm0 .5 8.5 7 8.5-7',
	spells: 'm4 20 10-10m3.5-7v5M15 5.5h5m-1 6v3m-1.5-1.5h3M8 4v3M6.5 5.5h3',
	reading: 'M6 3.5h12v17H6zM9 8h6m-6 4h6m-6 4h4',
	soundOn:
		'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11',
	soundOff: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zm12 0 5 5m0-5-5 5',
}

defineProps<{ name: keyof typeof ICONS }>()
</script>

<template>
	<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
		<path :d="ICONS[name]" />
	</svg>
</template>

<style scoped>
.icon {
	flex: none;
	width: 1.4rem;
	height: 1.4rem;
	fill: none;
	stroke: currentcolor;
	stroke-width: 1.8;
	stroke-linecap: round;
	stroke-linejoin: round;
}
</style>
