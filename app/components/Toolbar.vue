<template>
	<div
		class="bg-secondary-100/30
			dark:bg-secondary-900/30
			border-b
			dark:border-secondary-800/50
			border-secondary-200
			flex
			justify-between
			gap-2
			p-2"
	>
		<div v-if="filePath" class="flex gap-2">
			<TaqsimButton
				icon="mi:door-exit"
				tooltip-text="Exit"
				variant="subtle"
				class="text-lg"
				@click="onExitClick"
			/>
			<UChip
				size="sm"
				:show="hasSegmentsSaved === false"
				color="secondary"
				inset
			>
				<TaqsimButton
					icon="bx:save"
					tooltip-text="Save"
					variant="subtle"
					class="text-lg"
					@click="onSaveClick"
				/>
			</UChip>
			<TaqsimButton
				icon="bx:undo"
				tooltip-text="Undo"
				variant="subtle"
				class="text-lg"
				:disabled="!canUndo"
				@click="onUndoClick"
			/>
			<TaqsimButton
				icon="bx:redo"
				tooltip-text="Redo"
				variant="subtle"
				:disabled="!canRedo"
				class="text-lg"
				@click="onRedoClick"
			/>
		</div>
		<div class="flex gap-2 ms-auto">
			<TaqsimButton
				icon="an:outlined-setting"
				tooltip-text="Settings"
				variant="ghost"
				class="text-lg"
				@click="onSettingsClick"
			/>
			<TaqsimButton
				:icon="isDark ? 'an:filled-moon' : 'an:filled-sun'"
				tooltip-text="Toggle Dark Mode"
				variant="ghost"
				class="text-lg"
				@click="isDark = !isDark"
			/>
		</div>
	</div>
	<UnsavedChangesModal v-model:open="isUnsavedChangesModalOpen" />
</template>

<script setup lang="ts">
const {
	filePath,
	isApplicationSettingsModalOpen,
	hasSegmentsSaved,
	saveSegmentsToFile,
	segmentsHistory,
} = useStore();

const isUnsavedChangesModalOpen = ref(false);
const colorMode = useColorMode();
const canRedo = computed(() => {
	return segmentsHistory.canRedo.value;
});
const canUndo = computed(() => {
	return segmentsHistory.canUndo.value;
});

const isDark = computed({
	get() {
		return colorMode.value === 'dark';
	},
	set(_isDark) {
		colorMode.preference = _isDark ? 'dark' : 'light';
	},
});

const onSettingsClick = () => {
	isApplicationSettingsModalOpen.value = true;
};

const onExitClick = () => {
	if (hasSegmentsSaved.value === false) {
		isUnsavedChangesModalOpen.value = true;
		return;
	}

	filePath.value = '';
};

const onSaveClick = async () => {
	await saveSegmentsToFile();
};

const onUndoClick = () => {
	segmentsHistory.undo();
};

const onRedoClick = () => {
	segmentsHistory.redo();
};

useShortcut('Ctrl+KeyS', async () => {
	await saveSegmentsToFile();
});

useShortcut('Ctrl+KeyZ', () => {
	segmentsHistory.undo();
});

useShortcut('Ctrl+KeyY', () => {
	segmentsHistory.redo();
});

useShortcut('Ctrl+KeyQ', () => {
	onExitClick();
});
</script>
