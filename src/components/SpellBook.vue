<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
import { SPELLS, type Spell, type SpellId } from '../experience/spells/spells'

const emit = defineEmits<{ close: [] }>()
const { castSpell } = useJourney()
const { text } = useLanguage()
const dialog = ref<HTMLDialogElement>()

function toPath(gesture: Spell['gesture']) {
	return `M${gesture.map(([x, y]) => `${x} ${y}`).join('L')}`
}

function choose(id: SpellId) {
	emit('close')
	castSpell(id)
}

onMounted(() => dialog.value!.show())
</script>

<template>
	<div class="book-backdrop" @click.self="emit('close')">
		<dialog
			ref="dialog"
			class="book parchment"
			aria-labelledby="book-title"
			@keydown.esc="emit('close')"
		>
			<header class="book__header">
				<h2 id="book-title" class="book__title">
					{{ text.spellBook }}
				</h2>
				<p>{{ text.spellsIntro }}</p>
			</header>
			<ul class="book__spells">
				<li v-for="spell in SPELLS" :key="spell.id">
					<button
						type="button"
						class="spell"
						@click="choose(spell.id)"
					>
						<svg viewBox="0 0 100 100" aria-hidden="true">
							<path :d="toPath(spell.gesture)" />
							<circle
								:cx="spell.gesture[0]![0]"
								:cy="spell.gesture[0]![1]"
								r="5"
							/>
						</svg>
						<span>
							<strong>{{ spell.incantation }}</strong>
							{{ text.spells[spell.id] }}
						</span>
					</button>
				</li>
			</ul>
			<footer class="book__footer">
				<small>{{ text.credits }}</small>
				<button
					type="button"
					class="book__close"
					@click="emit('close')"
				>
					{{ text.close }}
				</button>
			</footer>
		</dialog>
	</div>
</template>

<style scoped src="../styles/parchment.css"></style>
<style scoped>
.book-backdrop {
	position: absolute;
	inset: 0;
	z-index: 5;
	display: grid;
	place-items: center;
	padding: 1rem;
	overflow-y: auto;
	background: rgb(3 5 8 / 62%);
}

.book {
	position: relative;
	width: min(58rem, 100%);
	margin: auto;
	padding: clamp(1.4rem, 4vw, 3rem);
	border: 0;
}

.book__title {
	font: 700 clamp(1.5rem, 3vw, 2.1rem) / 1.2 var(--font-title);
}

.book__header p {
	max-width: 58ch;
	margin-top: 0.4rem;
}

.book__spells {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
	gap: 0.25rem 2rem;
	margin: 1.2rem 0;
}

.spell {
	display: grid;
	grid-template-columns: 3.6rem 1fr;
	align-items: center;
	gap: 1rem;
	width: 100%;
	padding: 0.55rem 0.5rem;
	text-align: left;
	line-height: 1.3;
	border-radius: 4px;
	transition: background 0.3s;
}

.spell:hover {
	background: rgb(90 55 20 / 14%);
}

.spell strong {
	display: block;
	font: italic 400 1.35rem / 1.2 var(--font-old);
}

.spell svg {
	overflow: visible;
	fill: none;
	stroke: var(--wax);
	stroke-width: 5;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.spell circle {
	fill: var(--wax);
}

.book__footer {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem 2rem;
}

.book__footer small {
	flex: 1 1 18rem;
	font-size: 0.92rem;
	line-height: 1.35;
	color: rgb(51 32 13 / 82%);
}

.book__close {
	min-height: 2.75rem;
	padding: 0 1rem;
	text-decoration: underline;
	text-underline-offset: 0.3em;
}
</style>
