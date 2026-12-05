// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useState } from 'preact/hooks';
import Icon from '@components/Icon';
import Row from '@components/Row';
import Stepper from '@components/Stepper';
import Toggle from '@components/Toggle';
import { TAGS } from '@api/hotcli';
import { ServerConfig } from '@type/ServerData';
import { SetConfig } from '@type/AppData';
import './serverscreen.component.css';

const ServerScreen = ({
	config,
	setConfig,
	setTag,
}: {
	config: ServerConfig;
	setConfig: SetConfig;
	setTag: (tag: string, on: boolean) => Promise<void>;
}) => {
	const [name, setName] = useState(config.name);
	const [maxPlayers, setMaxPlayers] = useState(config.maxPlayers);
	const [welcomeMessage, setWelcomeMessage] = useState(config.welcomeMessage);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		setName(config.name);
		setMaxPlayers(config.maxPlayers);
		setWelcomeMessage(config.welcomeMessage);
	}, [config.name, config.maxPlayers, config.welcomeMessage]);

	const dirty =
		name.trim() !== config.name ||
		maxPlayers !== config.maxPlayers ||
		welcomeMessage.trim() !== config.welcomeMessage;

	const save = async () => {
		if (!dirty || saving) return;
		setSaving(true);
		if (name.trim() && name.trim() !== config.name) await setConfig('name', name.trim());
		if (maxPlayers !== config.maxPlayers) await setConfig('maxplayers', maxPlayers);
		if (welcomeMessage.trim() !== config.welcomeMessage)
			await setConfig('welcomemessage', welcomeMessage.trim());
		setSaving(false);
	};

	const undo = () => {
		setName(config.name);
		setMaxPlayers(config.maxPlayers);
		setWelcomeMessage(config.welcomeMessage);
	};

	const preview = welcomeMessage.replace(/\{name\}/g, 'Pebble');

	return (
		<main className={'panel'}>
			<section className={'column server-settings'} aria-labelledby={'set-h'}>
				<h2 id={'set-h'} className={'section-title'}>
					Server settings
				</h2>

				<div className={'server-name-row'}>
					<div className={'column server-name'}>
						<label htmlFor={'lname'} className={'label'}>
							Server name
						</label>
						<input
							id={'lname'}
							className={'field server-name-input'}
							type={'text'}
							value={name}
							onInput={(e) => setName(e.currentTarget.value)}
						/>
					</div>
					<div className={'column server-max'}>
						<span className={'label'}>Max players</span>
						<Stepper
							label={'max players'}
							value={maxPlayers}
							min={1}
							max={128}
							onChange={setMaxPlayers}
						/>
					</div>
				</div>
				<p className={'help server-note'}>
					Name changes show up right away. A new player limit applies after the next
					restart. Over 16 needs a player-limit mod.
				</p>

				<Row title={'Public'} desc={'List the server in the server browser..'}>
					<Toggle
						label={'Public'}
						enabled={config.public}
						onClick={() => setConfig('public', !config.public)}
					/>
				</Row>
				<Row
					title={'Voice chat'}
					desc={'Lets players talk with their microphones. Takes effect after a restart.'}
				>
					<Toggle
						label={'Voice chat'}
						enabled={config.voiceChat}
						onClick={() => setConfig('voicechat', !config.voiceChat)}
					/>
				</Row>
				<Row
					title={'Request to join'}
					desc={'Players need your approval in the Moderation tab to join the server.'}
				>
					<Toggle
						label={'Request to join'}
						enabled={config.requestToJoin}
						onClick={() => setConfig('requesttojoin', !config.requestToJoin)}
					/>
				</Row>

				<div className={'column server-tags'}>
					<span className={'label'}>
						Tags <span className={'help'}>· shown in the server browser</span>
					</span>
					<div className={'server-tag-list'} role={'group'} aria-label={'Tags'}>
						{TAGS.map((tag) => {
							const on = config.tags.includes(tag);
							return (
								<div
									key={tag}
									className={'server-tag' + (on ? ' is-on' : '')}
									role={'button'}
									aria-pressed={on}
									onClick={() => setTag(tag, !on)}
								>
									{tag}
								</div>
							);
						})}
					</div>
				</div>
			</section>

			<section className={'column card server-welcome'} aria-labelledby={'wel-h'}>
				<div className={'section-head'}>
					<h2 id={'wel-h'} className={'section-title spacer'}>
						Welcome message
					</h2>
					<Toggle
						label={'Send a welcome message'}
						enabled={config.welcomeMessageEnabled}
						onClick={() =>
							setConfig('welcomemessageenabled', !config.welcomeMessageEnabled)
						}
					/>
				</div>
				<p className={'help server-welcome-help'}>
					Sent in global chat a few seconds after someone joins. Use {'{name}'} for their
					name.
				</p>
				<label htmlFor={'wmsg'} className={'visually-hidden'}>
					Welcome message text
				</label>
				<textarea
					id={'wmsg'}
					className={'field field--area'}
					rows={4}
					maxLength={250}
					value={welcomeMessage}
					onInput={(e) => setWelcomeMessage(e.currentTarget.value)}
				/>
				<div className={'column server-preview'}>
					<span className={'help'}>Preview</span>
					<div className={'server-preview-box'}>
						<span className={'chat-event'}>Pebble has joined the server!</span>
						<span>
							<strong>Server:</strong> {preview}
						</span>
					</div>
					<span className={'help'}>Messages appear in chat as “Server”.</span>
				</div>
				<div className={'spacer'} />
				<div className={'server-actions'}>
					<div
						className={'btn' + (dirty ? '' : ' is-disabled')}
						role={'button'}
						onClick={() => dirty && undo()}
					>
						Undo changes
					</div>
					<div
						className={
							'btn btn--raised btn--green' + (dirty && !saving ? '' : ' is-disabled')
						}
						role={'button'}
						onClick={save}
					>
						<Icon name={'check'} size={18} />
						{saving ? 'Saving…' : 'Save'}
					</div>
				</div>
			</section>
		</main>
	);
};

export default ServerScreen;
