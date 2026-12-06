// SPDX-License-Identifier: AGPL-3.0-or-later
export type PlayerStatus = 'Online' | 'Away' | 'Busy';

export type ChatKind = 'msg' | 'local' | 'event' | 'server' | 'tell' | 'muted';

export type ServerStatus = {
	running: boolean;
	needsSetup: boolean;
	fps: number | null;
	serverId: string;
	serverName: string;
	members: number;
	maxMembers: number;
	nextRestart: string;
	uptime: number | null;
	hotwatch: boolean;
	windowControl: boolean;
	error: string;
};

export type ServerConfig = {
	name: string;
	maxPlayers: number;
	public: boolean;
	voiceChat: boolean;
	requestToJoin: boolean;
	tags: string[];
	welcomeMessageEnabled: boolean;
	welcomeMessage: string;
	port: number;
	targetFps: number;
	showLaunchNotice: boolean;
	crashDetection: boolean;
	restartEnabled: boolean;
	restartTimes: string[];
	restartDays: string[];
	smartRestart: boolean;
	smartRestartMaxWait: number;
	restartWarnings: boolean;
	restartWarnLeads: number[];
	restartWarnMessage: string;
	headless: boolean;
	portraits: boolean;
	showWindow: boolean;
};

export type Player = {
	steamId: string;
	name: string;
	joined: number | null;
	status: PlayerStatus;
	pomo: boolean;
	color: string;
	gold: boolean;
	muted: boolean;
	pronouns: string;
	languages: string;
	location: string;
	field: string;
	about: string;
	host: boolean;
};

export type ChatLine = {
	id: number;
	time: number;
	kind: ChatKind;
	name: string;
	steamId: string;
	text: string;
};

export type JoinRequest = {
	steamId: string;
	name: string;
	since: number;
};

export type PlayerReport = {
	id: string;
	time: number;
	reporter: string;
	steamId: string;
	name: string;
	reason: string;
	explanation: string;
};

export type BlockedPlayer = {
	steamId: string;
	name: string;
};

export type GameInstall = {
	path: string;
	label: string;
	hotServer: string | null;
	managed: boolean;
};

export type InstallProgress = {
	stage: 'download' | 'install';
	done: number;
	total: number;
};
