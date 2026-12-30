<script setup lang="ts">
import { useJourney } from '../../composables/use-journey'
import { useLanguage } from '../../composables/use-language'
import { cvUrl } from '../../content/api'
import { PHOTO_URL } from '../../content/photo'
import '../../styles/stop.css'

/** 0: quién soy. 1: habilidades. 2: formación. */
defineProps<{ stop: number }>()

const { portfolio, loaded } = useJourney()
const { language, text, translate } = useLanguage()
</script>

<template>
	<article v-if="stop === 0" class="stop">
		<header class="about__header">
			<img
				class="about__photo"
				:src="PHOTO_URL"
				:alt="portfolio.profile.name"
				width="200"
				height="200"
			/>
			<div>
				<h2 class="stop__title">{{ portfolio.profile.name }}</h2>
				<p class="stop__lead">
					{{ translate(portfolio.profile.role) }}
				</p>
			</div>
		</header>
		<p class="stop__text">{{ translate(portfolio.profile.summary) }}</p>
		<p class="stop__text">{{ translate(portfolio.profile.about) }}</p>
		<p class="stop__text">
			<strong>{{ translate(portfolio.profile.availability) }}</strong>
		</p>
		<p class="stop__meta">
			{{ translate(portfolio.profile.location) }}<br />
			{{ translate(portfolio.profile.languages) }}
		</p>
		<div class="about__links">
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
		</div>
	</article>

	<article v-else-if="stop === 1" class="stop">
		<h2 class="stop__title">{{ text.skills }}</h2>
		<dl class="about__skills">
			<div v-for="group in portfolio.skills" :key="group.id">
				<dt class="stop__lead">{{ translate(group.name) }}</dt>
				<dd>{{ translate(group.items).join(', ') }}</dd>
			</div>
		</dl>
	</article>

	<article v-else class="stop">
		<h2 class="stop__title">{{ text.education }}</h2>
		<ul class="about__skills">
			<li v-for="item in portfolio.education" :key="item.id">
				<h3 class="stop__lead">{{ translate(item.title) }}</h3>
				<p>{{ item.place }}</p>
				<p class="stop__meta">{{ translate(item.period) }}</p>
			</li>
		</ul>
	</article>
</template>

<style scoped>
.about__header {
	display: flex;
	align-items: center;
	gap: 1.25rem;
}

.about__photo {
	width: clamp(5.5rem, 9vw, 8rem);
	height: auto;
	border: 3px solid var(--sepia);
	border-radius: 50%;
}

.about__links {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 0.75rem;
}

.about__skills {
	display: grid;
	gap: 1.1rem;
}
</style>
