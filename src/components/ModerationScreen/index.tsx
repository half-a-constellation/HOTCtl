// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useState } from 'preact/hooks';
import { Link } from 'wouter-preact';
import Avatar from '@components/Avatar';
import Icon from '@components/Icon';
import Segmented from '@components/Segmented';
import { getBlocked } from '@api/hotcli';
import {
	BlockedPlayer,
	JoinRequest,
	PlayerReport,
	ServerConfig,
	ServerStatus,
} from '@type/ServerData';
import { BlockedKind, Moderate, ModerationAction } from '@type/AppData';
import { ago } from '@utils/time';
import './moderationscreen.component.css';

const ModerationScreen = ({
	status,
	config,
	requests,
	reports,
	moderate,
}: {
	status: ServerStatus;
	config: ServerConfig;
	requests: JoinRequest[];
	reports: PlayerReport[];
	moderate: Moderate;
}) => {
	const [list, setList] = useState<BlockedKind>('bans');
	const [bans, setBans] = useState<BlockedPlayer[]>([]);
	const [mutes, setMutes] = useState<BlockedPlayer[]>([]);
	const [banId, setBanId] = useState('');

	const loadBlocked = async () => {
		const [nextBans, nextMutes] = await Promise.all([getBlocked('bans'), getBlocked('mutes')]);
		setBans(nextBans);
		setMutes(nextMutes);
	};

	useEffect(() => {
		loadBlocked();
		const timer = window.setInterval(loadBlocked, 10000);
		return () => window.clearInterval(timer);
	}, [status.running]);

	const act = async (action: ModerationAction, target: string) => {
		await moderate(action, target);
		loadBlocked();
	};

	const blocked = list === 'bans' ? bans : mutes;

	return (
		<main className={'panel'}>
			<div className={'column moderation-main'}>
				<section className={'column'} aria-labelledby={'req-h'}>
					<div className={'section-head'}>
						<h2 id={'req-h'} className={'section-title'}>
							Join requests
						</h2>
						<span className={'count-badge'}>{requests.length}</span>
						<div className={'spacer'} />
						<span className={'help'}>
							Request to join is {config.requestToJoin ? 'on' : 'off'} ·{' '}
							<Link href={'/server'}>change in Server settings</Link>
						</span>
					</div>
					{requests.length === 0 ? (
						<p className={'empty'}>No join requests yet.</p>
					) : (
						<ul className={'moderation-list'}>
							{requests.map((request) => (
								<li key={request.steamId} className={'request'}>
									<Avatar name={request.name} color={''} size={44} dashed />
									<span className={'request-text'}>
										<span className={'request-name'}>
											{request.name} <span>wants to join</span>
										</span>
										<span className={'help is-number'}>
											{request.since ? ago(request.since) : 'waiting'} · Steam{' '}
											{request.steamId}
										</span>
									</span>
									<div
										className={'btn btn--sm'}
										role={'button'}
										onClick={() => moderate('deny', request.steamId)}
									>
										<Icon name={'cross'} size={16} />
										Deny
									</div>
									<div
										className={'btn btn--sm btn--raised btn--green'}
										role={'button'}
										onClick={() => moderate('accept', request.steamId)}
									>
										<Icon name={'check'} size={16} />
										Accept
									</div>
								</li>
							))}
						</ul>
					)}
				</section>

				<section className={'column'} aria-labelledby={'rep-h'}>
					<div className={'section-head'}>
						<h2 id={'rep-h'} className={'section-title'}>
							Reports
						</h2>
						<span className={'count-badge'}>{reports.length}</span>
					</div>
					{reports.length === 0 ? (
						<p className={'empty'}>No player reports yet.</p>
					) : (
						<div className={'moderation-list'}>
							{reports.map((report) => (
								<article key={report.id} className={'report'}>
									<div className={'report-head'}>
										<Avatar
											name={report.name}
											color={'var(--lilac)'}
											size={34}
										/>
										<h3 className={'report-title'}>
											{report.reporter} reported {report.name}
										</h3>
										<span
											className={'chip'}
											style={{ background: 'var(--paper)' }}
										>
											{report.reason.replace(/([a-z])([A-Z])/g, '$1 $2')}
										</span>
										<span className={'help'}>
											{report.time ? ago(report.time) : ''}
										</span>
									</div>
									<div className={'report-body'}>
										{report.explanation && (
											<blockquote className={'report-quote'}>
												{report.explanation}
											</blockquote>
										)}
										<div className={'report-actions'}>
											<div
												className={'btn btn--sm'}
												role={'button'}
												onClick={() => moderate('dismiss', report.id)}
											>
												Dismiss
											</div>
											<Link href={'/'} className={'btn btn--sm btn--ghost'}>
												See chat
											</Link>
											<div className={'spacer'} />
											<div
												className={'btn btn--sm btn--raised btn--yellow'}
												role={'button'}
												onClick={async () => {
													await act('mute', report.steamId);
													moderate('dismiss', report.id);
												}}
											>
												<Icon name={'mute'} size={16} />
												Mute {report.name}
											</div>
											<div
												className={'btn btn--sm btn--raised btn--coral'}
												role={'button'}
												onClick={async () => {
													await act('ban', report.steamId);
													moderate('dismiss', report.id);
												}}
											>
												<Icon name={'ban'} size={16} />
												Ban {report.name}
											</div>
										</div>
									</div>
								</article>
							))}
						</div>
					)}
				</section>
			</div>

			<section className={'column card moderation-blocked'} aria-labelledby={'blk-h'}>
				<div className={'section-head'}>
					<h2 id={'blk-h'} className={'section-title spacer'}>
						Blocked
					</h2>
					<Segmented
						label={'Show'}
						value={list}
						onChange={setList}
						options={[
							{ value: 'bans', label: `Banned ${bans.length}` },
							{ value: 'mutes', label: `Muted ${mutes.length}` },
						]}
					/>
				</div>

				<ul className={'moderation-list blocked-list'}>
					{blocked.length === 0 && (
						<li className={'empty'}>
							{list === 'bans' ? 'Nobody is banned.' : 'Nobody is muted.'}
						</li>
					)}
					{blocked.map((player) => (
						<li key={player.steamId} className={'blocked'}>
							<Avatar name={player.name || '?'} color={'#a59d9d'} />
							<span className={'request-text'}>
								<span className={'blocked-name'}>
									{player.name || 'Unknown player'}
								</span>
								<span className={'help is-number'}>Steam {player.steamId}</span>
							</span>
							<div
								className={'btn btn--sm'}
								role={'button'}
								onClick={() =>
									act(list === 'bans' ? 'unban' : 'unmute', player.steamId)
								}
							>
								{list === 'bans' ? 'Unban' : 'Unmute'}
							</div>
						</li>
					))}
				</ul>

				<form
					className={'column ban-form'}
					onSubmit={async (e) => {
						e.preventDefault();
						const id = banId.trim();
						if (!/^\d{17}$/.test(id)) return;
						await act('ban', id);
						setBanId('');
					}}
				>
					<label htmlFor={'banid'} className={'label'}>
						Ban someone who isn’t online
					</label>
					<div className={'ban-form-row'}>
						<input
							id={'banid'}
							className={'field'}
							type={'text'}
							inputMode={'numeric'}
							placeholder={'Their Steam ID, e.g. 7656119…'}
							value={banId}
							onInput={(e) => setBanId(e.currentTarget.value)}
						/>
						<button type={'submit'} className={'btn btn--coral'}>
							Ban
						</button>
					</div>
				</form>
			</section>
		</main>
	);
};

export default ModerationScreen;
