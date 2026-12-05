// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useRef, useState } from 'preact/hooks';
import { Link } from 'wouter-preact';
import Avatar from '@components/Avatar';
import Icon from '@components/Icon';
import Segmented from '@components/Segmented';
import { TAGS } from '@api/hotcli';
import { ChatLine, Player, ServerConfig, ServerStatus } from '@type/ServerData';
import { Moderate, Portraits } from '@type/AppData';
import { clock } from '@utils/time';
import './overviewscreen.component.css';

type ChatFilter = 'all' | 'messages' | 'joins';

const OverviewScreen = ({
	status,
	config,
	players,
	chat,
	portraits,
	say,
	moderate,
}: {
	status: ServerStatus;
	config: ServerConfig;
	players: Player[];
	chat: ChatLine[];
	portraits: Portraits;
	say: (text: string) => Promise<boolean>;
	moderate: Moderate;
}) => {
	const [filter, setFilter] = useState<ChatFilter>('all');
	const [draft, setDraft] = useState('');
	const logRef = useRef<HTMLOListElement>(null);

	const shown = chat.filter((line) =>
		filter === 'all' ? true : filter === 'joins' ? line.kind === 'event' : line.kind !== 'event'
	);

	useEffect(() => {
		if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
	}, [shown.length, filter]);

	const send = async () => {
		const text = draft.trim();
		if (!text) return;
		if (await say(text)) setDraft('');
	};

	const seats = status.maxMembers > 0 ? status.maxMembers : config.maxPlayers;
	const filled = players.length > 0 ? players.length : status.members;

	return (
		<main className={'panel'}>
			<section className={'server-card'} aria-labelledby={'card-h'}>
				<div className={'server-card-head'}>
					<h2 id={'card-h'} className={'server-card-title'}>
						Server info
					</h2>
				</div>
				<dl className={'server-card-body'}>
					<div className={'server-card-row'}>
						<dt>Server name</dt>
						<dd className={'is-wrap'}>{config.name}</dd>
					</div>
					<div className={'server-card-row'}>
						<dt>Server ID</dt>
						<dd className={'is-number'}>{status.serverId || '—'}</dd>
					</div>
					<div className={'server-card-row'}>
						<dt>Visibility</dt>
						<dd>{config.public ? 'Public' : 'Private'}</dd>
					</div>
					<div className={'server-card-row'}>
						<dt>Voice · Request to join</dt>
						<dd>
							{config.voiceChat ? 'On' : 'Off'} ·{' '}
							{config.requestToJoin ? 'On' : 'Off'}
						</dd>
					</div>
					<div className={'server-card-row'}>
						<dt>Tick rate</dt>
						<dd className={'is-number'}>
							{status.fps !== null ? status.fps.toFixed(1) : '—'} / {config.targetFps}{' '}
							fps
						</dd>
					</div>
					<div className={'server-card-row'}>
						<dt>Next restart</dt>
						<dd>
							{status.nextRestart || (config.restartEnabled ? 'Scheduled' : 'Off')}
						</dd>
					</div>
					<div className={'server-card-row server-card-row--tags'}>
						<dt>Tags</dt>
						<dd className={'server-card-tags'}>
							{TAGS.map((tag) =>
								config.tags.includes(tag) ? (
									<span
										key={tag}
										className={'chip'}
										style={{ background: 'var(--teal)' }}
									>
										{tag}
									</span>
								) : (
									<span key={tag} className={'chip chip--off'}>
										{tag}
									</span>
								)
							)}
						</dd>
					</div>
				</dl>
				<div className={'server-card-foot'} aria-hidden={'true'} />
			</section>

			<section className={'column chat'} aria-labelledby={'chat-h'}>
				<div className={'section-head'}>
					<h2 id={'chat-h'} className={'section-title'}>
						Chat
					</h2>
					{status.running && (
						<span className={'chip'} style={{ background: 'var(--green)' }}>
							<span className={'chat-live-dot'} />
							Live
						</span>
					)}
					<div className={'spacer'} />
					<Segmented
						label={'Filter'}
						value={filter}
						onChange={setFilter}
						options={[
							{ value: 'all', label: 'All' },
							{ value: 'messages', label: 'Messages' },
							{ value: 'joins', label: 'Joins' },
						]}
					/>
				</div>

				<ol className={'chat-log'} ref={logRef} aria-label={'Chat log'}>
					{shown.length === 0 && (
						<li className={'chat-empty'}>
							{status.running
								? 'No messages yet.'
								: 'Start the server to see chat history.'}
						</li>
					)}
					{shown.map((line, i) => (
						<li key={`${line.time}-${i}`} className={'chat-line'}>
							<span className={'chat-time'}>{clock(line.time / 1000)}</span>
							{line.kind === 'event' && (
								<span className={'chat-event'}>{line.text}</span>
							)}
							{line.kind === 'server' && (
								<span>
									<span className={'chat-server-tag'}>Server</span>
									{line.text}
								</span>
							)}
							{line.kind === 'tell' && (
								<span>
									<span className={'chat-server-tag'}>Server → {line.name}</span>
									{line.text}
								</span>
							)}
							{line.kind === 'muted' && (
								<span className={'chat-event'}>
									Blocked a message from {line.name} (muted)
								</span>
							)}
							{(line.kind === 'msg' || line.kind === 'local') && (
								<span>
									<strong className={'chat-name'}>{line.name}</strong>
									{line.kind === 'local' && (
										<span className={'chat-local'}>nearby</span>
									)}{' '}
									{line.text}
								</span>
							)}
						</li>
					))}
				</ol>

				<form
					className={'chat-form'}
					onSubmit={(e) => {
						e.preventDefault();
						send();
					}}
				>
					<label htmlFor={'say'} className={'visually-hidden'}>
						Message as server
					</label>
					<input
						id={'say'}
						className={'field chat-input'}
						type={'text'}
						maxLength={250}
						placeholder={'Enter to type…'}
						value={draft}
						disabled={!status.running}
						onInput={(e) => setDraft(e.currentTarget.value)}
					/>
					<button
						type={'submit'}
						className={
							'btn btn--raised btn--green' + (status.running ? '' : ' is-disabled')
						}
						disabled={!status.running}
					>
						<Icon name={'send'} size={18} />
						Send
					</button>
				</form>
			</section>

			<section className={'column overview-players'} aria-labelledby={'players-h'}>
				<div className={'section-head'}>
					<h2 id={'players-h'} className={'section-title'}>
						<Link href={'/players'}>Players</Link>
					</h2>
					<div className={'spacer'} />
					<span className={'section-meta overview-seats'}>
						{filled} <span>/ {seats}</span>
					</span>
				</div>
				<div
					className={'seat-meter'}
					role={'meter'}
					aria-label={'Seats filled'}
					aria-valuemin={0}
					aria-valuemax={seats}
					aria-valuenow={filled}
				>
					<div
						className={'seat-meter-fill'}
						style={{
							width: `${seats > 0 ? Math.min(100, (filled / seats) * 100) : 0}%`,
						}}
					/>
				</div>
				<ul className={'overview-player-list'}>
					{players.length === 0 && (
						<li className={'empty'}>
							{status.running ? 'Nobody is online right now.' : 'Server is offline.'}
						</li>
					)}
					{players.map((player) => (
						<li key={player.steamId} className={'overview-player'}>
							<Avatar
								name={player.name}
								color={player.color}
								photo={portraits[player.steamId]}
							/>
							<span className={'overview-player-text'}>
								<span className={'overview-player-name'}>{player.name}</span>
								<span className={'help'}>
									{player.joined
										? `Joined ${clock(player.joined)}`
										: player.status}
									{player.muted && ' · muted'}
								</span>
							</span>
							{player.host ? (
								<span className={'chip'} style={{ background: 'var(--teal)' }}>
									Server
								</span>
							) : (
								<>
									<div
										className={'icon-btn' + (player.muted ? ' is-on' : '')}
										role={'button'}
										aria-pressed={player.muted}
										aria-label={`${player.muted ? 'Unmute' : 'Mute'} ${player.name} for everyone`}
										onClick={() =>
											moderate(
												player.muted ? 'unmute' : 'mute',
												player.steamId
											)
										}
									>
										<Icon name={'mute'} />
									</div>
									<div
										className={'icon-btn'}
										role={'button'}
										aria-label={`Kick ${player.name}`}
										onClick={() => moderate('kick', player.steamId)}
									>
										<Icon name={'kick'} />
									</div>
									<div
										className={'icon-btn icon-btn--coral'}
										role={'button'}
										aria-label={`Ban ${player.name}`}
										onClick={() => moderate('ban', player.steamId)}
									>
										<Icon name={'ban'} />
									</div>
								</>
							)}
						</li>
					))}
				</ul>
			</section>
		</main>
	);
};

export default OverviewScreen;
