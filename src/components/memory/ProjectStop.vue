<script setup lang="ts">
import { useLanguage } from '../../composables/use-language'
import type { Project } from '../../content/types'
import '../../styles/stop.css'

defineProps<{ project: Project }>()
const { text, translate } = useLanguage()
</script>

<template>
	<article class="stop">
		<h2 class="stop__title">{{ translate(project.name) }}</h2>
		<p class="stop__lead">{{ translate(project.tagline) }}</p>
		<p class="stop__text">{{ translate(project.description) }}</p>
		<p class="stop__tags">
			{{ translate(project.kind) }}.
			{{ translate(project.tags).join(', ') }}
		</p>
		<a
			v-if="project.url"
			class="silver-button stop__link"
			:href="project.url"
			target="_blank"
			rel="noopener"
		>
			{{ text.visitSite }}
		</a>
	</article>
</template>
