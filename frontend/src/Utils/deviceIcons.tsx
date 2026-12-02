import type { PlacedDevice } from '@/Types/mapEditorTypes'

// Устройства с состояниями on/off/offline
import SocketOff from '@Assets/Devices/Socket/off.svg?react'
import SocketOffline from '@Assets/Devices/Socket/offline.svg?react'
import SocketOn from '@Assets/Devices/Socket/on.svg?react'

import ConditionerOff from '@Assets/Devices/Conditioner/off.svg?react'
import ConditionerOffline from '@Assets/Devices/Conditioner/offline.svg?react'
import ConditionerOn from '@Assets/Devices/Conditioner/on.svg?react'

import LightOff from '@Assets/Devices/Light/off.svg?react'
import LightOffline from '@Assets/Devices/Light/offline.svg?react'
import LightOn from '@Assets/Devices/Light/on.svg?react'

import LEDStripOff from '@Assets/Devices/LEDStrip/off.svg?react'
import LEDStripOffline from '@Assets/Devices/LEDStrip/offline.svg?react'
import LEDStripOn from '@Assets/Devices/LEDStrip/on.svg?react'

import KettleOff from '@Assets/Devices/Kettle/off.svg?react'
import KettleOffline from '@Assets/Devices/Kettle/offline.svg?react'
import KettleOn from '@Assets/Devices/Kettle/on.svg?react'

import PurifierOff from '@Assets/Devices/Purifier/off.svg?react'
import PurifierOffline from '@Assets/Devices/Purifier/offline.svg?react'
import PurifierOn from '@Assets/Devices/Purifier/on.svg?react'

import VacuumCleanerOff from '@Assets/Devices/VacuumCleaner/off.svg?react'
import VacuumCleanerOffline from '@Assets/Devices/VacuumCleaner/offline.svg?react'
import VacuumCleanerOn from '@Assets/Devices/VacuumCleaner/on.svg?react'

import WallSwitchOff from '@Assets/Devices/WallSwitch/off.svg?react'
import WallSwitchOffline from '@Assets/Devices/WallSwitch/offline.svg?react'
import WallSwitchOn from '@Assets/Devices/WallSwitch/on.svg?react'

// Устройства только с состояниями online/offline
import CameraOffline from '@Assets/Devices/Camera/offline.svg?react'
import CameraOn from '@Assets/Devices/Camera/on.svg?react'

import CurtainDriveOffline from '@Assets/Devices/CurtainDrive/offline.svg?react'
import CurtainDriveOn from '@Assets/Devices/CurtainDrive/on.svg?react'

import DoorLockOffline from '@Assets/Devices/DoorLock/offline.svg?react'
import DoorLockOn from '@Assets/Devices/DoorLock/on.svg?react'

import HumiditySensorOffline from '@Assets/Devices/HumiditySensor/offline.svg?react'
import HumiditySensorOn from '@Assets/Devices/HumiditySensor/on.svg?react'

import LeakSensorOffline from '@Assets/Devices/LeakSensor/offline.svg?react'
import LeakSensorOn from '@Assets/Devices/LeakSensor/on.svg?react'

import MotionSensorOffline from '@Assets/Devices/MotionSensor/offline.svg?react'
import MotionSensorOn from '@Assets/Devices/MotionSensor/on.svg?react'

import OpeningSensorOffline from '@Assets/Devices/OpeningSensor/offline.svg?react'
import OpeningSensorOn from '@Assets/Devices/OpeningSensor/on.svg?react'

import SmartSpeakerOffline from '@Assets/Devices/SmartSpeaker/offline.svg?react'
import SmartSpeakerOn from '@Assets/Devices/SmartSpeaker/on.svg?react'

import SmokeSensorOffline from '@Assets/Devices/SmokeSensor/offline.svg?react'
import SmokeSensorOn from '@Assets/Devices/SmokeSensor/on.svg?react'

import TemperatureSensorOffline from '@Assets/Devices/TemperatureSensor/offline.svg?react'
import TemperatureSensorOn from '@Assets/Devices/TemperatureSensor/on.svg?react'

import ThermostatOffline from '@Assets/Devices/Thermostat/offline.svg?react'
import ThermostatOn from '@Assets/Devices/Thermostat/on.svg?react'

import VideoCallOffline from '@Assets/Devices/VideoCall/offline.svg?react'
import VideoCallOn from '@Assets/Devices/VideoCall/on.svg?react'

// Дефолтная иконка (на случай, если тип неизвестен)
import DefaultOff from '@Assets/Devices/Default/off.svg?react'
import DefaultOffline from '@Assets/Devices/Default/offline.svg?react'
import DefaultOn from '@Assets/Devices/Default/on.svg?react'

const DEVICE_TYPE_MAP: Record<string, string> = {
	// Электрооборудование
	'devices.types.socket': 'Socket',
	'devices.types.switch': 'WallSwitch',
	'devices.types.switch.relay': 'WallSwitch',
	'devices.types.light': 'Light',
	'devices.types.light.strip': 'LEDStrip',

	// Климат
	'devices.types.thermostat': 'Thermostat',
	'devices.types.thermostat.ac': 'Conditioner',
	'devices.types.purifier': 'Purifier',
	'devices.types.humidifier': 'HumiditySensor',

	// Датчики
	'devices.types.sensor.climate': 'TemperatureSensor',
	'devices.types.sensor.motion': 'MotionSensor',
	'devices.types.sensor.open': 'OpeningSensor',
	'devices.types.sensor.water_leak': 'LeakSensor',
	'devices.types.sensor.smoke': 'SmokeSensor',
	'devices.types.sensor.illumination': 'HumiditySensor',
	'devices.types.sensor.humidity': 'HumiditySensor',

	// Камеры и видеосвязь
	'devices.types.camera': 'Camera',
	'devices.types.video_call': 'VideoCall',
	'devices.types.video_intercom': 'VideoCall',

	// Открытие/закрытие
	'devices.types.openable.curtain': 'CurtainDrive',
	'devices.types.openable.door_lock': 'DoorLock',

	// Техника
	'devices.types.cooking.kettle': 'Kettle',
	// Старый/нестандартный вариант типа чайника
	'devices.types.kettle': 'Kettle',
	'devices.types.vacuum_cleaner': 'VacuumCleaner',

	// Прочее
	'devices.types.smart_speaker': 'SmartSpeaker',
}

// Единый словарь всех иконок для быстрого доступа
const ICONS: Record<
	string,
	{ on: React.FC; off?: React.FC; offline: React.FC }
> = {
	Socket: { on: SocketOn, off: SocketOff, offline: SocketOffline },
	WallSwitch: {
		on: WallSwitchOn,
		off: WallSwitchOff,
		offline: WallSwitchOffline,
	},
	Light: { on: LightOn, off: LightOff, offline: LightOffline },
	LEDStrip: {
		on: LEDStripOn,
		off: LEDStripOff,
		offline: LEDStripOffline,
	},
	Conditioner: {
		on: ConditionerOn,
		off: ConditionerOff,
		offline: ConditionerOffline,
	},
	Thermostat: { on: ThermostatOn, offline: ThermostatOffline },
	Purifier: {
		on: PurifierOn,
		off: PurifierOff,
		offline: PurifierOffline,
	},
	HumiditySensor: {
		on: HumiditySensorOn,
		offline: HumiditySensorOffline,
	},
	TemperatureSensor: {
		on: TemperatureSensorOn,
		offline: TemperatureSensorOffline,
	},
	MotionSensor: { on: MotionSensorOn, offline: MotionSensorOffline },
	OpeningSensor: { on: OpeningSensorOn, offline: OpeningSensorOffline },
	SmokeSensor: { on: SmokeSensorOn, offline: SmokeSensorOffline },
	LeakSensor: { on: LeakSensorOn, offline: LeakSensorOffline },
	Camera: { on: CameraOn, offline: CameraOffline },
	VideoCall: { on: VideoCallOn, offline: VideoCallOffline },
	DoorLock: { on: DoorLockOn, offline: DoorLockOffline },
	CurtainDrive: { on: CurtainDriveOn, offline: CurtainDriveOffline },
	Kettle: { on: KettleOn, off: KettleOff, offline: KettleOffline },
	VacuumCleaner: {
		on: VacuumCleanerOn,
		off: VacuumCleanerOff,
		offline: VacuumCleanerOffline,
	},
	SmartSpeaker: { on: SmartSpeakerOn, offline: SmartSpeakerOffline },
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

	if (device.state === 'offline') {
		return icons.offline
	}

	const onOffCap = device.capabilities?.find(
		c => c.type === 'devices.capabilities.on_off',
	)
	if (onOffCap) {
		const isOn = onOffCap.state?.value === true

		return isOn ? icons.on : icons.off || icons.on
	}
	return icons.on
}
