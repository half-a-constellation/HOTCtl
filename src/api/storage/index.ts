// SPDX-License-Identifier: AGPL-3.0-or-later
import { ActivityData, ActivitySample } from '@type/AppData';
import { ChatLine } from '@type/ServerData';
import { DAY } from '@utils/time';

const KEYS = {
	onboarded: 'hotctl.onboarded',
	chat: 'hotctl.chat',
	activity: 'hotctl.activity',
};

const KEEP_DAYS = 28;
const CHAT_LIMIT = 500;

const read = <T>(key: string, fallback: T): T => {
	try {
		const raw = localStorage.getItem(key);
		return raw === null ? fallback : (JSON.parse(raw) as T);
	} catch {
		return fallback;
	}
};

const write = (key: string, value: unknown) => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		return;
	}
};

export const loadOnboarded = () => read(KEYS.onboarded, false);
export const saveOnboarded = (value: boolean) => write(KEYS.onboarded, value);

export const loadChat = () => read<ChatLine[]>(KEYS.chat, []);
export const saveChat = (lines: ChatLine[]) => write(KEYS.chat, lines.slice(-CHAT_LIMIT));
export const trimChat = (lines: ChatLine[]) => lines.slice(-CHAT_LIMIT);

export const loadActivity = () => read<ActivityData>(KEYS.activity, { samples: [], seen: {} });

export const recordActivity = (count: number, steamIds: string[]) => {
	const now = Math.floor(Date.now() / 1000);
	const data = loadActivity();
	const latest: ActivitySample = [now, count];
	const samples = [...data.samples, latest].filter(([time]) => now - time < KEEP_DAYS * DAY);
	const seen = { ...data.seen };
	for (const id of steamIds) {
		seen[id] = { first: seen[id]?.first ?? now, last: now };
	}
	const next = { samples, seen };
	write(KEYS.activity, next);
	return next;
};
