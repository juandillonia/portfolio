<script setup lang="ts">
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'

/**
 * La luz de la varita, apenas se toca Lumos. Si el despacho todavía se está
 * preparando, tapa esa espera; cuando está listo, se funde con él.
 */
const { place, isReady } = useJourney()
const { text } = useLanguage()
</script>

<template>
	<Transition name="glow">
		<div
			v-if="place === 'traveling' && !isReady"
			class="glow"
			role="status"
			:aria-label="text.loading"
		>
			<span class="glow__halo" />
			<span class="glow__tip" />
		</div>
	</Transition>
</template>

<style scoped>
.glow {
	position: fixed;
	inset: 0;
	overflow: hidden;
	pointer-events: none;
}

/* Solo cambian la escala y la opacidad: siguen fluidas mientras carga. */
.glow__halo,
.glow__tip {
	position: absolute;
	top: calc(50% - var(--size) / 2);
	left: calc(50% - var(--size) / 2);
	width: var(--size);
	height: var(--size);
	border-radius: 50%;
}

.glow__halo {
	--size: 130vmax;

	background: radial-gradient(
		circle,
		rgb(190 222 255 / 55%),
		rgb(96 150 220 / 22%) 28%,
		transparent 65%
	);
	animation:
		glow-open 1.6s cubic-bezier(0.16, 1, 0.3, 1) both,
		glow-breathe 2.6s 1.6s ease-in-out infinite;
}

.glow__tip {
	--size: 5rem;

	background: radial-gradient(circle, #fff 12%, rgb(191 224 255 / 0%) 68%);
	animation: glow-open 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.glow-leave-active {
	transition: opacity 0.9s;
}

.glow-leave-to {
	opacity: 0;
}

@keyframes glow-open {
	from {
		opacity: 0;
		transform: scale(0.05);
	}
}

@keyframes glow-breathe {
	50% {
		opacity: 0.72;
		transform: scale(1.06);
	}
}
</style>
