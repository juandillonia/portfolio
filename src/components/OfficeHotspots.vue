<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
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
				{{ text.memories[id] }}
			</button>
		</div>
		<div :ref="track('owl')" class="hotspot hotspot--owl">
			<button type="button" class="hotspot__button" @click="openLetter">
				{{ text.owl }}
			</button>
		</div>
		<p class="hotspots__hint">
			{{ text.officeHint }}
			<span>{{ text.wandHint }}</span>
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
}

/* El área de clic sube para abarcar también el frasco. */
.hotspot__button {
	position: absolute;
	left: 0;
	bottom: -2.2rem;
	min-width: 6.5rem;
	padding: 6.5rem 0.4rem 0.4rem;
	transform: translateX(-50%);
	font: italic 400 clamp(1.05rem, 1.5vw, 1.35rem) / 1.15 var(--font-old);
	text-shadow:
		0 0 0.5rem #000,
		0 0 1.2rem #000,
		0 1px 2px #000;
	transition:
		color 0.3s,
		text-shadow 0.3s;
}

.hotspot--owl .hotspot__button {
	padding-top: 9rem;
}

.is-visible .hotspot__button {
	pointer-events: auto;
}

.hotspot__button:hover,
.hotspot__button:focus-visible {
	color: #fff;
	text-shadow:
		0 0 0.6rem rgb(130 190 255 / 90%),
		0 0 1.6rem rgb(90 150 230 / 90%);
}

.hotspots__hint {
	position: absolute;
	inset: auto var(--edge) calc(1.4rem + env(safe-area-inset-bottom));
	text-align: center;
	text-shadow: 0 0 0.6rem #000;
	text-wrap: balance;
}

.hotspots__hint span {
	display: block;
	color: var(--silver-dim);
	font-size: 1rem;
}
</style>
