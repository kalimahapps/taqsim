import type { TimelineItem } from 'vue-timeline-chart';

type Segment = TimelineItem & {
	enabled: boolean, index: number, end: number, label?: string, type: 'range'
};
type AutoSaveOption = 'never' | 'on-change' | 'interval';
type OutputLocation = 'folder' | 'same-as-source' | 'custom';
type ApplicationSettings = {
	autoSave: AutoSaveOption;
	autoSaveInterval: number;
	showWaveForm: boolean;
	fileNameTemplate: string;
	overwriteExistingFiles: boolean;
	outputLocation: OutputLocation;
	customOutputDirectory: string;
};

export type {
	Segment,
	ApplicationSettings,
	AutoSaveOption,
	OutputLocation
};