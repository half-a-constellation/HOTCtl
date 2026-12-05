// SPDX-License-Identifier: AGPL-3.0-or-later
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ComponentChildren } from 'preact';

const Segmented = <T extends string | boolean>({
	value,
	onChange,
	options,
	label,
	disabled = false,
}: {
	value: T;
	onChange: (value: T) => void;
	options: { value: T; label: ComponentChildren }[];
	label: string;
	disabled?: boolean;
}) => {
	const groupRef = useRef<HTMLDivElement>(null);
	const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null);
	const active = options.findIndex((option) => option.value === value);

	useLayoutEffect(() => {
		const group = groupRef.current;
		if (!group) return;
		const measure = () => {
			const option = group.children[active + 1] as HTMLElement | undefined;
			if (!option) return setThumb(null);
			setThumb((prev) =>
				prev && prev.x === option.offsetLeft && prev.width === option.offsetWidth
					? prev
					: { x: option.offsetLeft, width: option.offsetWidth }
			);
		};
		measure();
		const observer = new ResizeObserver(measure);
		Array.from(group.children).forEach((child) => observer.observe(child));
		return () => observer.disconnect();
	}, [active, options.length]);

	return (
		<div
			ref={groupRef}
			className={'segmented' + (disabled ? ' is-disabled' : '')}
			role={'group'}
			aria-label={label}
		>
			<span
				aria-hidden={'true'}
				className={'segmented-thumb'}
				hidden={!thumb}
				style={
					thumb
						? { width: `${thumb.width}px`, transform: `translateX(${thumb.x}px)` }
						: undefined
				}
			/>
			{options.map((option, index) => (
				<div
					key={String(option.value)}
					className={'segmented-option' + (index === active ? ' is-on' : '')}
					onClick={() => onChange(option.value)}
				>
					{option.label}
				</div>
			))}
		</div>
	);
};

export default Segmented;
