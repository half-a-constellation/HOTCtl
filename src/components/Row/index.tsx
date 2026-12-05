// SPDX-License-Identifier: AGPL-3.0-or-later
import { ComponentChildren } from 'preact';

const Row = ({
	title,
	desc,
	children,
}: {
	title: string;
	desc?: ComponentChildren;
	children: ComponentChildren;
}) => {
	return (
		<div className={'settings-row'}>
			<div className={'settings-row-text'}>
				<div className={'settings-row-title'}>{title}</div>
				{desc && <div className={'settings-row-desc'}>{desc}</div>}
			</div>
			{children}
		</div>
	);
};

export default Row;
