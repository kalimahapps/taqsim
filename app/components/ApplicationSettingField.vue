<template>
	<UFormField
		class="flex gap-2"
		:class="orientation === 'vertical' ? 'flex-col items-stretch' : 'justify-between items-center'"
		:ui="{
			'container': 'flex items-end flex-col'
		}"
	>
		<slot />
		<template v-for="(_, slot) of $slots" #[slot]="scope">
			<slot :name="slot" v-bind="scope" />
		</template>
	</UFormField>
</template>

<script setup lang="ts">
defineProps({
	/**
	 * The orientation of the field layout.
	 */
	orientation: {
		type: String as PropType<'horizontal' | 'vertical'>,
		default: 'horizontal',
	},
});
</script>
