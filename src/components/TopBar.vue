<script setup lang="ts">
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'

defineEmits<{ openSpells: [] }>()

const { place, isMuted, setMuted, openScroll } = useJourney()
const { language, text, toggleLanguage } = useLanguage()
</script>

<template>
	<nav class="top-bar">
		<button type="button" class="top-bar__item" @click="openScroll">
			{{ text.skipToScroll }}
		</button>
		<span class="top-bar__gap" />
		<template v-if="place !== 'threshold'">
			<button
				type="button"
				class="top-bar__item"
				@click="$emit('openSpells')"
			>
				{{ text.spellBook }}
			</button>
			<button
				type="button"
				class="top-bar__item top-bar__sound"
				:aria-label="isMuted ? text.soundOn : text.soundOff"
				@click="setMuted(!isMuted)"
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
					<path v-if="isMuted" d="m16 9.5 5 5m0-5-5 5" />
					<path
						v-else
						d="M15.5 9a4 4 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11"
					/>
				</svg>
			</button>
		</template>
		<button
			type="button"
			class="top-bar__item"
			:lang="language === 'es' ? 'en' : 'es'"
			@click="toggleLanguage"
		>
			{{ text.otherLanguage }}
		</button>
	</nav>
</template>

<style scoped>
.top-bar {
	position: absolute;
	inset: 0 0 auto;
	display: flex;
	align-items: center;
	gap: clamp(0.75rem, 2.4vw, 2rem);
	padding: calc(0.6rem + env(safe-area-inset-top)) var(--edge) 1.5rem;
	background: linear-gradient(rgb(5 9 13 / 85%), transparent);
	pointer-events: none;
}

.top-bar__gap {
	flex: 1;
}

.top-bar__item {
	min-height: 2.75rem;
	pointer-events: auto;
	font-size: 1.15rem;
	font-weight: 500;
	text-shadow: 0 1px 0.5rem #000;
	text-decoration: underline transparent;
	text-underline-offset: 0.35em;
	transition: text-decoration-color 0.3s;
	white-space: nowrap;
}

.top-bar__item:hover {
	text-decoration-color: var(--moon);
}

.top-bar__sound {
	min-width: 2.75rem;
}

.top-bar__sound svg {
	display: block;
	width: 1.5rem;
	margin: auto;
	fill: none;
	stroke: currentcolor;
	stroke-width: 1.5;
	stroke-linecap: round;
	stroke-linejoin: round;
}

@media (width < 30rem) {
	.top-bar {
		gap: 0.25rem;
	}

	.top-bar__item {
		font-size: 1rem;
	}
}
</style>
