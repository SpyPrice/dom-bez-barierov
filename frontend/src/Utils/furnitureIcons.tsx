import SofaIcon from '@Assets/Furniture/Sofa/Default.svg?react'

const FURNITURE_TYPE_MAP: Record<string, string> = {
	sofa: 'Sofa',
}

const ICONS: Record<string, React.FC<React.SVGProps<SVGSVGElement>>> = {
	Sofa: SofaIcon,
}

export function getFurnitureIcon(type: string) {
	let folder = FURNITURE_TYPE_MAP[type]

	if (!folder) {
		const keys = Object.keys(FURNITURE_TYPE_MAP).sort(
			(a, b) => b.length - a.length,
		)
		const match = keys.find(key => type.startsWith(key))
		folder = match ? FURNITURE_TYPE_MAP[match] : 'Default'
	}

	return ICONS[folder] || ICONS.Default
}
