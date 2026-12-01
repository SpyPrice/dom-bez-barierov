import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { yandexApi } from '@/Api/yandexApi'
import type { DevicesResponse, Device } from '@Types/mapEditorTypes'

export function useSmartDevices(
    debugDevices: Record<string, boolean>,
    DEBUG_DEVICES: Record<string, Device>,
    pollInterval = 3000,
) {
    const [rawApiData, setRawApiData] = useState<DevicesResponse | null>(null)
    const [onlineStates, setOnlineStates] = useState<Record<string, string>>({})

    const updatingDevices = useRef<Set<string>>(new Set())

    const debugDevicesRef = useRef(debugDevices)
    const DEBUG_DEVICESRef = useRef(DEBUG_DEVICES)

    useEffect(() => {
        debugDevicesRef.current = debugDevices
        DEBUG_DEVICESRef.current = DEBUG_DEVICES
    }, [debugDevices, DEBUG_DEVICES])

    const fetchOnlineStates = useCallback(async (deviceIds: string[]) => {
        const statesPromises = deviceIds.map(async id => {
            try {
                const response = await yandexApi.getDeviceById(id)
                const state = response.device?.state || response.state || 'offline'
                return { id, state }
            } catch (e) {
                return { id, state: 'offline' }
            }
        })

        const states = await Promise.all(statesPromises)
        const newStates: Record<string, string> = {}
        states.forEach(s => { newStates[s.id] = s.state })

        setOnlineStates(prev => ({ ...prev, ...newStates }))
    }, [])

    const fetchDevices = useCallback(async () => {
        try {
            const data: any = await yandexApi.userInfo()

            if (debugDevicesRef.current.debugTemp) data.devices.push()

            setRawApiData(data)

            const ids = data.devices.map((d: any) => d.id)
            fetchOnlineStates(ids)
        } catch (error) {
            console.error('Ошибка при получении устройств:', error)
        }
    }, [fetchOnlineStates])

    useEffect(() => {
        fetchDevices()

        const listTimer = setInterval(fetchDevices, pollInterval)
        const stateTimer = setInterval(() => {
            if (rawApiData) {
                const ids = rawApiData.devices.map(d => d.id)
                fetchOnlineStates(ids)
            }
        }, 30000)

        return () => {
            clearInterval(listTimer)
            clearInterval(stateTimer)
        }
    }, [fetchDevices, pollInterval, fetchOnlineStates])

    const apiData = useMemo(() => {
        if (!rawApiData) return null

        const debugIds = Object.keys(DEBUG_DEVICESRef.current)
        const devices = rawApiData.devices
            .filter((d: Device) => !debugIds.some(key => d.id === DEBUG_DEVICESRef.current[key].id))
            .map((d: Device) => ({
                ...d,
                state: onlineStates[d.id] || 'online',
            }))

        for (const key of debugIds) {
            if (debugDevicesRef.current[key]) {
                devices.push({ ...DEBUG_DEVICESRef.current[key], state: 'online' })
            }
        }

        return { ...rawApiData, devices }
    }, [rawApiData, onlineStates])

    const toggleDevice = async (deviceId: string, instance: string, value: any) => {
        updatingDevices.current.add(deviceId)
        try {
            await yandexApi.setCapability(deviceId, 'devices.capabilities.on_off', instance, value)
            setTimeout(() => updatingDevices.current.delete(deviceId), 5000)
        } catch (error) {
            console.error('Не удалось переключить устройство:', error)
            updatingDevices.current.delete(deviceId)
            fetchDevices()
        }
    }

    return { apiData, toggleDevice, updatingDevices }
}