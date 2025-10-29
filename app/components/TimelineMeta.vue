<template>
	<div
		class="bg-secondary-100
			dark:bg-secondary-900/10
			border-secondary-300/20
			dark:border-secondary-700/30
			border-t
			flex
			justify-between
			gap-2
			px-2
			tabular-nums
			text-xs"
	>
		<div class="flex">
			<div class="p-2">
				{{ useFormatDuration(videoInfo.currentTimeMilliseconds) }}
			</div>
			<UPopover arrow>
				<TaqsimButton
					class="rounded-none"
					variant="ghost"
					:label="`${videoInfo.currentTimeFrames}`"
					leading-icon="ic:keyframe-position"
					size="xs"
				/>

				<template #content>
					<div class="p-4 w-64">
						<UFormField label="Go To Frame" :error="selectedFrameError">
							<UInput
								v-model="selectedFrame"
								placeholder="Select frame"
								type="number"
								:min="0"
								:max="videoInfo.durationInFrames"
							/>
						</UFormField>
					</div>
				</template>
			</UPopover>
			<TaqsimButton
				icon="bs:soundwave"
				variant="ghost"
				class="rounded-none"
				@click="toggleWaveForm"
			/>
		</div>
		<div class="flex">
			<div class="p-2 hover:bg-white/50">
				fps: {{ fps }}
			</div>
			<div class="p-2">
				duration: {{ useFormatDuration(getTotalSegmentDuration) }}
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
const { setSetting, getSetting } = useApplicationSettings();
const { videoInfo, getTotalSegmentDuration } = useStore();
const { fps } = toRefs(videoInfo.value);
const selectedFrame = ref(0);
const selectedFrameError = ref();

const toggleWaveForm = async () => {
	const currentSetting = getSetting<boolean>('showWaveForm');
	await setSetting('showWaveForm', !currentSetting);
};

watch(
	() => {
		 return videoInfo.value.currentTimeFrames;
	},
	(newFrame) => {
		selectedFrame.value = newFrame;
	}
);
watch(
	selectedFrame,
	(newFrame) => {
		if (newFrame < 0 || newFrame > videoInfo.value.durationInFrames) {
			selectedFrameError.value = `Frame must be between 0 and ${videoInfo.value.durationInFrames}`;
			return;
		}

		selectedFrameError.value = undefined;
		const milliseconds = useFramesToMilliseconds(newFrame, fps.value);
		videoInfo.value.currentTime = milliseconds / 1000;
	}
);
</script>