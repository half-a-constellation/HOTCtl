// SPDX-License-Identifier: AGPL-3.0-or-later
import './avatar.component.css';

const Avatar = ({
	name,
	color,
	size = 38,
	dashed = false,
	photo,
}: {
	name: string;
	color: string;
	size?: number;
	dashed?: boolean;
	photo?: string;
}) => {
	return (
		<span
			className={'avatar' + (dashed ? ' avatar--dashed' : '')}
			aria-hidden={'true'}
			style={{
				width: size,
				height: size,
				fontSize: Math.round(size * 0.46),
				borderRadius: Math.round(size * 0.3),
				background: dashed ? undefined : color,
			}}
		>
			{photo ? (
				<img className={'avatar-photo'} src={photo} alt={''} />
			) : (
				(name.trim()[0] ?? '?').toUpperCase()
			)}
		</span>
	);
};

export default Avatar;
