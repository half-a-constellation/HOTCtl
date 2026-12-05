// SPDX-License-Identifier: AGPL-3.0-or-later
const Toggle = ({
	enabled,
	onClick,
	label,
	disabled = false,
}: {
	enabled: boolean;
	onClick: () => void;
	label: string;
	disabled?: boolean;
}) => {
	return (
		<div
			className={'toggle' + (enabled ? ' is-on' : '') + (disabled ? ' is-disabled' : '')}
			role={'switch'}
			aria-checked={enabled}
			aria-label={label}
			onClick={() => !disabled && onClick()}
		>
			<div className={'toggle-knob'} />
		</div>
	);
};

export default Toggle;
