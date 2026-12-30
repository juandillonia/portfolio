<script setup lang="ts">
import { computed } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
import AppIcon from './ui/AppIcon.vue'
import BackButton from './ui/BackButton.vue'

/** A la izquierda, volver. A la derecha, las utilidades. */
const { place, isMuted, setMuted, openScroll, openBook } = useJourney()
const { language, text, toggleLanguage } = useLanguage()
const isInside = computed(() => place.value !== 'threshold')
</script>

<template>
	<nav class="top-bar">
		<BackButton />
		<span class="top-bar__gap" />
		<button
			type="button"
			class="button button--quiet"
			:aria-label="text.skipToScroll"
			@click="openScroll"
		>
			<AppIcon name="reading" />
			<span :class="{ 'top-bar__text': isInside }">
				{{ text.skipToScroll }}
			</span>
		</button>
		<template v-if="isInside">
			<button
				type="button"
				class="button button--quiet"
				:aria-label="text.spellBook"
				@click="openBook"
			>
				<AppIcon name="spells" />
				<span class="top-bar__text">{{ text.spellBook }}</span>
			</button>
			<button
				type="button"
				class="button button--quiet"
				:aria-label="isMuted ? text.soundOn : text.soundOff"
				@click="setMuted(!isMuted)"
			>
				<AppIcon :name="isMuted ? 'soundOff' : 'soundOn'" />
			</button>
		</template>
		<button
			type="button"
			class="button button--quiet"
			:lang="language === 'es' ? 'en' : 'es'"
			:aria-label="text.otherLanguage"
			@click="toggleLanguage"
		>
			{{ language === 'es' ? 'EN' : 'ES' }}
		</button>
	</nav>
</template>

<style scoped>
.top-bar {
	position: absolute;
	inset: 0 0 auto;
	display: flex;
	align-items: center;
	gap: clamp(0rem, 1vw, 0.75rem);
	padding: calc(0.6rem + env(safe-area-inset-top)) var(--edge) 1.5rem;
	background: linear-gradient(rgb(5 9 13 / 85%), transparent);
	pointer-events: none;
}

.top-bar__gap {
	flex: 1;
}

.top-bar .button {
	pointer-events: auto;
}

/* Lo secundario se ve más apagado que "Volver". */
.top-bar .button--quiet {
	color: #c3d1dc;
	font-size: 1.05rem;
}

/* Sin lugar, quedan los dibujos. */
@media (width < 60rem) {
	.top-bar__text {
		display: none;
	}
}
</style>
