<script setup lang="ts">
import AppIcon from '../ui/AppIcon.vue'

defineProps<{
	direction: 'left' | 'right' | 'up' | 'down'
	label: string
}>()
</script>

<template>
	<button
		type="button"
		class="button button--secondary button--round"
		:aria-label="label"
		:title="label"
	>
		<AppIcon :name="direction" />
	</button>
</template>
