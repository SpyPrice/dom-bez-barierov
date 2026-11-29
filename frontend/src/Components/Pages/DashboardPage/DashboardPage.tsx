import styles from './DashboardPage.module.scss'

interface DashboardPageProps {
  className?: string
  children?: React.ReactNode
  onClick?: () => void
}

export const DashboardPage = ({ 
  className, 
  children, 
  onClick, 
}: DashboardPageProps) => {
  return (
    <div 
      className={`${styles.container} ${className || ''}`}
      onClick={onClick}
    >
      {children || <h1>DashboardPage Component</h1>}
    </div>
  )
}

export default DashboardPage
