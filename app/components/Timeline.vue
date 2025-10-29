<template>
	<div
		class="bg-secondary-100/30
			dark:bg-secondary-900/30
			border-secondary-200
			dark:border-secondary-800/50
			border-t
			relative"
	>
		<Timeline
			ref="timeline"
			:groups="getGroups"
			:items="segments"
			:viewport-min="0"
			:initial-viewport-start="0"
			:initial-viewport-end="getMaxViewport"
			:viewport-max="getMaxViewport"
			:render-timestamp-label="renderTimestampLabel"
			:scales="scales"
			:active-items="getActiveItems"
			@click="onTimelineClick"
			@change-viewport="onViewportChange"
			@mousemove-timeline="onMousemoveTimeline"
			@mouseleave-timeline="onMouseleaveTimeline"
		>
			<template #items-linechart="{ viewportStart, viewportEnd }">
				<Waveform :viewport-start="viewportStart" :viewport-end="viewportEnd" />
			</template>
			<template #item="{item}">
				<div class="p-1 text-white text-xs truncate">
					{{ item.index + 1 }} {{ item.label || '' }}
				</div>
			</template>
			<template #timestamp="{timestamp, scale}">
				<div class="flex items-start gap-1">
					<div
						class="bg-neutral-800/20
							dark:bg-neutral-200/20
							h-[15px]
							w-px"
					/>
					<div class="pt-1">
						{{ renderTimestampLabel(timestamp, scale) }}
					</div>
				</div>
			</template>
		</Timeline>
		<div
			:style="getCursorPosition"
			class="-translate-x-1/2
				absolute
				-top-px
				flex
				flex-col
				h-[calc(100%+1px)]
				pointer-events-none
				z-10"
		>
			<div class="-translate-x-1/2 relative left-1/2">
				<VueIcon name="ak:pointer-down-fill" class="text-secondary-500" />
			</div>
			<div
				class="-translate-x-1/2
					bg-secondary-500
					h-full
					relative
					-top-px
					left-1/2
					w-px"
			/>
		</div>
		<MiniVideoPlayer v-model:open="open" :seek-to="mouseHoverPosition">
			<div
				:style="getHoverCursorPosition"
				class="-translate-x-1/2
					absolute
					-top-px
					flex
					flex-col
					h-[calc(100%+1px)]
					pointer-events-none
					z-10"
			>
				<div class="-translate-x-1/2 relative left-1/2">
					<VueIcon name="ak:pointer-down-fill" class="text-secondary-500/50" />
				</div>
				<div
					class="-translate-x-1/2
						bg-secondary-500/50
						h-full
						relative
						-top-px
						left-1/2
						w-px"
				/>
			</div>
		</MiniVideoPlayer>
	</div>
</template>

<script setup lang="ts">
import { Timeline } from 'vue-timeline-chart';
import 'vue-timeline-chart/style.css';
import type { Segment } from '~/types';
import type { TimelineMarker } from 'vue-timeline-chart';

const { getSetting } = useApplicationSettings();
const { videoInfo, segments, selectedSegmentIndex } = useStore();
const { setCurrentTime } = useVideoControls();

const timeline = useTemplateRef('timeline');
const { width: timelineWidth } = useElementBounding(timeline as unknown as HTMLElement);
const open = ref(false);
const getMaxViewport = computed(() => {
	return Math.max(videoInfo.value.durationInMilliseconds ?? 0, 1000);
});

const mouseHoverPosition = ref(undefined);
const viewportStartTime = ref(0);
const viewportEndTime = ref(getMaxViewport.value);

const onViewportChange = (viewport: { start: number; end: number }) => {
	viewportStartTime.value = viewport.start;
	viewportEndTime.value = viewport.end;
};

const getCursorPosition = computed(() => {
	const viewportWidth = viewportEndTime.value - viewportStartTime.value;
	if (viewportWidth <= 0) {
		return { left: '0px' };
	}

	// Account for viewport start position
	const { currentTimeMilliseconds } = videoInfo.value;
	const timeRelativeToViewport = currentTimeMilliseconds - viewportStartTime.value;
	const positionPercent = timeRelativeToViewport / viewportWidth;
	const leftPosition = Math.max(positionPercent * timelineWidth.value, 0);

	return {
		left: `${leftPosition}px`,
	};
});

const getHoverCursorPosition = computed(() => {
	const viewportWidth = viewportEndTime.value - viewportStartTime.value;
	if (viewportWidth <= 0 || mouseHoverPosition.value === undefined) {
		return {
			left: '0px',
			display: 'none',
		};
	}

	// Account for viewport start position
	const timeRelativeToViewport = mouseHoverPosition.value - viewportStartTime.value;
	const positionPercent = timeRelativeToViewport / viewportWidth;
	const leftPosition = Math.max(positionPercent * timelineWidth.value, 0);

	return {
		left: `${leftPosition}px`,
	};
});

const autoPanTimeline = () => {
	if (!timeline.value) {
		return;
	}

	const currentTimeMs = videoInfo.value.currentTimeMilliseconds;
	const viewportWidth = viewportEndTime.value - viewportStartTime.value;

	// Check if current time is outside the viewport
	if (currentTimeMs < viewportStartTime.value || currentTimeMs > viewportEndTime.value) {
		// Position cursor at the beginning of the new viewport
		const newStart = currentTimeMs;

		// Ensure we don't go below 0 or above max viewport
		const maxViewport = getMaxViewport.value;
		const adjustedStart = Math.max(0, Math.min(newStart, maxViewport - viewportWidth));
		const adjustedEnd = adjustedStart + viewportWidth;

		timeline.value.setViewport(adjustedStart, adjustedEnd);
	}
};

const onTimelineClick = (data: {
	time: number, event: MouseEvent, item: Segment | TimelineMarker | null
}) => {
	const { time, item } = data;

	if (item?.type === 'range') {
		selectedSegmentIndex.value = item.index;
		return;
	}
	setCurrentTime(time / 1000);
};

const onMousemoveTimeline = ({ time }) => {
	mouseHoverPosition.value = time;
};

const onMouseleaveTimeline = () => {
	mouseHoverPosition.value = undefined;
};

const renderTimestampLabel = (timestamp: number, scale: {
	unit: string;
	step: number;
}) => {
	if (scale.unit === 'seconds'){
		if (scale.step === 0.1) {
			// Show tenths of a second
			return useDateFormat(timestamp, '00:00:ss.SSS').value;
		}
		return useDateFormat(timestamp, '00:00:ss').value;
	}

	if (scale.unit === 'minutes'){
		return useDateFormat(timestamp, '00:mm:00').value;
	}

	return useDateFormat(timestamp, 'HH:mm:ss').value;
};

const getActiveItems = computed(() => {
	if (selectedSegmentIndex.value === undefined) {
		return [];
	}

	return [segments.value[selectedSegmentIndex.value]?.id];
});

const getGroups = computed(() => {
	const groups = [
		{
			id: 'group1',
		},
	];

	const showWaveform = getSetting('showWaveForm');

	if (!showWaveform) {
		return groups;
	}

	return [
		...groups,
		{
			id: 'linechart',
			cssVariables: { '--group-items-height': '100%' },
		},
	];
});

const scales = [
	{
	// every 100ms, 1 second, 2 seconds, 5 seconds or 10 seconds
	// .1 seconds is used here instead of 100ms, so the first ms that would align with the gridline
	// (that provides the label) is shown when only the next occuring ms are within the viewport
		unit: 'seconds',
		steps: [0.1, 1, 5, 10],
	},
	{
	// every 15 seconds, 30 seconds, 1 minute, 2 minutes, etc.
		unit: 'minutes',
		steps: [1, 5, 10],
	},
	{
	// every 15 minutes, 30 minutes, 1 hour, 2 hours, etc.
		unit: 'hours',
		steps: [0.25, 0.5, 1, 2, 4, 6, 12],
	},
];

watch(mouseHoverPosition, (newValue) => {
	open.value = newValue !== undefined;
});

watch(() => {
	return videoInfo.value.currentTime;
}, autoPanTimeline, { immediate: true });
</script>

<style scoped>
:deep(.timestamps)
{
	background-color: transparent;
	height: 35px;

	.timestamp {
		border: unset;
		font-size: .70em;
		padding: 0;
	}
}

:deep(.groups) {
	display: flex;
	flex-direction: column;
	gap: 1em;
	padding: 0.5em 0;

	.group {
		border-top: unset;
		padding-bottom: 0;
	}

	.group-label{
		display: none;
	}
}

:deep(.group-items){
	.item{
		transition: opacity 0.1s ease;

		&.range {
			border-radius: 0.35em;
		}

		&.active {
			opacity: 1;
		}
	}
}
</style>