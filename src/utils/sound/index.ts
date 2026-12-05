// SPDX-License-Identifier: AGPL-3.0-or-later
import clickUrl from '@assets/third-party/sfx ui click.wav';
import popUrl from '@assets/third-party/SFX_Pop_Bubble_Single_3.wav';

const load = (url: string) => {
	const audio = new Audio(url);
	audio.preload = 'auto';
	return audio;
};

const click = load(clickUrl);
const pop = load(popUrl);

const play = (base: HTMLAudioElement) => {
	const audio = base.cloneNode() as HTMLAudioElement;
	audio.play().catch(() => {});
};

export const playClick = () => play(click);
export const playPop = () => play(pop);
