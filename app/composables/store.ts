import type { Segment } from '~/types';
import { writeTextFile, readTextFile, exists } from '@tauri-apps/plugin-fs';
import { ALL_FORMATS, Input, UrlSource } from 'mediabunny';
import { convertFileSrc } from '@tauri-apps/api/core';
import type { AutoSaveOption } from '~/types';

const { getSetting, applicationSettingsData } = useApplicationSettings();

const filePath = ref('');
const getFilePathInfo = computed(() => {
	if (!filePath.value) {
		return '';
	}

	// get file base dir, name, extension
	const pathParts = filePath.value.split(/[/\\]/u);
	const fileNameWithExtension = pathParts.pop() || '';
	const baseDirectory = pathParts.join('/');

	const fileParts = fileNameWithExtension.split('.');
	const extension = fileParts.length > 1 ? fileParts.pop() || '' : '';
	const fileName = fileParts.join('.');

	return {
		baseDirectory,
		fileName,
		extension,
	};
});

const projectFilePath = computed<string>(() => {
	if (!getFilePathInfo.value) {
		return '';
	}
	return `${getFilePathInfo.value.baseDirectory}/${getFilePathInfo.value.fileName}-project.taqsim`;
});

const videoInfo = ref({
	playing: false,
	currentTime: 0,
	currentTimeMilliseconds: 0,
	currentTimeFrames: 0,
	duration: 0,
	durationInMilliseconds: 0,
	durationInFrames: 0,
	volume: 1,
	fps: 0,
});

const segments = ref<Segment[]>([]);

const segmentsHistory = useManualRefHistory(segments, {
	capacity: 30,
	clone: true,
});

const hasSegmentsSaved = ref(true);
const selectedSegmentIndex = ref<number>();
const isApplicationSettingsModalOpen = ref(false);
const videoElement = shallowRef<HTMLVideoElement | null>();
const isLoadingFileData = ref(false);
const autoSaveIntervalId = ref<number>();

const sortSegments = () => {
	const sorted = segments.value.sort((a, b) => {
		return a.start - b.start;
	});

	segments.value = sorted.map((segment, index) => {
		return {
			...segment,
			id: `segment-${index}`,
			index,
		};
	});
};

const addSegment = (start: number, end: number) => {
	segments.value.push({
		index: segments.value.length,
		id: `segment-${segments.value.length}`,
		group: 'group1',
		type: 'range',
		start,
		end,
		enabled: true,
	});
	segmentsHistory.commit();
	sortSegments();
};

const deleteSegment = (index: number) => {
	segments.value.splice(index, 1);
	segmentsHistory.commit();
	selectedSegmentIndex.value = undefined;
	if (segments.value.length === 0) {
		return;
	}

	sortSegments();
};

const getTotalSegmentDuration = computed(() => {
	let total = 0;
	for (const segment of segments.value) {
		if (segment.enabled) {
			total += (segment.end - segment.start);
		}
	}
	return total;
});

const segmentIndexAtCursor = computed(() => {
	const { currentTimeMilliseconds } = videoInfo.value;
	return segments.value.findIndex((segment) => {
		return segment.start <= currentTimeMilliseconds && segment.end >= currentTimeMilliseconds;
	});
});

/**
 * Find the segment before the current cursor position.
 */
const segmentIndexBeforeCursor = computed(() => {
	const currentTimeMs = videoInfo.value.currentTimeMilliseconds;
	return segments.value.findLastIndex((segment) => {
		return segment.end < currentTimeMs;
	});
});

/**
 * Find the segment after the current cursor position.
 */
const segmentIndexAfterCursor = computed(() => {
	const currentTimeMs = videoInfo.value.currentTimeMilliseconds;
	return segments.value.findIndex((segment) => {
		return segment.start > currentTimeMs;
	});
});

const getDisabledSegmentsIds = computed(() => {
	return segments.value.filter((segment) => {
		return !segment.enabled;
	}).map((segment) => {
		return segment.id;
	});
});

const getEnabledSegments = computed(() => {
	return segments.value.filter((segment) => {
		return segment.enabled;
	});
});

const loadFileSettings = async() => {
	const fileExists = await exists(projectFilePath.value);
	if (!fileExists) {
		return;
	}

	const fileContent = await readTextFile(projectFilePath.value);
	const parsed = JSON.parse(fileContent);
	if (parsed && Array.isArray(parsed.segments)) {
		segments.value = parsed.segments;
	}

	segmentsHistory.clear();
};

const saveSegmentsToFile = async () => {
	if (!filePath.value || !getFilePathInfo.value) {
		return;
	}

	const segmentsData = {
		segments: segments.value,
	};

	const fileContent = JSON.stringify(segmentsData, undefined, 2);
	try {
		await writeTextFile(projectFilePath.value, fileContent);
		hasSegmentsSaved.value = true;
	} catch (error) {
		console.error('Error saving segments data:', error);
	}
};

watchDebounced(() => {
	return applicationSettingsData;
}, () => {
	const autoSave = getSetting<AutoSaveOption>('autoSave');
	const autoSaveInterval = getSetting<number>('autoSaveInterval');

	// clear any existing interval
	if (autoSaveIntervalId.value) {
		clearInterval(autoSaveIntervalId.value);
		autoSaveIntervalId.value = undefined;
	}

	if (autoSave === 'interval') {
		const intervalMilliseconds = autoSaveInterval * 60 * 1000;

		autoSaveIntervalId.value = setInterval(() => {
			saveSegmentsToFile();
		}, intervalMilliseconds);
	}
}, {
	immediate: true,
	deep: true,
});

watch(() => {
	return videoInfo.value.playing;
}, (newPlaying) => {
	if (!videoElement.value) {
		return;
	}

	if (newPlaying) {
		videoElement.value.play();
	} else {
		videoElement.value.pause();
	}
}, { immediate: true });

watch(filePath, async (newPath) => {
	if (!newPath) {
		videoInfo.value = {
			playing: false,
			currentTime: 0,
			currentTimeMilliseconds: 0,
			currentTimeFrames: 0,
			duration: 0,
			durationInMilliseconds: 0,
			durationInFrames: 0,
			volume: 1,
			fps: 0,
		};
		return;
	}

	isLoadingFileData.value = true;

	// Load settings from project file if exists
	try {
		loadFileSettings();
	} catch {
		console.warn('No project file found, starting fresh.');
	}

	const input = new Input({
		formats: ALL_FORMATS,
		source: new UrlSource(convertFileSrc(filePath.value)),
	});

	videoInfo.value.duration = await input.computeDuration();
	videoInfo.value.durationInMilliseconds = Math.round(videoInfo.value.duration * 1000);

	const videoTrack = await input.getPrimaryVideoTrack();
	if (!videoTrack) {
		console.error('No video track found in the provided file.');
		return;
	}

	const packetStats = await videoTrack.computePacketStats(100);
	const averageFrameRate = packetStats.averagePacketRate;
	videoInfo.value.fps = averageFrameRate;
	videoInfo.value.durationInFrames = Math.round(videoInfo.value.duration * videoInfo.value.fps);

	isLoadingFileData.value = false;
});

watch(segmentsHistory.history, () => {
	console.log('History changed:', segmentsHistory.history.value);
	hasSegmentsSaved.value = false;
});

watch(segments, () => {
	// hasSegmentsSaved.value = false;
	if (getSetting<AutoSaveOption>('autoSave') !== 'on-change') {
		return;
	}

	saveSegmentsToFile();
}, { deep: true });

watchEffect(() => {
	for (const segment of segments.value) {
		const disabledColor = selectedSegmentIndex.value === segment.index ? 'var(--color-neutral-500)' : 'var(--color-neutral-400)';
		const enabledColor = selectedSegmentIndex.value === segment.index ? 'var(--color-secondary-500)' : 'var(--color-primary-500)';

		segment.cssVariables = {
			'--item-background': getDisabledSegmentsIds.value.includes(segment.id)
				? disabledColor
				: enabledColor,
		};
	}
});

const useStore = function () {
	return {
		filePath,
		videoInfo,
		getTotalSegmentDuration,
		videoElement,
		segments,
		segmentIndexAtCursor,
		segmentIndexBeforeCursor,
		segmentIndexAfterCursor,
		selectedSegmentIndex,
		addSegment,
		deleteSegment,
		getEnabledSegments,
		getFilePathInfo,
		isApplicationSettingsModalOpen,
		isLoadingFileData,
		hasSegmentsSaved,
		saveSegmentsToFile,
		segmentsHistory,
	};
};

export { useStore };