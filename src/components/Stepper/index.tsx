// SPDX-License-Identifier: AGPL-3.0-or-later
import './stepper.component.css';

const Stepper = ({
	value,
	onChange,
	min,
	max,
	step = 1,
	unit = '',
	label,
}: {
	value: number;
	onChange: (value: number) => void;
	min: number;
	max: number;
	step?: number;
	unit?: string;
	label: string;
}) => {
	return (
		<div className={'stepper'} role={'group'} aria-label={label}>
			<div
				className={'stepper-btn'}
				aria-label={`Lower ${label}`}
				onClick={() => onChange(Math.max(min, value - step))}
			>
				−
			</div>
			<span className={'stepper-value'}>
				{value}
				{unit && ` ${unit}`}
			</span>
			<div
				className={'stepper-btn'}
				aria-label={`Raise ${label}`}
				onClick={() => onChange(Math.min(max, value + step))}
			>
				+
			</div>
		</div>
	);
};

export default Stepper;
