// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useRef, useState } from 'preact/hooks';
import { open } from '@tauri-apps/plugin-dialog';
import Icon, { IconName } from '@components/Icon';
import Toggle from '@components/Toggle';
import {
	DEFAULT_CONFIG,
	getConfig,
	getInstalls,
	managerName,
	modVersion,
	onInstallProgress,
} from '@api/hotcli';
import { GameInstall, InstallProgress, ServerConfig } from '@type/ServerData';
import { InstallMod, PickInstall, Run, SetConfig } from '@type/AppData';
import './onboardingscreen.component.css';

type Choice = keyof Pick<
	ServerConfig,
	| 'crashDetection'
	| 'smartRestart'
	| 'restartWarnings'
	| 'welcomeMessageEnabled'
	| 'voiceChat'
	| 'requestToJoin'
	| 'headless'
	| 'portraits'
>;

const CHOICES: {
	key: Choice;
	label: string;
	help: string;
	icon: IconName;
	tint: string;
	disclaimer?: string;
}[] = [
	{
		key: 'crashDetection',
		label: 'Server crash/hang detection',
		help: 'If the server crashes or freezes, automatically restart it.',
		icon: 'restart',
		tint: 'var(--blue)',
	},
	{
		key: 'smartRestart',
		label: 'Smart restarts',
		help: 'Scheduled restarts wait until the server is empty to execute.',
		icon: 'calendar',
		tint: 'var(--green)',
	},
	{
		key: 'restartWarnings',
		label: 'Warn players before a scheduled restart',
		help: 'Send chat messages 15, 5 and 1 minute before the scheduled time.',
		icon: 'warning',
		tint: 'var(--yellow)',
	},
	{
		key: 'welcomeMessageEnabled',
		label: 'Welcome messages',
		help: 'A customizable message will be sent in chat whenever a player joins the server.',
		icon: 'send',
		tint: 'var(--sand)',
	},
	{
		key: 'voiceChat',
		label: 'Voice chat',
		help: 'Let players talk with their microphones.',
		icon: 'mic',
		tint: 'var(--teal)',
	},
	{
		key: 'requestToJoin',
		label: 'Request to Join',
		help: 'Players need your approval in the Moderation tab to join the server.',
		icon: 'shield',
		tint: 'var(--lilac)',
	},
	{
		key: 'headless',
		label: 'Headless mode',
		help: 'Runs the game in the background with no window or graphics. Turns off Player portraits.',
		icon: 'monitor',
		tint: 'var(--periwinkle)',
		disclaimer: 'uses fewer resources',
	},
	{
		key: 'portraits',
		label: 'Player portraits',
		help: "Uses each player's in-game character as their profile picture. Turning this on turns off headless mode.",
		icon: 'camera',
		tint: 'var(--coral)',
		disclaimer: 'needs graphics',
	},
];

const pickChoices = (config: ServerConfig): Record<Choice, boolean> => ({
	crashDetection: config.crashDetection,
	smartRestart: config.smartRestart,
	restartWarnings: config.restartWarnings,
	welcomeMessageEnabled: config.welcomeMessageEnabled,
	voiceChat: config.voiceChat,
	requestToJoin: config.requestToJoin,
	headless: config.headless,
	portraits: config.portraits,
});

const STEPS = ['Find the game & install', 'A few choices', 'Server name & start'];
const TITLES = ['Welcome to HOTCtl', 'A few choices', 'Almost there'];

type ModState = 'ready' | 'missing' | 'outdated' | 'managed';

const modState = (install: GameInstall, wanted: string | null): ModState => {
	if (!install.hotServer) return 'missing';
	if (!wanted || install.hotServer === wanted) return 'ready';
	return install.managed ? 'managed' : 'outdated';
};

const kb = (bytes: number) => Math.max(1, Math.round(bytes / 1024));

const Dot = ({ state, small }: { state: 'done' | 'busy' | 'warn' | 'todo'; small?: boolean }) => (
	<span className={'setup-dot is-' + state + (small ? ' setup-dot--small' : '')}>
		{state === 'done' && <Icon name={'check'} size={small ? 12 : 16} />}
	</span>
);

const OnboardingScreen = ({
	run,
	pickInstall,
	installHotServer,
	setConfig,
	onDone,
}: {
	run: Run;
	pickInstall: PickInstall;
	installHotServer: InstallMod;
	setConfig: SetConfig;
	onDone: () => void;
}) => {
	const [step, setStep] = useState(1);
	const [installs, setInstalls] = useState<GameInstall[] | null>(null);
	const [picked, setPicked] = useState('');
	const [wanted, setWanted] = useState<string | null>(null);
	const [installing, setInstalling] = useState(false);
	const [progress, setProgress] = useState<InstallProgress | null>(null);
	const [choices, setChoices] = useState<Record<Choice, boolean>>(pickChoices(DEFAULT_CONFIG));
	const [name, setName] = useState(DEFAULT_CONFIG.name);
	const [maxPlayers, setMaxPlayers] = useState(String(DEFAULT_CONFIG.maxPlayers));
	const [working, setWorking] = useState(false);
	const loadedFrom = useRef('');

	const current = (installs ?? []).find((install) => install.path === picked) ?? null;
	const currentState = current ? modState(current, wanted) : 'missing';
	const ready = currentState === 'ready';
	const unpacking = installing && progress?.stage === 'install';

	const loadExisting = async () => {
		const config = await getConfig();
		if (!config) return;
		setName(config.name);
		setMaxPlayers(String(config.maxPlayers));
		setChoices(pickChoices(config));
	};

	useEffect(() => {
		Promise.all([getInstalls(), modVersion()]).then(([found, version]) => {
			setWanted(version);
			setInstalls(found);
			const first =
				found.find((install) => modState(install, version) === 'ready') ?? found[0];
			if (first) setPicked(first.path);
		});
	}, []);

	const keep = (found: GameInstall) =>
		setInstalls((list) => [
			...(list ?? []).filter((install) => install.path !== found.path),
			found,
		]);

	const install = async () => {
		if (!current || installing) return;
		setInstalling(true);
		setProgress(null);
		const stop = await onInstallProgress(setProgress);
		const found = await installHotServer(current.path);
		stop();
		setInstalling(false);
		setProgress(null);
		if (found) keep(found);
	};

	const flip = (key: Choice) =>
		setChoices((current) => {
			const on = !current[key];
			const next = { ...current, [key]: on };
			if (key === 'headless' && on) next.portraits = false;
			if (key === 'portraits' && on) next.headless = false;
			return next;
		});

	const browse = async () => {
		const folder = await open({ directory: true, title: 'Pick the BepInEx folder' });
		if (typeof folder !== 'string') return;
		setWorking(true);
		const found = await pickInstall(folder);
		setWorking(false);
		if (!found) return;
		keep(found);
		setPicked(found.path);
	};

	const goTo = async (target: number) => {
		if (working || installing || target === step) return;
		if (step === 1 && target > 1) {
			if (!picked || !ready) return;
			setWorking(true);
			const found = await pickInstall(picked);
			if (found && loadedFrom.current !== found.path) {
				loadedFrom.current = found.path;
				await loadExisting();
			}
			setWorking(false);
			if (!found) return;
		}
		setStep(target);
	};

	const next = () => goTo(Math.min(3, step + 1));

	const finish = async (start: boolean) => {
		if (working) return;
		setWorking(true);
		if (name.trim()) await setConfig('name', name.trim());
		if (Number(maxPlayers) > 0) await setConfig('maxplayers', Number(maxPlayers));
		await setConfig('voicechat', choices.voiceChat);
		await setConfig('requesttojoin', choices.requestToJoin);
		await setConfig('smartrestart', choices.smartRestart);
		await setConfig('restartwarnings', choices.restartWarnings);
		await setConfig('welcomemessageenabled', choices.welcomeMessageEnabled);
		await setConfig('headless', choices.headless);
		await setConfig('portraits', choices.portraits);
		await setConfig('crashdetection', choices.crashDetection);
		if (start) await run('start');
		setWorking(false);
		onDone();
	};

	return (
		<div className={'onboarding'}>
			<div className={'wordmark onboarding-wordmark'}>
				<span className={'wordmark-text'}>
					<span style={{ color: 'var(--coral)' }}>H</span>
					<span style={{ color: 'var(--blue)' }}>O</span>
					<span style={{ color: 'var(--yellow)' }}>T</span>
					<span style={{ color: 'var(--green)' }}>C</span>
					<span style={{ color: 'var(--blue)' }}>t</span>
					<span style={{ color: 'var(--coral)' }}>l</span>
				</span>
				<span className={'wordmark-sub'}>
					Server
					<br />
					Console
				</span>
			</div>

			<main className={'onboarding-card'}>
				<div className={'onboarding-head'}>
					<h1 className={'onboarding-title'}>{TITLES[step - 1]}</h1>
					<span className={'onboarding-step'}>Step {step} of 3</span>
				</div>

				<ol className={'onboarding-steps'} aria-label={'Setup steps'}>
					{STEPS.map((label, i) => {
						const n = i + 1;
						return (
							<li
								key={label}
								className={
									'onboarding-steps-item' +
									(n === step ? ' is-current' : '') +
									(n < step ? ' is-done' : '')
								}
								aria-current={n === step ? 'step' : undefined}
								role={'button'}
								onClick={() => goTo(n)}
							>
								<span className={'onboarding-steps-dot'}>{n < step ? '✓' : n}</span>
								{label}
							</li>
						);
					})}
				</ol>

				<div className={'onboarding-body'}>
					{step === 1 && (
						<div className={'onboarding-split'}>
							<div className={'column onboarding-pick'}>
								<p className={'onboarding-lead'}>
									Pick the location where you have installed On-Together: Virtual Coworking
								</p>
								<div
									className={
										'onboarding-installs' + (installing ? ' is-locked' : '')
									}
									role={'radiogroup'}
								>
									{installs === null && <p className={'help'}>Looking…</p>}
									{installs !== null && installs.length === 0 && (
										<p className={'empty'}>
											No installs found automatically. Pick the BepInEx folder
											by hand.
										</p>
									)}
									{(installs ?? []).map((install) => {
										const state = modState(install, wanted);
										const busy = installing && install.path === picked;
										return (
											<div
												key={install.path}
												className={
													'install' +
													(picked === install.path ? ' is-picked' : '')
												}
												role={'radio'}
												aria-checked={picked === install.path}
												onClick={() =>
													!installing && setPicked(install.path)
												}
											>
												<span className={'install-radio'}>
													<span />
												</span>
												<span className={'install-text'}>
													<span className={'install-name'}>
														{install.label}
													</span>
													<span className={'help install-path'}>
														{install.path}
													</span>
												</span>
												<span className={'install-status'}>
													<span className={'install-check'}>
														<Dot state={'done'} small />
														BepInEx
													</span>
													<span
														className={
															'install-check' +
															(state === 'ready' ? '' : ' is-off')
														}
													>
														<Dot
															state={
																busy
																	? 'busy'
																	: state === 'ready'
																		? 'done'
																		: state === 'missing'
																			? 'todo'
																			: 'warn'
															}
															small
														/>
														HOTServer
													</span>
												</span>
											</div>
										);
									})}
								</div>
								<div
									className={
										'btn btn--dashed btn--sm onboarding-browse' +
										(installing ? ' is-disabled' : '')
									}
									role={'button'}
									onClick={() => !installing && browse()}
								>
									<Icon name={'folder'} size={18} />
									Somewhere else…
								</div>
							</div>

							<section className={'setup'} aria-label={'HOTServer setup'}>
								<div className={'setup-head'}>
									<h2 className={'section-title section-title--sm'}>
										HOTServer setup
									</h2>
									<span className={'help'}>
										{current ? `For ${current.label}` : 'Pick an install first'}
									</span>
								</div>
								<ol className={'setup-steps'}>
									<li className={'setup-step'}>
										<Dot state={current ? 'done' : 'todo'} />
										<span className={'setup-text'}>
											<span className={'setup-label'}>Game folder found</span>
										</span>
									</li>
									<li className={'setup-step'}>
										<Dot state={current ? 'done' : 'todo'} />
										<span className={'setup-text'}>
											<span className={'setup-label'}>BepInEx found</span>
										</span>
									</li>
									<li className={'setup-step'}>
										<Dot
											state={
												ready || unpacking
													? 'done'
													: installing
														? 'busy'
														: 'todo'
											}
										/>
										<span className={'setup-text'}>
											<span className={'setup-label'}>
												{ready || unpacking
													? 'Downloaded'
													: installing
														? 'Downloading'
														: 'Download'}{' '}
												HOTServer {wanted ?? ''}
											</span>
											{installing && !unpacking && progress?.total ? (
												<>
													<span className={'help'}>
														{kb(progress.done)} of {kb(progress.total)}{' '}
														KB
													</span>
													<span
														className={'setup-bar'}
														role={'progressbar'}
														aria-label={'Download progress'}
														aria-valuemin={0}
														aria-valuemax={progress.total}
														aria-valuenow={progress.done}
													>
														<span
															style={{
																width: `${Math.min(100, (progress.done / progress.total) * 100)}%`,
															}}
														/>
													</span>
												</>
											) : null}
										</span>
									</li>
									<li className={'setup-step'}>
										<Dot state={ready ? 'done' : unpacking ? 'busy' : 'todo'} />
										<span className={'setup-text'}>
											<span className={'setup-label'}>
												{ready ? 'Mod installed' : 'Install the mod'}
											</span>
										</span>
									</li>
								</ol>
								<div className={'spacer'} />
								{ready && current ? (
									<div className={'setup-ready'}>
										HOTServer {current.hotServer} is ready
									</div>
								) : currentState === 'managed' && current ? (
									<div className={'setup-warning'}>
										<Icon name={'warning'} size={20} />
										<span>
											HOTServer {current.hotServer} found, this HOTCtl needs{' '}
											{wanted}. Update it in {managerName(current)}.
										</span>
									</div>
								) : (
									<div
										className={
											'btn btn--raised btn--green' +
											(!current || installing ? ' is-disabled' : '')
										}
										role={'button'}
										onClick={install}
									>
										<Icon name={'download'} size={20} />
										{installing
											? 'Installing…'
											: currentState === 'outdated'
												? 'Update HOTServer'
												: 'Install HOTServer'}
									</div>
								)}
							</section>
						</div>
					)}

					{step === 2 && (
						<>
							<p className={'onboarding-lead'}>
								Few server settings to setup. All of them can be changed later in
								the settings tab.
							</p>
							<ul className={'onboarding-choices'}>
								{CHOICES.map((choice) => (
									<li key={choice.key} className={'choice'}>
										<span
											className={'choice-icon'}
											style={{ background: choice.tint }}
										>
											<Icon name={choice.icon} size={20} />
										</span>
										<span className={'choice-text'}>
											<span className={'choice-label'}>
												{choice.label}
												{choice.disclaimer && (
													<span className={'choice-disclaimer'}>
														{choice.disclaimer}
													</span>
												)}
											</span>
											<span className={'help'}>{choice.help}</span>
										</span>
										<Toggle
											label={choice.label}
											enabled={choices[choice.key]}
											onClick={() => flip(choice.key)}
										/>
									</li>
								))}
							</ul>
						</>
					)}

					{step === 3 && (
						<>
							<p className={'onboarding-lead'}>Finally, give your server a name.</p>
							<div className={'onboarding-name'}>
								<div className={'column onboarding-name-field'}>
									<label htmlFor={'ob-name'} className={'label'}>
										Server name
									</label>
									<input
										id={'ob-name'}
										className={'field onboarding-input'}
										type={'text'}
										value={name}
										onInput={(e) => setName(e.currentTarget.value)}
									/>
								</div>
								<div className={'column onboarding-max'}>
									<label htmlFor={'ob-max'} className={'label'}>
										Max players
									</label>
									<input
										id={'ob-max'}
										className={'field onboarding-input onboarding-input--small'}
										type={'text'}
										inputMode={'numeric'}
										value={maxPlayers}
										onInput={(e) =>
											setMaxPlayers(e.currentTarget.value.replace(/\D/g, ''))
										}
									/>
								</div>
							</div>
							<div className={'card onboarding-summary'}>
								<span className={'label'}>Your choices</span>
								<ul className={'onboarding-summary-list'}>
									{CHOICES.map((choice) => (
										<li
											key={choice.key}
											className={
												'chip' + (choices[choice.key] ? '' : ' chip--off')
											}
											style={
												choices[choice.key]
													? { background: 'var(--green)' }
													: undefined
											}
										>
											{choices[choice.key] ? '' : 'No '}
											{choice.label.toLowerCase()}
										</li>
									))}
								</ul>
								<span className={'help'}>
									Change any of these later in Settings, Server or Schedule.
								</span>
							</div>
						</>
					)}
				</div>

				<div className={'onboarding-foot'}>
					<div
						className={'btn btn--teal' + (step === 1 ? ' is-disabled' : '')}
						role={'button'}
						onClick={() => step > 1 && setStep(step - 1)}
					>
						Back
					</div>
					<div className={'spacer'} />
					{step === 1 && !ready && (
						<span className={'help'}>Install HOTServer to continue</span>
					)}
					{step < 3 ? (
						<div
							className={
								'btn btn--raised btn--green' +
								((step === 1 && (!picked || !ready)) || working || installing
									? ' is-disabled'
									: '')
							}
							role={'button'}
							onClick={next}
						>
							{working ? 'Checking…' : 'Next'}
							<Icon name={'arrow'} size={18} />
						</div>
					) : (
						<>
							<div
								className={'btn' + (working ? ' is-disabled' : '')}
								role={'button'}
								onClick={() => finish(false)}
							>
								Open without starting
							</div>
							<div
								className={
									'btn btn--raised btn--green' + (working ? ' is-disabled' : '')
								}
								role={'button'}
								onClick={() => finish(true)}
							>
								<Icon name={'play'} size={18} />
								{working ? 'Saving…' : 'Start the server'}
							</div>
						</>
					)}
				</div>
			</main>
		</div>
	);
};

export default OnboardingScreen;
