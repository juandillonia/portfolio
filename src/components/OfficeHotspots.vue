<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
import { HAS_KEYBOARD } from '../composables/use-walk-keys'
import AppIcon from './ui/AppIcon.vue'
import type { MemoryId } from '../content/types'
import type { HotspotId } from '../experience/experience'

const MEMORIES: MemoryId[] = ['experience', 'projects', 'hobbies', 'about']

const { place, experience, enterMemory, openLetter } = useJourney()
const { text } = useLanguage()

/** Le pide al 3D que mantenga la etiqueta pegada a su objeto. */
function track(id: HotspotId) {
	return (element: Element | ComponentPublicInstance | null) => {
		experience.value?.trackHotspot(id, element as HTMLElement | null)
	}
}
</script>

<template>
	<section
		v-if="experience"
		class="hotspots"
		:class="{ 'is-visible': place === 'office' }"
		:inert="place !== 'office'"
	>
		<div v-for="id in MEMORIES" :key="id" :ref="track(id)" class="hotspot">
			<button
				type="button"
				class="hotspot__button"
				@click="enterMemory(id)"
				@pointerenter="experience.highlightVial(id)"
				@pointerleave="experience.highlightVial(null)"
				@focus="experience.highlightVial(id)"
				@blur="experience.highlightVial(null)"
			>
				<span class="choice">{{ text.memories[id] }}</span>
			</button>
		</div>
		<div :ref="track('owl')" class="hotspot hotspot--owl">
			<button type="button" class="hotspot__button" @click="openLetter">
				<span class="button button--primary">
					<AppIcon name="letter" />
					{{ text.owl }}
				</span>
			</button>
		</div>
		<p class="hotspots__hint">
			{{ text.officeHint }}
			<span>
				{{ text.wandHint
				}}<template v-if="HAS_KEYBOARD">. {{ text.walkKeys }}</template>
			</span>
		</p>
	</section>
</template>

<style scoped>
.hotspots {
	position: absolute;
	inset: 0;
	pointer-events: none;
	opacity: 0;
	transition: opacity 0.5s;
}

.hotspots.is-visible {
	opacity: 1;
}

.hotspot {
	position: absolute;
	top: 0;
	left: 0;
	width: 0;
	height: 0;
	/* En su propia capa se mueve sin volver a dibujarse. */
	will-change: transform;
}

/* El área de clic sube para abarcar también el frasco. */
.hotspot__button {
	position: absolute;
	left: 0;
	bottom: -2.2rem;
	min-width: 6.5rem;
	padding: 6rem 0 0;
	transform: translateX(-50%);
}

.hotspot--owl .hotspot__button {
	padding-top: 9rem;
}

/* La lechuza está cerca del borde: el botón se corre para entrar. */
@media (width < 40rem) {
	.hotspot--owl .hotspot__button {
		transform: translateX(-72%);
	}

	.hotspot--owl .button {
		padding-inline: 1.1rem;
		font-size: 1.15rem;
	}
}

.is-visible .hotspot__button {
	pointer-events: auto;
}

.hotspots__hint {
	position: absolute;
	inset: auto var(--edge) calc(1.4rem + env(safe-area-inset-bottom));
	text-align: center;
	font-size: 1.35rem;
	font-weight: 500;
	text-shadow:
		0 0 0.4rem #000,
		0 0 1.2rem #000;
	text-wrap: balance;
}

.hotspots__hint span {
	display: block;
	font-size: 1.15rem;
}
</style>
