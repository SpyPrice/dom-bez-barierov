import type { PlacedFurniture } from '@Types/mapEditorTypes'
import { useRef } from 'react'
import styles from './FurnitureMenu.module.scss'

interface Props {
	furniture: PlacedFurniture
	x: number
	y: number
	onClose: () => void
	onDelete?: () => void
	onRotate?: (id: string, rotation: number) => void
}

export const FurnitureMenu = ({
	furniture,
	x,
	y,
	onClose,
	onDelete,
	onRotate,
}: Props) => {
	const openedAt = useRef(Date.now())

	const handleOverlayClick = () => {
		if (Date.now() - openedAt.current < 300) return
		onClose()
	}

	const currentRotation = furniture.rotation || 0

	const handleRotate = (delta: number) => {
		if (onRotate) {
			const nextRotation = (currentRotation + delta) % 360
			onRotate(furniture.id, nextRotation)
		}
	}

	return (
		<>
			{/* Невидимый оверлей для закрытия меню по клику вне его */}
			<div className={styles.overlay} onClick={handleOverlayClick} />

			<div className={styles.menu} style={{ left: x, top: y }}>
				{/* <div className={styles.header}>
					<div>
						<div className={styles.name}>{getDeviceName(furniture)}</div>
					</div>
				</div> */}

				<div className={styles.rotateButtons}>
					<button
						onClick={() => handleRotate(-45)}
						className={styles.rotateButton}
						title='Повернуть влево'
					>
						Влево
					</button>
					<button
						onClick={() => handleRotate(45)}
						className={styles.rotateButton}
						title='Повернуть вправо'
					>
						Вправо
					</button>
				</div>

				{onDelete && (
					<button
						className={styles.settingsBtn}
						onClick={onDelete}
						style={{ background: '#f44336', marginTop: '8px' }}
					>
						Удалить с карты
					</button>
				)}
			</div>
		</>
	)
}

export default FurnitureMenu
