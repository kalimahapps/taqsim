<template>
	<div
		class="bg-neutral-100/30
			dark:bg-neutral-900/30
			border-neutral-300/50
			dark:border-neutral-700/50
			border-t
			flex
			shrink-0
			justify-center
			gap-2
			p-2"
	>
		<div class="flex grow justify-center items-center gap-2">
			<TaqsimButton
				:icon="ctrlPressed ? 'an:filled-fast-backward' : 'an:outlined-step-backward'"
				:tooltip-text="ctrlPressed ? 'Move Backward 1 Second' : 'Rewind 1 Frame'"
				variant="subtle"
				icon-class="text-xl"
				@click="moveBackward"
			/>

			<TaqsimButton
				:icon="getPlayIcon"
				:tooltip-text="getPlayTooltip"
				variant="subtle"
				icon-class="text-xl"
				@click="onPlayClick"
			/>

			<TaqsimButton
				:icon="ctrlPressed ? 'an:outlined-fast-forward' : 'an:outlined-step-forward'"
				:tooltip-text="ctrlPressed ? 'Move Forward 1 Second' : 'Fast Forward 1 Frame'"
				variant="subtle"
				icon-class="text-xl"
				@click="moveForward"
			/>

			<TaqsimButton
				tooltip-text="Set Segment Start"
				icon="cg:border-left"
				variant="subtle"
				icon-class="text-xl"
				@click="onSetStartClick"
			/>

			<TaqsimButton
				tooltip-text="Set Segment End"
				icon="cg:border-right"
				icon-class="text-xl"
				variant="subtle"
				@click="onSetEndClick"
			/>
		</div>
		<div class="ms-auto">
			<TaqsimButton
				color="primary"
				label="Export"
				leading-icon="bs:rocket-takeoff"
				:disabled="isProcessing"
				@click="onExportClick"
			/>
		</div>
	</div>
	<LoadingFullModal
		v-model:open="isProcessing"
		:progress="progressPercentage"
		:title="`Splitting Video (${currentlyProcessedSegmentIndex + 1} / ${getEnabledSegments.length})`"
	/>
	<ExportResultsModal v-model="isResultsModalOpen" />
</template>

<script setup lang="ts">
const {
	videoInfo,
	segmentIndexAtCursor,
	segments,
	segmentIndexBeforeCursor,
	segmentIndexAfterCursor,
	addSegment,
	getEnabledSegments,
	segmentsHistory,
} = useStore();

const {
	exportVideo,
	isProcessing,
	progressPercentage,
	currentlyProcessedSegmentIndex,
} = useExportVideo();

const {
	moveForward,
	moveBackward,
	togglePlay,
} = useVideoControls();

const ctrlPressed = useKeyModifier('Control');
const isResultsModalOpen = ref(false);
const hasStartedExporting = ref(false);

const getPlayIcon = computed(() => {
	if (videoInfo.value.playing) {
		return 'an:outlined-pause';
	}

	return ctrlPressed.value ? 'ca:playlist' : 'ta:filled-player-play';
});

const getPlayTooltip = computed(() => {
	if (videoInfo.value.playing) {
		return 'Pause';
	}

	return ctrlPressed.value ? 'Play Segments Consecutively' : 'Play';
});

const onPlayClick = (event: Event) => {
	// blur element first to prevent race condition with key modifier
	(event.currentTarget as HTMLElement).blur();
	togglePlay();
};

const onSetStartClick = () => {
	const { currentTimeMilliseconds } = videoInfo.value;
	const segment = segments.value[segmentIndexAtCursor.value];
	const nextSegment = segments.value[segmentIndexAfterCursor.value];
	if (!segment) {
		// check that segment is not overlapping with next segment
		if (nextSegment && currentTimeMilliseconds + 1000 > nextSegment.start) {
			useWarningToast(`New segment cannot overlap with the next segment.${currentTimeMilliseconds + 1000} - ${nextSegment.start}, - next${nextSegment.end}`);
			return;
		}

		addSegment(currentTimeMilliseconds, currentTimeMilliseconds + 1000);
		return;
	}

	if (segment.end - currentTimeMilliseconds <= 1000) {
		useWarningToast('Segment must be at least 1 second long.');
		return;
	}

	segment.start = currentTimeMilliseconds;
	segmentsHistory.commit();
};

const onSetEndClick = () => {
	const segmentIndex = segmentIndexAtCursor.value === -1 ? segmentIndexBeforeCursor.value : segmentIndexAtCursor.value;
	const segment = segments.value[segmentIndex];
	if (!segment) {
		useWarningToast('No segment found to set end time.');
		return;
	}

	const { start } = segment;

	if (videoInfo.value.currentTimeMilliseconds - start <= 1000) {
		useWarningToast('Segment must be at least 1 second long.');
		return;
	}
	segment.end = videoInfo.value.currentTimeMilliseconds;
	segmentsHistory.commit();
};

const onExportClick = async () => {
	if (!exportVideo) {
		console.error('Export function is not available.');
		return;
	}

	hasStartedExporting.value = true;
	await exportVideo();
	isResultsModalOpen.value = true;
};

useShortcut('KeyI', () => {
	onSetStartClick();
});

useShortcut('KeyO', () => {
	onSetEndClick();
});
</script>
