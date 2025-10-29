<template>
	<UModal
		:dismissible="false"
		:title="title"
		:ui="{
			close: 'hidden'
		}"
	>
		<!-- Hide close button 	-->
		<template #close />
		<template #body>
			<div class="flex items-center gap-2">
				<UProgress v-model="progress" animation="swing" class="grow" />
				<div
					v-if="progress !== undefined"
					class="tabular-nums text-end text-sm w-12"
				>
					{{ progress }}%
				</div>
			</div>
		</template>
	</UModal>
</template>

<script lang="ts" setup>
const properities = defineProps({
	/**
	 * Title of the loading modal
	 */
	title: {
		type: String,
		default: 'Loading ...',
	},

	/**
	 * Progress percentage (0-100). If undefined, progress bar is indeterminate.
	 */
	progress: {
		type: Number,
		default: undefined,
	},
});

const { progress } = toRefs(properities);
</script>