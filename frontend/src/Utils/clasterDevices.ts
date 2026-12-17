import type { PlacedDevice, Point } from '@Types/mapEditorTypes'

/**
 * Настройки кластеризации устройств.
 * Менять здесь: порог объединения, минимальный размер, размер круга
 */
export interface ClusterConfig {
    /** Порог объединения в экранных пикселях */
    radiusPx: number
    /** Минимум устройств, чтобы объединять */
    minSize: number
    /** Радиус круга на экране (в px) */
    screenRadiusPx: (count: number) => number
    /** Кто «всплывает» сверху (иконка + центр круга) */
    pickRepresentative: (members: PlacedDevice[]) => PlacedDevice
}

export const CLUSTER_CONFIG: ClusterConfig = {
    radiusPx: 32,
    minSize: 3,
    screenRadiusPx: count => 18 + Math.sqrt(count) * 2,
    pickRepresentative: members =>
        members.find(m => m.state !== 'offline') ?? members[0],
}

export interface Cluster {
    id: string
    members: PlacedDevice[]
    /** Центр круга в мировых координатах */
    worldCenter: Point
    /** Радиус круга в экранных пикселях */
    screenRadiusPx: number
    representative: PlacedDevice
}

export interface ClusterResult {
    clusters: Cluster[]
    singles: PlacedDevice[]
}

export function clusterDevices(
    devices: PlacedDevice[],
    zoom: number,
    config: ClusterConfig,
): ClusterResult {
    const n = devices.length

    if (devices.length < config.minSize) {
        return { clusters: [], singles: devices }
    }

    const parent = Array.from({ length: n }, (_, i) => i)
    const find = (i: number): number => {
        while (parent[i] !== i) {
            parent[i] = parent[parent[i]]
            i = parent[i]
        }
        return i
    }
    const union = (a: number, b: number) => {
        const ra = find(a)
        const rb = find(b)
        if (ra !== rb) parent[ra] = rb
    }

    const radiusWorld = config.radiusPx * zoom
    const r2 = radiusWorld * radiusWorld

    for (let i = 0; i < n; i++) {
        const pi = devices[i].position
        for (let j = i + 1; j < n; j++) {
            const pj = devices[j].position
            const dx = pi.x - pj.x
            const dy = pi.y - pj.y
            if (dx * dx + dy * dy <= r2) union(i, j)
        }
    }

    const groups = new Map<number, PlacedDevice[]>()
    for (let i = 0; i < n; i++) {
        const root = find(i)
        const g = groups.get(root)
        if (g) g.push(devices[i])
        else groups.set(root, [devices[i]])
    }

    const clusters: Cluster[] = []
    const singles: PlacedDevice[] = []

    for (const members of groups.values()) {
        if (members.length < config.minSize) {
            singles.push(...members)
            continue
        }
        let cx = 0
        let cy = 0
        for (const m of members) {
            cx += m.position.x
            cy += m.position.y
        }
        cx /= members.length
        cy /= members.length

        clusters.push({
            id: 'c:' + members.map(m => m.id).sort().join('|'),
            members,
            worldCenter: { x: cx, y: cy },
            screenRadiusPx: config.screenRadiusPx(members.length),
            representative: config.pickRepresentative(members),
        })
    }

    return { clusters, singles }
}