// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useRef, useState } from 'preact/hooks';
import { Route, Switch } from 'wouter-preact';
import { openUrl } from '@tauri-apps/plugin-opener';
import './App.css';
import Header from '@components/Header';
import OverviewScreen from '@components/OverviewScreen';
import PlayersScreen from '@components/PlayersScreen';
import ModerationScreen from '@components/ModerationScreen';
import ServerScreen from '@components/ServerScreen';
import ScheduleScreen from '@components/ScheduleScreen';
import ActivityScreen from '@components/ActivityScreen';
import ConsoleScreen from '@components/ConsoleScreen';
import SettingsScreen from '@components/SettingsScreen';
import OnboardingScreen from '@components/OnboardingScreen';
import {
	DEFAULT_CONFIG,
	OFFLINE_STATUS,
	errorText,
	getChat,
	getConfig,
	getPlayers,
	getReports,
	getRequests,
	getPortrait,
	getStatus,
	currentMod,
	hotcli,
	installMod,
	managerName,
	modVersion,
	newerHotctl,
	setInstall,
} from '@api/hotcli';
import {
	loadActivity,
	loadChat,
	loadOnboarded,
	recordActivity,
	saveChat,
	saveOnboarded,
	trimChat,
} from '@api/storage';
import {
	ChatLine,
	JoinRequest,
	Player,
	PlayerReport,
	ServerConfig,
	ServerStatus,
} from '@type/ServerData';
import {
	ActivityData,
	InstallMod,
	Moderate,
	PickInstall,
	Portraits,
	PowerAction,
	Run,
	SetConfig,
} from '@type/AppData';
import { playPop } from '@utils/sound';

const POLL_MS = 2000;
const CONFIG_MS = 10000;
const ACTIVITY_MS = 5 * 60 * 1000;
const PORTRAIT_RETRY_MS = 30 * 1000;
const TOAST_MS = 6000;
const TOAST_EXIT_MS = 200;
const APP_WIDTH = 1344;
const APP_HEIGHT = 840;
const SAVED = 'Saved.';
const MISMATCH = 'Inconsistent HOTServer mod and HOTCtl version.';
const RELEASES = 'https://github.com/half-a-constellation/HOTCtl/releases/latest';

const App = () => {
	const [onboarded, setOnboarded] = useState<boolean>(loadOnboarded());
	const [status, setStatus] = useState<ServerStatus>(OFFLINE_STATUS);
	const [config, setConfigValues] = useState<ServerConfig>(DEFAULT_CONFIG);
	const [players, setPlayers] = useState<Player[]>([]);
	const [chat, setChat] = useState<ChatLine[]>(loadChat());
	const [requests, setRequests] = useState<JoinRequest[]>([]);
	const [reports, setReports] = useState<PlayerReport[]>([]);
	const [activity, setActivity] = useState<ActivityData>(loadActivity());
	const [busy, setBusy] = useState<PowerAction | null>(null);
	const [toast, setToast] = useState<string>('');
	const [toastLeaving, setToastLeaving] = useState(false);
	const [scale, setScale] = useState<number>(1);
	const [portraits, setPortraits] = useState<Portraits>({});
	const [update, setUpdate] = useState('');

	const polling = useRef(false);
	const chatCursor = useRef(0);
	const lastConfig = useRef(0);
	const lastSample = useRef(0);
	const portraitsOn = useRef(false);
	const portraitTried = useRef<Record<string, number>>({});
	const toastTimer = useRef(0);
	const toastAction = useRef<(() => void) | null>(null);
	const seenAlerts = useRef<Set<string>>(new Set());

	const checkAlerts = (nextRequests: JoinRequest[], nextReports: PlayerReport[]) => {
		const keys = new Set([
			...nextRequests.map((request) => `request:${request.steamId}:${request.since}`),
			...nextReports.map((report) => `report:${report.id}`),
		]);
		const fresh = [...keys].some((key) => !seenAlerts.current.has(key));
		seenAlerts.current = keys;
		if (fresh) playPop();
	};

	const dismissToast = () => {
		window.clearTimeout(toastTimer.current);
		setToastLeaving(true);
		toastTimer.current = window.setTimeout(() => {
			setToast('');
			setToastLeaving(false);
		}, TOAST_EXIT_MS);
	};

	const notify = (message: string, action?: () => void) => {
		toastAction.current = action ?? null;
		window.clearTimeout(toastTimer.current);
		setToast(message);
		setToastLeaving(false);
		toastTimer.current = window.setTimeout(dismissToast, TOAST_MS);
	};

	const updateMod = async (path: string) => {
		notify('Updating HOTServer…');
		if (await installHotServer(path)) {
			notify('HOTServer updated. Restart the server if it is running');
		}
	};

	const checkVersions = async () => {
		const [install, wanted] = await Promise.all([currentMod(), modVersion()]);
		if (!install?.hotServer || !wanted || install.hotServer === wanted) return;
		if (install.managed) {
			notify(`${MISMATCH} Update HOTServer to ${wanted} in ${managerName(install)}`);
			return;
		}
		notify(`${MISMATCH} Click to update HOTServer to ${wanted}`, () => updateMod(install.path));
	};

	const refreshConfig = async () => {
		const next = await getConfig();
		if (next) {
			setConfigValues(next);
			portraitsOn.current = next.portraits;
		}
		lastConfig.current = Date.now();
	};

	const loadPortraits = async (list: Player[]) => {
		const now = Date.now();
		const due = list.filter(
			(player) => now - (portraitTried.current[player.steamId] ?? 0) > PORTRAIT_RETRY_MS
		);
		for (const player of due) {
			portraitTried.current[player.steamId] = now;
			const photo = await getPortrait(player.steamId);
			if (!photo) continue;
			portraitTried.current[player.steamId] = Infinity;
			setPortraits((current) => ({ ...current, [player.steamId]: photo }));
		}
	};

	const poll = async () => {
		if (polling.current) return;
		polling.current = true;
		try {
			const nextStatus = await getStatus();
			setStatus(nextStatus);

			if (Date.now() - lastConfig.current > CONFIG_MS) await refreshConfig();

			if (!nextStatus.running) {
				setPlayers([]);
				setRequests([]);
				setReports([]);
				seenAlerts.current = new Set();
				return;
			}

			const [nextPlayers, nextRequests, nextReports, nextChat] = await Promise.all([
				getPlayers(),
				getRequests(),
				getReports(),
				getChat(chatCursor.current),
			]);
			setPlayers(nextPlayers);
			if (portraitsOn.current) loadPortraits(nextPlayers);
			setRequests(nextRequests);
			setReports(nextReports);
			checkAlerts(nextRequests, nextReports);

			if (nextChat) {
				if (nextChat.latest < chatCursor.current) chatCursor.current = 0;
				const fresh = nextChat.lines.filter((line) => line.id > chatCursor.current);
				if (fresh.length > 0) {
					chatCursor.current = Math.max(...fresh.map((line) => line.id));
					setChat((current) => {
						const merged = trimChat([...current, ...fresh]);
						saveChat(merged);
						return merged;
					});
				}
			}

			if (Date.now() - lastSample.current > ACTIVITY_MS) {
				lastSample.current = Date.now();
				const people = nextPlayers.filter((p) => !p.host);
				setActivity(
					recordActivity(
						people.length > 0 ? people.length : Math.max(0, nextStatus.members - 1),
						people.map((p) => p.steamId)
					)
				);
			}
		} finally {
			polling.current = false;
		}
	};

	useEffect(() => {
		const fit = () =>
			setScale(Math.min(window.innerWidth / APP_WIDTH, window.innerHeight / APP_HEIGHT));
		fit();
		window.addEventListener('resize', fit);
		return () => window.removeEventListener('resize', fit);
	}, []);

	useEffect(() => {
		newerHotctl().then((version) => {
			if (!version) return;
			setUpdate(version);
			notify(`HOTCtl ${version} is available. Click to download`, () => openUrl(RELEASES));
		});
	}, []);

	useEffect(() => {
		if (!onboarded) return;
		checkVersions();
		poll();
		const timer = window.setInterval(poll, POLL_MS);
		return () => window.clearInterval(timer);
	}, [onboarded]);

	const run: Run = async (...args) => {
		try {
			const out = await hotcli(...args);
			if (out.startsWith('ERR')) {
				notify(errorText(out));
				return null;
			}
			return out;
		} catch (e) {
			notify(errorText(e));
			return null;
		}
	};

	const pickInstall: PickInstall = async (path) => {
		try {
			const install = await setInstall(path);
			checkVersions();
			return install;
		} catch (e) {
			notify(errorText(e));
			return null;
		}
	};

	const installHotServer: InstallMod = async (path) => {
		try {
			return await installMod(path);
		} catch (e) {
			notify(errorText(e));
			return null;
		}
	};

	const setConfig: SetConfig = async (key, value) => {
		const out = await run('set', key, String(value));
		await refreshConfig();
		if (out !== null) notify(SAVED);
		return out !== null;
	};

	const setTag = async (tag: string, on: boolean) => {
		const out = await run('tag', on ? 'add' : 'remove', tag);
		if (out !== null) notify(SAVED);
		await refreshConfig();
	};

	const power = async (action: PowerAction) => {
		setBusy(action);
		const out = await run(action);
		if (out) notify(out.split('\n').pop() ?? out);
		if (action === 'stop' && out !== null) {
			chatCursor.current = 0;
			setChat([]);
			saveChat([]);
		}
		setBusy(null);
		poll();
	};

	const say = async (text: string) => {
		const out = await run('say', text);
		if (out !== null) poll();
		return out !== null;
	};

	const moderate: Moderate = async (action, target) => {
		const out = await run(action, target);
		if (out !== null) poll();
		return out !== null;
	};

	const changeOnboarded = (value: boolean) => {
		saveOnboarded(value);
		setOnboarded(value);
	};

	const fitted = { transform: `translate(-50%, -50%) scale(${scale})` };
	const toastView = toast && (
		<div
			className={'toast' + (toastLeaving ? ' is-leaving' : '')}
			onClick={() => {
				const action = toastAction.current;
				toastAction.current = null;
				action?.();
				dismissToast();
			}}
		>
			{toast}
		</div>
	);

	if (!onboarded) {
		return (
			<div className={'viewport'}>
				<div className={'app'} style={fitted}>
					<OnboardingScreen
						run={run}
						pickInstall={pickInstall}
						installHotServer={installHotServer}
						setConfig={setConfig}
						onDone={() => changeOnboarded(true)}
					/>
					{toastView}
				</div>
			</div>
		);
	}

	const waiting = requests.length + reports.length;
	const shownPortraits = config.portraits ? portraits : {};
	const footer = status.running
		? `Plugin connected · port ${config.port}`
		: status.needsSetup
			? 'Could not find the location of the HOTServer mod · change the game folder in settings'
			: status.error || 'Start the server for status info';

	return (
		<div className={'viewport'}>
			<div className={'app'} style={fitted}>
				<Header
					status={status}
					busy={busy}
					waiting={waiting}
					onPower={power}
					showWindow={config.showWindow}
					onShowWindow={(show) => setConfig('showwindow', show)}
				/>

				<Switch>
					<Route path={'/'}>
						<OverviewScreen
							status={status}
							config={config}
							players={players}
							chat={chat}
							portraits={shownPortraits}
							say={say}
							moderate={moderate}
						/>
					</Route>
					<Route path={'/players'}>
						<PlayersScreen
							status={status}
							players={players}
							portraits={shownPortraits}
							moderate={moderate}
						/>
					</Route>
					<Route path={'/moderation'}>
						<ModerationScreen
							status={status}
							config={config}
							requests={requests}
							reports={reports}
							moderate={moderate}
						/>
					</Route>
					<Route path={'/server'}>
						<ServerScreen config={config} setConfig={setConfig} setTag={setTag} />
					</Route>
					<Route path={'/schedule'}>
						<ScheduleScreen status={status} config={config} setConfig={setConfig} />
					</Route>
					<Route path={'/activity'}>
						<ActivityScreen status={status} activity={activity} />
					</Route>
					<Route path={'/console'}>
						<ConsoleScreen />
					</Route>
					<Route path={'/settings'}>
						<SettingsScreen
							config={config}
							running={status.running}
							setConfig={setConfig}
							run={run}
							pickInstall={pickInstall}
							update={update}
							onRerunSetup={() => changeOnboarded(false)}
						/>
					</Route>
				</Switch>

				<div className={'footer'}>
					<span>{footer}</span>
					<span>
						{status.hotwatch
							? 'Auto restart service running'
							: 'Auto restart service not running'}
					</span>
				</div>

				{toastView}
			</div>
		</div>
	);
};

export default App;
