<script setup lang="ts">
import { useLanguage } from '../../composables/use-language'
import type { Experience } from '../../content/types'
import '../../styles/stop.css'

defineProps<{ job: Experience }>()
const { translate } = useLanguage()
</script>

<template>
	<article class="stop">
		<h2 class="stop__title">{{ job.company }}</h2>
		<p class="stop__lead">{{ translate(job.role) }}</p>
		<p class="stop__meta">{{ translate(job.period) }}</p>
		<ul class="stop__list">
			<li v-for="item in translate(job.highlights)" :key="item">
				<span>{{ item }}</span>
			</li>
		</ul>
		<p class="stop__tags">{{ translate(job.tags).join(', ') }}</p>
	</article>
</template>
