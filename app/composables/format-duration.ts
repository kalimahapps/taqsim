const useFormatDuration = (milliseconds: number) => {
	if (Number.isNaN(milliseconds) || milliseconds < 0) {
		return '00:00:00.000';
	}

	const totalSeconds = Math.floor(milliseconds / 1000);
	const ms = milliseconds % 1000;
	const seconds = totalSeconds % 60;
	const minutes = Math.floor(totalSeconds / 60) % 60;
	const hours = Math.floor(totalSeconds / 3600);

	const displayMilliseconds = ms.toString().padStart(3, '0');
	const displaySeconds = seconds.toString().padStart(2, '0');
	const displayMinutes = minutes.toString().padStart(2, '0');
	const displayHours = hours.toString().padStart(2, '0');

	return `${displayHours}:${displayMinutes}:${displaySeconds}.${displayMilliseconds}`;
};

const useMillisecondsToFrames = (milliseconds: number) => {
	const { videoInfo } = useStore();
	const { fps } = toRefs(videoInfo.value);

	return Math.round((milliseconds / 1000) * fps.value);
};

const useFramesToMilliseconds = (frames: number, fps: number) => {
	return Math.round((frames / fps) * 1000);
};

export { useMillisecondsToFrames, useFramesToMilliseconds, useFormatDuration };