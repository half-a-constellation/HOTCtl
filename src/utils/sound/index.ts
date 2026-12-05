// SPDX-License-Identifier: AGPL-3.0-or-later
import clickUrl from '@assets/third-party/sfx ui click.wav';
import popUrl from '@assets/third-party/SFX_Pop_Bubble_Single_3.wav';

const context = new AudioContext();

const load = async (url: string) => {
	try {
		const response = await fetch(url);
		return await context.decodeAudioData(await response.arrayBuffer());
	} catch {
		return null;
	}
};

const click = load(clickUrl);
const pop = load(popUrl);

const play = async (sound: Promise<AudioBuffer | null>) => {
	const buffer = await sound;
	if (!buffer) return;
	if (context.state !== 'running') await context.resume().catch(() => {});
	const source = context.createBufferSource();
	source.buffer = buffer;
	source.connect(context.destination);
	source.start();
};

export const playClick = () => play(click);
export const playPop = () => play(pop);
