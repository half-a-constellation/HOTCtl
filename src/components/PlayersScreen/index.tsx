// SPDX-License-Identifier: AGPL-3.0-or-later
import { useState } from 'preact/hooks';
import { openUrl } from '@tauri-apps/plugin-opener';
import Avatar from '@components/Avatar';
import Icon from '@components/Icon';
import { Player, PlayerStatus, ServerStatus } from '@type/ServerData';
import { Moderate, Portraits } from '@type/AppData';
import { clock } from '@utils/time';
import './playersscreen.component.css';

const STATUS_COLORS: Record<PlayerStatus, string> = {
	Online: 'var(--green)',
	Away: 'var(--yellow)',
	Busy: 'var(--coral-soft)',
};

const PlayersScreen = ({
	status,
	players,
	portraits,
	moderate,
}: {
	status: ServerStatus;
	players: Player[];
	portraits: Portraits;
	moderate: Moderate;
}) => {
	const [picked, setPicked] = useState<string>('');
	const [search, setSearch] = useState('');

	const shown = players.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
	const selected = players.find((p) => p.steamId === picked) ?? shown[0] ?? null;

	const details = (player: Player) =>
		[
			player.joined ? `Joined ${clock(player.joined)}` : '',
			player.status,
			player.pomo ? 'sharing a pomodoro' : '',
			player.gold ? 'supporter' : '',
		]
			.filter(Boolean)
			.join(' · ');

	return (
		<main className={'panel'}>
			<section className={'column players-list'} aria-labelledby={'online-h'}>
				<div className={'section-head'}>
					<h2 id={'online-h'} className={'section-title'}>
						Online now
					</h2>
					<span className={'section-meta'}>
						{players.length}
						{status.maxMembers > 0 && ` / ${status.maxMembers}`}
					</span>
					<div className={'spacer'} />
					<label htmlFor={'find'} className={'visually-hidden'}>
						Find a player
					</label>
					<div className={'field players-search'}>
						<Icon name={'search'} size={18} />
						<input
							id={'find'}
							type={'text'}
							placeholder={'Find a player…'}
							value={search}
							onInput={(e) => setSearch(e.currentTarget.value)}
						/>
					</div>
				</div>

				<ul className={'players-rows'}>
					{shown.length === 0 && (
						<li className={'empty'}>
							{status.running ? 'Nobody is online right now.' : 'Server is offline.'}
						</li>
					)}
					{shown.map((player) => (
						<li key={player.steamId}>
							<div
								className={
									'players-row' +
									(selected?.steamId === player.steamId ? ' is-selected' : '')
								}
								role={'button'}
								aria-pressed={selected?.steamId === player.steamId}
								onClick={() => setPicked(player.steamId)}
							>
								<Avatar
									name={player.name}
									color={player.color}
									size={40}
									photo={portraits[player.steamId]}
								/>
								<span className={'players-row-text'}>
									<span className={'players-row-name'}>
										{player.name}
										{player.gold && (
											<span className={'players-gold'} title={'Supporter'}>
												<Icon name={'star'} size={16} />
											</span>
										)}
									</span>
									<span className={'help'}>
										{player.joined
											? `Joined ${clock(player.joined)}`
											: 'On the server'}
									</span>
								</span>
								{player.pomo && (
									<span
										className={'chip'}
										style={{ background: 'var(--coral-soft)' }}
									>
										<Icon name={'pomo'} size={14} />
										Pomo open
									</span>
								)}
								<span
									className={'chip'}
									style={{ background: STATUS_COLORS[player.status] }}
								>
									{player.status}
								</span>
								{player.muted && (
									<span
										className={'chip'}
										style={{ background: 'var(--yellow)' }}
									>
										Muted
									</span>
								)}
							</div>
						</li>
					))}
				</ul>
			</section>

			<section className={'column id-card-column'} aria-label={'Selected player'}>
				{selected === null ? (
					<p className={'empty id-card-empty'}>Pick a player to see their ID card.</p>
				) : (
					<>
						<div className={'id-card'}>
							<div className={'id-card-head'} style={{ background: selected.color }}>
								<span>On-Together</span>
								<h2 className={'id-card-title'}>ID Card</h2>
							</div>
							<div className={'id-card-body'}>
								<div className={'id-card-photo'} aria-hidden={'true'}>
									{portraits[selected.steamId] ? (
										<img
											className={'id-card-photo-img'}
											src={portraits[selected.steamId]}
											alt={''}
										/>
									) : (
										<Avatar
											name={selected.name}
											color={selected.color}
											size={96}
										/>
									)}
								</div>
								<dl className={'id-card-fields'}>
									<div className={'id-card-field'}>
										<dt>Name</dt>
										<dd className={'is-big'}>{selected.name}</dd>
									</div>
									<div className={'id-card-field'}>
										<dt>Pronouns</dt>
										<dd>{selected.pronouns || '—'}</dd>
									</div>
									<div className={'id-card-field'}>
										<dt>Languages</dt>
										<dd>{selected.languages || '—'}</dd>
									</div>
									<div className={'id-card-split'}>
										<div className={'id-card-field'}>
											<dt>Studying from</dt>
											<dd>{selected.location || '—'}</dd>
										</div>
										<div className={'id-card-field'}>
											<dt>Field</dt>
											<dd>{selected.field || '—'}</dd>
										</div>
									</div>
								</dl>
							</div>
							<div className={'id-card-about'}>{selected.about || 'No bio yet.'}</div>
							<div
								className={'id-card-foot'}
								style={{ background: selected.color }}
								aria-hidden={'true'}
							/>
						</div>

						<div className={'help id-card-meta'}>
							<span>{details(selected)}</span>
							<span>·</span>
							<span className={'is-number'}>Steam {selected.steamId}</span>
						</div>

						<div className={'id-card-actions'}>
							<div
								className={'btn btn--raised'}
								role={'button'}
								onClick={() =>
									openUrl(
										`https://steamcommunity.com/profiles/${selected.steamId}`
									)
								}
							>
								<Icon name={'external'} size={18} />
								Steam
							</div>
							{!selected.host && (
								<>
									<div
										className={'btn btn--raised btn--yellow'}
										role={'button'}
										aria-pressed={selected.muted}
										onClick={() =>
											moderate(
												selected.muted ? 'unmute' : 'mute',
												selected.steamId
											)
										}
									>
										<Icon name={'mute'} size={18} />
										{selected.muted ? 'Unmute' : 'Mute'}
									</div>
									<div
										className={'btn btn--raised'}
										role={'button'}
										onClick={() => moderate('kick', selected.steamId)}
									>
										<Icon name={'kick'} size={18} />
										Kick
									</div>
									<div
										className={'btn btn--raised btn--coral'}
										role={'button'}
										onClick={() => moderate('ban', selected.steamId)}
									>
										<Icon name={'ban'} size={18} />
										Ban
									</div>
								</>
							)}
						</div>
					</>
				)}
			</section>
		</main>
	);
};

export default PlayersScreen;
