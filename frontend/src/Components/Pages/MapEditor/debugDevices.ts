import type { Device, Capability, Property } from '@/Types/mapEditorTypes'

const ts = () => Math.floor(Date.now() / 1000)

const onOff = (value = true): Capability => ({
	type: 'devices.capabilities.on_off',
	retrievable: true,
	reportable: true,
	parameters: { instance: 'on' },
	state: { instance: 'on', value },
})

const rangeCap = (
	instance: string,
	value: number,
	unit: string,
	min: number,
	max: number,
	precision = 1,
): Capability => ({
	type: 'devices.capabilities.range',
	retrievable: true,
	reportable: true,
	parameters: { instance, unit, range: { min, max, precision } },
	state: { instance, value },
})

const modeCap = (
	instance: string,
	value: string,
	modes: Array<{ value: string; name: string }>,
): Capability => ({
	type: 'devices.capabilities.mode',
	retrievable: true,
	reportable: true,
	parameters: { instance, modes },
	state: { instance, value },
})

const floatProp = (instance: string, value: number, unit: string): Property => ({
	type: 'devices.properties.float',
	retrievable: true,
	reportable: true,
	parameters: { instance, unit },
	state: { instance, value },
	last_updated: ts(),
})

const eventProp = (
	instance: string,
	value: string,
	events: Array<{ value: string; name: string }>,
): Property => ({
	type: 'devices.properties.event',
	retrievable: true,
	reportable: true,
	parameters: { instance, events },
	state: { instance, value },
	last_updated: ts(),
})

const baseDevice = (
	id: string,
	name: string,
	type: string,
	capabilities: Capability[] = [],
	properties: Property[] = [],
): Device => ({
	id,
	name,
	type,
	aliases: [],
	external_id: id,
	skill_id: 'debug',
	household_id: 'debug',
	room: null,
	state: 'online',
	groups: [],
	capabilities,
	properties,
	device_info: { manufacturer: 'Debug', model: 'debug' },
})

export const debugTemp = baseDevice(
	'debug-temp',
	'Датчик температуры',
	'devices.types.sensor.climate',
	[],
	[
		floatProp('temperature', 25, 'unit.temperature.celsius'),
		floatProp('humidity', 21, 'unit.percent'),
	],
)

export const debugSocket = baseDevice(
	'debug-socket', 'Розетка', 'devices.types.socket', [onOff(true)],
)

export const debugSwitch = baseDevice(
	'debug-switch', 'Выключатель', 'devices.types.switch', [onOff(true)],
)

export const debugLight = baseDevice(
	'debug-light', 'Лампочка', 'devices.types.light',
	[onOff(true), rangeCap('brightness', 70, 'unit.percent', 1, 100)],
)

export const debugLEDStrip = baseDevice(
	'debug-ledstrip', 'Светодиодная лента', 'devices.types.light.strip',
	[onOff(true), rangeCap('brightness', 50, 'unit.percent', 1, 100)],
)

export const debugThermostat = baseDevice(
	'debug-thermostat', 'Термостат', 'devices.types.thermostat',
	[onOff(true), rangeCap('temperature', 22, 'unit.temperature.celsius', 5, 35)],
)

export const debugConditioner = baseDevice(
	'debug-conditioner', 'Кондиционер', 'devices.types.thermostat.ac',
	[
		onOff(true),
		rangeCap('temperature', 23, 'unit.temperature.celsius', 16, 30),
		modeCap('fan_speed', 'auto', [
			{ value: 'auto', name: 'Авто' },
			{ value: 'low', name: 'Низкая' },
			{ value: 'high', name: 'Высокая' },
		]),
	],
)

export const debugPurifier = baseDevice(
	'debug-purifier', 'Очиститель воздуха', 'devices.types.purifier',
	[
		onOff(true),
		modeCap('fan_speed', 'auto', [
			{ value: 'auto', name: 'Авто' },
			{ value: 'low', name: 'Низкая' },
			{ value: 'high', name: 'Высокая' },
		]),
	],
)

export const debugHumiditySensor = baseDevice(
	'debug-humidity', 'Датчик влажности', 'devices.types.sensor.humidity',
	[], [floatProp('humidity', 45, 'unit.percent')],
)

export const debugMotionSensor = baseDevice(
	'debug-motion', 'Датчик движения', 'devices.types.sensor.motion',
	[],
	[eventProp('motion', 'not_detected', [
		{ value: 'detected', name: 'Обнаружено' },
		{ value: 'not_detected', name: 'Не обнаружено' },
	])],
)

export const debugOpeningSensor = baseDevice(
	'debug-open', 'Датчик открытия', 'devices.types.sensor.open',
	[],
	[eventProp('open', 'closed', [
		{ value: 'opened', name: 'Открыто' },
		{ value: 'closed', name: 'Закрыто' },
	])],
)

export const debugSmokeSensor = baseDevice(
	'debug-smoke', 'Датчик дыма', 'devices.types.sensor.smoke',
	[],
	[eventProp('smoke', 'normal', [
		{ value: 'detected', name: 'Обнаружен' },
		{ value: 'normal', name: 'Норма' },
	])],
)

export const debugLeakSensor = baseDevice(
	'debug-leak', 'Датчик протечки', 'devices.types.sensor.water_leak',
	[],
	[eventProp('water_leak', 'dry', [
		{ value: 'leak', name: 'Протечка' },
		{ value: 'dry', name: 'Сухо' },
	])],
)

export const debugCamera = baseDevice(
	'debug-camera', 'Камера', 'devices.types.camera',
)

export const debugVideoCall = baseDevice(
	'debug-videocall', 'Видеодомофон', 'devices.types.video_call',
)

export const debugDoorLock = baseDevice(
	'debug-doorlock', 'Умный замок', 'devices.types.openable.door_lock',
	[onOff(true)],
)

export const debugCurtainDrive = baseDevice(
	'debug-curtain', 'Карниз', 'devices.types.openable.curtain',
	[onOff(true), rangeCap('open_percent', 50, 'unit.percent', 0, 100)],
)

export const debugKettle = baseDevice(
	'debug-kettle', 'Чайник', 'devices.types.cooking.kettle',
	[onOff(false), rangeCap('temperature', 80, 'unit.temperature.celsius', 30, 100)],
)

export const debugVacuumCleaner = baseDevice(
	'debug-vacuum', 'Робот-пылесос', 'devices.types.vacuum_cleaner',
	[
		onOff(false),
		modeCap('cleanup_mode', 'auto', [
			{ value: 'auto', name: 'Авто' },
			{ value: 'turbo', name: 'Турбо' },
		]),
	],
)

export const debugSmartSpeaker = baseDevice(
	'debug-speaker', 'Умная колонка', 'devices.types.smart_speaker',
	[onOff(true), rangeCap('volume', 30, 'unit.percent', 0, 100)],
)

export const DEBUG_DEVICES: Record<string, Device> = {
	debugTemp,
	debugSocket,
	debugSwitch,
	debugLight,
	debugLEDStrip,
	debugThermostat,
	debugConditioner,
	debugPurifier,
	debugHumiditySensor,
	debugMotionSensor,
	debugOpeningSensor,
	debugSmokeSensor,
	debugLeakSensor,
	debugCamera,
	debugVideoCall,
	debugDoorLock,
	debugCurtainDrive,
	debugKettle,
	debugVacuumCleaner,
	debugSmartSpeaker,
}
