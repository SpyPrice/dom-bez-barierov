import type { Wall } from '@Types/mapEditorTypes'
import { useCallback, useRef, useState } from 'react'

function loadFromStorage(fallback: Wall[]): Wall[] {
	try {
		const raw = localStorage.getItem('walls')
		if (!raw) return fallback
		const parsed = JSON.parse(raw)
		return Array.isArray(parsed) ? parsed : fallback
	} catch {
		return fallback
	}
}

export function useHistory(initial: Wall[]) {
	const initialWalls = useRef<Wall[] | null>(null)
	if (initialWalls.current === null) {
		initialWalls.current = loadFromStorage(initial)
	}

	const [walls, setWalls] = useState<Wall[]>(initialWalls.current)
	// 2. История стартует с восстановленного состояния, а не с []
	const history = useRef<string[]>([JSON.stringify(initialWalls.current)])
	const future = useRef<string[]>([])

	const persist = (next: Wall[]) => {
		try {
			localStorage.setItem('walls', JSON.stringify(next))
		} catch (e) {
			console.error(e)
		}
	}

	const commit = useCallback((next: Wall[]) => {
		history.current.push(JSON.stringify(next))
		future.current = []
		if (history.current.length > 100) history.current.shift()
		setWalls(next)
		persist(next)
	}, [])

	const undo = useCallback(() => {
		if (history.current.length < 2) return
		future.current.push(history.current.pop()!)
		const next = JSON.parse(
			history.current[history.current.length - 1],
		) as Wall[]
		setWalls(next)
		persist(next)
	}, [])

	const redo = useCallback(() => {
		if (!future.current.length) return
		const s = future.current.pop()!
		history.current.push(s)
		const next = JSON.parse(s) as Wall[]
		setWalls(next)
		persist(next)
	}, [])

	const reset = useCallback((next: Wall[]) => {
		history.current = [JSON.stringify(next)]
		future.current = []
		setWalls(next)
		persist(next)
	}, [])

	return { walls, setWalls, commit, undo, redo, reset }
}
