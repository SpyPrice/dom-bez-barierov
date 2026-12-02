export type EditorMode = 'build' | 'furnish' | 'view'

export interface CanvasProps {
	editMode: EditorMode
	walls: Wall[]
	rooms: Room[]
	tool: Tool
	gridSize: number
	thickness: number
	view: ViewBox
	setView: (v: ViewBox) => void
	onAddWall: (a: Point, b: Point, type: 'wall' | 'door') => void
	onDeleteWall: (w: Wall) => void
	onRenameRoom: (key: string, name: string) => void
	onStartRename: (key: string) => void
	promptRoomKey: string | null
	onPromptDone: () => void
	onZoom: (factor: number) => void
	devices: PlacedDevice[]
	onDeviceMove: (id: string, pos: Point) => void
	onMoveRoomName: (key: string, offset: Point) => void
	onDeviceClick: (
		device: PlacedDevice,
		screenX: number,
		screenY: number,
	) => void
}

export interface Point {
	x: number
	y: number
}

export type WallType = 'wall' | 'door'

export interface Wall {
	a: Point
	b: Point
	type: WallType
}

export interface Room {
	key: string
	polygon: Point[]
	area: number
	name: string | null
	nameOffset?: Point
}

export type Tool = 'wall' | 'door' | 'eraser'

export interface ViewBox {
	x: number
	y: number
	w: number
	h: number
}

export interface GraphNode extends Point {
	edges: GraphEdge[]
}

export interface GraphEdge {
	a: GraphNode
	b: GraphNode
	wall: Wall
}

// ... существующие типы (Point, Wall, Tool, ViewBox, Room)

export interface PlacedDevice extends Device {
	position: Point
}

export interface PlacedFurniture {
	id: string
	type: string
	position: Point
	// width: number
	// height: number
	// rotation: number
}

// ---- ТИПЫ ИЗ API ----
export interface DevicesResponse {
	status: string
	request_id: string
	devices: Device[]
	rooms: ApiRoom[]
	households: Household[]
}

export interface Device {
	id: string
	name: string
	aliases: string[]
	type: string
	external_id: string
	skill_id: string
	household_id: string
	room: string | null
	state?: 'online' | 'offline' | String
	groups: string[]
	capabilities: Capability[]
	properties: Property[]
	device_info?: {
		manufacturer?: string
		model?: string
	}
}

export interface Capability {
	type: string
	retrievable: boolean
	reportable: boolean
	parameters: {
		instance: string
		range?: { min: number; max: number; precision: number }
		modes?: { value: string; name: string }[]
		[key: string]: any
	}
	state: {
		instance: string
		value: any
	} | null
}

export interface Property {
	type: string
	reportable: boolean
	retrievable: boolean
	parameters: {
		instance: string
		unit?: string
		range?: any
		events?: any
	}
	state: {
		instance: string
		value: any
	} | null
	last_updated: number
}

export interface ApiRoom {
	id: string
	name: string
	aliases: string[] | null
	household_id: string
	devices: string[]
}

export interface Household {
	id: string
	name: string
	aliases: string[]
	type: string
}
