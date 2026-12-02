import type { PlacedDevice } from '@/Types/mapEditorTypes'
import { isDeviceOn } from './deviceHelpers'

// Импортируем иконки (замени пути на свои реальные, если папки называются иначе)
// Устройства с on/off/offline
import SocketOff from '@Assets/Devices/Socket/off.svg?react'
import SocketOffline from '@Assets/Devices/Socket/offline.svg?react'
import SocketOn from '@Assets/Devices/Socket/on.svg?react'

import ConditionerOff from '@Assets/Devices/Conditioner/off.svg?react'
import ConditionerOffline from '@Assets/Devices/Conditioner/offline.svg?react'
import ConditionerOn from '@Assets/Devices/Conditioner/on.svg?react'

import LightOff from '@Assets/Devices/Light/off.svg?react'
import LightOffline from '@Assets/Devices/Light/offline.svg?react'
import LightOn from '@Assets/Devices/Light/on.svg?react'

import VacuumCleanerOff from '@Assets/Devices/VacuumCleaner/off.svg?react'
import VacuumCleanerOffline from '@Assets/Devices/VacuumCleaner/offline.svg?react'
import VacuumCleanerOn from '@Assets/Devices/VacuumCleaner/on.svg?react'

// Устройства только с online/offline (on = online)
import MotionSensorOffline from '@Assets/Devices/MotionSensor/offline.svg?react'
import MotionSensorOn from '@Assets/Devices/MotionSensor/on.svg?react'

import TemperatureSensorOffline from '@Assets/Devices/TemperatureSensor/offline.svg?react'
import TemperatureSensorOn from '@Assets/Devices/TemperatureSensor/on.svg?react'

import SmokeSensorOffline from '@Assets/Devices/SmokeSensor/offline.svg?react'
import SmokeSensorOn from '@Assets/Devices/SmokeSensor/on.svg?react'

import OpenSensorOffline from '@Assets/Devices/OpeningSensor/offline.svg?react'
import OpenSensorOn from '@Assets/Devices/OpeningSensor/on.svg?react'

import IlluminationSensorOffline from '@Assets/Devices/HumiditySensor/offline.svg?react'
import IlluminationSensorOn from '@Assets/Devices/HumiditySensor/on.svg?react'

import LeakSensorOffline from '@Assets/Devices/LeakSensor/offline.svg?react'
import LeakSensorOn from '@Assets/Devices/LeakSensor/on.svg?react'

import SmartSpeakerOffline from '@Assets/Devices/SmartSpeaker/offline.svg?react'
import SmartSpeakerOn from '@Assets/Devices/SmartSpeaker/on.svg?react'

// Дефолтная иконка (на случай, если тип неизвестен)
import DefaultOff from '@Assets/Devices/default/off.svg?react'
import DefaultOffline from '@Assets/Devices/default/offline.svg?react'
import DefaultOn from '@Assets/Devices/default/on.svg?react'

// Карта соответствия типов Яндекс.Устройств и папок с иконками
const DEVICE_TYPE_MAP: Record<string, string> = {
	'devices.types.socket': 'Socket',
	'devices.types.light': 'Light',
	'devices.types.light.strip': 'LEDStrip',
	'devices.types.thermostat.ac': 'Conditioner',
	'devices.types.sensor.climate': 'TemperatureSensor',
	'devices.types.sensor.motion': 'MotionSensor',
	'devices.types.sensor.open': 'OpeningSensor',
	'devices.types.sensor.water_leak': 'LeakSensor',
	'devices.types.sensor.smoke': 'SmokeSensor',
	'devices.types.sensor.illumination': 'HumiditySensor',
	'devices.types.camera': 'Camera',
	'devices.types.openable.door_lock': 'DoorLock',
	'devices.types.smart_speaker': 'SmartSpeaker',
	'devices.types.vacuum_cleaner': 'VacuumCleaner',
	'devices.types.purifier': 'Purifier',
	'devices.types.openable.curtain': 'CurtainDrive',
	'devices.types.thermostat': 'Thermostat',
	'devices.types.switch': 'WallSwitch',
	'devices.types.kettle': 'Default',
}

// Сенсоры, которые не имеют выключателя (только online/offline)
const SENSOR_TYPES = [
	'devices.types.sensor.climate',
	'devices.types.sensor.motion',
	'devices.types.sensor.open',
	'devices.types.sensor.water_leak',
	'devices.types.sensor.smoke',
	'devices.types.sensor.illumination',
	'devices.types.camera',
	'devices.types.openable.door_lock',
	'devices.types.smart_speaker',
]

// Единый словарь всех иконок для быстрого доступа
const ICONS: Record<
	string,
	{ on: React.FC; off?: React.FC; offline: React.FC }
> = {
	Socket: { on: SocketOn, off: SocketOff, offline: SocketOffline },
	Conditioner: {
		on: ConditionerOn,
		off: ConditionerOff,
		offline: ConditionerOffline,
	},
	TemperatureSensor: {
		on: TemperatureSensorOn,
		offline: TemperatureSensorOffline,
	},
	MotionSensor: { on: MotionSensorOn, offline: MotionSensorOffline },
	Light: { on: LightOn, off: LightOff, offline: LightOffline },
	SmokeSensor: { on: SmokeSensorOn, offline: SmokeSensorOffline },
	OpeningSensor: { on: OpenSensorOn, offline: OpenSensorOffline },
	IlluminationSensor: {
		on: IlluminationSensorOn,
		offline: IlluminationSensorOffline,
	},
	LeakSensor: { on: LeakSensorOn, offline: LeakSensorOffline },
	SmartSpeaker: { on: SmartSpeakerOn, offline: SmartSpeakerOffline },
	VacuumCleaner: {
		on: VacuumCleanerOn,
		off: VacuumCleanerOff,
		offline: VacuumCleanerOffline,
	},
	Default: { on: DefaultOn, off: DefaultOff, offline: DefaultOffline },
}

function getDeviceFolder(type: string): string {
	if (DEVICE_TYPE_MAP[type]) return DEVICE_TYPE_MAP[type]

	const keys = Object.keys(DEVICE_TYPE_MAP).sort((a, b) => b.length - a.length)
	for (const key of keys) {
		if (type.startsWith(key)) {
			return DEVICE_TYPE_MAP[key]
		}
	}

	return 'Default'
}

export function getDeviceIcon(device: PlacedDevice): React.FunctionComponent<
	React.SVGProps<SVGSVGElement> & {
		title?: string
		titleId?: string
		desc?: string
		descId?: string
	}
> {
	const folder = getDeviceFolder(device.type)
	const icons = ICONS[folder] || ICONS.Default

	// Проверяем, есть ли устройство в сети (по логике isDeviceOn)
	const isOn = isDeviceOn(device)

	// Если null -> значит нет данных или это датчик
	if (isOn === null) {
		const isSensor = SENSOR_TYPES.some(sensorType =>
			device.type.startsWith(sensorType),
		)

		if (isSensor) {
			return icons.on
		}
		return icons.offline
	}

	// 3. Для остальных (розетки, лампы, чайники):
	return isOn ? icons.on : icons.off || icons.offline
}
