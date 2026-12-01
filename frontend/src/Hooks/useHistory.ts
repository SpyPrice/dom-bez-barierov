import type { Wall } from '@Types/mapEditorTypes'
import { useCallback, useRef, useState } from 'react'

const KEY = 'map:walls'

function loadInitial(initial: Wall[]): Wall[] {
	try {
		const raw = localStorage.getItem(KEY)
		return raw ? (JSON.parse(raw) as Wall[]) : initial
	} catch {
		return initial
	}
}

function persist(walls: Wall[]) {
	try {
		localStorage.setItem(KEY, JSON.stringify(walls))
	} catch (e) {
		console.error(e)
	}
}

export function useHistory(initial: Wall[]) {
	const [walls, setWalls] = useState<Wall[]>(() => loadInitial(initial))
	const history = useRef<string[]>([JSON.stringify(initial)])
	const future = useRef<string[]>([])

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
