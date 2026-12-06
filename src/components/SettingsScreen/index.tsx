// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useState } from 'preact/hooks';
import { getVersion } from '@tauri-apps/api/app';
import { open } from '@tauri-apps/plugin-dialog';
import { openUrl } from '@tauri-apps/plugin-opener';
import Avatar from '@components/Avatar';
import Icon from '@components/Icon';
import Row from '@components/Row';
import Stepper from '@components/Stepper';
import Toggle from '@components/Toggle';
import { getGameFolder } from '@api/hotcli';
import { ServerConfig } from '@type/ServerData';
import { PickInstall, Run, SetConfig } from '@type/AppData';
import portrait from '@assets/portrait.png';
import './settingsscreen.component.css';

const REPO = 'https://github.com/half-a-constellation/HOTCtl';

const SettingsScreen = ({
	config,
	running,
	setConfig,
	run,
	pickInstall,
	update,
	onRerunSetup,
}: {
	config: ServerConfig;
	running: boolean;
	setConfig: SetConfig;
	run: Run;
	pickInstall: PickInstall;
	update: string;
	onRerunSetup: () => void;
}) => {
	const [gamePath, setGamePath] = useState('');
	const [noMod, setNoMod] = useState(false);
	const [port, setPort] = useState(String(config.port));
	const [pending, setPending] = useState(false);
	const [version, setVersion] = useState('');

	useEffect(() => setPort(String(config.port)), [config.port]);

	useEffect(() => {
		if (!running) setPending(false);
	}, [running]);

	useEffect(() => {
		getGameFolder().then((folder) => folder && setGamePath(folder));
		getVersion().then(setVersion);
	}, []);

	const changeFolder = async () => {
		const picked = await open({
			directory: true,
			title: 'Pick the BepInEx folder HOTServer is installed in',
		});
		if (typeof picked !== 'string') return;
		const install = await pickInstall(picked);
		if (!install) return;
		setGamePath(install.path);
		setNoMod(!install.hotServer);
	};

	const setHeadless = async (on: boolean) => {
		if (await setConfig('headless', on)) setPending(true);
	};

	const setPortraits = async (on: boolean) => {
		if ((await setConfig('portraits', on)) && on && config.headless) setPending(true);
	};

	return (
		<main className={'panel'}>
			<section className={'column settings-server'} aria-labelledby={'srv-h'}>
				<h2 id={'srv-h'} className={'section-title'}>
					HOT Settings
				</h2>

				<div className={'column settings-field'}>
					<label htmlFor={'gdir'} className={'label'}>
						Game folder
					</label>
					<div className={'settings-folder'}>
						<input
							id={'gdir'}
							className={'field settings-folder-input'}
							type={'text'}
							readOnly
							value={gamePath || 'Set during the setup'}
						/>
						<div className={'btn'} role={'button'} onClick={changeFolder}>
							Change…
						</div>
					</div>
					{noMod && (
						<span className={'help'}>
							HOTServer isn't installed there. Run the setup again to install it.
						</span>
					)}
				</div>

				<div className={'settings-pair'}>
					<div className={'column settings-field'}>
						<label htmlFor={'port'} className={'label'}>
							Control port
						</label>
						<input
							id={'port'}
							className={'field settings-port'}
							type={'text'}
							inputMode={'numeric'}
							value={port}
							onInput={(e) => setPort(e.currentTarget.value.replace(/\D/g, ''))}
							onBlur={() =>
								Number(port) !== config.port &&
								Number(port) > 0 &&
								setConfig('port', port)
							}
						/>
						<span className={'help'}>
							Only change this if another app uses it. Takes effect after a restart.
						</span>
					</div>
					<div className={'column settings-field'}>
						<span className={'label'}>Tick rate</span>
						<Stepper
							label={'tick rate'}
							value={config.targetFps}
							min={10}
							max={60}
							step={5}
							unit={'fps'}
							onChange={(value) => setConfig('targetfps', value)}
						/>
						<span className={'help'}>I wouldn't recommed you to change this</span>
					</div>
				</div>

				<Row
					title={'Show the HOTServer notice when playing normally'}
					desc={
						'The banner you see on top if you open the game through steam instead of through HOTCtl.'
					}
				>
					<Toggle
						label={'Show the HOTServer notice when playing normally'}
						enabled={config.showLaunchNotice}
						onClick={() => setConfig('showlaunchnotice', !config.showLaunchNotice)}
					/>
				</Row>

				<Row
					title={'Headless mode'}
					desc={
						'Runs the game in the background with no window or graphics. Turns off Player portraits.'
					}
				>
					<Toggle
						label={'Headless mode'}
						enabled={config.headless}
						onClick={() => setHeadless(!config.headless)}
					/>
				</Row>

				<div className={'spacer'} />

				<div className={'settings-footer'}>
					<span className={'help spacer'}>
						HOTCtl {version}
						{update && (
							<>
								{' · '}
								<span
									className={'settings-link'}
									role={'link'}
									onClick={() => openUrl(`${REPO}/releases/latest`)}
								>
									Update available ({update})
								</span>
							</>
						)}{' '}
						· © 2026 Awe03 · No warranty ·{' '}
						<span
							className={'settings-link'}
							role={'link'}
							onClick={() => openUrl(`${REPO}/blob/main/COPYRIGHT`)}
						>
							License
						</span>
					</span>
					<div className={'btn btn--sm'} role={'button'} onClick={onRerunSetup}>
						<Icon name={'restart'} size={18} />
						Run the setup again
					</div>
				</div>
			</section>

			<section className={'column card settings-portraits'} aria-labelledby={'por-h'}>
				<div className={'section-head'}>
					<h2 id={'por-h'} className={'section-title spacer'}>
						Player portraits
					</h2>
					<Toggle
						label={'Player portraits'}
						enabled={config.portraits}
						onClick={() => setPortraits(!config.portraits)}
					/>
				</div>
				<p className={'settings-portraits-text'}>
					Take a photo of each player’s character when they join, just like the picture on
					their in-game ID card.
				</p>

				<div className={'portrait-previews'}>
					<figure className={'portrait-preview' + (config.portraits ? '' : ' is-active')}>
						<div className={'portrait-frame'} aria-hidden={'true'}>
							<Avatar name={'A'} color={'var(--coral)'} size={64} />
						</div>
						<figcaption>Portraits off</figcaption>
					</figure>
					<figure className={'portrait-preview' + (config.portraits ? ' is-active' : '')}>
						<div
							className={'portrait-frame portrait-frame--photo'}
							aria-hidden={'true'}
						>
							<img className={'portrait-frame-img'} src={portrait} alt={''} />
						</div>
						<figcaption>Portraits on</figcaption>
					</figure>
				</div>

				<div className={'warning-box'}>
					<span className={'warning'}>
						<Icon name={'warning'} size={22} />
					</span>
					<span>Requires running the server with graphics.</span>
				</div>

				{pending && running && (
					<div className={'notice-bar'}>
						<span className={'spacer'}>Takes effect after the next restart.</span>
						<div
							className={'btn btn--sm'}
							role={'button'}
							onClick={async () => {
								setPending(false);
								await run('restart');
							}}
						>
							Restart now
						</div>
					</div>
				)}
			</section>
		</main>
	);
};

export default SettingsScreen;
