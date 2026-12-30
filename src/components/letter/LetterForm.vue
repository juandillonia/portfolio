<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLanguage } from '../../composables/use-language'
import { IS_PREVIEW, sendLetter } from '../../content/api'

const MIN_MESSAGE = 10

defineProps<{ canCancel?: boolean }>()
const emit = defineEmits<{ sent: []; cancel: [] }>()

const { language, text } = useLanguage()

const name = ref('')
const email = ref('')
const message = ref('')
const website = ref('')
const isSending = ref(false)
const failure = ref('')
/** Los errores se muestran recién después del primer intento. */
const wasChecked = ref(false)

const errors = computed(() => ({
	name: name.value.trim() ? '' : text.value.needName,
	email: /^\S+@\S+\.\S+$/.test(email.value) ? '' : text.value.needEmail,
	message:
		message.value.trim().length >= MIN_MESSAGE
			? ''
			: text.value.needMessage,
}))
const isValid = computed(() => !Object.values(errors.value).some(Boolean))

async function submit() {
	wasChecked.value = true
	failure.value = ''
	if (!isValid.value || isSending.value) return

	isSending.value = true
	const result = await sendLetter({
		name: name.value.trim(),
		email: email.value.trim(),
		message: message.value.trim(),
		language: language.value,
		website: website.value,
	})
	isSending.value = false

	if (result === 'sent') emit('sent')
	if (result === 'failed') failure.value = text.value.letterFailed
	if (result === 'too-many') failure.value = text.value.letterTooMany
}
</script>

<template>
	<form
		class="letter"
		novalidate
		@submit.prevent="submit"
		@keydown.esc="emit('cancel')"
	>
		<h2 class="letter__title">{{ text.letterTitle }}</h2>
		<p class="letter__greeting">{{ text.letterGreeting }}</p>

		<label class="visually-hidden" for="letter-message">
			{{ text.letterMessage }}
		</label>
		<textarea
			id="letter-message"
			v-model="message"
			class="letter__message"
			rows="6"
			maxlength="4000"
			:placeholder="text.letterPlaceholder"
			:aria-invalid="wasChecked && !!errors.message"
			aria-describedby="message-error"
		/>
		<p v-if="wasChecked" id="message-error" class="letter__error">
			{{ errors.message }}
		</p>

		<div class="letter__signature">
			<label>
				{{ text.letterName }}
				<input
					v-model="name"
					class="letter__name"
					autocomplete="name"
					maxlength="120"
					:aria-invalid="wasChecked && !!errors.name"
				/>
				<span v-if="wasChecked" class="letter__error">
					{{ errors.name }}
				</span>
			</label>
			<label>
				{{ text.letterEmail }}
				<input
					v-model="email"
					type="email"
					autocomplete="email"
					maxlength="200"
					:aria-invalid="wasChecked && !!errors.email"
				/>
				<span v-if="wasChecked" class="letter__error">
					{{ errors.email }}
				</span>
			</label>
		</div>
		<input
			v-model="website"
			class="visually-hidden"
			name="website"
			tabindex="-1"
			autocomplete="off"
			aria-hidden="true"
		/>

		<p class="letter__error" role="alert">{{ failure }}</p>
		<p v-if="IS_PREVIEW">{{ text.letterPreview }}</p>
		<div class="letter__actions">
			<button type="submit" class="letter__send" :disabled="isSending">
				{{ isSending ? text.letterSending : text.letterSend }}
			</button>
			<button
				v-if="canCancel"
				type="button"
				class="letter__cancel"
				@click="emit('cancel')"
			>
				{{ text.letterCancel }}
			</button>
		</div>
	</form>
</template>

<style scoped>
.letter__title {
	font: 700 1.35rem / 1.3 var(--font-title);
}

.letter__greeting {
	margin-top: 0.5rem;
	font: 400 2.1rem / 1.3 var(--font-quill);
}

.letter textarea,
.letter input:not(.visually-hidden) {
	width: 100%;
	border: 0;
	border-radius: 0;
	background: transparent;
	outline-color: var(--wax);
}

/* Renglones de la carta. */
.letter__message {
	display: block;
	line-height: 2rem;
	font-size: 1.2rem;
	resize: none;
	background-image: linear-gradient(
		transparent calc(2rem - 1px),
		rgb(80 48 16 / 38%) 1px
	) !important;
	background-size: 100% 2rem !important;
	background-attachment: local !important;
}

.letter ::placeholder {
	color: rgb(51 32 13 / 68%);
	font-style: italic;
}

.letter__signature {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 1.25rem;
	margin-top: 1rem;
}

.letter__signature input {
	min-height: 2.75rem;
	border-bottom: 1px solid rgb(80 48 16 / 60%) !important;
	font-size: 1.2rem;
}

.letter__signature .letter__name {
	font: 400 1.75rem / 1.2 var(--font-quill);
}

.letter__error {
	display: block;
	min-height: 1.4em;
	font-size: 1rem;
	line-height: 1.4;
	color: #7a0a10;
}

.letter__actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.75rem 1.5rem;
}

.letter__send {
	min-height: 3rem;
	padding: 0 1.6rem;
	border-radius: 999px;
	color: #fbeee0;
	background: radial-gradient(circle at 35% 25%, #b8262c, var(--wax) 65%);
	box-shadow:
		inset 0 -3px 6px rgb(40 0 0 / 55%),
		inset 0 2px 4px rgb(255 190 170 / 35%);
	transition: filter 0.3s;
}

.letter__send:hover {
	filter: brightness(1.18);
}

.letter__send:disabled {
	filter: saturate(0.5);
}

.letter__cancel {
	min-height: 2.75rem;
	text-decoration: underline;
	text-underline-offset: 0.3em;
}

@media (max-width: 899px) {
	.letter__message {
		height: 8rem;
	}
}

@media (max-width: 540px) {
	.letter__signature {
		grid-template-columns: 1fr;
		gap: 0.25rem;
	}
}
</style>
