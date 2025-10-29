<template>
	<UModal
		v-model:open="isResultsModalOpen"
		title="Results"
		:dismissible="false"
	>
		<template #body>
			<div v-for="(errors, segmentIndex) in segmentsErrors" :key="segmentIndex">
				<div class="font-semibold mt-2 text-sm">
					Segment {{ segmentIndex }}
				</div>
				<ul>
					<li
						v-for="error in errors"
						:key="error"
						class="text-error text-sm"
					>
						{{ error }}
					</li>
				</ul>
			</div>
			<div v-if="Object.keys(segmentsErrors).length === 0" class="text-success">
				All segments exported successfully.
			</div>
		</template>
		<template #footer>
			<TaqsimButton
				label="Close"
				color="primary"
				@click="isResultsModalOpen = false"
			/>
		</template>
	</UModal>
</template>

<script setup lang="ts">
const { segmentsErrors } = useExportVideo();

const isResultsModalOpen = defineModel({
	type: Boolean,
	default: false,
});
</script>
