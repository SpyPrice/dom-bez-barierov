import type { ApiRoom, PlacedDevice } from '@Types/mapEditorTypes'
import {
	getDeviceName,
	getDeviceTelemetry,
	hasControls,
	isDeviceOn,
} from '@Utils/deviceHelpers'
import { useRef } from 'react'
import styles from './DeviceMenu.module.scss'

interface Props {
	device: PlacedDevice
	rooms: ApiRoom[]
	x: number
	y: number
	onClose: () => void
	onUpdateState: (
		id: string,
		capType: string,
		instance: string,
		value: unknown,
	) => void
	onOpenSettings?: () => void
	onDelete?: () => void
}

export const DeviceMenu = ({
	device,
	rooms,
	x,
	y,
	onClose,
	onUpdateState,
	onOpenSettings,
	onDelete,
}: Props) => {
	const isOn = isDeviceOn(device)
	const telemetry = getDeviceTelemetry(device)
	const canControl = hasControls(device)
	const isOffline = device.state === 'offline'

	// Находим capability on_off
	const onOffCap = device.capabilities?.find(
		c => c.type === 'devices.capabilities.on_off',
	)

	const handleToggle = () => {
		if (!onOffCap || isOn === null) return

		const instance = onOffCap.state?.instance || 'on'
		const newValue = !isOn

		// Вызываем универсальный обработчик
		onUpdateState(device.id, onOffCap.type, instance, newValue)
	}

	const openedAt = useRef(Date.now())

	const handleOverlayClick = () => {
		if (Date.now() - openedAt.current < 300) return
		onClose()
	}

	return (
		<>
			{/* Невидимый оверлей для закрытия меню по клику вне его */}
			<div className={styles.overlay} onClick={handleOverlayClick} />

			<div className={styles.menu} style={{ left: x, top: y }}>
				<div className={styles.header}>
					<div>
						<div className={styles.name}>{getDeviceName(device)}</div>
						{/* <div className={styles.room}>{getDeviceRoom(device, rooms)}</div> */}
						{/* <div className={styles.status}>
							<span
								className={`${styles.statusDot} ${
									isOffline ? styles.statusOffline : styles.statusOnline
								}`}
							/>
							{isOffline ? 'Не в сети' : 'В сети'}
						</div> */}
					</div>

					{canControl && isOn !== null && (
						<button
							onClick={handleToggle}
							className={`${styles.toggleBtn} ${isOn ? styles.on : ''}`}
							disabled={isOffline}
						>
							{isOn ? 'ВКЛ' : 'ВЫКЛ'}
						</button>
					)}
				</div>

				{telemetry.length > 0 && (
					<div className={styles.telemetry}>
						{telemetry.map((t, i) => (
							<div key={i} className={styles.telemetryRow}>
								<span className={styles.telemetryLabel}>{t.label}</span>
								<span className={styles.telemetryValue}>{t.value}</span>
							</div>
						))}
					</div>
				)}

				{onOpenSettings && (
					<button className={styles.settingsBtn} onClick={onOpenSettings}>
						Настройки устройства
					</button>
				)}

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

export default DeviceMenu
