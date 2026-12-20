// Admin API service for backend communication
import { mockCategories, mockProducts, mockUsers, mockOrders, mockDashboardStats } from './mockData'

// Type declaration for Vite environment variables
declare global {
  interface ImportMetaEnv {
    readonly VITE_USE_MOCK_DATA?: string
  }
}

const API_BASE_URL = '/api'
// Use environment variable to control mock data usage
// Set VITE_USE_MOCK_DATA=true in .env to use mock data for development
// Default is false (use real API from backend)
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA === 'true' // Default to false (use real API)

export interface SubCategory {
  id: number
  name: string
  description: string
  isActive: boolean
  categoryId: number
  category: Category
  createdAt: string
  updatedAt: string
}

export interface Brand {
  id?: number
  name: string
  description?: string
  logo?: string
  website?: string
  country?: string
  foundedYear?: number
  categoryId?: number
  category?: Category
  productCount?: number
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface Enquiry {
  id: number
  customerName: string
  customerEmail?: string
  customerPhone: string
  customerAddress?: string
  productId: number
  productName: string
  productPrice: number
  productSku?: string
  vehicleLink?: string
  status: 'new' | 'contacted' | 'closed'
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: number
  name: string
  description: string
  image: string
  isActive: boolean
  subcategories?: SubCategory[]
  createdAt: string
  updatedAt: string
}

export interface ProductSKU {
  code: string
  price: number
  originalPrice?: number
}

export interface Product {
  id: number
  name: string
  description: string
  price: number
  originalPrice?: number
  stock: number
  image: string
  images?: string[]
  brand: string
  brandId?: number
  alcoholContent: string
  volume: string
  origin: string
  tags: string[]
  skus?: ProductSKU[]
  rating: number
  reviewCount: number
  isActive: boolean
  isFeatured: boolean
  isOnOffer: boolean
  isNewArrival: boolean
  isPopularWine?: boolean
  requiresAgeVerification: boolean
  showPrice: boolean
  category: Category
  categoryId: number
  subcategory?: SubCategory
  subcategoryId?: number
  createdAt: string
  updatedAt: string
}

export interface User {
  id: number
  email: string
  firstName: string
  lastName: string
  phone?: string
  dateOfBirth?: string
  isActive: boolean
  isEmailVerified: boolean
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  id: number
  productId: number
  quantity: number
  price: number
  total: number
  product: {
    id: number
    name: string
    image: string
  }
}

export interface Order {
  id: number
  orderNumber: string
  userId: number
  user: User
  items: OrderItem[]
  subtotal: number
  tax: number
  shipping: number
  total: number
  status: 'pending' | 'assigned' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded' // Updated to include 'assigned'
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  shippingAddress: string
  billingAddress?: string
  notes?: string
  riderId?: number
  rider?: Rider
  assignedAt?: string
  createdAt: string
  updatedAt: string
}

export interface Rider {
  id: number
  name: string
  contact: string
  cashLimit: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Staff {
  id: number
  email: string
  firstName: string
  lastName: string
  phone?: string
  role: 'admin' | 'manager' | 'staff'
  isActive: boolean
  lastLogin?: string
  createdAt: string
  updatedAt: string
}

export interface AdminUser {
  id: number
  email: string
  firstName: string
  lastName: string
  role: 'admin' | 'manager' | 'staff'
}

export interface DashboardStats {
  totalProducts: number
  totalCategories: number
  totalOrders: number
  totalUsers: number
  recentOrders: Order[]
}

export interface Blog {
  id: number
  title: string
  content: string
  excerpt?: string
  featuredImage?: string
  isPublished: boolean
  author?: string
  tags?: string[]
  slug?: string
  createdAt: string
  updatedAt: string
}

export interface DeliveryLocation {
  id: number
  name: string
  description?: string
  createdAt: string
  updatedAt: string
}

export interface Review {
  id: number
  productId: number
  product?: { id: number; name: string }
  customerName: string
  customerEmail?: string
  rating: number
  title?: string
  comment: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  updatedAt: string
}

class AdminApiService {
  private authToken: string | null = null

  constructor() {
    this.authToken = localStorage.getItem('adminToken')
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.authToken && { 'Authorization': `Bearer ${this.authToken}` }),
        ...options.headers,
      },
      ...options,
    }

    try {
      console.log(`Making admin API request to: ${url}`)
      const response = await fetch(url, config)

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`HTTP error! status: ${response.status}, body: ${errorText}`)
        let message = errorText
        try { message = JSON.parse(errorText)?.message || errorText } catch {}
        throw new Error(message)
      }

      const data = await response.json()
      console.log('Admin API response:', data)
      return data
    } catch (error) {
      console.error(`Admin API request failed for ${endpoint}:`, error)
      throw error
    }
  }

  // Authentication
  async login(email: string, password: string): Promise<{ token: string; user: AdminUser }> {
    const response = await this.request<{ token: string; user: AdminUser }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    
    if (response.token) {
      this.authToken = response.token
      localStorage.setItem('adminToken', response.token)
    }
    
    return response
  }

  async validateToken(token: string): Promise<{ user: AdminUser }> {
    return this.request<{ user: AdminUser }>('/auth/admin/validate', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
  }

  logout(): void {
    this.authToken = null
    localStorage.removeItem('adminToken')
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await this.request<void>('/auth/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  }

  // Categories Management
  async getCategories(): Promise<Category[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500)) // Simulate network delay
      return [...mockCategories]
    }
    return this.request<Category[]>('/admin/categories')
  }

  async getCategoryById(id: number): Promise<Category> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300))
      const category = mockCategories.find(c => c.id === id)
      if (!category) throw new Error('Category not found')
      return category
    }
    return this.request<Category>(`/admin/categories/${id}`)
  }

  async createCategory(categoryData: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<Category> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const newCategory: Category = {
        ...categoryData,
        id: Math.max(...mockCategories.map(c => c.id)) + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      mockCategories.push(newCategory)
      return newCategory
    }
    return this.request<Category>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    })
  }

  async updateCategory(id: number, categoryData: Partial<Omit<Category, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Category> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockCategories.findIndex(c => c.id === id)
      if (index === -1) throw new Error('Category not found')
      mockCategories[index] = { ...mockCategories[index], ...categoryData, updatedAt: new Date().toISOString() }
      return mockCategories[index]
    }
    return this.request<Category>(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(categoryData),
    })
  }

  async deleteCategory(id: number): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockCategories.findIndex(c => c.id === id)
      if (index === -1) throw new Error('Category not found')
      mockCategories.splice(index, 1)
      return
    }
    return this.request<void>(`/admin/categories/${id}`, {
      method: 'DELETE',
    })
  }

  // SubCategories Management
  async getSubCategories(categoryId?: number): Promise<SubCategory[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return []
    }
    const url = categoryId ? `/subcategories?categoryId=${categoryId}` : '/subcategories'
    console.log('Admin API: Getting subcategories for categoryId:', categoryId, 'URL:', url)
    const result = await this.request<SubCategory[]>(url)
    console.log('Admin API: Received subcategories:', result)
    return result
  }

  async getSubCategoryById(id: number): Promise<SubCategory> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300))
      throw new Error('SubCategory not found')
    }
    return this.request<SubCategory>(`/subcategories/${id}`)
  }

  async createSubCategory(subCategoryData: Omit<SubCategory, 'id' | 'createdAt' | 'updatedAt' | 'category'>): Promise<SubCategory> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const newSubCategory: SubCategory = {
        ...subCategoryData,
        id: Math.floor(Math.random() * 1000) + 1,
        category: mockCategories.find(c => c.id === subCategoryData.categoryId) || {} as Category,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      return newSubCategory
    }
    return this.request<SubCategory>('/subcategories', {
      method: 'POST',
      body: JSON.stringify(subCategoryData),
    })
  }

  async updateSubCategory(id: number, subCategoryData: Partial<Omit<SubCategory, 'id' | 'createdAt' | 'updatedAt' | 'category'>>): Promise<SubCategory> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      throw new Error('SubCategory not found')
    }
    return this.request<SubCategory>(`/subcategories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(subCategoryData),
    })
  }

  async deleteSubCategory(id: number): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return
    }
    return this.request<void>(`/subcategories/${id}`, {
      method: 'DELETE',
    })
  }

  async toggleSubCategoryStatus(id: number): Promise<SubCategory> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      throw new Error('SubCategory not found')
    }
    return this.request<SubCategory>(`/subcategories/${id}/toggle-active`, {
      method: 'PUT',
    })
  }

  // Products Management
  async getProducts(): Promise<Product[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return [...mockProducts] as unknown as Product[]
    }
    return this.request<Product[]>('/admin/products')
  }

  async getProductById(id: number): Promise<Product> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300))
      const product = mockProducts.find(p => p.id === id)
      if (!product) throw new Error('Product not found')
      return product as unknown as Product
    }
    return this.request<Product>(`/admin/products/${id}`)
  }

  async createProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'category'>): Promise<Product> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const category = mockCategories.find(c => c.id === productData.categoryId)
      if (!category) throw new Error('Category not found')
      
      const newProduct: Product = {
        ...productData,
        images: productData.images || [],
        id: Math.max(...mockProducts.map(p => p.id)) + 1,
        category,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      // Ensure images is always an array for mockProducts
      const productToPush = {
        ...newProduct,
        images: newProduct.images || []
      }
      ;(mockProducts as any[]).push(productToPush)
      return newProduct
    }
    return this.request<Product>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    })
  }

  async updateProduct(id: number, productData: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'category'>>): Promise<Product> {
    console.log('🔄 [API] updateProduct called')
    console.log('  Product ID:', id)
    console.log('  Product Data:', JSON.stringify(productData, null, 2))
    console.log('  Brand ID in data:', productData.brandId)
    console.log('  Brand ID type:', typeof productData.brandId)
    console.log('  Brand name in data:', productData.brand)
    console.log('  Brand name type:', typeof productData.brand)
    console.log('  Subcategory ID in data:', productData.subcategoryId)
    console.log('  Subcategory ID type:', typeof productData.subcategoryId)
    
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockProducts.findIndex(p => p.id === id)
      if (index === -1) throw new Error('Product not found')
      
      const category = productData.categoryId ? 
        mockCategories.find(c => c.id === productData.categoryId) || mockProducts[index].category :
        mockProducts[index].category
      
      mockProducts[index] = { 
        ...mockProducts[index], 
        ...productData, 
        category,
        updatedAt: new Date().toISOString() 
      }
      return mockProducts[index] as unknown as Product
    }

    console.log('  Making API request to PUT /admin/products/' + id)
    try {
      const result = await this.request<Product>(`/admin/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(productData),
      })
      
      console.log('✅ [API] updateProduct response received')
      console.log('  Response brandId:', result.brandId)
      console.log('  Response brand:', result.brand)
      console.log('  Response subcategoryId:', result.subcategoryId)
      console.log('  Response subcategory:', result.subcategory)
      console.log('  Full response:', JSON.stringify(result, null, 2))
      
      return result
    } catch (error) {
      console.error('❌ [API] updateProduct error:', error)
      throw error
    }
  }

  async deleteProduct(id: number): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockProducts.findIndex(p => p.id === id)
      if (index === -1) throw new Error('Product not found')
      mockProducts.splice(index, 1)
      return
    }
    return this.request<void>(`/admin/products/${id}`, {
      method: 'DELETE',
    })
  }

  // Enquiries
  async getEnquiries(): Promise<Enquiry[]> {
    return this.request<Enquiry[]>('/enquiries')
  }

  async updateEnquiryStatus(id: number, status: string): Promise<Enquiry> {
    return this.request<Enquiry>(`/enquiries/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
  }

  // Orders Management
  async getOrders(): Promise<Order[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return [...mockOrders]
    }
    return this.request<Order[]>('/admin/orders')
  }

  async getOrderById(id: number): Promise<Order> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300))
      const order = mockOrders.find(o => o.id === id)
      if (!order) throw new Error('Order not found')
      return order
    }
    return this.request<Order>(`/admin/orders/${id}`)
  }

  async updateOrderStatus(id: number, status: Order['status'], paymentStatus: Order['paymentStatus']): Promise<Order> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockOrders.findIndex(o => o.id === id)
      if (index === -1) throw new Error('Order not found')
      const updatedOrder = { 
        ...mockOrders[index], 
        status: status as Order['status'], 
        paymentStatus: paymentStatus as Order['paymentStatus'],
        updatedAt: new Date().toISOString(),
        user: {
          ...mockOrders[index].user,
          phone: mockOrders[index].user.phone || ''
        }
      }
      ;(mockOrders as any[])[index] = updatedOrder
      return updatedOrder as Order
    }
    return this.request<Order>(`/admin/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, paymentStatus }),
    })
  }

  async assignRider(orderId: number, riderId: number): Promise<Order> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockOrders.findIndex(o => o.id === orderId)
      if (index === -1) throw new Error('Order not found')
      const updatedOrder = { 
        ...mockOrders[index], 
        riderId,
        status: 'assigned' as Order['status'],
        assignedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        user: {
          ...mockOrders[index].user,
          phone: mockOrders[index].user.phone || ''
        }
      }
      ;(mockOrders as any[])[index] = updatedOrder
      return updatedOrder as Order
    }
    return this.request<Order>(`/orders/${orderId}/assign-rider`, {
      method: 'PUT',
      body: JSON.stringify({ riderId }),
    })
  }

  async unassignRider(orderId: number): Promise<Order> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockOrders.findIndex(o => o.id === orderId)
      if (index === -1) throw new Error('Order not found')
      const updatedOrder = { ...mockOrders[index] }
      delete (updatedOrder as any).riderId
      delete (updatedOrder as any).assignedAt
      const finalOrder = { 
        ...updatedOrder,
        status: 'pending' as Order['status'],
        updatedAt: new Date().toISOString(),
        user: {
          ...mockOrders[index].user,
          phone: mockOrders[index].user.phone || ''
        }
      }
      ;(mockOrders as any[])[index] = finalOrder
      return finalOrder as Order
    }
    return this.request<Order>(`/orders/${orderId}/unassign-rider`, {
      method: 'PUT',
    })
  }

  async deleteOrder(id: number): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockOrders.findIndex(o => o.id === id)
      if (index === -1) throw new Error('Order not found')
      mockOrders.splice(index, 1)
      return
    }
    return this.request<void>(`/admin/orders/${id}`, {
      method: 'DELETE',
    })
  }

  // Users/Clients Management
  async getUsers(): Promise<User[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return [...mockUsers]
    }
    return this.request<User[]>('/admin/users')
  }

  async getUserById(id: number): Promise<User> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300))
      const user = mockUsers.find(u => u.id === id)
      if (!user) throw new Error('User not found')
      return user
    }
    return this.request<User>(`/admin/users/${id}`)
  }

  async updateUser(id: number, userData: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>): Promise<User> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockUsers.findIndex(u => u.id === id)
      if (index === -1) throw new Error('User not found')
      mockUsers[index] = { ...mockUsers[index], ...userData, updatedAt: new Date().toISOString() }
      return mockUsers[index]
    }
    return this.request<User>(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    })
  }

  async deleteUser(id: number): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockUsers.findIndex(u => u.id === id)
      if (index === -1) throw new Error('User not found')
      mockUsers.splice(index, 1)
      return
    }
    return this.request<void>(`/admin/users/${id}`, {
      method: 'DELETE',
    })
  }

  async toggleUserStatus(id: number): Promise<User> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const index = mockUsers.findIndex(u => u.id === id)
      if (index === -1) throw new Error('User not found')
      mockUsers[index] = { 
        ...mockUsers[index], 
        isActive: !mockUsers[index].isActive,
        updatedAt: new Date().toISOString() 
      }
      return mockUsers[index]
    }
    return this.request<User>(`/admin/users/${id}/toggle-status`, {
      method: 'PUT',
    })
  }

  // Riders Management
  async getRiders(): Promise<Rider[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return []
    }
    return this.request<Rider[]>('/riders')
  }

  async getRiderById(id: number): Promise<Rider> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300))
      throw new Error('Rider not found')
    }
    return this.request<Rider>(`/riders/${id}`)
  }

  async createRider(riderData: Omit<Rider, 'id' | 'createdAt' | 'updatedAt'>): Promise<Rider> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const newRider: Rider = {
        ...riderData,
        id: Math.floor(Math.random() * 1000) + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      return newRider
    }
    return this.request<Rider>('/riders', {
      method: 'POST',
      body: JSON.stringify(riderData),
    })
  }

  async updateRider(id: number, riderData: Partial<Omit<Rider, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Rider> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      throw new Error('Rider not found')
    }
    return this.request<Rider>(`/riders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(riderData),
    })
  }

  async deleteRider(id: number): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return
    }
    return this.request<void>(`/riders/${id}`, {
      method: 'DELETE',
    })
  }

  async toggleRiderStatus(id: number): Promise<Rider> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      throw new Error('Rider not found')
    }
    return this.request<Rider>(`/riders/${id}/toggle-active`, {
      method: 'PUT',
    })
  }

  // Staff Management
  async getStaff(): Promise<Staff[]> {
    return this.request<Staff[]>('/admin/staff')
  }

  async getStaffById(id: number): Promise<Staff> {
    return this.request<Staff>(`/admin/staff/${id}`)
  }

  async createStaff(staffData: Omit<Staff, 'id' | 'createdAt' | 'updatedAt' | 'lastLogin'> & { password: string }): Promise<Staff> {
    return this.request<Staff>('/admin/staff', {
      method: 'POST',
      body: JSON.stringify(staffData),
    })
  }

  async updateStaff(id: number, staffData: Partial<Omit<Staff, 'id' | 'createdAt' | 'updatedAt' | 'lastLogin'>> & { password?: string }): Promise<Staff> {
    return this.request<Staff>(`/admin/staff/${id}`, {
      method: 'PUT',
      body: JSON.stringify(staffData),
    })
  }

  async toggleStaffStatus(id: number): Promise<Staff> {
    return this.request<Staff>(`/admin/staff/${id}/toggle-status`, {
      method: 'PUT',
    })
  }

  async deleteStaff(id: number): Promise<void> {
    return this.request<void>(`/admin/staff/${id}`, {
      method: 'DELETE',
    })
  }

  // Dashboard Statistics
  async getDashboardStats(): Promise<DashboardStats> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return { ...mockDashboardStats }
    }
    return this.request<DashboardStats>('/admin/dashboard')
  }

  // Brands Management
  async getBrands(): Promise<Brand[]> {
    console.log('🏷️ [API] getBrands called')
    if (USE_MOCK_DATA) {
      console.log('  Using mock data (empty array)')
      await new Promise(resolve => setTimeout(resolve, 500))
      return []
    }
    console.log('  Making API request to /admin/brands')
    const result = await this.request<Brand[]>('/admin/brands')
    console.log('  Brands API result:', result)
    
    // Ensure all brands have proper structure
    return result.map(brand => ({
      ...brand,
      id: brand.id || Math.floor(Math.random() * 1000) + 1, // Fallback ID for brands without ID
      categoryId: brand.categoryId || brand.category?.id || undefined,
      productCount: brand.productCount || 0,
      isActive: brand.isActive !== undefined ? brand.isActive : true
    }))
  }

  async getBrandById(id: number): Promise<Brand> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      throw new Error('Brand not found')
    }
    return this.request<Brand>(`/admin/brands/${id}`)
  }

  async createBrand(brandData: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>): Promise<Brand> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const newBrand: Brand = {
        ...brandData,
        id: Math.floor(Math.random() * 1000) + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      return newBrand
    }
    return this.request<Brand>('/admin/brands', {
      method: 'POST',
      body: JSON.stringify(brandData),
    })
  }

  async updateBrand(id: number, brandData: Partial<Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Brand> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      const updatedBrand: Brand = {
        ...brandData,
        id,
        updatedAt: new Date().toISOString()
      } as Brand
      return updatedBrand
    }
    return this.request<Brand>(`/admin/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(brandData),
    })
  }

  async deleteBrand(id: number): Promise<{ success: boolean }> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500))
      return { success: true }
    }
    return this.request<{ success: boolean }>(`/admin/brands/${id}`, {
      method: 'DELETE',
    })
  }

  // Blog Management
  async getBlogs(): Promise<Blog[]> {
    return this.request<Blog[]>('/admin/blogs')
  }

  async getBlogById(id: number): Promise<Blog> {
    return this.request<Blog>(`/admin/blogs/${id}`)
  }

  async createBlog(blogData: Partial<Omit<Blog, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Blog> {
    return this.request<Blog>('/admin/blogs', {
      method: 'POST',
      body: JSON.stringify(blogData),
    })
  }

  async updateBlog(id: number, blogData: Partial<Omit<Blog, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Blog> {
    return this.request<Blog>(`/admin/blogs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(blogData),
    })
  }

  async deleteBlog(id: number): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/admin/blogs/${id}`, {
      method: 'DELETE',
    })
  }

  // Delivery Locations Management
  async getDeliveryLocations(): Promise<DeliveryLocation[]> {
    return this.request<DeliveryLocation[]>('/admin/delivery-locations')
  }

  async createDeliveryLocation(locationData: { name: string; description?: string }): Promise<DeliveryLocation> {
    return this.request<DeliveryLocation>('/admin/delivery-locations', {
      method: 'POST',
      body: JSON.stringify(locationData),
    })
  }

  async updateDeliveryLocation(id: number, locationData: { name?: string; description?: string }): Promise<DeliveryLocation> {
    return this.request<DeliveryLocation>(`/admin/delivery-locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(locationData),
    })
  }

  async deleteDeliveryLocation(id: number): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/admin/delivery-locations/${id}`, {
      method: 'DELETE',
    })
  }

  // Review Moderation
  async getReviews(status?: string): Promise<Review[]> {
    return this.request<Review[]>(`/admin/reviews${status ? `?status=${status}` : ''}`)
  }

  async approveReview(id: number): Promise<Review> {
    return this.request<Review>(`/admin/reviews/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'approved' }),
    })
  }

  async rejectReview(id: number): Promise<Review> {
    return this.request<Review>(`/admin/reviews/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'rejected' }),
    })
  }

  async deleteReview(id: number): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/admin/reviews/${id}`, {
      method: 'DELETE',
    })
  }
}

export const adminApiService = new AdminApiService()
export default adminApiService
