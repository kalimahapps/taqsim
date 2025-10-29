<template>
	<div class="flex flex-col gap-4 overflow-hidden px-4 py-2 relative">
		<EditSegment v-if="selectedSegmentIndex !== undefined" />
		<div class="flex grow justify-center overflow-hidden">
			<video
				ref="video"
				class="max-h-full object-contain"
				crossorigin="anonymous"
				:src="convertFileSrc(filePath)"
				preload="auto"
				@timeupdate="onTimeUpdate"
				@ended="onVideoEnded"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import { convertFileSrc } from '@tauri-apps/api/core';
const { videoElement, filePath, videoInfo, selectedSegmentIndex } = useStore();
const { togglePlay, moveForward, moveBackward } = useVideoControls();
const video = useTemplateRef('video');

const onTimeUpdate = (event: Event) => {
	const target = event.target as HTMLVideoElement;
	if (!target) {
		return;
	}

	const { currentTime } = target;
	videoInfo.value.currentTime = currentTime;
	const milliseconds = Math.floor(currentTime * 1000);
	videoInfo.value.currentTimeMilliseconds = milliseconds;
	videoInfo.value.currentTimeFrames = useMillisecondsToFrames(milliseconds);
};

const onVideoEnded = () => {
	videoInfo.value.playing = false;
};

onMounted(() => {
	videoElement.value = video.value;
	videoInfo.value.currentTime = 0;
	videoInfo.value.currentTimeMilliseconds = 0;
});

useShortcut('Space', () => {
	togglePlay();
});

useShortcut('ArrowRight', () => {
	moveForward();
});

useShortcut('ArrowLeft', () => {
	moveBackward();
});
</script>
