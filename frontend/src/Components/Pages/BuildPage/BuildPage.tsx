import RedoIcon from '@/Assets/Redo.svg?react'
import SizeIcon from '@/Assets/Size.svg?react'
import UndoIcon from '@/Assets/Undo.svg?react'
import ZoomMinusIcon from '@/Assets/ZoomMinus.svg?react'
import ZoomPlusIcon from '@/Assets/ZoomPlus.svg?react'
import Canvas from '@/Components/Widgets/Canvas'
import { useHistory } from '@/Hooks/useHistory'
import { useLocalStorage } from '@/Hooks/useLocalStorage'
import type { Point, Room, Tool, ViewBox, Wall } from '@/Types/mapEditorTypes'
import { addWallToState, rebuildRooms } from '@/Utils/geometry'
import { formatArea, MAP_SIZE } from '@/Utils/units'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import styles from './BuildPage.module.scss'

export const BuildPage = () => {
	const location = useLocation()
	const { walls, commit, undo, redo } = useHistory([])
	const [rooms, setRooms] = useLocalStorage<Room[]>('rooms', [])
	const [tool, setTool] = useState<Tool>('wall')
	const [view, setView] = useState<ViewBox>({
		x: 750,
		y: 750,
		w: 500,
		h: 200,
	})
	const [promptRoomKey, setPromptRoomKey] = useState<string | null>(null)

	const prevRoomsRef = useRef<Room[]>(rooms)

	const mapRef = useRef<HTMLDivElement>(null)

	const navigator = useNavigate()

	useEffect(() => {
		resetView()
	}, [])

	useEffect(() => {
		const next = rebuildRooms(walls, prevRoomsRef.current)

		const same =
			next.length === prevRoomsRef.current.length &&
			next.every((r, i) => {
				const p = prevRoomsRef.current[i]
				return (
					p &&
					r.key === p.key &&
					r.name === p.name &&
					r.nameOffset?.x === p.nameOffset?.x &&
					r.nameOffset?.y === p.nameOffset?.y
				)
			})
		if (same) return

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

	const handleDeleteWall = useCallback(
		(w: Wall) => {
			commit(walls.filter(x => x !== w))
		},
		[walls, commit],
	)

	const handleRenameRoom = useCallback((key: string, name: string) => {
		setRooms(prev => {
			const next = prev.map(r => (r.key === key ? { ...r, name } : r))
			prevRoomsRef.current = next
			return next
		})
	}, [])

	const handleMoveRoomName = useCallback((key: string, offset: Point) => {
		setRooms(prev => {
			const next = prev.map(r =>
				r.key === key ? { ...r, nameOffset: offset } : r,
			)
			prevRoomsRef.current = next
			return next
		})
	}, [])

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
					<div className={styles.historyControls}>
						<button>
							<UndoIcon onClick={handleUndo} />
						</button>
						<button>
							<RedoIcon onClick={handleRedo} />
						</button>
					</div>
					<div className={styles.sizeHint}>
						<SizeIcon />
						20 см
					</div>

					<Canvas
						className={styles.canvas}
						editMode='build'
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
						onMoveRoomName={handleMoveRoomName}
					/>
				</div>
				<div className={styles.panel}>
					<div className={styles.controls}>
						<div className={styles.tools}>
							<button
								className={tool == 'wall' ? styles.active : ''}
								onClick={() => setTool('wall')}
							>
								Стена
							</button>
							<button
								className={tool == 'eraser' ? styles.active : ''}
								onClick={() => setTool('eraser')}
							>
								Ластик
							</button>
						</div>
						<button onClick={handleClear}>Стереть всё</button>
						<button onClick={resetView}>Вписать карту в экран</button>
					</div>
					<div className={styles.rooms}>
						{rooms.map(room => (
							<div key={room.key} className={styles.row}>
								<input
									value={room.name ?? ''}
									placeholder='Без названия'
									onChange={e => handleRenameRoom(room.key, e.target.value)}
									className={styles.input}
								/>
								<span className={styles.area}>{formatArea(room.area)}</span>
							</div>
						))}
					</div>
					<button
						className={styles.endButton}
						onClick={() => navigator('/')}
						disabled={rooms.length == 0}
					>
						Завершить редактирование
					</button>
				</div>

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

export default BuildPage
