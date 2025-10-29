<template>
	<div class="h-[50px] w-full">
		<div ref="waveform" class="size-full" />
		<UProgress v-if="isLoadingWaveform" size="xs" />
	</div>
</template>

<script setup lang="ts">
import Peaks from 'peaks.js';
import type { PeaksInstance, PeaksOptions } from 'peaks.js';

const properties = defineProps({
	/**
	 * Viewport start in milliseconds
	 */
	viewportStart: {
		type: Number,
		required: true,
	},

	/**
	 * Viewport end in milliseconds
	 */
	viewportEnd: {
		type: Number,
		required: true,
	},
});

const { viewportStart, viewportEnd } = toRefs(properties);
const isLoadingWaveform = ref(true);
const { videoElement } = useStore();
const peaksInstance = shallowRef<PeaksInstance>();
const waveform = useTemplateRef('waveform');

// this is a utility function to fetch the variables from the CSS
const cssvar = (name: string) => {
	return getComputedStyle(document.documentElement).getPropertyValue(name);
};

const refreshWaveForm = () => {
	if (!peaksInstance.value?.views){
		return;
	}

	const zoomView = peaksInstance.value.views.getView('zoomview');
	if (!zoomView){
		return;
	}

	const startTimeSeconds = viewportStart.value / 1000;
	const duration = (viewportEnd.value - viewportStart.value) / 1000;

	const roundedTime = Math.ceil(duration * 10) / 10;

	zoomView.fitToContainer();
	zoomView.setZoom({ seconds: roundedTime });
	zoomView.setStartTime(startTimeSeconds);
	zoomView.setAmplitudeScale(0.6);
};

onMounted(() => {
	isLoadingWaveform.value = true;
	const options: PeaksOptions = {
		zoomview: {
			container: waveform.value as HTMLElement,
			waveformColor: cssvar('--color-primary-500'),
			showAxisLabels: false,
			enablePoints: false,
			enableSegments: false,
			playheadWidth: 0,
		},
		mediaElement: videoElement.value as HTMLMediaElement,
		webAudio: {
			audioContext: new AudioContext(),
		},
		axisGridlineColor: '#fcfcfc00',
		zoomLevels: [1],
	};

	Peaks.init(options, function(error, peaks) {
		if (error) {
			useErrorToast(`Error loading waveform: ${error.message}`);
			isLoadingWaveform.value = false;
		}

		if (!peaks){
			return;
		}

		isLoadingWaveform.value = false;
		peaksInstance.value = peaks;
		refreshWaveForm();
	});
});

useResizeObserver(waveform, () => {
	refreshWaveForm();
});

watch([viewportStart, viewportEnd], () => {
	refreshWaveForm();
}, { immediate: true });

onUnmounted(() => {
	if (peaksInstance.value) {
		peaksInstance.value.destroy();
	}
});
</script>

<style scoped>
#zoomview-container, #overview-container {
  width: 100%;
  height: 100px;
}
</style>