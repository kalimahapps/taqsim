<template>
	<div class="flex flex-col h-screen w-screen">
		<Toolbar />
		<DragAndDrop v-if="!filePath" class="grow" />
		<div v-else class="flex grow flex-col overflow-hidden">
			<VideoPlayer class="grow" />
			<VideoPlayerToolbar />
			<template v-if="durationInMilliseconds && durationInMilliseconds > 0">
				<Timeline class="shrink-0" />
				<TimelineMeta />
			</template>
		</div>
		<ApplicationSettingsModal />
		<LoadingFullModal v-model:open="isLoadingFileData" />
	</div>
</template>

<script lang="ts" setup>
const { filePath, videoInfo, isLoadingFileData } = useStore();
const { durationInMilliseconds } = toRefs(videoInfo.value);

// debugging
onMounted(() => {
	// filePath.value = 'C:/Users/Abdul/Downloads/posting/13.mp4';
});
const isLoaderOpen = ref(false);

watch(filePath, (newPath) => {
	if (newPath) {
		isLoaderOpen.value = true;
	}
});

watch(() => {
	return videoInfo.value.duration;
}, (newDuration) => {
	if (newDuration && newDuration > 0) {
		isLoaderOpen.value = false;
	}
});
</script>
