<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Experience } from '../experience/experience'

/**
 * Medidor de fluidez. Se ve solo si la dirección termina en `?medir`: sirve
 * para saber cómo anda la página en un equipo de verdad.
 */
const props = defineProps<{ experience: Experience }>()

/** Un tirón que se nota: tres cuadros perdidos seguidos (ms). */
const STUTTER = 50
const ROUND = 1000

const report = ref('Midiendo…')
let frames: number[] = []
let stutters = 0
let worst = 0
let last = performance.now()
let roundStart = last
let request = 0

function measure(now: number) {
	const elapsed = now - last
	last = now
	frames.push(elapsed)
	if (elapsed > STUTTER) stutters++
	worst = Math.max(worst, elapsed)
	if (now - roundStart > ROUND) summarize(now)
	request = requestAnimationFrame(measure)
}

function summarize(now: number) {
	const perSecond = (frames.length * 1000) / (now - roundStart)
	const { gpu, quality, size, lowered, isLoading } =
		props.experience.describe()
	report.value = [
		`${perSecond.toFixed(0)} cuadros por segundo`,
		`${stutters} tirones, el peor de ${worst.toFixed(0)} ms`,
		`calidad ${quality}, ${size}, bajó ${lowered} veces`,
		isLoading ? 'preparando recuerdos' : 'todo cargado',
		gpu,
	].join('\n')
	frames = []
	roundStart = now
}

onMounted(() => (request = requestAnimationFrame(measure)))
onBeforeUnmount(() => cancelAnimationFrame(request))
</script>

<template>
	<pre class="speed-meter">{{ report }}</pre>
</template>

<style scoped>
.speed-meter {
	position: fixed;
	bottom: 0.5rem;
	left: 0.5rem;
	z-index: 90;
	max-width: calc(100vw - 1rem);
	margin: 0;
	padding: 0.5rem 0.75rem;
	font: 0.8rem / 1.4 monospace;
	color: #fff;
	white-space: pre-wrap;
	pointer-events: none;
	background: rgb(0 0 0 / 75%);
	border-radius: 0.5rem;
}
</style>
