const { videoInfo, videoElement, getEnabledSegments } = useStore();

const ctrlPressed = useKeyModifier('Control');
let stopConsecutivePlayWatcher: ReturnType<typeof watch>;

const pauseVideo = () => {
	videoInfo.value.playing = false;
};

const playVideo = () => {
	videoInfo.value.playing = true;
};

const setCurrentTime = (time: number) => {
	if (!videoElement.value) {
		console.warn('videoElement is not set');
		return;
	}

	videoElement.value.currentTime = time;
};

const playSegments = () => {
	const segments = getEnabledSegments.value;
	if (!segments || segments.length === 0) {
		console.warn('No segments available to play');
		return;
	}

	let currentSegmentIndex = 0;

	// Watch for changes in currentTime
	stopConsecutivePlayWatcher = watch(
		() => { return videoInfo.value.currentTime; },
		(currentTime) => {
			const segment = segments[currentSegmentIndex];
			if (!segment) {
				stopConsecutivePlayWatcher();
				videoInfo.value.playing = false;
				return;
			}

			// Check if the current time exceeds the end of the current segment
			if (currentTime >= segment.end / 1000) {
				currentSegmentIndex++;
				if (currentSegmentIndex < segments.length) {
					const nextSegment = segments[currentSegmentIndex];
					setCurrentTime(nextSegment.start / 1000);
					videoInfo.value.playing = true;
				} else {
					stopConsecutivePlayWatcher();
					videoInfo.value.playing = false;
				}
			}
		}
	);

	// Start playing the first segment
	const firstSegment = segments[currentSegmentIndex];
	setCurrentTime(firstSegment.start / 1000);
	videoInfo.value.playing = true;
};

const togglePlay = () => {
	if (stopConsecutivePlayWatcher) {
		stopConsecutivePlayWatcher();
	}

	if (videoInfo.value.playing) {
		pauseVideo();
		return;
	}

	if (ctrlPressed.value === false) {
		videoInfo.value.playing = !videoInfo.value.playing;
		return;
	}

	playSegments();
};

const moveForward = () => {
	// if control key is pressed, move one second forward
	if (ctrlPressed.value) {
		const newTime = videoInfo.value.currentTime + 1;
		setCurrentTime(Math.min(newTime, videoInfo.value.duration));
		return;
	}

	// Move one frame forward
	const frameDuration = 1 / videoInfo.value.fps;
	const newTime = videoInfo.value.currentTime + frameDuration;

	setCurrentTime(Math.min(newTime, videoInfo.value.duration));
};

const moveBackward = () => {
	// if control key is pressed, move one second backward
	if (ctrlPressed.value) {
		const newTime = videoInfo.value.currentTime - 1;
		setCurrentTime(Math.max(newTime, 0));
		return;
	}

	// Move one frame backward
	const frameDuration = 1 / videoInfo.value.fps;
	const newTime = videoInfo.value.currentTime - frameDuration;
	setCurrentTime(Math.max(newTime, 0));
};

const useVideoControls = () => {
	return {
		playVideo,
		pauseVideo,
		togglePlay,
		setCurrentTime,
		moveForward,
		moveBackward,
	};
};

export { useVideoControls };