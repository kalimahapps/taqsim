import { load } from '@tauri-apps/plugin-store';
import type { ApplicationSettings } from '~/types';

const applicationSettingsData = ref<ApplicationSettings>({
	autoSave: 'never',
	autoSaveInterval: 1,
	showWaveForm: true,
	fileNameTemplate: '{file_name}-seg{padded_segment_index}',
	overwriteExistingFiles: true,
	outputLocation: 'folder',
	customOutputDirectory: '',
});

const applicationSettingsStore = await load('taqsim-settings.bin', {
	defaults: { ...applicationSettingsData.value },
	autoSave: false,
});

applicationSettingsStore.onChange<keyof ApplicationSettings>((key, value) => {
	applicationSettingsData.value[key] = value;
});

const getSetting = <T>(key: keyof ApplicationSettings) => {
	return applicationSettingsData.value[key] as T;
};

const setSetting = async (key: keyof ApplicationSettings, value: any) => {
	await applicationSettingsStore.set(key, value);
};

const setAllSettings = async (newSettings: Partial<ApplicationSettings>) => {
	for (const key of Object.keys(newSettings)) {
		const settingKey = key as keyof ApplicationSettings;
		await applicationSettingsStore.set(settingKey, newSettings[settingKey]);
	}
};

const useApplicationSettings = function () {
	return {
		getSetting,
		setSetting,
		applicationSettingsData,
		setAllSettings,
	};
};

export { useApplicationSettings };