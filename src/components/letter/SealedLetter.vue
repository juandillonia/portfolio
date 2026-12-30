<script setup lang="ts">
import { useLanguage } from '../../composables/use-language'
import { IS_PREVIEW } from '../../content/api'

const { text } = useLanguage()
</script>

<template>
	<div class="sealed" role="status">
		<div class="envelope" aria-hidden="true">
			<div class="envelope__back" />
			<div class="envelope__sheet" />
			<div class="envelope__front" />
			<div class="envelope__flap" />
			<div class="envelope__seal">JC</div>
		</div>
		<p class="sealed__text">{{ text.letterSent }}</p>
		<p>{{ IS_PREVIEW ? text.letterPreview : text.letterSentDetail }}</p>
	</div>
</template>

<style scoped>
.sealed {
	display: grid;
	justify-items: center;
	text-align: center;
	text-shadow: 0 0 0.8rem #000;
}

.sealed__text {
	margin-top: 1.5rem;
	font: italic 400 1.6rem / 1.3 var(--font-old);
}

.envelope {
	--w: min(20rem, 70vw);
	position: relative;
	width: var(--w);
	height: calc(var(--w) * 0.62);
	perspective: 50rem;
	animation: envelope-away 0.8s 1.9s ease-in forwards;
}

.envelope > * {
	position: absolute;
	inset: 0;
}

.envelope__back {
	background: #a88a52;
}

/* La hoja baja y queda adentro del sobre. */
.envelope__sheet {
	inset: 4% 5%;
	background: var(--parchment);
	animation: sheet-in 0.8s ease-in-out both;
}

.envelope__front {
	background: linear-gradient(160deg, #dcc692, #c4a970);
	clip-path: polygon(0 0, 50% 52%, 100% 0, 100% 100%, 0 100%);
}

.envelope__flap {
	background: linear-gradient(#cdb37a, #d8c08b);
	clip-path: polygon(0 0, 100% 0, 50% 62%);
	transform-origin: top;
	animation: flap-close 0.7s 0.7s ease-in-out both;
}

.envelope__seal {
	inset: 41% auto auto 50%;
	display: grid;
	place-items: center;
	width: 3.6rem;
	height: 3.6rem;
	margin-left: -1.8rem;
	border-radius: 47% 53% 51% 49% / 52% 48% 53% 47%;
	font: 700 1.2rem var(--font-title);
	color: #5d070c;
	text-shadow: 0 1px 0 rgb(255 170 160 / 50%);
	background: radial-gradient(circle at 35% 28%, #c4343a, var(--wax) 60%);
	box-shadow:
		inset 0 0 0 5px rgb(90 5 10 / 45%),
		0 2px 6px rgb(0 0 0 / 50%);
	animation: seal-stamp 0.35s 1.35s cubic-bezier(0.3, 0, 0.3, 1.5) both;
}

@keyframes sheet-in {
	from {
		transform: translateY(-85%);
	}
}

@keyframes flap-close {
	from {
		transform: rotateX(180deg);
	}
}

@keyframes seal-stamp {
	from {
		opacity: 0;
		transform: scale(2.4);
	}
}

/* Sale volando hacia las garras de la lechuza. */
@keyframes envelope-away {
	to {
		opacity: 0;
		transform: translate(-60%, -30%) rotate(-14deg) scale(0.12);
	}
}
</style>
