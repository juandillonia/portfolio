<script setup lang="ts">
import { ref } from 'vue'
import { useJourney } from '../composables/use-journey'
import { useLanguage } from '../composables/use-language'
import { cvUrl } from '../content/api'
import { PHOTO_URL } from '../content/photo'
import BackButton from './ui/BackButton.vue'
import LetterForm from './letter/LetterForm.vue'

defineProps<{ canShow3d: boolean }>()

const { portfolio, loaded } = useJourney()
const { language, text, translate, toggleLanguage } = useLanguage()
const wasSent = ref(false)
</script>

<template>
	<div class="scroll">
		<nav class="scroll__nav">
			<BackButton v-if="canShow3d" />
			<button
				type="button"
				class="button button--quiet"
				:lang="language === 'es' ? 'en' : 'es'"
				@click="toggleLanguage"
			>
				{{ text.otherLanguage }}
			</button>
		</nav>

		<main class="scroll__sheet parchment">
			<p v-if="!canShow3d" class="scroll__note">{{ text.noWebgl }}</p>
			<header>
				<img
					class="scroll__photo"
					:src="PHOTO_URL"
					:alt="portfolio.profile.name"
					width="200"
					height="200"
				/>
				<h1 class="scroll__name">{{ portfolio.profile.name }}</h1>
				<p class="scroll__role">
					{{ translate(portfolio.profile.role) }},
					{{ translate(portfolio.profile.location) }}
				</p>
				<p>{{ translate(portfolio.profile.summary) }}</p>
				<p>{{ translate(portfolio.profile.about) }}</p>
				<p>
					<strong>{{
						translate(portfolio.profile.availability)
					}}</strong>
				</p>
				<p class="scroll__links">
					<a
						v-if="loaded.isOnline"
						class="button button--primary"
						:href="cvUrl(language)"
					>
						{{ text.downloadCv }}
					</a>
					<a
						class="button button--secondary"
						:href="portfolio.profile.linkedin"
						target="_blank"
						rel="noopener"
					>
						LinkedIn
					</a>
				</p>
			</header>

			<section>
				<h2>{{ text.memories.experience }}</h2>
				<article v-for="job in portfolio.experiences" :key="job.id">
					<h3>{{ job.company }}</h3>
					<p class="scroll__meta">
						{{ translate(job.role) }}, {{ translate(job.period) }}
					</p>
					<ul>
						<li
							v-for="item in translate(job.highlights)"
							:key="item"
						>
							{{ item }}
						</li>
					</ul>
				</article>
			</section>

			<section>
				<h2>{{ text.memories.projects }}</h2>
				<article
					v-for="project in portfolio.projects"
					:key="project.id"
				>
					<h3>
						<a
							v-if="project.url"
							:href="project.url"
							target="_blank"
							rel="noopener"
							>{{ translate(project.name) }}</a
						>
						<template v-else>{{
							translate(project.name)
						}}</template>
					</h3>
					<p class="scroll__meta">
						{{ translate(project.kind) }}
					</p>
					<p>{{ translate(project.description) }}</p>
					<p v-if="translate(project.tags).length">
						<strong>{{ text.builtWith }}:</strong>
						{{ translate(project.tags).join(', ') }}
					</p>
				</article>
			</section>

			<section>
				<h2>{{ text.skills }}</h2>
				<p v-for="group in portfolio.skills" :key="group.id">
					<strong>{{ translate(group.name) }}:</strong>
					{{ translate(group.items).join(', ') }}
				</p>
				<p>{{ translate(portfolio.profile.languages) }}</p>
			</section>

			<section>
				<h2>{{ text.education }}</h2>
				<article v-for="item in portfolio.education" :key="item.id">
					<h3>{{ translate(item.title) }}</h3>
					<p class="scroll__meta">
						{{ item.place }}, {{ translate(item.period) }}
					</p>
				</article>
			</section>

			<section>
				<h2>{{ text.memories.hobbies }}</h2>
				<article v-for="hobby in portfolio.hobbies" :key="hobby.id">
					<h3>{{ translate(hobby.name) }}</h3>
					<p>{{ translate(hobby.description) }}</p>
				</article>
			</section>

			<section>
				<h2>{{ text.contact }}</h2>
				<p v-if="wasSent" role="status">{{ text.letterSent }}</p>
				<LetterForm v-else @sent="wasSent = true" />
			</section>
			<footer class="scroll__credits">{{ text.credits }}</footer>
		</main>
	</div>
</template>

<style scoped src="../styles/parchment.css"></style>
<style scoped>
.scroll {
	min-height: 100vh;
	padding: 0 0.75rem 3rem;
	background: radial-gradient(ellipse at top, #17202b, var(--ink) 60%);
}

.scroll__nav {
	position: sticky;
	top: 0;
	z-index: 1;
	display: flex;
	align-items: center;
	max-width: 52rem;
	min-height: 3.75rem;
	margin: auto;
	pointer-events: none;
}

.scroll__nav .button {
	pointer-events: auto;
}

.scroll__nav .button--quiet {
	margin-left: auto;
}

.scroll__sheet {
	display: grid;
	gap: 2.75rem;
	max-width: 52rem;
	margin: auto;
	padding: clamp(1.5rem, 6vw, 4.5rem);
	padding-block: 4.5rem;
}

.scroll__photo {
	float: right;
	width: clamp(5.5rem, 20vw, 9rem);
	height: auto;
	margin: 0 0 1rem 1.25rem;
	border: 3px solid var(--sepia);
	border-radius: 50%;
}

.scroll__name {
	font: 700 clamp(2rem, 6vw, 3.4rem) / 1.1 var(--font-title);
}

.scroll__role {
	margin: 0.4rem 0 1.2rem;
	font: italic 400 1.4rem / 1.3 var(--font-old);
}

.scroll__sheet p + p {
	margin-top: 0.6rem;
}

.scroll__links {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.75rem;
	margin-top: 1rem;
}

.scroll__sheet h2 {
	margin-bottom: 1rem;
	padding-bottom: 0.35rem;
	border-bottom: 1px solid rgb(80 48 16 / 45%);
	font: 500 1.6rem / 1.2 var(--font-title);
}

.scroll__sheet h3 {
	font: 400 1.45rem / 1.25 var(--font-old);
}

.scroll__sheet article + article {
	margin-top: 1.5rem;
}

.scroll__meta {
	font-style: italic;
	margin-bottom: 0.4rem;
}

.scroll__sheet ul {
	padding-left: 1.2rem;
	list-style: disc;
}

.scroll__note {
	font-style: italic;
}

.scroll__credits {
	font-size: 0.95rem;
	color: rgb(51 32 13 / 82%);
}
</style>
