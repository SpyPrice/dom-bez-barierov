import { getDeviceIcon } from '@/Utils/deviceIcons'
import { getFurnitureIcon } from '@/Utils/furnitureIcons'
import { formatArea, MAP_SIZE } from '@/Utils/units'
import { CLUSTER_CONFIG, clusterDevices } from '@/Utils/clasterDevices'
import type {
	EditorMode,
	PlacedDevice,
	PlacedFurniture,
	Point,
	Room,
	Tool,
	ViewBox,
	Wall,
} from '@Types/mapEditorTypes'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
	centroid,
	clampPointToPolygon,
	constrainOrtho,
	dist,
	snapPoint,
} from '../../../Utils/geometry'
import styles from './Canvas.module.scss'

interface Props {
	className?: string
	editMode: EditorMode
	walls: Wall[]
	rooms: Room[]
	tool?: Tool
	gridSize: number
	thickness: number
	view: ViewBox
	setView: (v: ViewBox) => void
	onAddWall?: (a: Point, b: Point, type: 'wall' | 'door') => void
	onDeleteWall?: (w: Wall) => void
	onRenameRoom?: (key: string, name: string) => void
	onStartRename?: (key: string) => void
	promptRoomKey?: string | null
	onPromptDone?: () => void
	onZoom?: (factor: number) => void
	devices?: PlacedDevice[]
	onDeviceMove?: (id: string, pos: Point) => void
	onMoveRoomName?: (key: string, offset: Point) => void
	furniture?: PlacedFurniture[]
	onFurnitureMove?: (id: string, pos: Point) => void
	onDeviceClick?: (
		device: PlacedDevice,
		screenX: number,
		screenY: number,
	) => void
	onFurnitureClick?: (
		furniture: PlacedFurniture,
		screenX: number,
		screenY: number,
	) => void
}

export const Canvas = ({
	className,
	editMode,
	walls,
	rooms,
	tool = 'wall',
	gridSize,
	thickness,
	view,
	setView,
	onAddWall = () => {},
	onDeleteWall = () => {},
	onRenameRoom = () => {},
	onStartRename = () => {},
	promptRoomKey = null,
	onPromptDone = () => {},
	onZoom = () => {},
	devices = [],
	onDeviceMove = () => {},
	onDeviceClick = () => {},
	onMoveRoomName = () => {},
	furniture = [],
	onFurnitureMove = () => {},
	onFurnitureClick = () => {},
}: Props) => {
	const svgRef = useRef<SVGSVGElement>(null)
	const erasing = useRef(false)

	// Состояние для рисования стен
	const [drag, setDrag] = useState<{
		start: Point
		current: Point
		sx: number
		sy: number
	} | null>(null)

	// Состояние для панорамирования (средняя кнопка мыши)
	const [pan, setPan] = useState<{
		x: number
		y: number
		view: ViewBox
	} | null>(null)

	// Храним локальный масштаб, безопасно инициализируем 1
	const [zoom, setZoom] = useState(1)

	const clusterResult = useMemo(
		() => clusterDevices(devices, zoom, CLUSTER_CONFIG),
		[devices, zoom],
	)

	// Состояние для перетаскивания устройства
	const [dragDevice, setDragDevice] = useState<{
		id: string
		offset: Point
		sx: number
		sy: number
	} | null>(null)

	// отслеживание активных указателей для pinch-zoom
	const pointers = useRef<Map<number, { x: number; y: number }>>(new Map())
	const pinch = useRef<{
		dist: number
		center: Point
		view: ViewBox
	} | null>(null)
	// Двухпальцевое панорамирование
	const twoFingerPan = useRef<{
		x: number
		y: number
		view: ViewBox
	} | null>(null)

	// Перетаскивание имени комнаты
	const [dragName, setDragName] = useState<{
		key: string
		offset: Point
		startOffset: Point
		sx: number
		sy: number
	} | null>(null)

	// Обновляем масштаб при изменении view или ресайзе окна
	useEffect(() => {
		const updateZoom = () => {
			if (svgRef.current && svgRef.current.clientWidth > 0) {
				setZoom(view.w / svgRef.current.clientWidth)
				// setZoom(
				// 	Math.max(
				// 		MIN_ZOOM,
				// 		Math.min(MAX_ZOOM, view.w / svgRef.current.clientWidth),
				// 	),
				// )
			}
		}

		updateZoom()

		const observer = new ResizeObserver(updateZoom)
		if (svgRef.current) observer.observe(svgRef.current)

		window.addEventListener('resize', updateZoom)
		return () => {
			observer.disconnect()
			window.removeEventListener('resize', updateZoom)
		}
	}, [view.w])

	// Синхронизируем с родителем для панели
	useEffect(() => {
		onZoom(zoom)
	}, [zoom, onZoom])

	const toWorld = (e: { clientX: number; clientY: number }): Point => {
		const svg = svgRef.current
		if (!svg) return { x: 0, y: 0 }
		const pt = svg.createSVGPoint()
		pt.x = e.clientX
		pt.y = e.clientY
		const m = pt.matrixTransform(svg.getScreenCTM()!.inverse())
		return { x: m.x, y: m.y }
	}

	// Ограничиваем точку пределами карты
	const clampPointToMap = (p: Point): Point => ({
		x: Math.max(0, Math.min(MAP_SIZE, p.x)),
		y: Math.max(0, Math.min(MAP_SIZE, p.y)),
	})

	// Ограничиваем ViewBox пределами карты
	const clampView = (v: ViewBox): ViewBox => {
		const w = Math.max(200, Math.min(MAP_SIZE, v.w))
		const h = Math.max(200, Math.min(MAP_SIZE, v.h))

		// Камера не может выйти за края карты
		const x = Math.max(0, Math.min(MAP_SIZE - w, v.x))
		const y = Math.max(0, Math.min(MAP_SIZE - h, v.y))

		return { x, y, w, h }
	}

	const snapToEndpoint = (
		p: Point,
		radius = 14,
		exclude: Point | null = null,
	): Point => {
		let best: Point | null = null
		let bestD = radius
		for (const w of walls) {
			for (const e of [w.a, w.b]) {
				if (exclude && dist(e, exclude) < 0.1) continue
				const d = dist(e, p)
				if (d < bestD) {
					bestD = d
					best = e
				}
			}
		}
		return best ? { x: best.x, y: best.y } : p
	}

	// удаление стены под точкой
	const eraseAt = (screenX: number, screenY: number) => {
		const svg = svgRef.current
		if (!svg) return
		const hit = document.elementFromPoint(screenX, screenY)
		const target = hit?.closest('[data-wall]') as Element | null
		if (!target) return
		const data = JSON.parse(target.getAttribute('data-wall')!) as Wall
		const w = walls.find(
			x =>
				dist(x.a, data.a) < 0.1 &&
				dist(x.b, data.b) < 0.1 &&
				x.type === data.type,
		)
		if (w) onDeleteWall(w)
	}

	// Полная отмена текущих жестов (нужно при переходе к pinch)
	const cancelActiveGestures = () => {
		setDrag(null)
		setDragDevice(null)
		setPan(null)
		setDragName(null)
		erasing.current = false
	}

	const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
		// 0. Регистрируем указатель
		pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

		if (pointers.current.size === 2) {
			const [p1, p2] = [...pointers.current.values()]
			const cx = (p1.x + p2.x) / 2
			const cy = (p1.y + p2.y) / 2
			const d = Math.hypot(p1.x - p2.x, p1.y - p2.y)
			pinch.current = {
				dist: d,
				center: toWorld({ clientX: cx, clientY: cy }),
				view: { ...view },
			}
			twoFingerPan.current = {
				x: cx,
				y: cy,
				view: { ...view },
			}
			// Отменяем начатое рисование одним пальцем
			cancelActiveGestures()
			return
		}

		// Если уже идёт pinch - игнорируем нажатия
		if (pinch.current) return

		// 1. Перетаскивание названия комнаты
		if (editMode === 'build') {
			const nameNode = (e.target as Element).closest('[data-room-name]')
			if (nameNode && (e.button === 0 || e.pointerType === 'touch')) {
				const key = nameNode.getAttribute('data-room-name')!
				const room = rooms.find(r => r.key === key)
				if (room) {
					const c = centroid(room.polygon)
					const baseOffset = room.nameOffset ?? { x: 0, y: 0 }
					const worldP = toWorld(e)
					// позиция имени в мире: centroid + offset
					const namePos = { x: c.x + baseOffset.x, y: c.y + baseOffset.y }
					setDragName({
						key,
						offset: {
							x: worldP.x - namePos.x,
							y: worldP.y - namePos.y,
						},
						startOffset: baseOffset,
						sx: e.clientX,
						sy: e.clientY,
					})
					svgRef.current!.setPointerCapture(e.pointerId)
					return
				}
			}
		}

		// 2. Проверяем, кликнули ли мы на устройство
		const deviceNode = (e.target as Element).closest('[data-device-id]')
		if (deviceNode && (e.button === 0 || e.pointerType === 'touch')) {
			const id = deviceNode.getAttribute('data-device-id')!
			const dev = devices.find(d => d.id === id)
			if (dev) {
				if (editMode === 'view') {
					setDragDevice({
						id,
						offset: { x: 0, y: 0 },
						sx: e.clientX,
						sy: e.clientY,
					})
					svgRef.current!.setPointerCapture(e.pointerId)
					return
				}

				if (editMode === 'furnish') {
					const worldP = toWorld(e)
					setDragDevice({
						id,
						offset: {
							x: worldP.x - dev.position.x,
							y: worldP.y - dev.position.y,
						},
						sx: e.clientX,
						sy: e.clientY,
					})
					svgRef.current!.setPointerCapture(e.pointerId)
					return
				}
			}
		}

		// 2.5 Проверяем клик по мебели
		const furnitureNode = (e.target as Element).closest('[data-furniture-id]')
		if (
			furnitureNode &&
			editMode === 'furnish' &&
			(e.button === 0 || e.pointerType === 'touch')
		) {
			const id = furnitureNode.getAttribute('data-furniture-id')!
			const item = furniture.find(f => f.id === id)
			if (item) {
				const worldP = toWorld(e)
				setDragDevice({
					id: `furniture:${id}`,
					offset: {
						x: worldP.x - item.position.x,
						y: worldP.y - item.position.y,
					},
					sx: e.clientX,
					sy: e.clientY,
				})
				svgRef.current!.setPointerCapture(e.pointerId)
				return
			}
		}

		// 3. Панорамирование
		if (e.button === 1) {
			e.preventDefault()
			setPan({ x: e.clientX, y: e.clientY, view: { ...view } })
			svgRef.current!.setPointerCapture(e.pointerId)
			return
		}

		// 4. Ластик
		if (editMode === 'build') {
			if (tool === 'eraser') {
				if (e.button !== 0 && e.pointerType !== 'touch') return
				erasing.current = true
				eraseAt(e.clientX, e.clientY)
				svgRef.current!.setPointerCapture(e.pointerId)
				return
			}
		}

		// 5. Рисование стен/дверей
		if (editMode === 'build') {
			if (e.button !== 0 && e.pointerType !== 'touch') return
			// Не рисуем дверь/стену, если tool некорректный
			if (tool !== 'wall' && tool !== 'door') return

			const p = snapPoint(toWorld(e), gridSize)
			const start = snapToEndpoint(p)
			setDrag({ start, current: start, sx: e.clientX, sy: e.clientY })
			svgRef.current!.setPointerCapture(e.pointerId)
		}
	}

	const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
		// Обновляем позицию указателя
		if (pointers.current.has(e.pointerId)) {
			pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
		}

		// Pinch + двухпальцевое панорамирование
		if (pinch.current && pointers.current.size === 2) {
			const [p1, p2] = [...pointers.current.values()]
			const d = Math.hypot(p1.x - p2.x, p1.y - p2.y)
			const cx = (p1.x + p2.x) / 2
			const cy = (p1.y + p2.y) / 2

			if (pinch.current.dist > 0 && d > 0) {
				const factor = pinch.current.dist / d
				const nw = Math.min(
					MAP_SIZE,
					Math.max(200, pinch.current.view.w * factor),
				)
				const realFactor = nw / pinch.current.view.w
				const c = pinch.current.center

				// Зум вокруг центра между пальцами
				let x = c.x - (c.x - pinch.current.view.x) * realFactor
				let y = c.y - (c.y - pinch.current.view.y) * realFactor

				// Добавляем смещение от движения центра (панорамирование двумя пальцами)
				const scale = nw / (svgRef.current!.clientWidth || 1)
				if (twoFingerPan.current) {
					x -= (cx - twoFingerPan.current.x) * scale
					y -= (cy - twoFingerPan.current.y) * scale
				}

				setView(
					clampView({
						x,
						y,
						w: nw,
						h: pinch.current.view.h * realFactor,
					}),
				)
			}
			return
		}

		// Ластик (протяжка)
		if (editMode === 'build' && erasing.current) {
			eraseAt(e.clientX, e.clientY)
			return
		}

		// Перетаскивание имени комнаты
		if (editMode === 'build' && dragName) {
			const p = toWorld(e)
			const room = rooms.find(r => r.key === dragName.key)
			if (!room) return
			const c = centroid(room.polygon)

			// желаемая абсолютная позиция имени
			let newPos = { x: p.x - dragName.offset.x, y: p.y - dragName.offset.y }

			// не выпускаем за пределы комнаты
			newPos = clampPointToPolygon(newPos, room.polygon)

			// переводим в смещение от центроида
			const newOffset = { x: newPos.x - c.x, y: newPos.y - c.y }
			onMoveRoomName(dragName.key, newOffset)
			return
		}

		// Перетаскивание устройства или мебели
		if (editMode === 'furnish' && dragDevice) {
			const p = toWorld(e)
			const clampedPos = clampPointToMap({
				x: p.x - dragDevice.offset.x,
				y: p.y - dragDevice.offset.y,
			})

			if (dragDevice.id.startsWith('furniture:')) {
				const furnitureId = dragDevice.id.replace('furniture:', '')
				onFurnitureMove(furnitureId, clampedPos)
			} else {
				onDeviceMove(dragDevice.id, clampedPos)
			}
			return
		}

		// Панорамирование (только СКМ)
		if (pan) {
			const scale = view.w / (svgRef.current!.clientWidth || 1)
			setView(
				clampView({
					...view,
					x: pan.view.x - (e.clientX - pan.x) * scale,
					y: pan.view.y - (e.clientY - pan.y) * scale,
				}),
			)
			return
		}

		// Рисование стен
		if (editMode === 'build' && drag) {
			let p = snapPoint(toWorld(e), gridSize)
			p = snapToEndpoint(p, 14, drag.start)
			if (e.shiftKey) p = constrainOrtho(drag.start, p)
			p = clampPointToMap(p)
			setDrag({ ...drag, current: p })
		}
	}

	const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
		pointers.current.delete(e.pointerId)

		// Завершаем pinch при поднятии одного из двух пальцев
		if (pinch.current && pointers.current.size < 2) {
			pinch.current = null
			twoFingerPan.current = null
			return
		}

		// Отпускание имени комнаты
		if (editMode === 'build' && dragName) {
			const moved =
				Math.hypot(e.clientX - dragName.sx, e.clientY - dragName.sy) > 4
			if (!moved) {
				// Это клик — открываем ввод имени
				onStartRename(dragName.key)
				// const room = rooms.find(r => r.key === dragName.key)
				// if (room) onRenameRoom(room.key, room.name ?? '')
			}
			setDragName(null)
			return
		}

		// Ластик
		if (editMode === 'build' && erasing.current) {
			erasing.current = false
			return
		}

		// Отпускание устройства или мебели
		if (dragDevice) {
			// Вычисляем, было ли это перетаскиванием или просто кликом
			const isTouch = e.pointerType === 'touch'
			const threshold = isTouch ? 12 : 4
			const moved =
				Math.hypot(e.clientX - dragDevice.sx, e.clientY - dragDevice.sy) >
				threshold

			if (!moved) {
				// Клик по устройству
				if (!dragDevice.id.startsWith('furniture:')) {
					const dev = devices.find(d => d.id === dragDevice.id)
					if (dev) {
						onDeviceClick(dev, e.clientX, e.clientY)
					}
				} else {
					const furnitureId = dragDevice.id.replace('furniture:', '')
					const item = furniture.find(d => d.id === furnitureId)
					if (item) {
						onFurnitureClick(item, e.clientX, e.clientY)
					}
				}
			}
			setDragDevice(null)
			return
		}

		// Панорамирование
		if (pan) {
			setPan(null)
			return
		}

		// Окончание рисования стены
		if (editMode === 'build' && drag) {
			const { start, current, sx, sy } = drag
			const moved = Math.hypot(e.clientX - sx, e.clientY - sy) > 4
			setDrag(null)
			if (moved && dist(start, current) > 2) {
				if (tool === 'wall' || tool === 'door') {
					onAddWall(start, current, tool)
				}
			}
		}
	}

	// Отмена pinch при pointercancel
	const handlePointerCancel = (e: React.PointerEvent<SVGSVGElement>) => {
		pointers.current.delete(e.pointerId)
		if (pointers.current.size < 2) {
			pinch.current = null
			twoFingerPan.current = null
		}
		erasing.current = false
		setDragName(null)
	}

	const handleContextMenu = (e: React.MouseEvent<SVGSVGElement>) => {
		e.preventDefault()
		// Удаление стены правой кнопкой (игнорируем клики по устройствам)
		if ((e.target as Element).closest('[data-device-id]')) return

		const target = (e.target as Element).closest('[data-wall]')
		if (!target) return

		const data = JSON.parse(target.getAttribute('data-wall')!) as Wall
		const w = walls.find(
			x =>
				dist(x.a, data.a) < 0.1 &&
				dist(x.b, data.b) < 0.1 &&
				x.type === data.type,
		)
		if (w) onDeleteWall(w)
	}

	// СКМ (Zoom)
	useEffect(() => {
		const svg = svgRef.current
		if (!svg) return
		const onWheel = (e: WheelEvent) => {
			e.preventDefault()
			const p = toWorld(e)
			const factor = e.deltaY < 0 ? 0.9 : 1.1
			const nw = Math.min(MAP_SIZE, Math.max(200, view.w * factor))
			const realFactor = nw / view.w
			setView({
				x: p.x - (p.x - view.x) * realFactor,
				y: p.y - (p.y - view.y) * realFactor,
				w: nw,
				h: view.h * realFactor,
			})
		}
		svg.addEventListener('wheel', onWheel, { passive: false })
		return () => svg.removeEventListener('wheel', onWheel)
	}, [view, setView])

	// Escape (Отмена действий)
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				setDrag(null)
				setDragDevice(null)
				setDragName(null)
			}
		}
		document.addEventListener('keydown', onKey)
		return () => document.removeEventListener('keydown', onKey)
	}, [])

	const promptRoom = rooms.find(r => r.key === promptRoomKey)

	const isGrabbing = !!dragDevice || !!pan

	// Вычисляем курсор в зависимости от режима и инструмента
	const getCursor = () => {
		if (isGrabbing) return 'grabbing'
		if (editMode === 'build') {
			if (tool === 'eraser') return 'cell'
			return 'crosshair'
		}
		if (editMode === 'furnish') return 'grab'
		return 'default'
	}

	return (
		<svg
			ref={svgRef}
			viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
			className={`${styles.svg} ${className || ''}`}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerUp}
			onPointerCancel={handlePointerCancel}
			onContextMenu={handleContextMenu}
			style={{
				touchAction: 'none',
				cursor: getCursor(),
			}}
		>
			<defs>
				<pattern
					id='grid'
					width={gridSize}
					height={gridSize}
					patternUnits='userSpaceOnUse'
				>
					<path
						d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
						fill='none'
						stroke='#475c2d'
						strokeWidth={1}
					/>
				</pattern>
			</defs>
			{editMode != 'view' && (
				<rect
					x={0}
					y={0}
					width={MAP_SIZE}
					height={MAP_SIZE}
					fill='url(#grid)'
				/>
			)}

			{/* rooms */}
			<g>
				{rooms.map(room => {
					const pts = room.polygon.map(p => `${p.x},${p.y}`).join(' ')
					return (
						<g key={room.key}>
							<polygon points={pts} className={styles.roomPolygon} />
							{(() => {
								const c = centroid(room.polygon)
								const off = room.nameOffset ?? { x: 0, y: 0 }
								const nx = c.x + off.x
								const ny = c.y + off.y
								return (
									<>
										<text
											x={nx}
											y={ny}
											fontSize={15 * zoom}
											className={styles.roomName}
											data-room-name={room.key}
											style={{
												cursor: editMode === 'build' ? 'move' : 'default',
												userSelect: 'none',
												pointerEvents: editMode === 'build' ? 'auto' : 'none',
											}}
										>
											{!room.name || room.name == ''
												? 'Назовите комнату'
												: room.name}
										</text>
										{editMode == 'build' && (
											<text
												x={nx}
												y={ny + 14 * zoom}
												className={styles.roomArea}
												fontSize={10 * zoom}
												pointerEvents='none' // чтобы не мешать клику/драгу по имени
											>
												{formatArea(room.area)}
											</text>
										)}
									</>
								)
							})()}
						</g>
					)
				})}
			</g>

			{/* walls */}
			<g>
				{walls.map((w, i) =>
					w.type === 'door' ? (
						<Door key={i} wall={w} />
					) : (
						<line
							key={i}
							x1={w.a.x}
							y1={w.a.y}
							x2={w.b.x}
							y2={w.b.y}
							className={styles.wall}
							strokeWidth={thickness}
							data-wall={JSON.stringify(w)}
						/>
					),
				)}
				{editMode == 'build' &&
					walls.map((w, i) =>
						[w.a, w.b].map((e, j) => (
							<circle
								key={`${i}-${j}`}
								cx={e.x}
								cy={e.y}
								r={3 * zoom}
								className={styles.wallNode}
							/>
						)),
					)}
			</g>

			{/* preview новой стены/двери во время рисования */}
			{editMode === 'build' && drag && (
				<PreviewLine
					a={drag.start}
					b={drag.current}
					tool={tool}
					thickness={thickness}
				/>
			)}

			{/* furniture */}
			<g>
				{editMode !== 'build' &&
					furniture.map(item => {
						const Icon = getFurnitureIcon(item.type)
						const size = 60
						const rotation = item.rotation || 0
						const cursorStyle = editMode === 'furnish' ? 'grab' : 'default'

						return (
							<g
								key={item.id}
								transform={`translate(${item.position.x}, ${item.position.y}) rotate(${rotation})`}
								data-furniture-id={item.id}
								style={{ cursor: cursorStyle }}
							>
								<g transform={`translate(${-size / 2}, ${-size / 2})`}>
									<Icon
										width={size}
										height={size}
										style={{ pointerEvents: 'none' }}
									/>
								</g>
								<rect
									x={-size / 2}
									y={-size / 2}
									width={size}
									height={size}
									fill='transparent'
									style={{ pointerEvents: 'all' }}
								/>
							</g>
						)
					})}
			</g>

			{/* devices */}
			<g>
				{editMode != 'build' &&
					clusterResult.singles.map(dev => {
						const Icon = getDeviceIcon(dev)

						const size = 32 * zoom
						const cursorStyle = editMode === 'view' ? 'pointer' : 'grab'

						return (
							<g
								key={dev.id}
								transform={`translate(${dev.position.x}, ${dev.position.y})`}
								data-device-id={dev.id}
								style={{ cursor: cursorStyle }}
							>
								<g transform={`translate(${-size / 2}, ${-size / 2})`}>
									<Icon
										width={size}
										height={size}
										style={{ pointerEvents: 'none' }}
									/>
								</g>

								{/* Невидимый круг для лучшего захвата */}
								<circle
									cx={0}
									cy={0}
									r={16 * zoom}
									fill='transparent'
									style={{ pointerEvents: 'all' }}
								/>
							</g>
						)
					})}
			</g>

			{/* clusters — круги с репрезентативом и счётчиком */}
			<g>
				{editMode != 'build' &&
					clusterResult.clusters.map(cluster => {
						const Icon = getDeviceIcon(cluster.representative)
						const size = 32 * zoom
						const r = cluster.screenRadiusPx * zoom
						const cursorStyle = editMode === 'view' ? 'pointer' : 'default'

						return (
							<g
								key={cluster.id}
								transform={`translate(${cluster.worldCenter.x}, ${cluster.worldCenter.y})`}
								data-device-id={cluster.representative.id}
								data-cluster-id={cluster.id}
								style={{ cursor: cursorStyle }}
							>
								<circle cx={0} cy={0} r={r} className={styles.clusterCircle} />

								<g transform={`translate(${-size / 2}, ${-size / 2})`}>
									<Icon
										width={size}
										height={size}
										style={{ pointerEvents: 'none' }}
									/>
								</g>

								<text
									x={0}
									y={-r + 14 * zoom}
									textAnchor='middle'
									fontSize={13 * zoom}
									className={styles.clusterCount}
								>
									{cluster.members.length}
								</text>
							</g>
						)
					})}
			</g>

			{/* name prompt */}
			{promptRoom &&
				(() => {
					const c = centroid(promptRoom.polygon)
					const off = promptRoom.nameOffset ?? { x: 0, y: 0 }
					const nx = c.x + off.x
					const ny = c.y + off.y
					return (
						<foreignObject
							x={nx - 90 * zoom}
							y={ny - 16 * zoom}
							width={180 * zoom}
							height={38 * zoom}
						>
							<input
								autoFocus
								placeholder='Название комнаты…'
								style={{
									fontSize: 13 * zoom,
								}}
								className={styles.promptInput}
								defaultValue={promptRoom.name ?? ''}
								onChange={e => {
									onRenameRoom(promptRoom.key, e.target.value)
								}}
								onKeyDown={e => {
									if (e.key === 'Enter') {
										onRenameRoom(promptRoom.key, e.currentTarget.value)
										onPromptDone()
									} else if (e.key === 'Escape') {
										onPromptDone()
									}
								}}
								onBlur={e => {
									onRenameRoom(promptRoom.key, e.target.value)
									onPromptDone()
								}}
							/>
						</foreignObject>
					)
				})()}
		</svg>
	)
}

function PreviewLine({
	a,
	b,
	tool,
	thickness,
}: {
	a: Point
	b: Point
	tool: Tool
	thickness: number
}) {
	if (tool === 'door') {
		return (
			<g opacity={0.6} pointerEvents='none'>
				<Door wall={{ a, b, type: 'door' }} />
			</g>
		)
	}
	return (
		<line
			x1={a.x}
			y1={a.y}
			x2={b.x}
			y2={b.y}
			strokeWidth={thickness}
			className={styles.previewLine}
			pointerEvents='none'
		/>
	)
}

function Door({ wall }: { wall: Wall }) {
	const len = dist(wall.a, wall.b)
	const ang = Math.atan2(wall.b.y - wall.a.y, wall.b.x - wall.a.x)
	const hinge = wall.a
	const perpAng = ang - Math.PI / 2
	const tip = {
		x: wall.a.x + len * Math.cos(ang),
		y: wall.a.y + len * Math.sin(ang),
	}
	const leafEnd = {
		x: hinge.x + len * Math.cos(perpAng),
		y: hinge.y + len * Math.sin(perpAng),
	}
	const sweep = ang < 0 || ang > Math.PI ? 0 : 1

	return (
		<g data-wall={JSON.stringify(wall)}>
			<line
				x1={wall.a.x}
				y1={wall.a.y}
				x2={wall.b.x}
				y2={wall.b.y}
				strokeWidth={2}
				className={styles.doorDashed}
			/>
			<path
				d={`M ${tip.x} ${tip.y} A ${len} ${len} 0 0 ${sweep} ${leafEnd.x} ${leafEnd.y}`}
				strokeWidth={1}
				className={styles.doorSwing}
			/>
			<line
				x1={hinge.x}
				y1={hinge.y}
				x2={leafEnd.x}
				y2={leafEnd.y}
				strokeWidth={2}
				className={styles.doorLine}
			/>
			<circle cx={hinge.x} cy={hinge.y} r={2.5} className={styles.doorHinge} />
		</g>
	)
}

export default Canvas
