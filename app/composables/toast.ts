
const useErrorToast = (title: string) => {
	const { $toast } = useNuxtApp();
	return $toast.error(title);
};

const useSuccessToast = (title: string) => {
	const { $toast } = useNuxtApp();
	return $toast.success(title);
};

const useWarningToast = (title: string) => {
	const { $toast } = useNuxtApp();
	return $toast.warning(title);
};

const useInfoToast = (title: string) => {
	const { $toast } = useNuxtApp();
	return $toast.info(title);
};

export { useErrorToast, useSuccessToast, useWarningToast, useInfoToast };