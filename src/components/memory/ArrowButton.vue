<script setup lang="ts">
defineProps<{
	direction: 'left' | 'right' | 'up' | 'down'
	label: string
}>()

const ANGLES = { left: 0, up: 90, right: 180, down: 270 }
</script>

<template>
	<button type="button" class="arrow" :aria-label="label" :title="label">
		<svg
			viewBox="0 0 24 24"
			aria-hidden="true"
			:style="{ transform: `rotate(${ANGLES[direction]}deg)` }"
		>
			<path d="m14.5 5-7 7 7 7" />
		</svg>
	</button>
</template>

<style scoped>
.arrow {
	width: 3rem;
	height: 3rem;
	border: 1px solid currentcolor;
	border-radius: 50%;
	background: var(--arrow-ground, rgb(5 11 17 / 78%));
	transition: opacity 0.3s;
}

.arrow:disabled {
	opacity: 0.35;
}

.arrow svg {
	display: block;
	width: 1.6rem;
	margin: auto;
	fill: none;
	stroke: currentcolor;
	stroke-width: 2;
	stroke-linecap: round;
	stroke-linejoin: round;
}
</style>
