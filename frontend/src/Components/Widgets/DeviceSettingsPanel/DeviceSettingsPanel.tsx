import type { ApiRoom, PlacedDevice } from '@Types/mapEditorTypes'
import {
	getCapabilityInstanceLabel,
	getDeviceName,
	getDeviceRoom,
	getModeValueLabel,
} from '@Utils/deviceHelpers'
import styles from './DeviceSettingsPanel.module.scss'

interface Props {
	device: PlacedDevice
	rooms: ApiRoom[]
	onClose: () => void
	onUpdateState: (
		id: string,
		capType: string,
		instance: string,
		value: unknown,
	) => void
}

export const DeviceSettingsPanel = ({
	device,
	rooms,
	onClose,
	onUpdateState,
}: Props) => {
	// Обработчик изменения параметров
	// Команда в API уходит из onUpdateState родительской страницы
	const handleUpdate = (type: string, instance: string, value: unknown) => {
		onUpdateState(device.id, type, instance, value)
	}

	// Фильтруем capabilities: убираем те, что не имеют состояния
	const activeCaps =
		device.capabilities?.filter(c => c.state !== null && c.state !== undefined) ||
		[]
	const isOffline = device.state === 'offline'

	return (
		<aside
			className={styles.panel}
			aria-label={`Настройки устройства ${getDeviceName(device)}`}
		>
			<div className={styles.header}>
				<div>
					<h2 className={styles.title}>{getDeviceName(device)}</h2>
					<div className={styles.room}>{getDeviceRoom(device, rooms)}</div>
					<div className={styles.status}>
						<span
							className={`${styles.statusDot} ${
								isOffline ? styles.statusOffline : styles.statusOnline
							}`}
						/>
						{isOffline ? 'Не в сети' : 'В сети'}
					</div>
				</div>
				<button
					className={styles.closeBtn}
					onClick={onClose}
					aria-label='Закрыть настройки'
				>
					✕
				</button>
			</div>

			<div className={styles.content}>
					{/* Перебираем все capabilities */}
					{activeCaps.map((cap, index) => {
						const instance = cap.parameters.instance
						const label = getCapabilityInstanceLabel(instance)
						const key = `${cap.type}-${instance}-${index}`

						// 1. ON_OFF (Питание)
						if (cap.type === 'devices.capabilities.on_off') {
							return (
								<div className={styles.section} key={key}>
									<div className={styles.row}>
										<span>Питание</span>
										<button
											className={`${styles.toggleBtn} ${cap.state?.value ? styles.on : ''}`}
											onClick={() =>
												handleUpdate(cap.type, instance, !cap.state?.value)
											}
											disabled={isOffline}
										>
											{cap.state?.value ? 'ВКЛ' : 'ВЫКЛ'}
										</button>
									</div>
								</div>
							)
						}

						// 2. RANGE (Ползунок)
						if (cap.type === 'devices.capabilities.range') {
							const min = cap.parameters.range?.min || 0
							const max = cap.parameters.range?.max || 100
							const precision = cap.parameters.range?.precision || 1
							return (
								<div className={styles.section} key={key}>
									<div className={styles.row}>
										<span>{label}</span>
										<span className={styles.value}>
											{cap.state?.value}{' '}
											{cap.parameters.unit === 'unit.temperature.celsius'
												? '°C'
												: ''}
										</span>
									</div>
									<input
										type='range'
										min={min}
										max={max}
										step={precision}
										value={cap.state?.value ?? min}
										onChange={e =>
											handleUpdate(cap.type, instance, Number(e.target.value))
										}
										className={styles.slider}
										disabled={isOffline}
									/>
								</div>
							)
						}

						// 3. MODE (Выпадающий список)
						if (cap.type === 'devices.capabilities.mode') {
							return (
								<div className={styles.section} key={key}>
									<div className={styles.row}>
										<span>{label}</span>
									</div>
									<select
										value={cap.state?.value ?? ''}
										onChange={e =>
											handleUpdate(cap.type, instance, e.target.value)
										}
										className={styles.select}
										disabled={isOffline}
									>
										{cap.parameters.modes?.map(m => (
											<option key={m.value} value={m.value}>
												{m.name || getModeValueLabel(m.value)}
											</option>
										))}
									</select>
								</div>
							)
						}

						// 4. TOGGLE (Переключатель)
						if (cap.type === 'devices.capabilities.toggle') {
							return (
								<div className={styles.section} key={key}>
									<div className={styles.row}>
										<span>{label}</span>
										<button
											className={`${styles.toggleBtn} ${cap.state?.value ? styles.on : ''}`}
											onClick={() =>
												handleUpdate(cap.type, instance, !cap.state?.value)
											}
											disabled={isOffline}
										>
											{cap.state?.value ? 'ВКЛ' : 'ВЫКЛ'}
										</button>
									</div>
								</div>
							)
						}

						// 5. COLOR_SETTING (Цвет)
						if (cap.type === 'devices.capabilities.color_setting') {
							// Если у чайника value = 0, это скорее всего белый цвет
							return (
								<div className={styles.section} key={key}>
									<div className={styles.row}>
										<span>Цвет подсветки</span>
									</div>
									<div className={styles.colorGrid}>
										{[
											'#ffffff',
											'#ff0000',
											'#00ff00',
											'#0000ff',
											'#ffff00',
											'#ff00ff',
											'#00ffff',
										].map((color, i) => (
											<button
												key={color}
												className={styles.colorBtn}
												style={{ backgroundColor: color }}
												onClick={() => handleUpdate(cap.type, instance, i)}
												disabled={isOffline}
												aria-label={`Цвет ${color}`}
											/>
										))}
									</div>
								</div>
							)
						}

						return null
					})}

					{activeCaps.length === 0 && (device.properties?.length ?? 0) === 0 && (
						<div className={styles.section}>Нет доступных настроек</div>
					)}

					{/* Телеметрия и События */}
					{device.properties && device.properties.length > 0 && (
						<div className={styles.section}>
							<h3 className={styles.sectionTitle}>Показатели</h3>
							{device.properties.map((prop, idx) => {
								// Обработка обычных значений (температура, заряд)
								if (prop.state && prop.state.value !== undefined) {
									const label = getCapabilityInstanceLabel(
										prop.parameters.instance,
									)
									let unit = prop.parameters.unit || ''
									if (unit === 'unit.percent') unit = '%'
									if (unit === 'unit.temperature.celsius') unit = '°C'
									if (unit === 'unit.watt') unit = 'Вт'
									if (unit === 'unit.volt') unit = 'В'

									return (
										<div key={idx} className={styles.telemetryRow}>
											<span className={styles.telemetryLabel}>{label}</span>
											<span className={styles.telemetryValue}>
												{prop.state.value} {unit}
											</span>
										</div>
									)
								}
								return null
							})}
						</div>
					)}
			</div>
		</aside>
	)
}

export default DeviceSettingsPanel
