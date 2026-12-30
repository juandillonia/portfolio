<script setup lang="ts">
import { ref } from 'vue'
import { useJourney } from '../../composables/use-journey'
import LetterForm from './LetterForm.vue'
import SealedLetter from './SealedLetter.vue'

/** Momento en que el lacre toca el sobre y en que parte la lechuza. */
const STAMP_TIME = 1500
const TAKE_OFF_TIME = 2600

const { closeLetter, dispatchOwl, experience } = useJourney()
const isSealing = ref(false)

function sealLetter() {
	isSealing.value = true
	setTimeout(() => experience.value?.audio.play('seal'), STAMP_TIME)
	setTimeout(() => void dispatchOwl(), TAKE_OFF_TIME)
}
</script>

<template>
	<section class="letter-screen">
		<SealedLetter v-if="isSealing" />
		<div v-else class="letter-screen__sheet parchment">
			<LetterForm can-cancel @sent="sealLetter" @cancel="closeLetter" />
		</div>
	</section>
</template>

<style scoped src="../../styles/parchment.css"></style>
<style scoped>
.letter-screen {
	position: absolute;
	inset: 0 0 0 auto;
	display: grid;
	align-items: center;
	width: min(50vw, 42rem);
	padding: 4rem var(--edge) 1.5rem 0;
	overflow-y: auto;
}

.letter-screen__sheet {
	padding: clamp(1.4rem, 3vw, 2.75rem);
	animation: unroll 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes unroll {
	from {
		opacity: 0;
		transform: perspective(60rem) rotateX(-38deg) translateY(3rem);
	}
}

@media (max-width: 899px) {
	.letter-screen {
		width: 100%;
		padding: 4rem 0.75rem 1rem;
		align-items: end;
	}
}
</style>
