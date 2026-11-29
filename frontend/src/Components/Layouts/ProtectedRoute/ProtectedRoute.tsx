import HouseSpinner from '@/Components/Widgets/HouseSpinner'
import { useAuth } from '@/Contexts/AuthContext'
import { Navigate } from 'react-router-dom'
import styles from './ProtectedRoute.module.scss'

interface ProtectedRouteProps {
	children?: React.ReactNode
}

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
	const { isAuthenticated, isLoading } = useAuth()

	if (isLoading) {
		return (
			<div className={styles.container}>
				<HouseSpinner />
			</div>
		)
	}

	if (!isAuthenticated) {
		return <Navigate to='/login' replace />
	}

	return <>{children}</>
}

export default ProtectedRoute
