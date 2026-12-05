// SPDX-License-Identifier: AGPL-3.0-or-later
import { useState } from 'preact/hooks';
import { Link } from 'wouter-preact';
import { ServerStatus } from '@type/ServerData';
import { ActivityData } from '@type/AppData';
import { DAY, HOUR, pad } from '@utils/time';
import './activityscreen.component.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STEPS = ['#f1e9dc', '#d3eae4', '#aedad2', '#83c9bf', '#55aa9f', '#2e7f75'];

const weekday = (date: Date) => (date.getDay() + 6) % 7;

const ActivityScreen = ({ status, activity }: { status: ServerStatus; activity: ActivityData }) => {
	const [lineHover, setLineHover] = useState<number>(-1);
	const [heatHover, setHeatHover] = useState<[number, number] | null>(null);

	const now = Math.floor(Date.now() / 1000);
	const hourStart = now - (now % HOUR);
	const lineStart = hourStart - 167 * HOUR;

	const hourly: (number | null)[] = Array.from({ length: 168 }, () => null);
	const heatSum = WEEKDAYS.map(() => Array.from({ length: 24 }, () => 0));
	const heatCount = WEEKDAYS.map(() => Array.from({ length: 24 }, () => 0));

	for (const [time, count] of activity.samples) {
		const bucket = Math.floor((time - lineStart) / HOUR);
		if (bucket >= 0 && bucket < 168) hourly[bucket] = Math.max(hourly[bucket] ?? 0, count);
		const date = new Date(time * 1000);
		heatSum[weekday(date)][date.getHours()] += count;
		heatCount[weekday(date)][date.getHours()] += 1;
	}

	const heat = heatSum.map((row, d) =>
		row.map((sum, h) => (heatCount[d][h] ? sum / heatCount[d][h] : null))
	);

	const todayStart = new Date();
	todayStart.setHours(0, 0, 0, 0);
	const today = activity.samples.filter(([time]) => time * 1000 >= todayStart.getTime());
	const peak = today.reduce<[number, number] | null>(
		(best, sample) => (best === null || sample[1] > best[1] ? sample : best),
		null
	);
	const week = activity.samples.filter(([time]) => now - time < 7 * DAY);
	const average = week.length ? week.reduce((sum, [, c]) => sum + c, 0) / week.length : 0;
	const seen = Object.values(activity.seen);
	const uniqueWeek = seen.filter((p) => now - p.last < 7 * DAY).length;
	const newWeek = seen.filter((p) => now - p.first < 7 * DAY).length;

	let quiet: { day: number; hour: number; value: number } | null = null;
	heat.forEach((row, d) =>
		row.forEach((value, h) => {
			if (value !== null && (quiet === null || value < quiet.value))
				quiet = { day: d, hour: h, value };
		})
	);
	const quietest = quiet as { day: number; hour: number; value: number } | null;

	const maxValue = Math.max(4, ...hourly.map((v) => v ?? 0));
	const top = Math.ceil(maxValue / 4) * 4;
	const x = (i: number) => (i / 167) * 600;
	const y = (v: number) => 300 - (v / top) * 300;

	let line = '';
	let area = '';
	let segment: number[] = [];
	const flush = () => {
		if (segment.length === 0) return;
		const d = segment
			.map((i, n) => `${n ? 'L' : 'M'}${x(i).toFixed(1)} ${y(hourly[i] ?? 0).toFixed(1)}`)
			.join('');
		line += d;
		area += `${d}L${x(segment[segment.length - 1]).toFixed(1)} 300L${x(segment[0]).toFixed(1)} 300Z`;
		segment = [];
	};
	hourly.forEach((value, i) => (value === null ? flush() : segment.push(i)));
	flush();

	const dayLabels = Array.from({ length: 7 }, (_, i) => {
		const date = new Date((lineStart + (i * 24 + 12) * HOUR) * 1000);
		return WEEKDAYS[weekday(date)];
	});

	const hoverTime = lineHover >= 0 ? new Date((lineStart + lineHover * HOUR) * 1000) : null;
	const lineReadout =
		hoverTime !== null
			? `${WEEKDAYS[weekday(hoverTime)]} ${pad(hoverTime.getHours())} · ${
					hourly[lineHover] === null ? 'no data' : `${hourly[lineHover]} online`
				}`
			: 'Hover the chart for a time';

	const heatValue = heatHover ? heat[heatHover[0]][heatHover[1]] : null;
	const heatReadout = heatHover
		? `${WEEKDAYS[heatHover[0]]} ${pad(heatHover[1])} · ${
				heatValue === null ? 'no data' : `${heatValue.toFixed(1)} online`
			}`
		: '';

	return (
		<main className={'panel activity'}>
			<ul className={'activity-tiles'} aria-label={'This week at a glance'}>
				<li className={'activity-tile'}>
					<span className={'help'}>Online now</span>
					<span className={'activity-tile-value'}>
						{status.running ? Math.max(0, status.members - 1) : 0}
					</span>
					<span className={'help'}> of {Math.max(0, status.maxMembers - 1) || '—'}</span>
				</li>
				<li className={'activity-tile'}>
					<span className={'help'}>Peak today</span>
					<span className={'activity-tile-value'}>{peak ? peak[1] : 0}</span>
					{peak && (
						<span className={'help'}>
							{' '}
							at {pad(new Date(peak[0] * 1000).getHours())}
						</span>
					)}
				</li>
				<li className={'activity-tile'}>
					<span className={'help'}>Different players this week</span>
					<span className={'activity-tile-value'}>{uniqueWeek}</span>
					<span className={'help'}> · {newWeek} new</span>
				</li>
				<li className={'activity-tile'}>
					<span className={'help'}>Average online</span>
					<span className={'activity-tile-value'}>{average.toFixed(1)}</span>
					<span className={'help'}> players</span>
				</li>
			</ul>

			{activity.samples.length === 0 ? (
				<p className={'empty activity-empty'}>
					Nothing recorded yet. HOTCtl notes every 5 minutes when it’s open and the server
					is running.
				</p>
			) : (
				<div className={'activity-charts'}>
					<section className={'column activity-line'} aria-labelledby={'line-h'}>
						<div className={'section-head'}>
							<h2 id={'line-h'} className={'section-title section-title--sm'}>
								Players online, last 7 days
							</h2>
							<div className={'spacer'} />
							<span className={'label is-number'} aria-live={'polite'}>
								{lineReadout}
							</span>
						</div>
						<div className={'activity-line-body'}>
							<div className={'activity-axis'} aria-hidden={'true'}>
								{[top, (top * 3) / 4, top / 2, top / 4, 0].map((v) => (
									<span key={v}>{v}</span>
								))}
							</div>
							<div className={'column activity-plot-wrap'}>
								<div
									className={'activity-plot'}
									onMouseLeave={() => setLineHover(-1)}
								>
									<svg
										role={'img'}
										aria-label={`Players online each hour over the last 7 days, up to ${maxValue}.`}
										viewBox={'0 0 600 300'}
										preserveAspectRatio={'none'}
										className={'activity-svg'}
									>
										<path
											d={'M0 0H600M0 75H600M0 150H600M0 225H600'}
											className={'activity-grid'}
											vectorEffect={'non-scaling-stroke'}
										/>
										<path d={area} className={'activity-area'} />
										<path
											d={line}
											className={'activity-path'}
											vectorEffect={'non-scaling-stroke'}
										/>
										<path
											d={'M0 300H600'}
											className={'activity-baseline'}
											vectorEffect={'non-scaling-stroke'}
										/>
									</svg>
									{lineHover >= 0 && (
										<>
											<div
												className={'activity-cursor'}
												style={{ left: `${(lineHover / 167) * 100}%` }}
											/>
											{hourly[lineHover] !== null && (
												<div
													className={'activity-dot'}
													style={{
														left: `${(lineHover / 167) * 100}%`,
														top: `${100 - ((hourly[lineHover] ?? 0) / top) * 100}%`,
													}}
												/>
											)}
										</>
									)}
									<div className={'activity-hits'}>
										{hourly.map((_, i) => (
											<div key={i} onMouseEnter={() => setLineHover(i)} />
										))}
									</div>
								</div>
								<div className={'activity-days'} aria-hidden={'true'}>
									{dayLabels.map((label, i) => (
										<span key={i}>{label}</span>
									))}
								</div>
							</div>
						</div>
					</section>

					<section className={'column activity-heat'} aria-labelledby={'heat-h'}>
						<div className={'section-head'}>
							<h2 id={'heat-h'} className={'section-title section-title--sm'}>
								Busy hours
							</h2>
							<span className={'help'}>last 4 weeks</span>
							<div className={'spacer'} />
							<span className={'label is-number'} aria-live={'polite'}>
								{heatReadout}
							</span>
						</div>
						<div
							className={'heatmap'}
							role={'img'}
							aria-label={'Average players online by weekday and hour.'}
							onMouseLeave={() => setHeatHover(null)}
						>
							{heat.map((row, d) => (
								<div key={d} className={'heatmap-row'}>
									<span className={'heatmap-day'}>{WEEKDAYS[d]}</span>
									{row.map((value, h) => (
										<div
											key={h}
											className={
												'heatmap-cell' +
												(heatHover &&
												heatHover[0] === d &&
												heatHover[1] === h
													? ' is-hover'
													: '')
											}
											style={{
												background:
													value === null
														? 'transparent'
														: STEPS[
																Math.min(
																	5,
																	Math.floor(
																		(value / Math.max(1, top)) *
																			6
																	)
																)
															],
											}}
											onMouseEnter={() => setHeatHover([d, h])}
										/>
									))}
								</div>
							))}
							<div className={'heatmap-hours'} aria-hidden={'true'}>
								<span>00</span>
								<span>06</span>
								<span>12</span>
								<span>18</span>
							</div>
						</div>
						<div className={'heatmap-legend'} aria-hidden={'true'}>
							<span>Fewer</span>
							{STEPS.map((color) => (
								<span
									key={color}
									className={'heatmap-swatch'}
									style={{ background: color }}
								/>
							))}
							<span>More</span>
						</div>
						{quietest !== null && (
							<div className={'quietest'}>
								<span className={'column quietest-text'}>
									<span className={'label'}>Quietest time</span>
									<span className={'quietest-value'}>
										{WEEKDAYS[quietest.day]} {pad(quietest.hour)} ·{' '}
										{quietest.value.toFixed(1)} online on average
									</span>
								</span>
								<Link href={'/schedule'} className={'btn btn--sm'}>
									Use for restarts
								</Link>
							</div>
						)}
					</section>
				</div>
			)}
		</main>
	);
};

export default ActivityScreen;
