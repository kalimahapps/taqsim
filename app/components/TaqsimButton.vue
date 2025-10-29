<template>
	<UTooltip v-if="tooltipText" :text="tooltipText">
		<UButton v-bind="buttonProperties" class="rounded-sm" :disabled="disabled">
			<VueIcon v-if="properties.icon" :name="properties.icon" :class="properties.iconClass" />
			<VueIcon v-if="properties.leadingIcon" :name="properties.leadingIcon" />
			{{ properties.label }}
		</UButton>
	</UTooltip>
	<UButton
		v-else
		v-bind="buttonProperties"
		class="rounded-sm"
		:disabled="disabled"
	>
		<VueIcon v-if="properties.icon" :name="properties.icon" :class="properties.iconClass" />
		<VueIcon v-if="properties.leadingIcon" :name="properties.leadingIcon" />
		{{ properties.label }}
	</UButton>
</template>

<script setup lang="ts">
import type { ButtonProps } from '#ui/types';

interface Properties extends /** @vue-ignore */ ButtonProps {
	tooltipText?: string,
	icon?: string | Component,
	iconClass?: string,
	label?: string,
	leadingIcon?: string | Component,
	disabled?: boolean,
}

const properties = defineProps<Properties>();

// Extract button-specific props (exclude our custom tooltipText)
const buttonProperties = computed(() => {
	const { tooltipText, icon, leadingIcon, disabled, ...rest } = properties;
	return rest;
});
</script>