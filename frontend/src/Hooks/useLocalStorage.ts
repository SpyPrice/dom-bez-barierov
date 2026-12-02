import { useCallback, useEffect, useState } from 'react'

export function useLocalStorage<T>(key: string, initialValue: T) {
	const [storedValue, setStoredValue] = useState<T>(() => {
		try {
			const item = window.localStorage.getItem(key)
			return item ? JSON.parse(item) : initialValue
		} catch (error) {
			console.error(error)
			return initialValue
		}
	})

	useEffect(() => {
		const onStorage = (e: StorageEvent) => {
			if (e.key === key)
				setStoredValue(e.newValue ? JSON.parse(e.newValue) : initialValue)
		}
		window.addEventListener('storage', onStorage)
		return () => window.removeEventListener('storage', onStorage)
	}, [key])

	const setValue = useCallback(
		(value: T | ((val: T) => T)) => {
			try {
				setStoredValue(prev => {
					const valueToStore = value instanceof Function ? value(prev) : value
					if (Object.is(valueToStore, prev)) return prev
					window.localStorage.setItem(key, JSON.stringify(valueToStore))
					return valueToStore
				})
			} catch (error) {
				console.error(error)
			}
		},
		[key],
	)

	return [storedValue, setValue] as const
}
