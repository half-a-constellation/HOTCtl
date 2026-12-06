// SPDX-License-Identifier: AGPL-3.0-or-later
export type IconName =
	| 'home'
	| 'players'
	| 'shield'
	| 'sliders'
	| 'calendar'
	| 'activity'
	| 'console'
	| 'settings'
	| 'monitor'
	| 'play'
	| 'restart'
	| 'stop'
	| 'send'
	| 'mute'
	| 'kick'
	| 'ban'
	| 'check'
	| 'cross'
	| 'plus'
	| 'external'
	| 'folder'
	| 'search'
	| 'clock'
	| 'warning'
	| 'star'
	| 'pomo'
	| 'arrow'
	| 'download'
	| 'camera'
	| 'mic';

const FILLED: IconName[] = ['home', 'play', 'stop'];

const Icon = ({ name, size = 20 }: { name: IconName; size?: number }) => {
	const filled = FILLED.includes(name);
	return (
		<svg
			width={size}
			height={size}
			viewBox={'0 0 24 24'}
			fill={filled ? 'currentColor' : 'none'}
			stroke={'currentColor'}
			strokeWidth={'2.4'}
			strokeLinecap={'round'}
			strokeLinejoin={'round'}
			aria-hidden={'true'}
		>
			{(() => {
				switch (name) {
					case 'home':
						return <path d={'M4 11l8-7 8 7v9h-5v-6H9v6H4z'} strokeWidth={'0'} />;
					case 'players':
						return (
							<>
								<circle cx={'9'} cy={'8'} r={'3.5'} />
								<path d={'M3 20a6 6 0 0 1 12 0'} />
								<path d={'M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3 6'} />
							</>
						);
					case 'shield':
						return <path d={'M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6z'} />;
					case 'sliders':
						return (
							<>
								<path d={'M4 7h10M18 7h2M4 17h4M12 17h8'} />
								<circle cx={'16'} cy={'7'} r={'2'} />
								<circle cx={'10'} cy={'17'} r={'2'} />
							</>
						);
					case 'calendar':
						return (
							<>
								<rect x={'4'} y={'5'} width={'16'} height={'15'} rx={'2.5'} />
								<path d={'M4 10h16M9 3v4M15 3v4'} />
							</>
						);
					case 'activity':
						return <path d={'M5 19v-6M10 19V6M15 19v-9M20 19v-4'} />;
					case 'console':
						return <path d={'M5 8l4 4-4 4M12 16h7'} />;
					case 'settings':
						return (
							<>
								<circle cx={'12'} cy={'12'} r={'3'} />
								<path
									d={
										'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'
									}
								/>
							</>
						);
					case 'monitor':
						return (
							<>
								<rect x={'3'} y={'4'} width={'18'} height={'12'} rx={'2'} />
								<path d={'M8 20h8M12 16v4'} />
							</>
						);
					case 'play':
						return <path d={'M8 5l11 7-11 7z'} strokeWidth={'2'} />;
					case 'restart':
						return (
							<>
								<path d={'M20 12a8 8 0 1 1-2.3-5.6'} />
								<path d={'M20 4v5h-5'} />
							</>
						);
					case 'stop':
						return (
							<rect
								x={'6'}
								y={'6'}
								width={'12'}
								height={'12'}
								rx={'2.5'}
								strokeWidth={'0'}
							/>
						);
					case 'send':
						return <path d={'M4 12l16-8-6 16-2.5-6.5z'} />;
					case 'mute':
						return (
							<>
								<rect x={'9'} y={'3'} width={'6'} height={'11'} rx={'3'} />
								<path d={'M5 11a7 7 0 0 0 14 0M12 18v3'} />
								<path d={'M4 4l16 16'} />
							</>
						);
					case 'kick':
						return (
							<>
								<path d={'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4'} />
								<path d={'M9 16l-4-4 4-4'} />
								<path d={'M5 12h10'} />
							</>
						);
					case 'ban':
						return (
							<>
								<circle cx={'12'} cy={'12'} r={'8'} />
								<path d={'M6.5 6.5l11 11'} />
							</>
						);
					case 'check':
						return <path d={'M5 12l5 5 9-10'} />;
					case 'cross':
						return <path d={'M6 6l12 12M18 6L6 18'} />;
					case 'plus':
						return <path d={'M12 5v14M5 12h14'} />;
					case 'external':
						return (
							<path
								d={
									'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'
								}
							/>
						);
					case 'folder':
						return (
							<path
								d={
									'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'
								}
							/>
						);
					case 'search':
						return (
							<>
								<circle cx={'11'} cy={'11'} r={'6.5'} />
								<path d={'M16 16l4 4'} />
							</>
						);
					case 'clock':
						return (
							<>
								<circle cx={'12'} cy={'12'} r={'8.5'} />
								<path d={'M12 7.5V12l3 2'} />
							</>
						);
					case 'warning':
						return (
							<>
								<path d={'M12 3l10 18H2z'} />
								<path d={'M12 10v5M12 18h.01'} />
							</>
						);
					case 'star':
						return (
							<path
								d={
									'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z'
								}
							/>
						);
					case 'pomo':
						return (
							<>
								<circle cx={'12'} cy={'13'} r={'7.5'} />
								<path d={'M12 9.5V13l2.5 1.5M10 3h4'} />
							</>
						);
					case 'arrow':
						return <path d={'M5 12h14M13 6l6 6-6 6'} />;
					case 'download':
						return <path d={'M12 4v11M7 10.5l5 5 5-5M5 20h14'} />;
					case 'camera':
						return (
							<>
								<path
									d={
										'M4 8a2 2 0 0 1 2-2h2l2-2h4l2 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z'
									}
								/>
								<circle cx={'12'} cy={'13'} r={'3'} />
							</>
						);
					case 'mic':
						return (
							<>
								<rect x={'9'} y={'3'} width={'6'} height={'11'} rx={'3'} />
								<path d={'M5 11a7 7 0 0 0 14 0M12 18v3'} />
							</>
						);
					default:
						return null;
				}
			})()}
		</svg>
	);
};

export default Icon;
