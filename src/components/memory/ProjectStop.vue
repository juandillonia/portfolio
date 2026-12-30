<script setup lang="ts">
import { computed } from 'vue'
import { useLanguage } from '../../composables/use-language'
import type { Project } from '../../content/types'
import '../../styles/stop.css'

const props = defineProps<{ project: Project }>()
const { text, translate } = useLanguage()
const isCode = computed(() => props.project.url.includes('github.com'))
</script>

<template>
	<article class="stop">
		<header class="stop__header">
			<h2 class="stop__title">{{ translate(project.name) }}</h2>
			<a
				v-if="project.url"
				class="button button--primary"
				:href="project.url"
				target="_blank"
				rel="noopener"
			>
				{{ isCode ? text.seeCode : text.visitSite }}
			</a>
		</header>
		<p class="stop__lead">{{ translate(project.tagline) }}</p>
		<div v-if="translate(project.tags).length">
			<h3 class="stop__lead">{{ text.builtWith }}</h3>
			<ul class="stop__tech">
				<li v-for="tech in translate(project.tags)" :key="tech">
					{{ tech }}
				</li>
			</ul>
		</div>
		<p class="stop__text">{{ translate(project.description) }}</p>
		<p class="stop__meta">{{ translate(project.kind) }}</p>
	</article>
</template>
