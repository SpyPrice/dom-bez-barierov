import { yandexApi } from '@/Api/yandexApi'
import DropsIcon from '@/Assets/Drops.svg?react'
import ZoomMinusIcon from '@/Assets/ZoomMinus.svg?react'
import ZoomPlusIcon from '@/Assets/ZoomPlus.svg?react'
import Canvas from '@/Components/Widgets/Canvas'
import { useHistory } from '@/Hooks/useHistory'
import DebugPanel from '@/Components/Widgets/DebugPanel'
import { DEBUG_DEVICES } from '@/Components/Pages/MapEditor/debugDevices'

import DeviceMenu from '@/Components/Widgets/DeviceMenu'
import FurnitureMenu from '@/Components/Widgets/FurnitureMenu'
import { useSmartDevices } from '@/Hooks/useDevices'
import { useLocalStorage } from '@/Hooks/useLocalStorage'
import type {
	Device,
	PlacedDevice,
	PlacedFurniture,
	Point,
	Room,
	ViewBox,
} from '@/Types/mapEditorTypes'
import { setCapabilityValue } from '@/Utils/deviceHelpers'
import { AVAILABLE_FURNITURE, getFurnitureIcon } from '@/Utils/furnitureIcons'
import { MAP_SIZE } from '@/Utils/units'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styles from './FurnishPage.module.scss'

export const FurnishPage = () => {
	const { walls } = useHistory([])
	const [rooms] = useLocalStorage<Room[]>('rooms', [])

	const [view, setView] = useState<ViewBox>({
		x: 750,
		y: 750,
		w: 500,
		h: 200,
	})

	const [debugDevices, setDebugDevices] = useState<Record<string, boolean>>({
		debugTemp: false,
	})

	const mapRef = useRef<HTMLDivElement>(null)

	// /user/info — каждые 3 секунды, состояния устройств — каждые 60 секунд
	const { apiData, updatingDevices } = useSmartDevices()
	const [placedDevices, setPlacedDevices] = useLocalStorage<PlacedDevice[]>(
		'placedDevices',
		[],
	)
	const [placedFurniture, setPlacedFurniture] = useLocalStorage<
		PlacedFurniture[]
	>('placedFurniture', [])
	const [selectedDevice, setSelectedDevice] = useState<{
		device: PlacedDevice
		x: number
		y: number
	} | null>(null)
	const [selectedFurniture, setSelectedFurniture] = useState<{
		furniture: PlacedFurniture
		x: number
		y: number
	} | null>(null)

	const [selectedTab, setSelectedTab] = useState<'devices' | 'furniture'>(
		'devices',
	)

	const navigator = useNavigate()

	useEffect(() => {
		resetView()
	}, [])

	// Поддерживаем устройства на карте в актуальном состоянии
	useEffect(() => {
		if (!apiData) return
		setPlacedDevices(prev =>
			prev.map(placedDev => {
				if (updatingDevices.current.has(placedDev.id)) {
					return placedDev
				}

				const freshDev = apiData.devices.find(d => d.id === placedDev.id)
				return freshDev
					? { ...freshDev, position: placedDev.position }
					: placedDev
			}),
		)
	}, [apiData, setPlacedDevices, updatingDevices])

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
	const isDebugDevice = (device: Device): boolean =>
		Object.values(DEBUG_DEVICES).some(d => d.id === device.id)

	const handleAddDevice = (device: Device) => {
		const basePosition = { x: view.x + view.w / 2, y: view.y + view.h / 2 }

		if (isDebugDevice(device)) {
			const uniqueId = `${device.id}-${Date.now()}-${Math.random()
				.toString(36)
				.slice(2, 8)}`
			const spread = 15
			const position = {
				x: basePosition.x + (Math.random() - 0.5) * spread * 2,
				y: basePosition.y + (Math.random() - 0.5) * spread * 2,
			}
			setPlacedDevices(prev => [...prev, { ...device, id: uniqueId, position }])
			return
		}

		setPlacedDevices(prev => [...prev, { ...device, position: basePosition }])
	}

	// Перемещение устройства
	const handleDeviceMove = (id: string, pos: Point) => {
		setPlacedDevices(prev =>
			prev.map(d => (d.id === id ? { ...d, position: pos } : d)),
		)
	}

	const handleFurnitureMove = useCallback((id: string, pos: Point) => {
		setPlacedFurniture(prev =>
			prev.map(f => (f.id === id ? { ...f, position: pos } : f)),
		)
	}, [])

	// Клик по устройству (открытие меню)
	const handleDeviceClick = (device: PlacedDevice, x: number, y: number) => {
		setSelectedDevice({ device, x, y })
	}

	// Клик по мебели (открытие меню)
	const handleFurnitureClick = (
		furniture: PlacedFurniture,
		x: number,
		y: number,
	) => {
		setSelectedFurniture({ furniture, x, y })
	}

	// Оптимистично обновляем состояние и отправляем команду в API
	const handleUpdateState = (
		id: string,
		capType: string,
		instance: string,
		value: unknown,
	) => {
		setPlacedDevices(prev =>
			prev.map(d =>
				d.id === id ? setCapabilityValue(d, capType, instance, value) : d,
			),
		)
		setSelectedDevice(prev =>
			prev && prev.device.id === id
				? {
						...prev,
						device: setCapabilityValue(prev.device, capType, instance, value),
					}
				: prev,
		)

		updatingDevices.current.add(id)

		yandexApi
			.setCapability(id, capType, instance, value)
			.catch(err => {
				// Следующий опрос /user/info (раз в 3 с) вернёт актуальное состояние
				console.error('Ошибка при обновлении:', err)
			})
			.finally(() => {
				setTimeout(() => updatingDevices.current.delete(id), 2000)
			})
	}

	const availableDevices = useMemo(() => {
		const apiList = apiData?.devices || []
		const debugList = Object.entries(DEBUG_DEVICES)
			.filter(([key]) => debugDevices[key])
			.map(([, dev]) => dev)
		return [...apiList, ...debugList].filter(
			d => !placedDevices.some(pd => pd.id === d.id),
		)
	}, [apiData, debugDevices, placedDevices])

	const menuDevice = selectedDevice
		? placedDevices.find(d => d.id === selectedDevice.device.id)
		: undefined

	const menuFurniture = selectedFurniture
		? placedFurniture.find(d => d.id === selectedFurniture.furniture.id)
		: undefined

	const handleDeviceDelete = (id: string) => {
		setPlacedDevices(prev => prev.filter(d => d.id !== id))
		if (selectedDevice && selectedDevice.device.id === id) {
			setSelectedDevice(null)
		}
	}

	const handleFurnitureDelete = (id: string) => {
		setPlacedFurniture(prev => prev.filter(d => d.id !== id))
		if (selectedFurniture && selectedFurniture.furniture.id === id) {
			setSelectedFurniture(null)
		}
	}

	// Добавление мебели на карту
	const handleAddFurniture = (type: string) => {
		const newId = `furnish:${Date.now()}`
		setPlacedFurniture(prev => [
			...prev,
			{
				id: newId,
				type,
				position: { x: view.x + view.w / 2, y: view.y + view.h / 2 },
				rotation: 0,
			},
		])
	}

	// Поворот мебели
	const handleFurnitureRotate = (id: string, rotation: number) => {
		setPlacedFurniture(prev =>
			prev.map(f => (f.id === id ? { ...f, rotation } : f)),
		)
		// Обновляем меню, если оно открыто
		if (selectedFurniture && selectedFurniture.furniture.id === id) {
			setSelectedFurniture(prev =>
				prev ? { ...prev, furniture: { ...prev.furniture, rotation } } : null,
			)
		}
	}

	return (
		<div className={styles.container}>
			<div className={styles.top}>
				<div className={styles.left}>
					<h2>Режим редактирования</h2>
				</div>
				<div className={styles.right}>
					<button
						className={`${styles.buildButton} ${location.pathname == '/build' && styles.active}`}
						onClick={() => navigator('/build')}
					>
						Комнаты
					</button>
					<button
						className={`${styles.furnishButton} ${location.pathname == '/furnish' && styles.active}`}
						onClick={() => navigator('/furnish')}
					>
						Предметы
					</button>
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
						editMode='furnish'
						walls={walls}
						rooms={rooms}
						gridSize={20}
						thickness={8}
						view={view}
						setView={setView}
						devices={placedDevices}
						onDeviceMove={
							selectedTab == 'devices' ? handleDeviceMove : () => {}
						}
						onDeviceClick={handleDeviceClick}
						furniture={placedFurniture}
						onFurnitureMove={
							selectedTab == 'furniture' ? handleFurnitureMove : () => {}
						}
						onFurnitureClick={handleFurnitureClick}
					/>
				</div>
				<div className={styles.panel}>
					<div className={styles.controls}>
						<button
							onClick={() => setSelectedTab('devices')}
							className={selectedTab == 'devices' ? styles.active : ''}
						>
							Устройства
						</button>
						<button
							onClick={() => setSelectedTab('furniture')}
							className={selectedTab == 'furniture' ? styles.active : ''}
						>
							Мебель
						</button>
					</div>
					{selectedTab == 'devices' && (
						<div className={styles.devicesList}>
							{availableDevices && (
								<>
									{availableDevices.length === 0 && (
										<span className={styles.noDevices}>
											Все устройства добавлены
										</span>
									)}
									{availableDevices.map(dev => {
										if (dev.type.includes('cherry')) return
										const isOffline = dev.state === 'offline'
										return (
											<button
												key={dev.id}
												onClick={() => handleAddDevice(dev)}
												className={styles.deviceBtn}
											>
												<div className={styles.deviceName}>
													<span
														className={`${styles.stateDot} ${
															isOffline
																? styles.stateOffline
																: styles.stateOnline
														}`}
														title={isOffline ? 'Не в сети' : 'В сети'}
													/>
													{dev.type.includes('cherry') && <DropsIcon />}
													{dev.name}
												</div>
											</button>
										)
									})}
								</>
							)}
						</div>
					)}
					{selectedTab == 'furniture' && (
						<div className={styles.furnitureList}>
							{AVAILABLE_FURNITURE.map(furn => {
								const Icon = getFurnitureIcon(furn.type)
								return (
									<button
										key={furn.type}
										onClick={() => handleAddFurniture(furn.type)}
										className={styles.furnitureBtn}
									>
										<div className={styles.furnitureName}>{furn.name}</div>
										<div
											className={styles.furnitureIcon}
											style={{ width: '48px', height: '48px' }}
										>
											<Icon width='100%' height='100%' />
										</div>
									</button>
								)
							})}
						</div>
					)}
					<button
						className={styles.endButton}
						onClick={() => navigator('/')}
						disabled={rooms.length == 0}
					>
						Завершить редактирование
					</button>
				</div>

				{/* Всплывающее меню устройства */}
				{selectedDevice && menuDevice && apiData && (
					<DeviceMenu
						device={menuDevice}
						rooms={apiData.rooms}
						x={selectedDevice.x}
						y={selectedDevice.y}
						onClose={() => setSelectedDevice(null)}
						onUpdateState={handleUpdateState}
						onDelete={() => handleDeviceDelete(menuDevice.id)}
					/>
				)}

				{/* Всплывающее меню мебели */}
				{selectedFurniture && menuFurniture && (
					<FurnitureMenu
						furniture={menuFurniture}
						x={selectedFurniture.x}
						y={selectedFurniture.y}
						onClose={() => setSelectedFurniture(null)}
						onDelete={() => handleFurnitureDelete(menuFurniture.id)}
						onRotate={handleFurnitureRotate}
					/>
				)}
			</div>
			<DebugPanel
				setDebugDevices={setDebugDevices}
				debugDevices={debugDevices}
			/>
		</div>
	)
}

export default FurnishPage
