import { yandexApi } from '@/Api/yandexApi'
import type { Device, DevicesResponse } from '@Types/mapEditorTypes'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** Как часто опрашивать /user/info (список всех устройств) */
export const INFO_POLL_INTERVAL = 3000
/** Как часто опрашивать каждое устройство (/devices/:id) */
export const DEVICES_POLL_INTERVAL = 60000

const EMPTY_DEBUG_DEVICES: Record<string, boolean> = {}
const EMPTY_DEVICES: Record<string, Device> = {}

/**
 * Загружает список умных устройств и их состояние.
 *
 * /user/info опрашивается каждые 3 секунды (INFO_POLL_INTERVAL),
 * а запросы по каждому устройству — каждые 60 секунд (DEVICES_POLL_INTERVAL).
 */
export function useSmartDevices(
	debugDevices: Record<string, boolean> = EMPTY_DEBUG_DEVICES,
	DEBUG_DEVICES: Record<string, Device> = EMPTY_DEVICES,
	infoInterval = INFO_POLL_INTERVAL,
	devicesInterval = DEVICES_POLL_INTERVAL,
) {
	const [rawApiData, setRawApiData] = useState<DevicesResponse | null>(null)
	const [onlineStates, setOnlineStates] = useState<Record<string, string>>({})

	const updatingDevices = useRef<Set<string>>(new Set())
	const rawApiDataRef = useRef<DevicesResponse | null>(null)

	const mountedRef = useRef(true)
	const infoRequestInFlight = useRef(false)
	const statesRequestInFlight = useRef(false)

	useEffect(() => {
		mountedRef.current = true
		return () => {
			mountedRef.current = false
		}
	}, [])

	/** Все устройства: /api/v1.0/user/info */
	const fetchDevices = useCallback(async () => {
		if (infoRequestInFlight.current) return

		infoRequestInFlight.current = true
		try {
			// axios-интерсептор возвращает уже готовые данные ответа
			const data = (await yandexApi.userInfo()) as unknown as DevicesResponse
			if (!mountedRef.current) return

			// ВАЖНО: обновляем ref, иначе таймер состояний не увидит список
			rawApiDataRef.current = data
			setRawApiData(data)
		} catch (error) {
			console.error('Ошибка при получении устройств:', error)
		} finally {
			infoRequestInFlight.current = false
		}
	}, [])

	/** Состояние каждого устройства: /api/v1.0/devices/:id */
	const fetchOnlineStates = useCallback(async (deviceIds: string[]) => {
		if (!deviceIds.length || statesRequestInFlight.current) return

		statesRequestInFlight.current = true
		try {
			const states = await Promise.all(
				deviceIds.map(async id => {
					try {
						const response = await yandexApi.getDeviceById(id)
						const state: string =
							response?.device?.state ?? response?.state ?? 'offline'
						return { id, state }
					} catch {
						return { id, state: 'offline' }
					}
				}),
			)

			if (!mountedRef.current) return

			setOnlineStates(prev => {
				let hasChanges = false
				const newStates = { ...prev }

				for (const { id, state } of states) {
					if (prev[id] !== state) {
						hasChanges = true
						newStates[id] = state
					}
				}

				return hasChanges ? newStates : prev
			})
		} finally {
			statesRequestInFlight.current = false
		}
	}, [])

	const getDeviceIds = useCallback(
		() => rawApiDataRef.current?.devices?.map(d => d.id) ?? [],
		[],
	)

	useEffect(() => {
		const loadInitial = async () => {
			await fetchDevices()
			await fetchOnlineStates(getDeviceIds())
		}
		void loadInitial()

		// Список устройств — каждые 3 секунды
		const infoTimer = setInterval(() => {
			void fetchDevices()
		}, infoInterval)

		// Состояние всех устройств — каждые 60 секунд
		const devicesTimer = setInterval(() => {
			void fetchOnlineStates(getDeviceIds())
		}, devicesInterval)

		return () => {
			clearInterval(infoTimer)
			clearInterval(devicesTimer)
		}
	}, [
		fetchDevices,
		fetchOnlineStates,
		getDeviceIds,
		infoInterval,
		devicesInterval,
	])

	const apiData = useMemo(() => {
		if (!rawApiData?.devices) return null

		const debugIds = Object.keys(DEBUG_DEVICES)
		const devices = rawApiData.devices
			.filter(d => !debugIds.some(key => d.id === DEBUG_DEVICES[key].id))
			.map(d => ({
				...d,
				// Состояние из /user/info (обновляется каждые 3 с),
				// иначе — из /devices/:id, иначе считаем устройство в сети
				state: d.state || onlineStates[d.id] || 'online',
			}))

		for (const key of debugIds) {
			if (debugDevices[key]) {
				devices.push({ ...DEBUG_DEVICES[key], state: 'online' })
			}
		}

		return { ...rawApiData, devices }
	}, [rawApiData, onlineStates, debugDevices, DEBUG_DEVICES])

	const toggleDevice = async (
		deviceId: string,
		instance: string,
		value: unknown,
	) => {
		updatingDevices.current.add(deviceId)
		try {
			await yandexApi.setCapability(
				deviceId,
				'devices.capabilities.on_off',
				instance,
				value,
			)
			setTimeout(() => updatingDevices.current.delete(deviceId), 5000)
		} catch (error) {
			console.error('Не удалось переключить устройство:', error)
			updatingDevices.current.delete(deviceId)
			fetchDevices()
		}
	}

	return { apiData, toggleDevice, updatingDevices }
}
