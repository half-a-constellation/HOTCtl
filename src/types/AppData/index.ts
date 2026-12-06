// SPDX-License-Identifier: AGPL-3.0-or-later
import { GameInstall } from '@type/ServerData';

export type PowerAction = 'start' | 'stop' | 'restart';

export type ConfigKey =
	| 'name'
	| 'maxplayers'
	| 'public'
	| 'voicechat'
	| 'requesttojoin'
	| 'welcomemessageenabled'
	| 'welcomemessage'
	| 'port'
	| 'targetfps'
	| 'showlaunchnotice'
	| 'crashdetection'
	| 'restartenabled'
	| 'restarttimes'
	| 'restartdays'
	| 'smartrestart'
	| 'smartrestartmaxwait'
	| 'restartwarnings'
	| 'restartwarnleads'
	| 'restartwarnmessage'
	| 'headless'
	| 'portraits'
	| 'showwindow';

export type SetConfig = (key: ConfigKey, value: string | number | boolean) => Promise<boolean>;

export type ActivitySample = [number, number];

export type SeenPlayer = { first: number; last: number };

export type ActivityData = {
	samples: ActivitySample[];
	seen: Record<string, SeenPlayer>;
};

export type Run = (...args: (string | number | boolean)[]) => Promise<string | null>;

export type PickInstall = (path: string) => Promise<GameInstall | null>;

export type InstallMod = (path: string) => Promise<GameInstall | null>;

export type ModerationAction =
	'kick' | 'ban' | 'unban' | 'mute' | 'unmute' | 'accept' | 'deny' | 'dismiss';

export type Moderate = (action: ModerationAction, target: string) => Promise<boolean>;

export type BlockedKind = 'bans' | 'mutes';

export type Portraits = Record<string, string>;
