// SPDX-License-Identifier: AGPL-3.0-or-later
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import {
	BlockedPlayer,
	ChatKind,
	ChatLine,
	GameInstall,
	InstallProgress,
	JoinRequest,
	Player,
	PlayerReport,
	PlayerStatus,
	ServerConfig,
	ServerStatus,
} from '@type/ServerData';
import { BlockedKind } from '@type/AppData';

export const TAGS = ['focus', 'mature', 'chill', 'break', 'modded'];

const SETUP = 'SETUP ';

export const hotcli = (...args: (string | number | boolean)[]) =>
	invoke<string>('hotcli', { args: args.map(String) });

export const tryHotcli = async (...args: (string | number | boolean)[]) => {
	try {
		const out = await hotcli(...args);
		return out.startsWith('ERR') ? null : out;
	} catch {
		return null;
	}
};

export const errorText = (error: unknown) =>
	String(error)
		.replace(/^ERR\s*/, '')
		.replace(SETUP, '');

const fields = (text: string) => {
	const map: Record<string, string> = {};
	for (const match of text.matchAll(/(\w+)=("([^"]*)"|\S+)/g)) {
		map[match[1].toLowerCase()] = match[3] ?? match[2];
	}
	return map;
};

const bool = (value: string | undefined, fallback: boolean) =>
	value === undefined ? fallback : value === 'true';

const list = (value: string | undefined) =>
	(value ?? '')
		.split(',')
		.map((v) => v.trim())
		.filter((v) => v && v !== '(none)');

const RICH_TEXT =
	/<\/?(?:color|b|i|u|s|size|sup|sub|mark|font|material|sprite|alpha|noparse|nobr|lowercase|uppercase|smallcaps|voffset|cspace|mspace|pos|indent|line-height|link|style|gradient|rotate|space|width|align|margin)(?:=[^>]*)?>|<#[0-9a-f]{3,8}>/gi;

const plain = (value: string | undefined) => {
	const raw = value ?? '';
	return raw.replace(RICH_TEXT, '').trim() || raw;
};

const columns = (out: string | null) =>
	(out ?? '')
		.split('\n')
		.filter((line) => line.includes('\t'))
		.map((line) => line.split('\t'));

export const OFFLINE_STATUS: ServerStatus = {
	running: false,
	needsSetup: false,
	fps: null,
	serverId: '',
	serverName: '',
	members: 0,
	maxMembers: 0,
	nextRestart: '',
	uptime: null,
	hotwatch: false,
	windowControl: false,
	error: '',
};

export const getStatus = async (): Promise<ServerStatus> => {
	try {
		const out = await hotcli('status');
		const map = fields(out);
		const hotwatch = map.hotwatch === 'running';
		if (map.running !== 'true') return { ...OFFLINE_STATUS, hotwatch };
		const [members, maxMembers] = (map.members ?? '0/0').split('/').map(Number);
		const restart = out.match(/^restart=(.*)$/m)?.[1] ?? '';
		return {
			...OFFLINE_STATUS,
			running: true,
			fps: map.fps ? Number(map.fps) : null,
			serverId: map.server && map.server !== 'none' ? map.server : '',
			serverName: map.name ?? '',
			members: members || 0,
			maxMembers: maxMembers || 0,
			nextRestart: restart === 'off' ? '' : restart,
			uptime: map.uptime ? Number(map.uptime) : null,
			hotwatch,
			windowControl: map.window === 'shown' || map.window === 'hidden',
		};
	} catch (e) {
		const error = String(e);
		return {
			...OFFLINE_STATUS,
			needsSetup: error.startsWith(SETUP),
			error: errorText(error),
		};
	}
};

export const DEFAULT_CONFIG: ServerConfig = {
	name: 'My HOTServer',
	maxPlayers: 16,
	public: true,
	voiceChat: false,
	requestToJoin: false,
	tags: ['focus'],
	welcomeMessageEnabled: true,
	welcomeMessage: 'Welcome, {name}! Be kind and keep chat cozy.',
	port: 27555,
	targetFps: 30,
	showLaunchNotice: true,
	crashDetection: true,
	restartEnabled: false,
	restartTimes: ['04:00'],
	restartDays: ['daily'],
	smartRestart: true,
	smartRestartMaxWait: 120,
	restartWarnings: true,
	restartWarnLeads: [15, 5, 1],
	restartWarnMessage: 'Restart due in {time}.',
	headless: false,
	portraits: true,
	showWindow: false,
};

export const getConfig = async (): Promise<ServerConfig | null> => {
	const out = await tryHotcli('config');
	if (out === null) return null;
	const map = fields(out);
	const d = DEFAULT_CONFIG;
	return {
		name: map.name ?? d.name,
		maxPlayers: Number(map.maxplayers ?? d.maxPlayers),
		public: bool(map.public, d.public),
		voiceChat: bool(map.voicechat, d.voiceChat),
		requestToJoin: bool(map.requesttojoin, d.requestToJoin),
		tags: map.tags !== undefined ? list(map.tags) : d.tags,
		welcomeMessageEnabled: bool(map.welcomemessageenabled, d.welcomeMessageEnabled),
		welcomeMessage: map.welcomemessage ?? d.welcomeMessage,
		port: Number(map.port ?? d.port),
		targetFps: Number(map.targetfps ?? d.targetFps),
		showLaunchNotice: bool(map.showlaunchnotice, d.showLaunchNotice),
		crashDetection: bool(map.crashdetection, d.crashDetection),
		restartEnabled: bool(map.restartenabled, d.restartEnabled),
		restartTimes: map.restarttimes !== undefined ? list(map.restarttimes) : d.restartTimes,
		restartDays: map.restartdays !== undefined ? list(map.restartdays) : d.restartDays,
		smartRestart: bool(map.smartrestart, d.smartRestart),
		smartRestartMaxWait: Number(map.smartrestartmaxwait ?? d.smartRestartMaxWait),
		restartWarnings: bool(map.restartwarnings, d.restartWarnings),
		restartWarnLeads:
			map.restartwarnleads !== undefined
				? list(map.restartwarnleads).map(Number)
				: d.restartWarnLeads,
		restartWarnMessage: map.restartwarnmessage ?? d.restartWarnMessage,
		headless: bool(map.headless, d.headless),
		portraits: bool(map.portraits, d.portraits),
		showWindow: bool(map.showwindow, d.showWindow),
	};
};

const statuses: PlayerStatus[] = ['Online', 'Away', 'Busy'];

export const getPlayers = async (): Promise<Player[]> =>
	columns(await tryHotcli('roster')).map((c) => ({
		steamId: c[0],
		name: plain(c[1]),
		joined: c[2] ? Number(c[2]) : null,
		status: statuses.find((s) => s === c[3]) ?? 'Online',
		pomo: c[4] === '1',
		color: c[5] || '#EA9487',
		gold: c[6] === '1',
		muted: c[7] === '1',
		pronouns: plain(c[8]),
		languages: plain(c[9]),
		location: plain(c[10]),
		field: plain(c[11]),
		about: plain(c[12]),
		host: c[13] === '1',
	}));

const chatKinds: ChatKind[] = ['msg', 'local', 'event', 'server', 'tell', 'muted'];

export const getChat = async (after: number) => {
	const out = await tryHotcli('chat', after);
	if (out === null) return null;
	const latest = Number(out.match(/^latest=(\d+)/m)?.[1] ?? 0);
	const lines: ChatLine[] = columns(out).map((c) => ({
		id: Number(c[0]),
		time: Number(c[1]),
		kind: chatKinds.find((k) => k === c[2]) ?? 'msg',
		name: plain(c[3]),
		steamId: c[4] ?? '',
		text: plain(c[5]),
	}));
	return { latest, lines };
};

export const getRequests = async (): Promise<JoinRequest[]> =>
	columns(await tryHotcli('requests')).map((c) => ({
		steamId: c[0],
		name: plain(c[1]),
		since: Number(c[2] ?? 0),
	}));

export const getReports = async (): Promise<PlayerReport[]> =>
	columns(await tryHotcli('reports')).map((c) => ({
		id: c[0],
		time: Number(c[1] ?? 0),
		reporter: plain(c[2]),
		steamId: c[3] ?? '',
		name: plain(c[4]),
		reason: c[5] ?? '',
		explanation: c[6] ?? '',
	}));

export const getBlocked = async (kind: BlockedKind): Promise<BlockedPlayer[]> =>
	columns(await tryHotcli(kind)).map((c) => ({ steamId: c[0], name: plain(c[1]) }));

export const getPortrait = async (steamId: string) => {
	const path = await tryHotcli('portrait', steamId);
	if (!path) return null;
	try {
		return await invoke<string>('read_image', { path: path.trim() });
	} catch {
		return null;
	}
};

export const getGameFolder = () => invoke<string | null>('current_install').catch(() => null);

export const getInstalls = () => invoke<GameInstall[]>('installs').catch((): GameInstall[] => []);

export const setInstall = (path: string) => invoke<GameInstall>('set_install', { path });

export const currentMod = () => invoke<GameInstall | null>('current_mod').catch(() => null);

export const managerName = (install: GameInstall) => install.label.split(' · ')[0];

export const installMod = (path: string) => invoke<GameInstall>('install_mod', { path });

export const modVersion = () => invoke<string | null>('mod_version').catch(() => null);

export const newerHotctl = () => invoke<string | null>('newer_hotctl').catch(() => null);

export const onInstallProgress = (handler: (progress: InstallProgress) => void) =>
	listen<InstallProgress>('install-progress', (event) => handler(event.payload));
