<script setup lang="ts">
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'

const { isReady, isMuted, portfolio, enterCastle, setMuted } = useJourney()
const { text, translate } = useLanguage()

// El sonido viene marcado; recién suena después del primer clic.
isMuted.value = false
</script>

<template>
	<section class="threshold">
		<h1 class="threshold__name">{{ portfolio.profile.name }}</h1>
		<p class="threshold__role">{{ translate(portfolio.profile.role) }}</p>
		<p class="threshold__invitation">{{ text.invitation }}</p>

		<button
			v-if="isReady"
			class="threshold__lumos"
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

.threshold__lumos,
.threshold__loading {
	min-height: 5rem;
	margin-top: 0.75rem;
	padding: 0 2.5rem;
	font: 700 clamp(2.4rem, 5vw, 3.4rem) / 5rem var(--font-title);
}

.threshold__lumos {
	pointer-events: auto;
	color: #fff;
	text-shadow:
		0 0 0.35em rgb(190 222 255 / 85%),
		0 0 1.2em rgb(110 170 240 / 75%);
	animation: lumos-pulse 3.2s ease-in-out infinite;
	transition: letter-spacing 0.6s;
}

.threshold__lumos:hover {
	letter-spacing: 0.12em;
}

.threshold__loading {
	font: italic 400 1.25rem / 5rem var(--font-old);
	color: var(--silver-dim);
	animation: lumos-pulse 1.8s ease-in-out infinite;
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

@keyframes lumos-pulse {
	50% {
		opacity: 0.6;
	}
}
</style>
