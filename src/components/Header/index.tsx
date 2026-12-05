// SPDX-License-Identifier: AGPL-3.0-or-later
import { Link } from 'wouter-preact';
import Icon, { IconName } from '@components/Icon';
import Segmented from '@components/Segmented';
import { ServerStatus } from '@type/ServerData';
import { PowerAction } from '@type/AppData';
import { formatUptime } from '@utils/time';
import { playClick } from '@utils/sound';
import './header.component.css';

const TABS: { href: string; label: string; icon: IconName; color: string }[] = [
	{ href: '/', label: 'Overview', icon: 'home', color: 'var(--coral)' },
	{ href: '/players', label: 'Players', icon: 'players', color: 'var(--teal)' },
	{ href: '/moderation', label: 'Moderation', icon: 'shield', color: 'var(--yellow)' },
	{ href: '/server', label: 'Server', icon: 'sliders', color: 'var(--blue)' },
	{ href: '/schedule', label: 'Schedule', icon: 'calendar', color: 'var(--green)' },
	{ href: '/activity', label: 'Activity', icon: 'activity', color: 'var(--sand)' },
	{ href: '/console', label: 'Console', icon: 'console', color: 'var(--lilac)' },
];

const Header = ({
	status,
	busy,
	waiting,
	onPower,
	showWindow,
	onShowWindow,
}: {
	status: ServerStatus;
	busy: PowerAction | null;
	waiting: number;
	onPower: (action: PowerAction) => void;
	showWindow: boolean;
	onShowWindow: (show: boolean) => void;
}) => {
	const windowOff = !status.windowControl || busy !== null;
	const windowHint = !status.running
		? 'Start the server first'
		: !status.windowControl
			? 'Turn off headless mode in Settings'
			: 'Show or hide the game window';

	const stateLabel = busy
		? { start: 'Starting…', stop: 'Stopping…', restart: 'Restarting…' }[busy]
		: status.running
			? 'Online'
			: 'Offline';

	const powerButton = (action: PowerAction, label: string, icon: IconName, color: string) => {
		const disabled = busy !== null || (action === 'start' ? status.running : !status.running);
		return (
			<div
				className={`btn btn--raised btn--${color}` + (disabled ? ' is-disabled' : '')}
				role={'button'}
				aria-disabled={disabled}
				onClick={() => !disabled && onPower(action)}
			>
				<Icon name={icon} size={18} />
				{label}
			</div>
		);
	};

	return (
		<div
			className={'header'}
			onClick={(event) => {
				const target = event.target as HTMLElement;
				if (target.closest('.is-disabled, .header-host')) return;
				if (target.closest('.btn, .tab, .segmented-option')) playClick();
			}}
		>
			<div className={'header-top'}>
				<div className={'wordmark'}>
					<h1 className={'wordmark-text'}>
						<span style={{ color: 'var(--coral)' }}>H</span>
						<span style={{ color: 'var(--blue)' }}>O</span>
						<span style={{ color: 'var(--yellow)' }}>T</span>
						<span style={{ color: 'var(--green)' }}>C</span>
						<span style={{ color: 'var(--blue)' }}>t</span>
						<span style={{ color: 'var(--coral)' }}>l</span>
					</h1>
					<span className={'wordmark-sub'}>
						Server
						<br />
						Console
					</span>
				</div>

				<div className={'status-pill'}>
					<span className={'status-dot' + (status.running ? ' is-on' : '')} />
					<span>{stateLabel}</span>
					{status.serverName && (
						<>
							<span className={'status-sep'}>·</span>
							<span className={'status-name'}>{status.serverName}</span>
						</>
					)}
					{status.uptime !== null && (
						<>
							<span className={'status-sep'}>·</span>
							<span className={'status-muted'}>{formatUptime(status.uptime)}</span>
						</>
					)}
				</div>

				<div className={'spacer'} />

				<div className={'header-window'} title={windowHint}>
					<span className={'label'}>Game window</span>
					<Segmented
						label={'Game window'}
						value={status.windowControl && showWindow}
						onChange={(show) => !windowOff && show !== showWindow && onShowWindow(show)}
						disabled={windowOff}
						options={[
							{ value: false, label: 'Hidden' },
							{ value: true, label: 'Shown' },
						]}
					/>
				</div>

				<div className={'btn header-host'} title={'Remote servers are coming later'}>
					<Icon name={'monitor'} size={20} />
					This PC
				</div>

				<div className={'header-power'}>
					{powerButton('start', 'Start', 'play', 'green')}
					{powerButton('restart', 'Restart', 'restart', 'yellow')}
					{powerButton('stop', 'Stop', 'stop', 'coral')}
				</div>
			</div>

			<nav className={'tabs'} aria-label={'Sections'}>
				{TABS.map((tab) => (
					<Link
						key={tab.href}
						href={tab.href}
						className={(active) => 'tab' + (active ? ' is-active' : '')}
						style={{ '--tab-color': tab.color }}
					>
						<Icon name={tab.icon} size={20} />
						{tab.label}
						{tab.href === '/moderation' && waiting > 0 && (
							<span className={'tab-badge'}>{waiting}</span>
						)}
					</Link>
				))}
				<div className={'spacer'} />
				<Link
					href={'/settings'}
					className={(active) => 'tab tab--settings' + (active ? ' is-active' : '')}
					style={{ '--tab-color': 'var(--cream)' }}
					aria-label={'Settings'}
				>
					<Icon name={'settings'} size={20} />
					<span className={'tab-settings-label'}>Settings</span>
				</Link>
			</nav>
		</div>
	);
};

export default Header;
