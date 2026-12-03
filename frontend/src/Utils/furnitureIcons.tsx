import BathIcon from '@Assets/Furniture/Bath/Default.svg?react'
import BedIcon from '@Assets/Furniture/Bed/Default.svg?react'
import SofaIcon from '@Assets/Furniture/Sofa/Default.svg?react'
import WardrobeIcon from '@Assets/Furniture/Wardrobe/Default.svg?react'

const FURNITURE_TYPE_MAP: Record<string, string> = {
	sofa: 'Sofa',
	wardrobe: 'Wardrobe',
	bath: 'Bath',
	bed: 'Bed',
}

const ICONS: Record<string, React.FC<React.SVGProps<SVGSVGElement>>> = {
	Sofa: SofaIcon,
	Wardrobe: WardrobeIcon,
	Bath: BathIcon,
	Bed: BedIcon,
}

export const AVAILABLE_FURNITURE = [
	{ type: 'sofa', name: 'Диван' },
	{ type: 'wardrobe', name: 'Шкаф' },
	{ type: 'bath', name: 'Ванна' },
	{ type: 'bed', name: 'Кровать' },
]

export function getFurnitureIcon(type: string) {
	let folder = FURNITURE_TYPE_MAP[type]

	if (!folder) {
		const keys = Object.keys(FURNITURE_TYPE_MAP).sort(
			(a, b) => b.length - a.length,
		)
		const match = keys.find(key => type.startsWith(key))
		folder = match ? FURNITURE_TYPE_MAP[match] : 'Sofa'
	}

	return ICONS[folder] || ICONS.Sofa
}
