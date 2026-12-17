import { yandexApi } from '@/Api/yandexApi'
import Canvas from '@/Components/Widgets/Canvas'
import DebugPanel from '@/Components/Widgets/DebugPanel'
import DeviceMenu from '@/Components/Widgets/DeviceMenu'
import Panel from '@/Components/Widgets/Panel'
import { useHistory } from '@/Hooks/useHistory'
import type {
	Device,
	DevicesResponse,
	PlacedDevice,
	Point,
	Room,
	Tool,
	ViewBox,
	Wall,
} from '@Types/mapEditorTypes'
import { addWallToState, rebuildRooms } from '@Utils/geometry'
import { useCallback, useEffect, useRef, useState } from 'react'
import { debugTemp } from './debugDevices'

export const MapEditor = () => {
	const { walls, commit, undo, redo } = useHistory([])
	const [rooms, setRooms] = useState<Room[]>([])
	const [tool, setTool] = useState<Tool>('wall')
	const [view, setView] = useState<ViewBox>({ x: 0, y: 0, w: 1200, h: 800 })
	const [promptRoomKey, setPromptRoomKey] = useState<string | null>(null)

	const [apiData, setApiData] = useState<DevicesResponse | null>(null)
	const [placedDevices, setPlacedDevices] = useState<PlacedDevice[]>([])
	const [selectedDevice, setSelectedDevice] = useState<{
		device: PlacedDevice
		x: number
		y: number
	} | null>(null)
	const [debugDevices, setDebugDevices] = useState<Record<string, boolean>>({
		debugTemp: false,
		debugMotion: false,
	})
	const DEBUG_DEVICES: Record<string, Device> = {
		debugTemp,
		// debugMotion,
	}

	const prevRoomsRef = useRef<Room[]>([])

	const getDevices = async () => {
		const data: any = await yandexApi.userInfo()
		debugDevices.debugTemp
		data.devices.push()

		setApiData(data)
	}

	useEffect(() => {
		getDevices()
	}, [])

	useEffect(() => {
		setApiData(prev => {
			if (!prev) return prev

			const debugIds = Object.keys(DEBUG_DEVICES)

			const devices = prev.devices.filter(
				(d: Device) => !debugIds.some(key => d.id === DEBUG_DEVICES[key].id),
			)

			for (const key of debugIds) {
				if (debugDevices[key]) {
					devices.push(DEBUG_DEVICES[key])
				}
			}

			return { ...prev, devices }
		})
	}, [debugDevices])

	// Перерасчет комнат
	useEffect(() => {
		const next = rebuildRooms(walls, prevRoomsRef.current)
		prevRoomsRef.current = next
		setRooms(next)

		const fresh = next.find(r => r.name === null)
		if (fresh) setPromptRoomKey(fresh.key)
	}, [walls])

	const handleAddWall = useCallback(
		(a: Point, b: Point, type: 'wall' | 'door') => {
			const next = addWallToState(walls, a, b, type)
			if (next !== walls) commit(next)
		},
		[walls, commit],
	)

	const handleDeleteWall = useCallback(
		(w: Wall) => {
			commit(walls.filter(x => x !== w))
		},
		[walls, commit],
	)

	const handleRenameRoom = useCallback((key: string, name: string) => {
		setRooms(prev => prev.map(r => (r.key === key ? { ...r, name } : r)))
		prevRoomsRef.current = prevRoomsRef.current.map(r =>
			r.key === key ? { ...r, name } : r,
		)
	}, [])

	const handleMoveRoomName = useCallback((key: string, offset: Point) => {
		setRooms(prev =>
			prev.map(r => (r.key === key ? { ...r, nameOffset: offset } : r)),
		)
		prevRoomsRef.current = prevRoomsRef.current.map(r =>
			r.key === key ? { ...r, nameOffset: offset } : r,
		)
	}, [])

	const handleUndo = () => {
		undo()
	}
	const handleRedo = () => {
		redo()
	}

	const handleClear = () => {
		if (!walls.length) return
		commit([])
	}

	const resetView = useCallback(() => {
		if (!walls.length) {
			setView({ x: 0, y: 0, w: 1200, h: 800 })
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

	// Шорткаты
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (
				(e.ctrlKey || e.metaKey) &&
				e.key.toLowerCase() === 'z' &&
				!e.shiftKey
			) {
				e.preventDefault()
				undo()
			}
			if (
				(e.ctrlKey || e.metaKey) &&
				(e.key.toLowerCase() === 'y' ||
					(e.shiftKey && e.key.toLowerCase() === 'z'))
			) {
				e.preventDefault()
				redo()
			}
		}
		document.addEventListener('keydown', onKey)
		return () => document.removeEventListener('keydown', onKey)
	}, [undo, redo])

	// Смена view при изменении размера
	useEffect(() => {
		const onResize = () => resetView()
		window.addEventListener('resize', onResize)
		return () => window.removeEventListener('resize', onResize)
	}, [resetView])

	// Логика устройств

	const isDebugDevice = (device: Device): boolean =>
		Object.values(DEBUG_DEVICES).some(d => d.id === device.id)

	// Добавление устройства на карту (в центр экрана)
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

	// Клик по устройству (открытие меню)
	const handleDeviceClick = (device: PlacedDevice, x: number, y: number) => {
		setSelectedDevice({ device, x, y })
	}

	// Переключение состояния
	const handleToggleDevice = (id: string) => {
		setPlacedDevices(prev =>
			prev.map(d => {
				if (d.id !== id) return d

				const newCapabilities = d.capabilities.map(cap => {
					if (cap.type === 'devices.capabilities.on_off') {
						return {
							...cap,
							state: cap.state
								? { ...cap.state, value: !cap.state.value }
								: null,
						}
					}
					return cap
				})

				return { ...d, capabilities: newCapabilities }
			}),
		)

		// Обновляем меню, если оно открыто
		if (selectedDevice && selectedDevice.device.id === id) {
			const updatedDev = placedDevices.find(d => d.id === id)
			if (updatedDev) {
				setSelectedDevice({
					...selectedDevice,
					device: { ...updatedDev, capabilities: updatedDev.capabilities },
				})
			}
		}
	}

	// Устройства, которые еще не добавлены на карту
	const availableDevices =
		apiData?.devices.filter(d => !placedDevices.some(pd => pd.id === d.id)) ||
		[]

	return (
		<div
			style={{
				display: 'flex',
				height: '100vh',
				fontFamily: 'system-ui, sans-serif',
			}}
		>
			<Canvas
				editMode='furnish'
				walls={walls}
				rooms={rooms}
				tool={tool}
				gridSize={20}
				thickness={8}
				view={view}
				setView={setView}
				onAddWall={handleAddWall}
				onDeleteWall={handleDeleteWall}
				onRenameRoom={handleRenameRoom}
				onStartRename={key => setPromptRoomKey(key)}
				promptRoomKey={promptRoomKey}
				onPromptDone={() => setPromptRoomKey(null)}
				onZoom={() => {}}
				devices={placedDevices}
				onDeviceMove={handleDeviceMove}
				onDeviceClick={handleDeviceClick}
				onMoveRoomName={handleMoveRoomName}
			/>
			<Panel
				tool={tool}
				setTool={setTool}
				onUndo={handleUndo}
				onRedo={handleRedo}
				onResetView={resetView}
				onClear={handleClear}
				rooms={rooms}
				onRenameRoom={handleRenameRoom}
				availableDevices={availableDevices}
				onAddDevice={handleAddDevice}
			/>

			{/* Всплывающее меню устройства */}
			{selectedDevice && apiData && (
				<DeviceMenu
					device={placedDevices.find(d => d.id === selectedDevice.device.id)!} // Берем актуальное состояние
					rooms={apiData.rooms}
					x={selectedDevice.x}
					y={selectedDevice.y}
					onClose={() => setSelectedDevice(null)}
					onUpdateState={handleToggleDevice}
				/>
			)}

			<DebugPanel
				setDebugDevices={setDebugDevices}
				debugDevices={debugDevices}
			/>
		</div>
	)
}

export default MapEditor
