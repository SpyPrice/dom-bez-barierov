import type {
	GraphEdge,
	GraphNode,
	Point,
	Room,
	ViewBox,
	Wall,
} from '@Types/mapEditorTypes'

export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function snapVal(v: number, grid: number) {
	return Math.round(v / grid) * grid
}

export function snapPoint(p: Point, grid: number): Point {
	return { x: snapVal(p.x, grid), y: snapVal(p.y, grid) }
}

export function constrainOrtho(a: Point, b: Point): Point {
	return Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)
		? { x: b.x, y: a.y }
		: { x: a.x, y: b.y }
}

// export function segIntersect(
// 	a: Point,
// 	b: Point,
// 	c: Point,
// 	d: Point,
// ): Point | null {
// 	const d1 = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
// 	const d2 = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)
// 	const d3 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x)
// 	const d4 = (d.x - c.x) * (b.y - c.y) - (d.y - c.y) * (b.x - c.x)
// 	if (
// 		((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
// 		((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
// 	) {
// 		const t = d1 / (d1 - d2)
// 		return { x: c.x + (d.x - c.x) * t, y: c.y + (d.y - c.y) * t }
// 	}
// 	return null
// }

export function segIntersectOrTouch(
	a: Point,
	b: Point,
	c: Point,
	d: Point,
): Point | null {
	const r = { x: b.x - a.x, y: b.y - a.y }
	const s = { x: d.x - c.x, y: d.y - c.y }
	const denom = r.x * s.y - r.y * s.x
	const qp = { x: c.x - a.x, y: c.y - a.y }
	const EPS = 1e-6

	// Параллельные / коллинеарные
	if (Math.abs(denom) < EPS) {
		const cross = qp.x * r.y - qp.y * r.x
		if (Math.abs(cross) > EPS) return null

		// Коллинеарны: проверяем перекрытие вдоль r
		const rr = r.x * r.x + r.y * r.y
		if (rr < EPS) return null // вырожденный AB
		const t0 = (qp.x * r.x + qp.y * r.y) / rr
		const t1 = t0 + (s.x * r.x + s.y * r.y) / rr
		const lo = Math.max(0, Math.min(t0, t1))
		const hi = Math.min(1, Math.max(t0, t1))
		if (hi < lo - EPS) return null
		// Возвращаем начало перекрытия (по нему разрежем)
		const t = lo
		return { x: a.x + r.x * t, y: a.y + r.y * t }
	}

	// Непараллельные
	const t = (qp.x * s.y - qp.y * s.x) / denom
	const u = (qp.x * r.y - qp.y * r.x) / denom
	// Включаем концы (T-стык, касание в вершине)
	if (t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS) {
		return { x: a.x + r.x * t, y: a.y + r.y * t }
	}
	return null
}

export function buildGraph(walls: Wall[]) {
	const nodes: GraphNode[] = []
	const EPS = 1.5
	const nodeAt = (p: Point): GraphNode => {
		for (const n of nodes) if (dist(n, p) < EPS) return n
		const n: GraphNode = { x: p.x, y: p.y, edges: [] }
		nodes.push(n)
		return n
	}
	const edges: GraphEdge[] = []
	for (const w of walls) {
		const a = nodeAt(w.a)
		const b = nodeAt(w.b)
		if (a === b) continue
		const e: GraphEdge = { a, b, wall: w }
		a.edges.push(e)
		b.edges.push(e)
		edges.push(e)
	}
	return { nodes, edges }
}

const otherEnd = (e: GraphEdge, n: GraphNode) => (e.a === n ? e.b : e.a)
const angleTo = (n: Point, m: Point) => Math.atan2(m.y - n.y, m.x - n.x)

export function findFaces(graph: ReturnType<typeof buildGraph>): Point[][] {
	const sorted = new Map<GraphNode, GraphEdge[]>()
	for (const n of graph.nodes) {
		sorted.set(
			n,
			n.edges
				.slice()
				.sort(
					(e1, e2) => angleTo(n, otherEnd(e1, n)) - angleTo(n, otherEnd(e2, n)),
				),
		)
	}
	const visited = new Set<string>()
	const faces: Point[][] = []
	const idx = new Map<GraphNode, number>()
	graph.nodes.forEach((n, i) => idx.set(n, i))

	for (const n of graph.nodes) {
		for (const startEdge of sorted.get(n)!) {
			const k0 = `${idx.get(n)}|${idx.get(otherEnd(startEdge, n))}`
			if (visited.has(k0)) continue
			const face: Point[] = []
			let currNode = n
			let currEdge = startEdge
			let guard = 0
			while (guard++ < 10000) {
				const k = `${idx.get(currNode)}|${idx.get(otherEnd(currEdge, currNode))}`
				if (visited.has(k)) break
				visited.add(k)
				face.push({ x: currNode.x, y: currNode.y })
				const nextNode = otherEnd(currEdge, currNode)
				const neigh = sorted.get(nextNode)!
				const inIdx = neigh.indexOf(currEdge)
				const nextEdge = neigh[(inIdx - 1 + neigh.length) % neigh.length]
				currNode = nextNode
				currEdge = nextEdge
				if (currNode === n && currEdge === startEdge) break
			}
			if (face.length >= 3) faces.push(face)
		}
	}
	return faces
}

export function polygonArea(pts: Point[]): number {
	let s = 0
	for (let i = 0; i < pts.length; i++) {
		const a = pts[i]
		const b = pts[(i + 1) % pts.length]
		s += a.x * b.y - b.x * a.y
	}
	return s / 2
}

export function centroid(pts: Point[]): Point {
	const a = polygonArea(pts)
	let cx = 0
	let cy = 0
	for (let i = 0; i < pts.length; i++) {
		const p = pts[i]
		const q = pts[(i + 1) % pts.length]
		const f = p.x * q.y - q.x * p.y
		cx += (p.x + q.x) * f
		cy += (p.y + q.y) * f
	}
	return { x: cx / (6 * a), y: cy / (6 * a) }
}

export const faceKey = (pts: Point[]) =>
	pts
		.map(p => `${Math.round(p.x)},${Math.round(p.y)}`)
		.sort()
		.join('|')

export function rebuildRooms(walls: Wall[], prevRooms: Room[]): Room[] {
	const graph = buildGraph(walls)
	const faces = findFaces(graph)

	// 1. Собираем все новые полигоны
	const newRooms: Room[] = []
	for (const f of faces) {
		const area = polygonArea(f)
		if (area > 1) {
			newRooms.push({
				key: faceKey(f),
				polygon: f,
				area,
				name: null, // По умолчанию имя пустое
				nameOffset: { x: 0, y: 0 },
			})
		}
	}

	// Массив для отслеживания, какие новые комнаты уже получили имя
	const claimed = new Set<string>()

	// 2. Для каждой старой комнаты ищем новую, которая заняла её место
	for (const prev of prevRooms) {
		if (!prev.name) continue // Если у старой не было имени, нечего переносить

		let bestMatch: Room | undefined = undefined
		let bestScore = 0

		for (const next of newRooms) {
			if (claimed.has(next.key)) continue // Эта комната уже занята другой старой

			// Считаем, насколько сильно они пересекаются
			let overlapScore = 0

			// Если центроид новой комнаты лежит внутри старой — это отличный матч
			const nextCentroid = centroid(next.polygon)
			if (pointInPolygon(nextCentroid, prev.polygon)) {
				overlapScore += 10 // Даем большой бонус
			}

			// Если старый центроид лежит внутри новой — тоже хорошо
			const prevCentroid = centroid(prev.polygon)
			if (pointInPolygon(prevCentroid, next.polygon)) {
				overlapScore += 10
			}

			// Добавляем бонус за схожесть площади (отношение меньшей к большей)
			const minArea = Math.min(prev.area, next.area)
			const maxArea = Math.max(prev.area, next.area)
			if (maxArea > 0) {
				overlapScore += (minArea / maxArea) * 5
			}

			// Дополнительный бонус за близость центроидов
			const distBetween = dist(prevCentroid, nextCentroid)
			const maxDim = Math.sqrt(maxArea) // Примерный размер комнаты
			if (distBetween < maxDim) {
				overlapScore += (1 - distBetween / maxDim) * 5
			}

			// Если счет выше предыдущего лучшего — запоминаем
			if (overlapScore > bestScore) {
				bestScore = overlapScore
				bestMatch = next
			}
		}

		// Если нашли достойного наследника (порог 5, чтобы отсечь случайные совпадения)
		if (bestMatch && bestScore > 5) {
			bestMatch.name = prev.name
			bestMatch.nameOffset = prev.nameOffset ?? { x: 0, y: 0 }
			claimed.add(bestMatch.key) // Помечаем, что имя этой комнаты занято
		}
	}

	return newRooms
}

export function addWallToState(
	walls: Wall[],
	a: Point,
	b: Point,
	type: 'wall' | 'door',
): Wall[] {
	if (dist(a, b) < 2) return walls

	const cuts: { point: Point; wall: Wall }[] = []
	for (const w of walls) {
		const x = segIntersectOrTouch(a, b, w.a, w.b)
		if (x) cuts.push({ point: x, wall: w })
	}

	let next = walls.slice()

	for (const c of cuts) {
		const w = c.wall
		const p = c.point
		const i = next.findIndex(x => x === w)
		if (i < 0) continue
		if (dist(w.a, p) < 1 || dist(w.b, p) < 1) continue
		next.splice(
			i,
			1,
			{ a: { ...w.a }, b: { x: p.x, y: p.y }, type: w.type },
			{ a: { x: p.x, y: p.y }, b: { ...w.b }, type: w.type },
		)
	}

	const points = [a, ...cuts.map(c => c.point), b]
	points.sort((p, q) => dist(a, p) - dist(a, q))
	for (let i = 0; i < points.length - 1; i++) {
		const p = points[i]
		const q = points[i + 1]
		if (dist(p, q) > 0.5) {
			next.push({ a: { ...p }, b: { ...q }, type })
		}
	}
	return next
}

export function pointInPolygon(p: Point, poly: Point[]): boolean {
	let inside = false
	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		const xi = poly[i].x,
			yi = poly[i].y
		const xj = poly[j].x,
			yj = poly[j].y
		const intersect =
			yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi
		if (intersect) inside = !inside
	}
	return inside
}

export function clampPointToPolygon(p: Point, poly: Point[]): Point {
	if (pointInPolygon(p, poly)) return p

	// ближайшая точка на рёбрах
	let best: Point = poly[0]
	let bestD = Infinity
	for (let i = 0; i < poly.length; i++) {
		const a = poly[i]
		const b = poly[(i + 1) % poly.length]
		const q = closestPointOnSegment(p, a, b)
		const d = dist(p, q)
		if (d < bestD) {
			bestD = d
			best = q
		}
	}

	const c = centroid(poly)
	const dx = c.x - best.x
	const dy = c.y - best.y
	const len = Math.hypot(dx, dy) || 1
	const inset = 2
	return { x: best.x + (dx / len) * inset, y: best.y + (dy / len) * inset }
}

function closestPointOnSegment(p: Point, a: Point, b: Point): Point {
	const abx = b.x - a.x
	const aby = b.y - a.y
	const apx = p.x - a.x
	const apy = p.y - a.y
	const ab2 = abx * abx + aby * aby
	if (ab2 === 0) return { ...a }
	let t = (apx * abx + apy * aby) / ab2
	t = Math.max(0, Math.min(1, t))
	return { x: a.x + abx * t, y: a.y + aby * t }
}

export function clampView(
	v: ViewBox,
	b?: { minX: number; maxX: number; minY: number; maxY: number },
): ViewBox {
	if (!b) return v
	const bWidth = b.maxX - b.minX
	const bHeight = b.maxY - b.minY

	// Не даем зуму быть больше границ
	const w = Math.min(v.w, bWidth * 1.5) // 1.5 - запас, чтобы можно было видеть края
	const h = Math.min(v.h, bHeight * 1.5)

	// Не даем уехать за границы
	let x = Math.max(
		b.minX - (w - bWidth) / 2,
		Math.min(v.x, b.maxX - w + (w - bWidth) / 2),
	)
	let y = Math.max(
		b.minY - (h - bHeight) / 2,
		Math.min(v.y, b.maxY - h + (h - bHeight) / 2),
	)

	// Если зум меньше границ, центрируем
	if (w >= bWidth) x = b.minX + bWidth / 2 - w / 2
	if (h >= bHeight) y = b.minY + bHeight / 2 - h / 2

	return { x, y, w, h }
}
