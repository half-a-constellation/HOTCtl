// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useState } from 'preact/hooks';
import Icon from '@components/Icon';
import Row from '@components/Row';
import Toggle from '@components/Toggle';
import { ServerConfig, ServerStatus } from '@type/ServerData';
import { SetConfig } from '@type/AppData';
import './schedulescreen.component.css';

const DAYS: [string, string, string][] = [
	['mon', 'Mo', 'Monday'],
	['tue', 'Tu', 'Tuesday'],
	['wed', 'We', 'Wednesday'],
	['thu', 'Th', 'Thursday'],
	['fri', 'Fr', 'Friday'],
	['sat', 'Sa', 'Saturday'],
	['sun', 'Su', 'Sunday'],
];

const LEADS = [30, 15, 5, 1];

const WAITS: [number, string][] = [
	[30, '30 minutes'],
	[60, '1 hour'],
	[120, '2 hours'],
	[240, '4 hours'],
];

const untilText = (when: string) => {
	const date = new Date(when.replace(' ', 'T'));
	if (Number.isNaN(date.getTime())) return '';
	const minutes = Math.max(0, Math.round((date.getTime() - Date.now()) / 60000));
	const hours = Math.floor(minutes / 60);
	return hours > 0 ? `in ${hours} h ${minutes % 60} min` : `in ${minutes} min`;
};

const dayLabel = (when: string) => {
	const date = new Date(when.replace(' ', 'T'));
	if (Number.isNaN(date.getTime())) return when;
	return date.toLocaleString([], {
		weekday: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	});
};

const ScheduleScreen = ({
	status,
	config,
	setConfig,
}: {
	status: ServerStatus;
	config: ServerConfig;
	setConfig: SetConfig;
}) => {
	const [newTime, setNewTime] = useState('');
	const [warnMessage, setWarnMessage] = useState(config.restartWarnMessage);

	useEffect(() => setWarnMessage(config.restartWarnMessage), [config.restartWarnMessage]);

	const days = config.restartDays.includes('daily')
		? DAYS.map(([key]) => key)
		: config.restartDays;

	const toggleDay = (key: string) => {
		const next = days.includes(key) ? days.filter((d) => d !== key) : [...days, key];
		if (next.length === 0) return;
		setConfig('restartdays', next.join(','));
	};

	const addTime = () => {
		if (!/^\d{2}:\d{2}$/.test(newTime) || config.restartTimes.includes(newTime)) return;
		setConfig('restarttimes', [...config.restartTimes, newTime].join(','));
		setNewTime('');
	};

	const toggleLead = async (lead: number, on: boolean) => {
		if (!config.restartWarnings) {
			await setConfig('restartwarnleads', lead);
			setConfig('restartwarnings', true);
			return;
		}
		const next = on
			? config.restartWarnLeads.filter((l) => l !== lead)
			: [...config.restartWarnLeads, lead];
		setConfig('restartwarnleads', next.length > 0 ? next.join(',') : 'off');
	};

	const preview = warnMessage.replace(/\{time\}/g, '5 minutes');

	return (
		<main className={'panel'}>
			<section className={'column schedule-main'} aria-labelledby={'rs-h'}>
				<div className={'section-head'}>
					<h2 id={'rs-h'} className={'section-title'}>
						Scheduled restarts
					</h2>
					<span className={'help spacer'}>needs crash detection</span>
					<Toggle
						label={'Scheduled restarts'}
						enabled={config.restartEnabled}
						onClick={() => setConfig('restartenabled', !config.restartEnabled)}
					/>
				</div>

				<div className={'next-restart' + (config.restartEnabled ? '' : ' is-off')}>
					<Icon name={'clock'} size={30} />
					<span className={'column next-restart-text'}>
						<span className={'label'}>Next restart</span>
						<span className={'next-restart-when'}>
							{config.restartEnabled
								? status.nextRestart
									? dayLabel(status.nextRestart)
									: 'When the server is running'
								: 'Off'}
							{status.nextRestart && config.restartEnabled && (
								<span> · {untilText(status.nextRestart)}</span>
							)}
						</span>
					</span>
					<div className={'spacer'} />
					{config.restartEnabled && config.smartRestart && status.members > 1 && (
						<span className={'label next-restart-wait'}>
							{status.members - 1} online, so it will
							<br />
							wait for an empty server
						</span>
					)}
				</div>

				<div className={'column schedule-group'}>
					<span className={'label'}>
						Times <span className={'help'}>· 24 h format</span>
					</span>
					<div className={'schedule-times'}>
						{config.restartTimes.map((time) => (
							<span key={time} className={'time-chip'}>
								{time}
								{config.restartTimes.length > 1 && (
									<span
										className={'time-chip-remove'}
										role={'button'}
										aria-label={`Remove ${time}`}
										onClick={() =>
											setConfig(
												'restarttimes',
												config.restartTimes
													.filter((t) => t !== time)
													.join(',')
											)
										}
									>
										<Icon name={'cross'} size={14} />
									</span>
								)}
							</span>
						))}
						<form
							className={'time-add'}
							onSubmit={(e) => {
								e.preventDefault();
								addTime();
							}}
						>
							<label htmlFor={'newtime'} className={'visually-hidden'}>
								New restart time
							</label>
							<input
								id={'newtime'}
								className={'field time-add-input'}
								type={'time'}
								value={newTime}
								onInput={(e) => setNewTime(e.currentTarget.value)}
							/>
							<button type={'submit'} className={'btn btn--dashed btn--sm'}>
								<Icon name={'plus'} size={14} />
								Add time
							</button>
						</form>
					</div>
				</div>

				<div className={'column schedule-group'}>
					<span className={'label'}>Days</span>
					<div className={'schedule-days'} role={'group'} aria-label={'Days'}>
						{DAYS.map(([key, short, full]) => (
							<div
								key={key}
								className={'day-pill' + (days.includes(key) ? ' is-on' : '')}
								role={'button'}
								aria-pressed={days.includes(key)}
								aria-label={full}
								onClick={() => toggleDay(key)}
							>
								{short}
							</div>
						))}
						<div
							className={'btn btn--dashed btn--sm'}
							role={'button'}
							onClick={() => setConfig('restartdays', 'daily')}
						>
							Every day
						</div>
					</div>
				</div>

				<div className={'card smart-restart'}>
					<Row
						title={'Smart restarts'}
						desc={'Scheduled restarts wait until the server is empty to execute.'}
					>
						<Toggle
							label={'Smart restarts'}
							enabled={config.smartRestart}
							onClick={() => setConfig('smartrestart', !config.smartRestart)}
						/>
					</Row>
					<div className={'smart-wait' + (config.smartRestart ? '' : ' is-off')}>
						<label htmlFor={'maxwait'}>Restart anyway after</label>
						<select
							id={'maxwait'}
							className={'smart-wait-select'}
							value={config.smartRestartMaxWait}
							disabled={!config.smartRestart}
							onChange={(e) =>
								setConfig('smartrestartmaxwait', e.currentTarget.value)
							}
						>
							{WAITS.map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</select>
						<span className={'help'}>of waiting</span>
					</div>
				</div>
			</section>

			<div className={'column schedule-side'}>
				<section className={'column card'} aria-labelledby={'warn-h'}>
					<div className={'section-head'}>
						<h2 id={'warn-h'} className={'section-title spacer'}>
							Restart warnings
						</h2>
						<Toggle
							label={'Restart warnings'}
							enabled={config.restartWarnings}
							onClick={() => setConfig('restartwarnings', !config.restartWarnings)}
						/>
					</div>
					<p className={'help schedule-warn-help'}>
						Posted in global chat before a scheduled restart.
					</p>
					<div
						className={'schedule-leads'}
						role={'group'}
						aria-label={'Warn this long before'}
					>
						{LEADS.map((lead) => {
							const on =
								config.restartWarnings && config.restartWarnLeads.includes(lead);
							return (
								<div
									key={lead}
									className={'lead-chip' + (on ? ' is-on' : '')}
									role={'button'}
									aria-pressed={on}
									onClick={() => toggleLead(lead, on)}
								>
									{lead} min before
								</div>
							);
						})}
					</div>
					<label htmlFor={'wtext'} className={'label'}>
						Message <span className={'help'}>· {'{time}'} becomes “5 minutes”</span>
					</label>
					<input
						id={'wtext'}
						className={'field schedule-warn-input'}
						type={'text'}
						maxLength={250}
						value={warnMessage}
						onInput={(e) => setWarnMessage(e.currentTarget.value)}
						onBlur={() =>
							warnMessage.trim() !== config.restartWarnMessage &&
							setConfig('restartwarnmessage', warnMessage.trim())
						}
					/>
					<div className={'schedule-preview'}>
						<strong>Server:</strong> {preview}
					</div>
				</section>

				<section className={'column card'} aria-labelledby={'keep-h'}>
					<h2 id={'keep-h'} className={'section-title section-title--sm'}>
						Keep the server running
					</h2>
					<Row
						title={'Server crash/hang detection'}
						desc={'If the server crashes or freezes, automatically restart it.'}
					>
						<Toggle
							label={'Server crash/hang detection'}
							enabled={config.crashDetection}
							onClick={() => setConfig('crashdetection', !config.crashDetection)}
						/>
					</Row>
					<p className={'help schedule-keep-help'}>
						This must be on for automatic restarts after Steam maintenance
						[experimental]
					</p>
				</section>
			</div>
		</main>
	);
};

export default ScheduleScreen;
