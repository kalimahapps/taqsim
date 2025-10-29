<template>
	<UModal
		v-model:open="isApplicationSettingsModalOpen"
		title="Settings"
		:dismissible="false"
	>
		<template #body>
			<UForm
				ref="form"
				:validate="validate"
				:state="settingsValues"
				class="space-y-4"
				:schema="schema"
				@submit="onFormSubmit"
			>
				<div class="flex flex-col gap-4">
					<ApplicationSettingField label="Auto Save" name="auto_save">
						<USelect
							v-model="settingsValues.autoSave"
							:items="autoSaveOptions"
							class="w-44"
						/>
					</ApplicationSettingField>

					<ApplicationSettingField
						v-if="settingsValues.autoSave === 'interval'"
						label="Auto Save Interval"
						description="(in minutes)"
						name="autoSaveInterval"
					>
						<UInput
							v-model="settingsValues.autoSaveInterval"
							type="number"
							class="w-16"
							:min="1"
							:max="60"
						/>
					</ApplicationSettingField>

					<ApplicationSettingField
						orientation="vertical"
						label="File Name Template"
						name="fileNameTemplate"
						:help="getFileNameTemplateExample"
					>
						<UInput
							ref="file-name-template-input"
							v-model="settingsValues.fileNameTemplate"
							spellcheck="false"
						/>
						<template #label="{label}">
							<div class="flex items-center gap-2">
								<div>
									{{ label }}
								</div>
								<div
									class="cursor-pointer
										hover:text-primary"
									@click="togglePlaceHoldersDisplay"
								>
									<VueIcon
										v-if="!placeholdersDisplay"
										name="an:filled-caret-down"
									/>
									<VueIcon v-else name="an:filled-caret-up" />
								</div>
							</div>
						</template>
						<template v-if="placeholdersDisplay" #description>
							<span class="text-xs">
								Available Placeholders:
							</span>
							<div
								class="flex
									flex-wrap
									gap-x-2
									gap-y-1
									mt-1
									text-neutral-500
									text-xs"
							>
								<UTooltip
									v-for="placeholderDescription, placeholderKey in placeholders"
									:key="placeholderKey"
									:text="placeholderDescription"
									:delay-duration="0"
									:content="{ side: 'top', sideOffset: 0 }"
								>
									<div
										:class="getPlaceholderClasses(placeholderKey)"
										@click="onPlaceHolderClick(placeholderKey)"
									>
										{{ placeholderKey }}
									</div>
								</UTooltip>
							</div>
						</template>
					</ApplicationSettingField>

					<ApplicationSettingField
						label="Overwrite Existing Files"
						name="overwriteExistingFiles"
					>
						<USwitch v-model="settingsValues.overwriteExistingFiles" />
					</ApplicationSettingField>

					<ApplicationSettingField
						label="Output location"
						name="outputLocation"
						:description="getOutputLocationDescription"
					>
						<USelect
							v-model="settingsValues.outputLocation"
							:items="outputLocationOptions"
							class="w-44"
						/>
					</ApplicationSettingField>

					<ApplicationSettingField
						v-if="settingsValues.outputLocation === 'custom'"
						label="Custom Output Directory"
						name="customOutputDirectory"
						orientation="vertical"
					>
						<UInput
							v-model="settingsValues.customOutputDirectory"
							class="cursor-pointer w-full"
							variant="subtle"
							readonly
							:ui="{
								base: 'cursor-pointer',
							}"
							@click="onCustomOutputPathClick"
						/>
					</ApplicationSettingField>
				</div>
			</UForm>
		</template>
		<template #footer="{ close }">
			<TaqsimButton
				label="Cancel"
				color="warning"
				variant="ghost"
				@click="close"
			/>
			<TaqsimButton label="Save Settings" color="primary" @click="onSubmitClick" />
		</template>
	</UModal>
</template>

<script setup lang="ts">
import { open } from '@tauri-apps/plugin-dialog';
import * as zod from 'zod';
import type { FormError, FormSubmitEvent } from '@nuxt/ui';
const {	isApplicationSettingsModalOpen } = useStore();
const { applicationSettingsData, setAllSettings } = useApplicationSettings();

const formReference = useTemplateRef('form');
const fileNameTemplateInputReference = useTemplateRef('file-name-template-input');
const placeholdersDisplay = ref(false);

const togglePlaceHoldersDisplay = () => {
	placeholdersDisplay.value = !placeholdersDisplay.value;
};

const schema = zod.object({
	autoSave: zod.enum(['never', 'on-change', 'interval']),
	autoSaveInterval: zod.number('This field is required')
		.min(1, 'Interval must be at least 1 minute')
		.max(60, 'Interval must not exceed 60 minutes'),
	fileNameTemplate: zod.string().min(5, 'Template is too short'),
	overwriteExistingFiles: zod.boolean(),
	outputLocation: zod.enum(['folder', 'same-as-source', 'custom']),
	customOutputDirectory: zod.string().optional(),
}).superRefine((data, context) => {
	if (data.outputLocation === 'custom' && !data.customOutputDirectory) {
		context.addIssue({
			code: 'custom',
			path: ['customOutputDirectory'],
			message: 'Required when output location is set to Custom.',
		});
	}
});

type Schema = zod.output<typeof schema>;
const settingsValues = ref<Schema>({ ...applicationSettingsData.value });

const autoSaveOptions = [
	{
		label: 'Never',
		value: 'never',
	},
	{
		label: 'On Change',
		value: 'on-change',
	},
	{
		label: 'Interval',
		value: 'interval',
	},
];

const outputLocationOptions = [
	{
		label: 'Folder',
		value: 'folder',
	},
	{
		label: 'Same as Source',
		value: 'same-as-source',
	},
	{
		label: 'Custom',
		value: 'custom',
	},
];

const placeholders = {
	file_name: 'Original file name without extension',
	label: 'Segment label if set',
	segment_index: 'Segment index (starting from 1)',
	padded_segment_index: 'Segment index padded with leading zeros (e.g., 01, 02)',
	segment_start_time: 'Segment start time. Format: hh.mm.ss.mmm',
	segment_end_time: 'Segment end time. Format: hh.mm.ss.mmm',
	timestamp: 'Current timestamp. Format: YYYYMMDD_HHMMSS',
};

const uniquePlaceholderKeys = ['segment_index', 'padded_segment_index', 'segment_start_time', 'segment_end_time'];

const fakePlaceholders = {
	file_name: 'ExampleFileName',
	label: 'Intro',
	segment_index: '1',
	padded_segment_index: '01',
	segment_start_time: '00.01.05.600',
	segment_end_time: '00.02.10.200',
	timestamp: useDateFormat(useNow(), 'YYYYMMDD_HHmmss').value,
};

const getOutputLocationDescription = computed(() => {
	switch (settingsValues.value.outputLocation) {
		case 'folder': {
			return 'Files will be saved in a folder that has the same name as the source file and in the same directory.';
		}
		case 'same-as-source': {
			return 'Files will be saved in the same location as the source file.';
		}
		case 'custom': {
			return 'Files will be saved in a custom directory specified by you.';
		}
		default: {
			return '';
		}
	}
});

const onCustomOutputPathClick = async () => {
	const selected = await open({
		multiple: false,
		directory: true,
		title: 'Select a custom output directory',
	});

	if (selected){
		settingsValues.value.customOutputDirectory = selected;
	}
};

const validate = (state: Partial<Schema>): FormError[] => {
	const errors = [];

	const hasDuplicate = Object.keys(placeholders).find((key) => {
		const split = state.fileNameTemplate?.split(`{${key}}`);
		return split ? split.length - 1 > 1 : false;
	});

	if (hasDuplicate) {
		errors.push({
			name: 'fileNameTemplate',
			message: `Placeholder {${hasDuplicate}} is used multiple times.`,
		});
	}

	const hasUniquePlaceholder = uniquePlaceholderKeys.some((key) => {
		const placeholder = `{${key}}`;
		return state.fileNameTemplate?.includes(placeholder);
	});

	if (!hasUniquePlaceholder) {
		const uniquePlaceholderString = uniquePlaceholderKeys.join(', ');
		errors.push({
			name: 'fileNameTemplate',
			message: `At least one unique placeholder must be included: ${uniquePlaceholderString}.`,
		});
	}

	const findBannedCharacters = [...state.fileNameTemplate?.matchAll(/["*/:<>?\\|]/ug) || []];
	if (findBannedCharacters.length > 0) {
		const foundCharacters = [...findBannedCharacters].map((match) => {
			return match[0];
		}).join(' ');

		errors.push({
			name: 'fileNameTemplate',
			message: `The file name template contains invalid characters: ${foundCharacters}`,
		});
	}

	return errors;
};

const onSubmitClick = async () => {
	await formReference.value?.submit();
};

const onFormSubmit = async function (event: FormSubmitEvent<Schema>) {
	await setAllSettings({ ...event.data });
	isApplicationSettingsModalOpen.value = false;
};

const getUsedPlaceholders = computed(() => {
	return Object.keys(placeholders)
		.map((key) => {
			return `{${key}}`;
		})
		.filter((placeholder) => {
			return settingsValues.value.fileNameTemplate.includes(placeholder);
		});
});

const onPlaceHolderClick = (placeholderKey: string) => {
	if (getUsedPlaceholders.value.includes(`{${placeholderKey}}`)) {
		return;
	}

	const inputElement = fileNameTemplateInputReference.value?.inputRef;

	if (!inputElement) {
		return;
	}

	const cursorPosition = inputElement.selectionStart || 0;
	const templateValue = settingsValues.value.fileNameTemplate;
	const placeholder = `{${placeholderKey}}`;
	let newValue = templateValue.slice(0, cursorPosition);
	newValue += placeholder;
	newValue += templateValue.slice(cursorPosition);

	settingsValues.value.fileNameTemplate = newValue;

	// Set cursor position after the inserted placeholder
	nextTick(() => {
		inputElement.focus();
		const newCursorPosition = cursorPosition + placeholder.length;
		inputElement.setSelectionRange(newCursorPosition, newCursorPosition);
	});
};

const getPlaceholderClasses = (placeholderKey: string) => {
	if (getUsedPlaceholders.value.includes(`{${placeholderKey}}`)) {
		return 'text-neutral-400 cursor-default';
	}

	return 'cursor-pointer underline underline-offset-4 hover:text-primary';
};

const getFileNameTemplateExample = computed(() => {
	let example = settingsValues.value.fileNameTemplate;

	for (const [key, fakeValue] of Object.entries(fakePlaceholders)) {
		const placeholder = `{${key}}`;
		example = example.replaceAll(placeholder, fakeValue);
	}

	return `Example: ${example}.mp4`;
});
</script>
