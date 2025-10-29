<template>
	<UModal
		v-model:open="isUnsavedChangesModalOpen"
		:dismissible="false"
		title="You have unsaved changes!"
	>
		<template #body>
			Would you like to save your changes before exiting?
		</template>
		<template #footer>
			<TaqsimButton
				color="error"
				label="Disregard Changes"
				@click="onDisregardChangesClick"
			/>
			<TaqsimButton
				variant="ghost"
				color="warning"
				label="Cancel"
				class="ms-auto"
				@click="isUnsavedChangesModalOpen = false"
			/>
			<TaqsimButton
				variant="solid"
				color="primary"
				label="Save Changes"
				@click="onSaveClick"
			/>
		</template>
	</UModal>
</template>

<script setup lang="ts">
const {	filePath, saveSegmentsToFile } = useStore();

const isUnsavedChangesModalOpen = defineModel('open', {
	type: Boolean,
	default: false,
});

const onSaveClick = async () => {
	await saveSegmentsToFile();
	isUnsavedChangesModalOpen.value = false;
	filePath.value = '';
};

const onDisregardChangesClick = () => {
	filePath.value = '';
	isUnsavedChangesModalOpen.value = false;
};
</script>
