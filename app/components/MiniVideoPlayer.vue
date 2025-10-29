<template>
	<UPopover
		:dismissible="false"
		:content="{ side, sideOffset: 16, updatePositionStrategy: 'always'}"
		:ui="{
			content: 'data-[state=open]:animate-none data-[state=closed]:animate-none',
		}"
	>
		<template #anchor>
			<slot />
		</template>
		<template #content>
			<div class="duration-300 overflow-hidden p-0 transition-all">
				<USkeleton
					v-if="!hasLoaded"
					class="-translate-1/2
						absolute
						top-1/2
						left-1/2
						h-[50%]
						w-[50%]"
				/>
				<video
					ref="video"
					class="object-contain"
					:class="isPortrait ? 'max-h-52' : 'max-w-52'"
					crossorigin="anonymous"
					preload="auto"
					@loadedmetadata="onLoadedMetadata"
				/>
			</div>
		</template>
	</UPopover>
</template>

<script setup lang="ts">
import { convertFileSrc } from '@tauri-apps/api/core';
const { seekTo } = defineProps({
	/**
	 * The time in milliseconds to seek the video to.
	 */
	seekTo: {
		type: Number,
		default: 0,
	},

	/**
	 * The side of the popover where the video player will appear.
	 */
	side: {
		type: String as PropType<'top' | 'bottom' | 'left' | 'right'>,
		default: 'top',
	},
});

const { filePath } = useStore();
const video = useTemplateRef('video');
const isPortrait = ref(false);
const hasLoaded = ref(false);

const { currentTime } = useMediaControls(video, {
	src: convertFileSrc(filePath.value),
});

const containerWidth = ref(0);
const containerHeight = ref(0);

const onLoadedMetadata = function() {
	if (!video.value) {
		return;
	}

	isPortrait.value = video.value.videoHeight > video.value.videoWidth;
	containerWidth.value = video.value.videoWidth;
	containerHeight.value = video.value.videoHeight;
	currentTime.value = seekTo / 1000;
	hasLoaded.value = true;
};

watch(
	() => { return seekTo; },
	async (newValue) => {
		await nextTick();
		currentTime.value = newValue / 1000;
	}
);
</script>
