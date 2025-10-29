<template>
	<Html class="overflow-x-hidden">
		<Body class="antialiased font-sans">
			<UApp>
				<NuxtLayout>
					<Toaster position="bottom-right" rich-colors :theme="colorMode.value" />
					<NuxtPage />
				</NuxtLayout>
			</UApp>
		</Body>
	</Html>
</template>

<script setup lang="ts">
const colorMode = useColorMode();
</script>
