// SPDX-License-Identifier: AGPL-3.0-or-later
export const HOUR = 3600;
export const DAY = 86400;

export const clock = (seconds: number) =>
	new Date(seconds * 1000).toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	});

export const ago = (seconds: number) => {
	const diff = Math.max(0, Math.floor(Date.now() / 1000 - seconds));
	if (diff < 60) return 'just now';
	if (diff < HOUR) return `${Math.floor(diff / 60)} min ago`;
	return `${Math.floor(diff / HOUR)} h ago`;
};

export const pad = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export const formatUptime = (seconds: number) => {
	const days = Math.floor(seconds / DAY);
	const hours = Math.floor((seconds % DAY) / HOUR);
	const minutes = Math.floor((seconds % HOUR) / 60);
	if (days > 0) return `up ${days}d ${hours}h`;
	if (hours > 0) return `up ${hours}h ${minutes}m`;
	return `up ${minutes}m`;
};
