<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLanguage } from '../../composables/use-language'
import { IS_PREVIEW, sendLetter } from '../../content/api'
import AppIcon from '../ui/AppIcon.vue'

const MIN_MESSAGE = 10

const emit = defineEmits<{ sent: [] }>()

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
	<form class="letter" novalidate @submit.prevent="submit">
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
		<button
			type="submit"
			class="button button--primary"
			:disabled="isSending"
		>
			<AppIcon name="letter" />
			{{ isSending ? text.letterSending : text.letterSend }}
		</button>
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
