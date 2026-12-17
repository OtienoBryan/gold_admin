import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { adminApiService, AdminUser } from '../services/api'

type User = AdminUser

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for existing auth token on mount
    const token = localStorage.getItem('adminToken')
    
    if (token) {
      // Validate token with server
      adminApiService.validateToken(token)
        .then((response) => {
          if (response.user) {
            setUser(response.user as User)
          } else {
            localStorage.removeItem('adminToken')
          }
        })
        .catch(() => {
          localStorage.removeItem('adminToken')
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const response = await adminApiService.login(email, password)
      setUser(response.user as User)
    } catch (error) {
      throw error
    }
  }

  const logout = () => {
    adminApiService.logout()
    setUser(null)
  }

  const value = {
    user,
    isAuthenticated: !!user,
    login,
    logout,
    loading
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
