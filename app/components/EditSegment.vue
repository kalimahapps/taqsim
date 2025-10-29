<template>
	<div
		class="absolute
			top-0
			right-0
			bottom-0
			bg-secondary-50
			dark:bg-secondary-950
			border-s-1
			dark:border-secondary-800/50
			border-secondary-200
			flex
			flex-col
			gap-4
			p-4
			w-72
			z-10"
	>
		<div class="flex justify-between items-center">
			<h2 class="font-semibold text-base">
				Edit Segment {{ (selectedSegmentIndex ?? 0) + 1 }}
			</h2>
			<TaqsimButton
				icon="md:close"
				variant="ghost"
				@click="selectedSegmentIndex = undefined"
			/>
		</div>
		<UForm
			ref="form"
			:validate="validate"
			:state="state"
			class="space-y-4"
			:validate-on-input-delay="0"
		>
			<UFormField label="Label" name="label">
				<UInput
					v-model="state.label"
					placeholder="Enter label"
					class="mt-0"
				/>
			</UFormField>
			<UFormField
				label="Start Time"
				:hint="useFormatDuration(state.start)"
				help="Start time in milliseconds"
				name="start_time"
			>
				<MiniVideoPlayer
					v-model:open="isStartTimeMiniPlayerOpen"
					:seek-to="getCurrentSegment?.start || state.start"
					side="left"
				>
					<UInput
						v-model="state.start"
						placeholder="Enter start time"
						type="number"
						:min="getPreviousSegmentData.end"
						@focus="isStartTimeMiniPlayerOpen = true"
						@blur="isStartTimeMiniPlayerOpen = false"
					/>
				</MiniVideoPlayer>
			</UFormField>
			<UFormField
				label="End Time"
				:hint="useFormatDuration(state.end)"
				help="End time in milliseconds"
				name="end_time"
			>
				<MiniVideoPlayer
					v-model:open="isEndTimeMiniPlayerOpen"
					:seek-to="getCurrentSegment?.end || state.end"
					side="left"
				>
					<UInput
						v-model="state.end"
						placeholder="Enter end time"
						type="number"
						:max="getNextSegmentData.start"
						@focus="isEndTimeMiniPlayerOpen = true"
						@blur="isEndTimeMiniPlayerOpen = false"
					/>
				</MiniVideoPlayer>
			</UFormField>
			<USwitch v-model="state.enabled" label="Enabled" />
		</UForm>
		<div class="flex justify-between gap-2 mt-auto w-full">
			<TaqsimButton
				v-if="selectedSegmentIndex !== undefined"
				color="error"
				tooltip-text="Delete"
				icon="md:delete"
				@click="deleteSegment(selectedSegmentIndex)"
			/>
			<TaqsimButton
				:icon="videoInfo.playing ? 'bs:pause-fill' : 'bs:play-fill'"
				:tooltip-text="videoInfo.playing ? 'Pause' : 'Play'"
				@click="onSegmentPlayPauseClick"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
const {
	selectedSegmentIndex,
	segments,
	deleteSegment,
	videoInfo,
	segmentsHistory,
} = useStore();

const { playVideo, pauseVideo, setCurrentTime } = useVideoControls();
const formReference = useTemplateRef('form');
const state = reactive({
	label: '',
	start: 0,
	end: 0,
	enabled: true,
});

const isStartTimeMiniPlayerOpen = ref(false);
const isEndTimeMiniPlayerOpen = ref(false);
const playingTimestampValue = ref(0);

const getCurrentSegment = computed(() => {
	if (selectedSegmentIndex.value === undefined) {
		return;
	}

	return segments.value[selectedSegmentIndex.value];
});

const { pause, resume } = useIntervalFn(() => {
	if (videoInfo.value.currentTimeMilliseconds >= getCurrentSegment.value?.end!) {
		pauseVideo();
		pause();
	}
}, 1);

watch(playingTimestampValue, (newValue) => {
	if (newValue >= getCurrentSegment.value?.end!) {
		pause();
		pauseVideo();
	}
}, { immediate: true });

const onSegmentPlayPauseClick = () => {
	if (!getCurrentSegment.value) {
		return;
	}

	if (videoInfo.value.playing) {
		pauseVideo();
		pause();
		return;
	}

	setCurrentTime(getCurrentSegment.value.start / 1000);
	playVideo();
	resume();
};

const getPreviousSegmentData = computed(() => {
	const index = selectedSegmentIndex.value;
	if (index === undefined) {
		return {
			end: 0,
			start: 0,
			start_type: 'timeline',
			end_type: 'timeline',
		};
	}
	const previousSegment = segments.value[index - 1];
	return {
		end: previousSegment ? previousSegment.end : 0,
		start: previousSegment ? previousSegment.start : 0,
		start_type: previousSegment ? 'segment' : 'timeline',
		end_type: previousSegment ? 'segment' : 'timeline',
	};
});

const getNextSegmentData = computed(() => {
	const index = selectedSegmentIndex.value;
	if (index === undefined) {
		return {
			start: videoInfo.value.durationInMilliseconds,
			end: videoInfo.value.durationInMilliseconds,
			start_type: 'timeline',
			end_type: 'timeline',
		};
	}

	const nextSegment = segments.value[index + 1];
	return {
		start: nextSegment ? nextSegment.start : videoInfo.value.durationInMilliseconds,
		end: nextSegment ? nextSegment.end : videoInfo.value.durationInMilliseconds,
		start_type: nextSegment ? 'segment' : 'timeline',
		end_type: nextSegment ? 'segment' : 'timeline',
	};
});

const validateStartTime = (value: number): string | true => {
	if (value === undefined) {
		return 'Start time is required';
	}

	const { end_type: endType, end } = getPreviousSegmentData.value;
	if (endType === 'segment' && value < end) {
		return 'Start time must be greater than previous segment end time';
	}

	if (endType === 'timeline' && value < 0) {
		return 'Start time must be greater than or equal to 0';
	}

	if (value >= state.end) {
		return 'Start time must be less than end time';
	}
	return true;
};

const validateEndTime = (value: number): string | true => {
	if (value === undefined) {
		return 'End time is required';
	}

	const { start_type: startType, start, end } = getNextSegmentData.value;
	if (startType === 'segment' && value > start) {
		return 'End time must be less or equal to next segment start time';
	}

	if (startType === 'timeline' && value > end) {
		return 'End time must be less than or equal to video duration';
	}

	if (value <= state.start) {
		return 'End time must be greater than start time';
	}
	return true;
};

const validate = (state: any): FormError[] => {
	const errors = [];
	const startValidation = validateStartTime(state.start);
	const endValidation = validateEndTime(state.end);
	if (startValidation !== true) {
		errors.push({
			name: 'start_time',
			message: startValidation,
		});
	}

	if (endValidation !== true) {
		errors.push({
			name: 'end_time',
			message: endValidation,
		});
	}

	if (state.end - state.start < 1000) {
		errors.push({
			name: 'end_time',
			message: 'Segment duration must be at least 1 second',
		});
	}

	return errors;
};

const hasChanged = computed(() => {
	const index = selectedSegmentIndex.value;
	if (index === undefined || segments.value[index] === undefined) {
		return false;
	}

	return (
		segments.value[index].label !== state.label ||
		segments.value[index].start !== state.start ||
		segments.value[index].end !== state.end ||
		segments.value[index].enabled !== state.enabled
	);
});

watch(() => {
	return getCurrentSegment.value?.start;
}, (newStart) => {
	if (!newStart) {
		return;
	}

	playingTimestampValue.value = newStart;
}, { immediate: true });

watch(state, async() => {
	if (formReference.value) {
		await formReference.value.validate({});
	}
}, { deep: true });

watch(() => {
	return formReference.value?.errors;
}, (formErrors) => {
	if (formErrors?.length !== 0) {
		return;
	}

	// no errors, update the segment
	const index = selectedSegmentIndex.value;
	if (!hasChanged.value || index === undefined || segments.value[index] === undefined) {
		return;
	}

	segments.value[index] = {
		...segments.value[index],
		label: state.label,
		start: state.start,
		end: state.end,
		enabled: state.enabled,
	};

	segmentsHistory.commit();
});

watchEffect(() => {
	if (selectedSegmentIndex.value === undefined) {
		return;
	}

	const segment = segments.value[selectedSegmentIndex.value];
	if (segment) {
		state.label = segment.label || '';
		state.start = segment.start;
		state.end = segment.end;
		state.enabled = segment.enabled;
	}
});
</script>
