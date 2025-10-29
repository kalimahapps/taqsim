<template>
	<div
		class="border-2
			border-dashed
			duration-300
			ease-in-out
			flex
			justify-center
			items-center
			flex-col
			gap-2
			m-6
			transition-all"
		:class="isDragging ? 'border-primary-400 bg-primary-50' : 'border-neutral-400'"
	>
		<div class="text-4xl">
			Drop File Here
		</div>
		<USeparator label="or" class="max-w-44" />
		<div
			class="cursor-pointer text-lg hover:text-primary transition-all"
			@click="onFileSelectClick"
		>
			Click to select a file
		</div>
	</div>
</template>

<script setup lang="ts">
import { open } from '@tauri-apps/plugin-dialog';
import { getCurrentWebview } from '@tauri-apps/api/webview';
const { filePath } = useStore();
const webview = getCurrentWebview();
const isDragging = ref(false);
const unlistenReference = ref<() => void>();

const onFileSelectClick = async () => {
	const selected = await open({
		multiple: false,
		title: 'Select a file',
		filters: [
			{
				name: 'video Files',
				extensions: ['mp4', 'mov', 'avi', 'mkv'],
			},
		],
	});

	if (Array.isArray(selected)) {
		filePath.value = selected[0] || '';
	} else if (typeof selected === 'string') {
		filePath.value = selected;
	}

};

// Setup Tauri drag and drop listener
onMounted(async () => {
	// Listen for Tauri drag and drop events
	unlistenReference.value = await webview.onDragDropEvent((event) => {
		switch (event.payload.type) {
			case 'over': {
				isDragging.value = true;
				break;
			}

			case 'drop': {
				if (filePath.value !== '') {
					console.log('File already loaded:', filePath.value);
					useWarningToast('A file is already loaded. Please close the current file before loading a new one.');
					break;
				}
				filePath.value = event.payload.paths[0] || '';
				isDragging.value = false;
				console.log('Dropped file path:', filePath.value);
				break;
			}

			case 'leave': {
				isDragging.value = false;
				break;
			}

			default: {
				isDragging.value = false;
				break;
			}
		}
	});
});

// Cleanup listener on unmount
onUnmounted(() => {
	unlistenReference.value?.();
});
</script>
