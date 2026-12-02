import type { ApiRoom, Capability, Device } from '@Types/mapEditorTypes'

// 1. ИМЕНА И СТАТУСЫ

/**
 * Возвращает имя устройства
 */
export function getDeviceName(device: Device): string {
	return device.name
}

/**
 * Возвращает красивое человекочитаемое название типа устройства
 */
export function getDeviceTypeLabel(device: Device): string {
	const labels: Record<string, string> = {
		'devices.types.socket': 'Умная розетка',
		'devices.types.light': 'Умная лампа',
		'devices.types.smart_speaker.yandex.station.micro': 'Яндекс Станция Лайт',
	}
	// Если тип неизвестен просто убираем техническую приставку
	return labels[device.type] || device.type.replace('devices.types.', '')
}

/**
 * Находит название комнаты, в которой стоит устройство.
 */
export function getDeviceRoom(device: Device, rooms: ApiRoom[]): string {
	if (!device.room) return 'Без комнаты'
	const room = rooms.find(r => r.id === device.room)
	return room ? room.name : 'Комната не найдена'
}

/**
 * Возвращает общий статус устройства текстом.
 */
export function getDeviceStatus(device: Device): string {
	const isOn = isDeviceOn(device)
	if (isOn === null) {
		return 'Нет данных'
	}
	return isOn ? 'Включено' : 'Выключено'
}

/**
 * Проверяет, включено ли устройство прямо сейчас
 */
export function isDeviceOn(device: Device): boolean | null {
	if (!device.capabilities) return null

	const cap = device.capabilities.find(
		c => c.type === 'devices.capabilities.on_off',
	)
	if (cap?.state?.value !== undefined) {
		return Boolean(cap.state.value)
	}
	return null
}

/**
 * Возвращает копию устройства с новым значением capability.
 * Используется для оптимистичного обновления состояния на карте.
 */
export function setCapabilityValue<T extends Device>(
	device: T,
	capType: string,
	instance: string,
	value: unknown,
): T {
	return {
		...device,
		capabilities: (device.capabilities ?? []).map(cap =>
			cap.type === capType && cap.parameters.instance === instance
				? {
						...cap,
						state: cap.state ? { ...cap.state, value } : { instance, value },
					}
				: cap,
		),
	}
}

// 2. УПРАВЛЕНИЕ

/**
 * Проверяет, можно ли вообще управлять конкретным умением
 */
export function isCapabilityEditable(capability: Capability): boolean {
	return (
		capability.state !== null &&
		capability.state !== undefined &&
		capability.state.value !== undefined
	)
}

/**
 * Возвращает умений, которые можно менять
 */
export function getEditableCapabilities(device: Device): Capability[] {
	if (!device.capabilities) return []
	return device.capabilities.filter(isCapabilityEditable)
}

/**
 * Проверяет, есть ли у устройства хотя бы одна управляемая кнопка
 * Если у устройства нет управляемых функций (как у Алисы)
 */
export function hasControls(device: Device): boolean {
	return getEditableCapabilities(device).length > 0
}

// 3. ЦИФРОВЫЕ ПОКАЗАТЕЛИ

export interface TelemetryItem {
	label: string // Красивое название (Мощность)
	value: string // Значение с единицей (67 Вт)
	updatedAt: string // Время обновления (13:56)
}

/**
 * Собирает все показатели устройства (Ватты, Вольты, Амперы и т.д.) в массив.
 */
export function getDeviceTelemetry(device: Device): TelemetryItem[] {
	return device.properties
		.filter(p => p.state !== null && p.state.value !== undefined)
		.map(p => ({
			label: getPropertyLabel(p.parameters.instance),
			value: `${p.state?.value} ${formatUnit(p.parameters.unit)}`,
			updatedAt: formatTime(p.last_updated),
		}))
}

// 4. ВНУТРЕННИЕ ФУНКЦИИ

/**
 * Внутренняя функция: переводит системные названия свойств в русские
 * PS пока только для розетки но дальше больше
 */
function getPropertyLabel(instance: string): string {
	const labels: Record<string, string> = {
		power: 'Мощность',
		voltage: 'Напряжение',
		amperage: 'Сила тока',
		temperature: 'Температура',
		battery_level: 'Заряд батареи',
		humidity: 'Влажность',
		pressure: 'Давление',
		co2_level: 'Уровень CO₂',
		'pm2.5_density': 'Частицы PM2.5',
		pm10_density: 'Частицы PM10',
		illumination: 'Освещённость',
	}
	return labels[instance] || instance
}

/**
 * Внутренняя функция: переводит системные единицы измерения в красивые символы.
 */
function formatUnit(unit?: string): string {
	if (unit === 'unit.watt') return 'Вт'
	if (unit === 'unit.volt') return 'В'
	if (unit === 'unit.ampere') return 'А'
	if (unit === 'unit.temperature.celsius') return '°C'
	if (unit === 'unit.percent') return '%'
	return unit || ''
}

/**
 * Внутренняя функция: превращает Unix-время в обычные часы и минуты.
 */
function formatTime(timestamp: number): string {
	if (!timestamp) {
		return 'никогда'
	}
	return new Date(timestamp * 1000).toLocaleTimeString('ru-RU', {
		hour: '2-digit',
		minute: '2-digit',
	})
}

/**
 * Возвращает capability по её типу (например, 'devices.capabilities.range')
 */
export function getCapability(
	device: Device,
	type: string,
): Capability | undefined {
	return device.capabilities?.find(c => c.type === type)
}

/**
 * Возвращает человекочитаемое название для инстанса capability (brightness, volume и т.д.)
 */
export function getCapabilityInstanceLabel(instance: string): string {
	const labels: Record<string, string> = {
		// Range
		brightness: 'Яркость',
		volume: 'Громкость',
		temperature: 'Температура',
		humidity: 'Влажность',
		speed: 'Скорость',

		// Mode
		fan_speed: 'Скорость вентилятора',
		swing: 'Положение заслонки',
		thermostat: 'Режим работы',
		noise_canceling: 'Шумоподавление',
		work_speed: 'Скорость уборки',
		tea_mode: 'Режим чая',
		input_source: 'Источник воды',

		// Toggle
		backlight: 'Подсветка',
		pause: 'Пауза',
		keep_warm: 'Подогрев',
		mute: 'Звук',
		controls_locked: 'Блокировка кнопок',
		ionization: 'Ионизация',
		oscillation: 'Вращение',

		amperage: 'Сила тока',
		power: 'Мощность',
		voltage: 'Напряжение',
		battery_level: 'Заряд батареи',
	}
	return labels[instance] || instance
}

// Перевод значений режимов (если API не прислал name)
export function getModeValueLabel(value: string): string {
	const labels: Record<string, string> = {
		auto: 'Авто',
		normal: 'Нормальный',
		min: 'Минимальный',
		max: 'Максимальный',
		quiet: 'Тихий',
		turbo: 'Турбо',

		stationary: 'Неподвижно',
		vertical: 'Вертикально',

		fan_only: 'Вентиляция',
		cool: 'Охлаждение',
		heat: 'Обогрев',
		dry: 'Осушение',

		noise_cancelling_off: 'Выкл',
		noise_cancelling_transparent: 'Прозрачный',
		noise_cancelling_adaptive: 'Адаптивный',
		noise_cancelling_active: 'Активный',

		black_tea: 'Чёрный чай',
		green_tea: 'Зелёный чай',
		flower_tea: 'Цветочный чай',
		herbal_tea: 'Травянной чай',
		oolong_tea: 'Улун',
		puerh_tea: 'Пуэр',
		red_tea: 'Красный чай',
		white_tea: 'Белый чай',
	}
	return labels[value] || value
}
