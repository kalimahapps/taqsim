import type { FileHandle } from '@tauri-apps/plugin-fs';
import { registerMp3Encoder } from '@mediabunny/mp3-encoder';
import { open } from '@tauri-apps/plugin-fs';
import { mkdir, exists } from '@tauri-apps/plugin-fs';
import {
	Input,
	Output,
	Conversion,
	ALL_FORMATS,
	Mp4OutputFormat,
	StreamTarget,
	UrlSource
} from 'mediabunny';
import type { StreamTargetChunk } from 'mediabunny';
import { convertFileSrc } from '@tauri-apps/api/core';
import type { OutputLocation, Segment } from '~/types';
type SegmentError = Record<string, string[]>;

registerMp3Encoder();

const { getSetting } = useApplicationSettings();
const { getFilePathInfo, getEnabledSegments, filePath } = useStore();
const isProcessing = ref(false);
const totalProgress = ref(0);
const currentlyProcessedSegmentIndex = ref<number>(0);
const currentlyProcessedSegment = ref<Segment>();
const segmentsErrors = ref<SegmentError>({});

const addSegmentError = (index: number, errorMessage: string) => {
	const segmentKey = (index + 1).toString();
	if (!segmentsErrors.value[segmentKey]) {
		segmentsErrors.value[segmentKey] = [];
	}
	segmentsErrors.value[segmentKey].push(errorMessage);
};

const getWritable = function(fileTarget: string): WritableStream<StreamTargetChunk> {
	// Create output file
	let outputFileHandle: FileHandle | undefined;

	return new WritableStream<StreamTargetChunk>({
		start: async () => {
			outputFileHandle = await open(fileTarget, {
				write: true,
				create: true,
				truncate: true,
			});
		},
		write: async (chunk) => {
			if (!outputFileHandle) {
				throw new Error('Output file handle is not initialized.');
			}

			await outputFileHandle.seek(chunk.position, 0);
			await outputFileHandle.write(chunk.data);
		},
		close: async() => {
			if (outputFileHandle) {
				await outputFileHandle.close();
				outputFileHandle = undefined;
				console.log('File written successfully to', fileTarget);
			}
		},
		abort(reason) {
			console.error('Stream aborted:', reason);
		},
	});
};

const throttledtotalProgress = refThrottled(totalProgress, 500);
const progressPercentage = computed(() => {
	const segments = getEnabledSegments.value;
	if (segments.length === 0) {
		return 0;
	}

	return Math.min(100, Math.floor(throttledtotalProgress.value / segments.length));
});

const placeholdersReplacement = {
	'{file_name}': () => {
		if (!getFilePathInfo.value) {
			return '';
		}

		return getFilePathInfo.value.fileName;
	},
	'{segment_index}': () => {
		return (currentlyProcessedSegmentIndex.value + 1).toString();
	},
	'{padded_segment_index}': () => {
		const index = currentlyProcessedSegmentIndex.value + 1;
		let padding = 2;
		if (getEnabledSegments.value.length >= 1000) {
			padding = 4;
		} else if (getEnabledSegments.value.length >= 100) {
			padding = 3;
		}
		return index.toString().padStart(padding, '0');
	},
	'{segment_start_time}': () => {
		if (!currentlyProcessedSegment.value) {
			return '';
		}

		return useFormatDuration(currentlyProcessedSegment.value.start).replaceAll(':', '.');
	},
	'{segment_end_time}': () => {
		if (!currentlyProcessedSegment.value) {
			return '';
		}

		return useFormatDuration(currentlyProcessedSegment.value.end).replaceAll(':', '.');
	},
	'{timestamp}': () => {
		return useDateFormat(useNow(), 'YYYYMMDD_HHmmss').value;
	},
	'{label}': () => {
		if (!currentlyProcessedSegment.value?.label) {
			return '';
		}

		return currentlyProcessedSegment.value.label;
	},
};

const getFileName = () => {
	const fileNameTemplate = getSetting<string>('fileNameTemplate');
	const placeholdersKeys = Object.keys(placeholdersReplacement).map((key) => {
		return key.replaceAll('{', '\\{').replaceAll('}', '\\}');
	});
	const placeholdersRegex = new RegExp(placeholdersKeys.join('|'), 'gu');

	const finalFileName = fileNameTemplate.replace(placeholdersRegex, (matched) => {
		const replacer = placeholdersReplacement[matched as keyof typeof placeholdersReplacement];
		if (!replacer) {
			return matched;
		}
		return replacer();
	});
	return finalFileName;
};

const canOverwriteTarget = async (fileTarget: string) => {
	const canOverwrite = getSetting<boolean>('overwriteExistingFiles');
	if (canOverwrite) {
		return true;
	}

	try {
		const fileHandle = await open(fileTarget, { read: true });
		await fileHandle.close();
		return false;
	} catch {
		return true;
	}
};

const ensureDirectoryExists = async (directoryPath: string) => {
	const directoryExists = await exists(directoryPath);
	if (!directoryExists) {
		await mkdir(directoryPath, { recursive: true });
	}

	return directoryPath;
};

const getOutputBase = async (
	fileInfo: {
		baseDirectory: string;
		fileName: string;
		extension: string;
	}
) => {
	const outputLocation = getSetting<OutputLocation>('outputLocation');
	if (outputLocation === 'same-as-source') {
		return fileInfo.baseDirectory;
	}

	if (outputLocation === 'folder') {
		const { fileName, baseDirectory } = fileInfo;
		const customOutputFolder = await ensureDirectoryExists(`${baseDirectory}/${fileName}`);
		return customOutputFolder;
	}

	const customPath = getSetting<string>('customOutputDirectory');
	return ensureDirectoryExists(customPath);
};

const exportVideo = async function() {
	isProcessing.value = false;
	segmentsErrors.value = {};
	totalProgress.value = 0;
	currentlyProcessedSegmentIndex.value = -1;
	currentlyProcessedSegment.value = undefined;

	const segments = getEnabledSegments.value;
	if (segments.length === 0) {
		useWarningToast('No enabled segments to export.');
		return;
	}

	if (getFilePathInfo.value === '') {
		useErrorToast('File path information is missing.');
		return;
	}

	const outputBase = await getOutputBase(getFilePathInfo.value);
	isProcessing.value = true;
	const input = new Input({
		formats: ALL_FORMATS,
		source: new UrlSource(convertFileSrc(filePath.value)),
	});

	for (const segment of segments) {
		currentlyProcessedSegment.value = segment;
		currentlyProcessedSegmentIndex.value = segments.indexOf(segment);

		const fileName = getFileName();
		const targetFile = `${outputBase}/${fileName}.${getFilePathInfo.value.extension}`;

		const canOverwrite = await canOverwriteTarget(targetFile);
		if (!canOverwrite) {
			addSegmentError(
				currentlyProcessedSegmentIndex.value,
				`File "${fileName}.${getFilePathInfo.value.extension}" already exists and overwriting is disabled.`
			);

			// Update progress to skip this segment
			totalProgress.value += 100;
			continue;
		}

		const writable = getWritable(targetFile);
		const output = new Output({
			format: new Mp4OutputFormat(),
			target: new StreamTarget(writable),
		});

		const conversion = await Conversion.init({
			input,
			output,
			trim: {
				start: segment.start / 1000,
				end: segment.end / 1000,
			},
		});

		conversion.onProgress = (progress: number) => {
			// Progress is between 0 and 1
			const segmentIndex = segments.indexOf(segment);
			totalProgress.value = Math.round(progress * 100) + (segmentIndex * 100);
		};

		try {
			await conversion.execute();
		} catch (error) {
			console.error('Conversion Error:', error);
			addSegmentError(
				currentlyProcessedSegmentIndex.value,
				`Conversion failed: ${(error as Error).message}`
			);
		}
	}

	isProcessing.value = false;
};

const useExportVideo = () => {
	return {
		progressPercentage,
		isProcessing,
		exportVideo,
		currentlyProcessedSegmentIndex,
		segmentsErrors,
	};
};

export { useExportVideo };