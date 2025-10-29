const activeElement = useActiveElement();
const notUsingInput = computed(() => {
	return activeElement.value?.tagName !== 'INPUT'
  && activeElement.value?.tagName !== 'TEXTAREA';
});
const keys = useMagicKeys();

const useShortcut = (key: keyof typeof keys, callback: () => void) => {
	if (!keys[key]) {
		return;
	}

	whenever(keys[key], () => {
		if (notUsingInput.value) {
			callback();
		}
	});
};

export { useShortcut };