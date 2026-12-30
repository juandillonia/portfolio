<script setup lang="ts">
import { useLanguage } from '../../composables/use-language'
import type { Hobby } from '../../content/types'
import '../../styles/stop.css'

defineProps<{ hobby: Hobby }>()
const { translate } = useLanguage()
</script>

<template>
	<article class="stop">
		<h2 class="stop__title">{{ translate(hobby.name) }}</h2>
		<p class="stop__text">{{ translate(hobby.description) }}</p>
	</article>
</template>
