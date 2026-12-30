<script setup lang="ts">
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'

const { isReady, isMuted, portfolio, enterCastle, setMuted } = useJourney()
const { text, translate } = useLanguage()
</script>

<template>
	<section class="threshold">
		<h1 class="threshold__name">{{ portfolio.profile.name }}</h1>
		<p class="threshold__role">{{ translate(portfolio.profile.role) }}</p>
		<p class="threshold__invitation">{{ text.invitation }}</p>

		<button
			v-if="isReady"
			class="button button--primary threshold__lumos"
			type="button"
			@click="enterCastle(!isMuted)"
		>
			{{ text.lumos }}
		</button>
		<p v-else class="threshold__loading" role="status">
			{{ text.loading }}
		</p>
		<p class="threshold__hint" :class="{ 'is-visible': isReady }">
			{{ text.lumosHint }}
		</p>
		<label class="threshold__sound">
			<input
				type="checkbox"
				:checked="!isMuted"
				@change="setMuted(!isMuted)"
			/>
			{{ text.withSound }}
		</label>
	</section>
</template>

<style scoped>
.threshold {
	position: absolute;
	inset: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 5rem var(--edge) 3rem;
	text-align: center;
	pointer-events: none;
	background: radial-gradient(
		ellipse at center,
		rgb(5 9 13 / 60%),
		transparent 70%
	);
}

.threshold__name {
	font: 500 clamp(2rem, 6.4vw, 4.75rem) / 1.08 var(--font-title);
	letter-spacing: 0.02em;
	text-wrap: balance;
	text-shadow: 0 0 2.5rem rgb(156 199 240 / 35%);
}

.threshold__role {
	margin-top: 0.75rem;
	font-size: 1.25rem;
	color: var(--silver-dim);
}

.threshold__invitation {
	margin-top: clamp(1.5rem, 5vh, 3.5rem);
	font: italic 400 clamp(1.3rem, 2.6vw, 1.75rem) / 1.35 var(--font-old);
	text-wrap: balance;
}

.threshold__lumos {
	position: relative;
	min-height: 4.25rem;
	margin: 1.25rem 0 0.75rem;
	padding: 0 3.25rem;
	font: 700 clamp(1.9rem, 4vw, 2.5rem) / 1 var(--font-title);
	pointer-events: auto;
}

/* La luz va en su propia capa: solo cambia su opacidad, sin repintar. */
.threshold__lumos::after {
	position: absolute;
	inset: 0;
	border-radius: inherit;
	content: '';
	box-shadow: 0 0 3rem 0.4rem rgb(150 200 255 / 60%);
	opacity: 0;
	pointer-events: none;
	animation: lumos-pulse 3.2s ease-in-out infinite;
}

.threshold__loading {
	height: 6.25rem;
	font: italic 400 1.25rem / 6.25rem var(--font-old);
	color: var(--silver-dim);
	animation: loading-pulse 1.8s ease-in-out infinite;
}

.threshold__hint {
	color: var(--silver-dim);
	opacity: 0;
	transition: opacity 0.6s;
}

.threshold__hint.is-visible {
	opacity: 1;
}

.threshold__sound {
	display: inline-flex;
	align-items: center;
	gap: 0.6rem;
	min-height: 2.75rem;
	margin-top: 1rem;
	pointer-events: auto;
	cursor: pointer;
}

.threshold__sound input {
	width: 1.1rem;
	height: 1.1rem;
	accent-color: var(--moon);
}

/* La luz del botón respira, sin apagar el texto. */
@keyframes lumos-pulse {
	50% {
		opacity: 1;
	}
}

@keyframes loading-pulse {
	50% {
		opacity: 0.6;
	}
}
</style>
