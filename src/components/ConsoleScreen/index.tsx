// SPDX-License-Identifier: AGPL-3.0-or-later
import { useEffect, useRef, useState } from 'preact/hooks';
import { hotcli } from '@api/hotcli';
import './consolescreen.component.css';

type ConsoleEntry = { command: string; output: string; failed: boolean };

const QUICK = ['status', 'players', 'config', 'requests', 'reports', 'bans', 'mutes', 'help'];

const REFERENCE: [string, string][] = [
	['start / restart / stop', 'Start, restart or shut down the server'],
	['where', 'The BepInEx folder in use'],
	['status', 'Running state, tick rate, uptime, next restart, players'],
	['players | roster', 'Everyone on the server (roster: with ID card details)'],
	['config / set <key> <value>', 'Read or change settings (keys: help)'],
	['tag add|remove <tag>', 'focus, mature, chill, break, modded'],
	['chat [after-id]', 'Chat log'],
	['say <text>', 'Post in chat as the server'],
	['tell <steamid> <text>', 'Message one player as the server'],
	['kick|ban|unban <steamid>', 'Remove or block a player by Steam ID'],
	['mute|unmute <steamid>', 'Hide a player’s chat from everyone'],
	['bans | mutes', 'Banned / muted players'],
	['requests / accept|deny <steamid>', 'Answer join requests'],
	['reports / dismiss <id>', 'Open player reports'],
	['portrait <steamid> [retake]', 'Path of a player’s portrait'],
];

let history: ConsoleEntry[] = [];

const ConsoleScreen = () => {
	const [entries, setEntries] = useState<ConsoleEntry[]>(history);
	const [draft, setDraft] = useState('');
	const [running, setRunning] = useState(false);
	const logRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		history = entries;
		if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
	}, [entries]);

	const execute = async (command: string) => {
		const args = command.trim().split(/\s+/).filter(Boolean);
		if (args.length === 0 || running) return;
		setRunning(true);
		let entry: ConsoleEntry;
		try {
			const output = await hotcli(...args);
			entry = { command, output: output || 'OK', failed: output.startsWith('ERR') };
		} catch (e) {
			entry = { command, output: String(e), failed: true };
		}
		setEntries((current) => [...current, entry].slice(-200));
		setRunning(false);
	};

	return (
		<main className={'panel'}>
			<section className={'column console'} aria-labelledby={'con-h'}>
				<div className={'section-head'}>
					<h2 id={'con-h'} className={'section-title'}>
						Console
					</h2>
					<span className={'help'}>Send commands directly to the server</span>
					<div className={'spacer'} />
					<div className={'btn btn--sm'} role={'button'} onClick={() => setEntries([])}>
						Clear
					</div>
				</div>

				<div
					className={'console-log'}
					ref={logRef}
					role={'log'}
					aria-label={'Console output'}
				>
					{entries.length === 0 && (
						<span className={'help'}>Output from hotcli shows up here.</span>
					)}
					{entries.map((entry, i) => (
						<div key={i}>
							<div className={'console-command'}>
								<span aria-hidden={'true'}>› </span>
								{entry.command}
							</div>
							<div className={'console-output' + (entry.failed ? ' is-error' : '')}>
								{entry.output}
							</div>
						</div>
					))}
				</div>

				<div className={'console-quick'} role={'group'} aria-label={'Quick commands'}>
					{QUICK.map((command) => (
						<div
							key={command}
							className={'console-chip'}
							role={'button'}
							onClick={() => execute(command)}
						>
							{command}
						</div>
					))}
				</div>

				<form
					className={'console-form'}
					onSubmit={(e) => {
						e.preventDefault();
						execute(draft);
						setDraft('');
					}}
				>
					<label htmlFor={'cmd'} className={'visually-hidden'}>
						Command
					</label>
					<div className={'field console-input'}>
						<span aria-hidden={'true'}>›</span>
						<input
							id={'cmd'}
							type={'text'}
							placeholder={'Type a command, e.g. set name Lakeside Co-Working'}
							value={draft}
							onInput={(e) => setDraft(e.currentTarget.value)}
						/>
					</div>
					<button
						type={'submit'}
						className={'btn btn--raised btn--lilac' + (running ? ' is-disabled' : '')}
					>
						{running ? 'Running…' : 'Run'}
					</button>
				</form>
			</section>

			<section className={'column card console-reference'} aria-labelledby={'ref-h'}>
				<h2 id={'ref-h'} className={'section-title section-title--sm'}>
					Commands
				</h2>
				<dl className={'console-reference-list'}>
					{REFERENCE.map(([command, what]) => (
						<div key={command}>
							<dt>{command}</dt>
							<dd className={'help'}>{what}</dd>
						</div>
					))}
				</dl>
			</section>
		</main>
	);
};

export default ConsoleScreen;
