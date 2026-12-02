import EditIcon from '@/Assets/EditIcon.svg?react'
import ZoomMinusIcon from '@/Assets/ZoomMinus.svg?react'
import ZoomPlusIcon from '@/Assets/ZoomPlus.svg?react'
import Canvas from '@/Components/Widgets/Canvas'
import DeviceMenu from '@/Components/Widgets/DeviceMenu'
import { useHistory } from '@/Hooks/useHistory'

import { yandexApi } from '@/Api/yandexApi'
import { DeviceSettingsPanel } from '@/Components/Widgets/DeviceSettingsPanel'
import { useSmartDevices } from '@/Hooks/useDevices'
import { useLocalStorage } from '@/Hooks/useLocalStorage'
import type {
	Device,
	PlacedDevice,
	PlacedFurniture,
	Room,
	ViewBox,
} from '@/Types/mapEditorTypes'
import { MAP_SIZE } from '@/Utils/units'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './DashboardPage.module.scss'

export const DashboardPage = () => {
	const { walls } = useHistory([])
	const [rooms] = useLocalStorage<Room[]>('rooms', [])

	const [view, setView] = useState<ViewBox>({
		x: 750,
		y: 750,
		w: 500,
		h: 200,
	})

	const mapRef = useRef<HTMLDivElement>(null)

	// const [apiData, setApiData] = useState<DevicesResponse | null>(null)
	const [placedDevices, setPlacedDevices] = useLocalStorage<PlacedDevice[]>(
		'placedDevices',
		[],
	)
	const [selectedDevice, setSelectedDevice] = useState<{
		device: PlacedDevice
		x: number
		y: number
	} | null>(null)
	const [settingsDeviceId, setSettingsDeviceId] = useState<string | null>(null)
	const [placedFurniture] = useLocalStorage<PlacedFurniture[]>(
		'placedFurniture',
		[],
	)

	const { apiData, updatingDevices } = useSmartDevices({}, {}, 3000)

	// Синхронизируем актуальные данные API с устройствами на карте
	useEffect(() => {
		if (!apiData) return
		setPlacedDevices(prev =>
			prev.map(placedDev => {
				if (updatingDevices.current.has(placedDev.id)) {
					return placedDev
				}

				const freshDev = apiData.devices.find(d => d.id === placedDev.id)
				if (!freshDev) return placedDev
				return { ...freshDev, position: placedDev.position }
			}),
		)
	}, [apiData, setPlacedDevices, updatingDevices])

	const navigator = useNavigate()

	useEffect(() => {
		resetView()
	}, [])

	// const getDevices = async () => {
	// 	const data: any = await yandexApi.userInfo()
	// 	setApiData(data)
	// }

	// useEffect(() => {
	// 	getDevices()
	// }, [])

	const resetView = useCallback(() => {
		if (!walls.length) {
			setView({ x: 750, y: 750, w: 500, h: 200 })
			return
		}
		let minX = Infinity,
			minY = Infinity,
			maxX = -Infinity,
			maxY = -Infinity
		for (const w of walls) {
			for (const p of [w.a, w.b]) {
				minX = Math.min(minX, p.x)
				maxX = Math.max(maxX, p.x)
				minY = Math.min(minY, p.y)
				maxY = Math.max(maxY, p.y)
			}
		}
		const pad = 60
		minX -= pad
		minY -= pad
		maxX += pad
		maxY += pad
		const w = maxX - minX
		const h = maxY - minY
		const ratio = window.innerWidth / window.innerHeight
		if (w / h > ratio) {
			const nh = w / ratio
			setView({ x: minX, y: minY - (nh - h) / 2, w, h: nh })
		} else {
			const nw = h * ratio
			setView({ x: minX - (nw - w) / 2, y: minY, w: nw, h })
		}
	}, [walls])

	// Функция для кнопок зума
	const handleZoom = (factor: number) => {
		setView(prev => {
			const nw = Math.min(MAP_SIZE, Math.max(200, prev.w * factor))
			const realFactor = nw / prev.w

			const cx = prev.x + prev.w / 2
			const cy = prev.y + prev.h / 2

			return {
				x: cx - (cx - prev.x) * realFactor,
				y: cy - (cy - prev.y) * realFactor,
				w: nw,
				h: prev.h * realFactor,
			}
		})
	}

	// Логика устройств

	// Добавление устройства на карту (в центр экрана)
	const handleAddDevice = (device: Device) => {
		setPlacedDevices(prev => [
			...prev,
			{
				...device,
				position: { x: view.x + view.w / 2, y: view.y + view.h / 2 },
			},
		])
	}

	// Клик по устройству (открытие меню)
	const handleDeviceClick = (device: PlacedDevice, x: number, y: number) => {
		setSelectedDevice({ device, x, y })
	}

	// Переключение состояния
	// const handleToggleDevice = (id: string) => {
	// 	setPlacedDevices(prev =>
	// 		prev.map(d => {
	// 			if (d.id !== id) return d

	// 			const newCapabilities = d.capabilities.map(cap => {
	// 				if (cap.type === 'devices.capabilities.on_off') {
	// 					return {
	// 						...cap,
	// 						state: cap.state
	// 							? { ...cap.state, value: !cap.state.value }
	// 							: null,
	// 					}
	// 				}
	// 				return cap
	// 			})

	// 			return { ...d, capabilities: newCapabilities }
	// 		}),
	// 	)

	// 	// Обновляем меню, если оно открыто
	// 	if (selectedDevice && selectedDevice.device.id === id) {
	// 		const updatedDev = placedDevices.find(d => d.id === id)
	// 		if (updatedDev) {
	// 			setSelectedDevice({
	// 				...selectedDevice,
	// 				device: { ...updatedDev, capabilities: updatedDev.capabilities },
	// 			})
	// 		}
	// 	}
	// }

	const handleUpdateState = (
		id: string,
		capType: string,
		instance: string,
		value: any,
	) => {
		setPlacedDevices(prev =>
			prev.map(d => {
				if (d.id !== id) return d
				const newCapabilities = d.capabilities.map(cap => {
					if (cap.type === capType && cap.parameters.instance === instance) {
						return {
							...cap,
							state: cap.state ? { ...cap.state, value } : { instance, value },
						}
					}
					return cap
				})
				return { ...d, capabilities: newCapabilities }
			}),
		)

		if (selectedDevice && selectedDevice.device.id === id) {
			const updated = placedDevices.find(d => d.id === id)
			if (updated) {
				const newCaps = updated.capabilities.map(cap => {
					if (cap.type === capType && cap.parameters.instance === instance) {
						return {
							...cap,
							state: cap.state ? { ...cap.state, value } : { instance, value },
						}
					}
					return cap
				})
				setSelectedDevice({
					...selectedDevice,
					device: { ...updated, capabilities: newCaps },
				})
			}
		}

		updatingDevices.current.add(id)

		yandexApi
			.setCapability(id, capType, instance, value)
			.catch(err => {
				console.error('Ошибка при обновлении:', err)
				yandexApi.userInfo().then((data: any) => {
					setPlacedDevices(prev =>
						prev.map(d => {
							const fresh = data.devices.find((fd: Device) => fd.id === d.id)
							return fresh ? { ...fresh, position: d.position } : d
						}),
					)
				})
			})
			.finally(() => {
				setTimeout(() => updatingDevices.current.delete(id), 2000)
			})
	}

	return (
		<div className={styles.container}>
			<div className={styles.top}>
				<div className={styles.left}>
					<h2>Режим управления</h2>
				</div>
				<div className={styles.right}>
					<div
						onClick={() => {
							navigator('/build')
						}}
						className={styles.editButton}
					>
						<p>Редактирование</p>
						<div className={styles.editIcon}>
							<EditIcon />
						</div>
					</div>
				</div>
			</div>
			<div className={styles.bottom}>
				<div className={styles.map} ref={mapRef}>
					<div className={styles.zoomControls}>
						<button onClick={() => handleZoom(0.9)}>
							<ZoomPlusIcon />
						</button>
						<button onClick={() => handleZoom(1.1)}>
							<ZoomMinusIcon />
						</button>
					</div>
					<Canvas
						className={styles.canvas}
						editMode='view'
						walls={walls}
						rooms={rooms}
						gridSize={20}
						thickness={8}
						view={view}
						setView={setView}
						devices={placedDevices}
						onDeviceClick={handleDeviceClick}
						furniture={placedFurniture}
					/>
				</div>
				{/* <div className={styles.panel}>
					<button onClick={handleClear}>Стереть всё</button>
					<button onClick={resetView}>Вписать карту в экран</button>
				</div> */}

				{/* Всплывающее меню устройства */}
				{selectedDevice && apiData && !settingsDeviceId && (
					<DeviceMenu
						device={placedDevices.find(d => d.id === selectedDevice.device.id)!}
						rooms={apiData.rooms}
						x={selectedDevice.x}
						y={selectedDevice.y}
						onClose={() => {
							setSettingsDeviceId(selectedDevice.device.id)
							setSelectedDevice(null)
						}}
						onUpdateState={handleUpdateState}
						onOpenSettings={() => {
							setSettingsDeviceId(selectedDevice.device.id)
							setSelectedDevice(null)
						}}
					/>
				)}

				{settingsDeviceId && apiData && (
					<DeviceSettingsPanel
						device={placedDevices.find(d => d.id === settingsDeviceId)!}
						rooms={apiData.rooms}
						onClose={() => setSettingsDeviceId(null)}
						onUpdateState={handleUpdateState}
					/>
				)}

				{/* <Panel
					tool={tool}
					setTool={setTool}
					onUndo={handleUndo}
					onRedo={handleRedo}
					onResetView={resetView}
					onClear={handleClear}
					rooms={rooms}
					onRenameRoom={handleRenameRoom}
				/> */}
			</div>
		</div>
	)
}

export default DashboardPage
