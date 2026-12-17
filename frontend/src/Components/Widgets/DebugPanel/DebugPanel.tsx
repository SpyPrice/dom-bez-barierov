import { useAuth } from '@/Contexts/AuthContext'
import { useState, type Dispatch, type SetStateAction } from 'react'
import { DEBUG_DEVICES } from '@/Components/Pages/MapEditor/debugDevices'
import styles from './DebugPanel.module.scss'

interface DebugPanelProps {
	setDebugDevices: Dispatch<SetStateAction<Record<string, boolean>>>
	debugDevices: Record<string, boolean>
	onSpawnDebugCluster?: (count: number) => void
	onSpawnDebugDevice?: (key: string, count: number) => void
}

export const DebugPanel = ({
							   setDebugDevices,
							   debugDevices,
						   }: DebugPanelProps) => {
	const [isOpen, setIsOpen] = useState(false)

	const { logout } = useAuth()

	const toggle = (key: string, checked: boolean) => {
		setDebugDevices(prev => ({ ...prev, [key]: checked }))
	}

	return (
		<>
			{isOpen ? (
				<div className={styles.debugPanel}>
					<button onClick={logout}>Выйти из аккаунта</button>

					<div className={styles.devices}>
						<p>Дополнительные устройства</p>
						<div style={{ maxHeight: 320, overflowY: 'auto' }}>
							{Object.entries(DEBUG_DEVICES).map(([key, device]) => (
								<div
									className={styles.device}
									key={key}
									style={{ display: 'flex', alignItems: 'center', gap: 6 }}
								>
									<label htmlFor={`dbg-${key}`} style={{ flex: 1 }}>
										{device.name}
									</label>
									<input
										type='checkbox'
										id={`dbg-${key}`}
										checked={!!debugDevices[key]}
										onChange={e => toggle(key, e.currentTarget.checked)}
									/>
								</div>
							))}
						</div>
					</div>

					<button onClick={() => setIsOpen(false)}>Закрыть панель</button>
				</div>
			) : (
				<div className={styles.debugPanel}>
					<button onClick={() => setIsOpen(true)}>Debug панель</button>
				</div>
			)}
		</>
	)
}

export default DebugPanel
