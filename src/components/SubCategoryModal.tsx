import React, { useState, useEffect } from 'react';
import { adminApiService, Category, SubCategory } from '../services/api';
import { X, Save, Trash2, Edit, Plus, Search, Filter } from 'lucide-react';

interface SubCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  onSubCategoryChange: () => void;
}

const SubCategoryModal: React.FC<SubCategoryModalProps> = ({
  isOpen,
  onClose,
  category,
  onSubCategoryChange
}) => {
  const [subcategories, setSubCategories] = useState<SubCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingSubCategory, setEditingSubCategory] = useState<SubCategory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true
  });

  useEffect(() => {
    if (isOpen && category) {
      loadSubCategories();
    }
  }, [isOpen, category]);

  const loadSubCategories = async () => {
    if (!category) return;
    
    try {
      setLoading(true);
      const data = await adminApiService.getSubCategories(category.id);
      setSubCategories(data);
    } catch (error) {
      console.error('Error loading subcategories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) return;

    try {
      const subCategoryData = {
        ...formData,
        categoryId: category.id
      };

      if (editingSubCategory) {
        await adminApiService.updateSubCategory(editingSubCategory.id, subCategoryData);
      } else {
        await adminApiService.createSubCategory(subCategoryData);
      }

      resetForm();
      loadSubCategories();
      onSubCategoryChange();
    } catch (error) {
      console.error('Error saving subcategory:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true
    });
    setEditingSubCategory(null);
    setShowForm(false);
  };

  const handleEdit = (subCategory: SubCategory) => {
    setEditingSubCategory(subCategory);
    setFormData({
      name: subCategory.name,
      description: subCategory.description,
      isActive: subCategory.isActive
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this subcategory?')) {
      try {
        await adminApiService.deleteSubCategory(id);
        loadSubCategories();
        onSubCategoryChange();
      } catch (error) {
        console.error('Error deleting subcategory:', error);
      }
    }
  };

  const handleToggleStatus = async (id: number) => {
    try {
      await adminApiService.toggleSubCategoryStatus(id);
      loadSubCategories();
      onSubCategoryChange();
    } catch (error) {
      console.error('Error toggling subcategory status:', error);
    }
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const filteredSubcategories = subcategories.filter((subCategory) => {
    const matchesSearch =
      subCategory.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (subCategory.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && subCategory.isActive) ||
      (statusFilter === 'inactive' && !subCategory.isActive);
    return matchesSearch && matchesStatus;
  });

  if (!isOpen || !category) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="admin-card rounded-xl w-full max-w-5xl max-h-[90vh] overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="flex justify-between items-center p-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">
              Manage Subcategories
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100 mt-0.5">
              Category: <span className="font-semibold">{category.name}</span> ({subcategories.length})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={openAddForm}
              className="px-3 py-2 rounded-lg bg-white text-indigo-700 hover:bg-indigo-50 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Add Subcategory
            </button>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white p-1.5"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex h-[calc(90vh-104px)]">
          {/* Subcategories List */}
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="mb-3 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search subcategories..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="admin-input w-full pl-9 pr-3 py-2 rounded-lg text-xs focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-gray-500" />
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-2 py-1 rounded text-[11px] font-medium ${statusFilter === 'all' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'}`}
                >
                  All
                </button>
                <button
                  onClick={() => setStatusFilter('active')}
                  className={`px-2 py-1 rounded text-[11px] font-medium ${statusFilter === 'active' ? 'bg-green-600 text-white' : 'bg-green-100 text-green-700'}`}
                >
                  Active
                </button>
                <button
                  onClick={() => setStatusFilter('inactive')}
                  className={`px-2 py-1 rounded text-[11px] font-medium ${statusFilter === 'inactive' ? 'bg-red-600 text-white' : 'bg-red-100 text-red-700'}`}
                >
                  Inactive
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            ) : filteredSubcategories.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Plus className="h-12 w-12 mx-auto" />
                </div>
                <h3 className="text-base font-medium text-gray-900 mb-2">
                  {subcategories.length === 0 ? 'No subcategories yet' : 'No matching subcategories'}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {subcategories.length === 0
                    ? 'Start by adding your first subcategory for this category.'
                    : 'Try adjusting search or status filters.'}
                </p>
                <button
                  onClick={openAddForm}
                  className="admin-button px-4 py-2 rounded-lg text-white text-xs sm:text-sm font-semibold"
                >
                  {subcategories.length === 0 ? 'Add First Subcategory' : 'Add Subcategory'}
                </button>
              </div>
            ) : (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-gray-700">Name</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-700">Description</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-700">Status</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSubcategories.map((subCategory) => (
                        <tr key={subCategory.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="px-3 py-2">
                            <div>
                              <p className="font-medium text-gray-900">{subCategory.name}</p>
                              <p className="text-[11px] text-gray-500">ID: {subCategory.id}</p>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-gray-600 max-w-[240px] truncate">
                            {subCategory.description || 'No description'}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`text-[10px] px-2 py-1 rounded-full ${
                              subCategory.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}>
                              {subCategory.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                onClick={() => handleToggleStatus(subCategory.id)}
                                className={`px-2 py-1 rounded text-[11px] font-medium ${
                                  subCategory.isActive
                                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                                }`}
                              >
                                {subCategory.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                              <button onClick={() => handleEdit(subCategory)} className="action-button edit text-[11px] px-2 py-1">
                                <Edit className="h-3 w-3 mr-1" />
                                Edit
                              </button>
                              <button onClick={() => handleDelete(subCategory.id)} className="action-button delete text-[11px] px-2 py-1">
                                <Trash2 className="h-3 w-3 mr-1" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Form Sidebar */}
          {showForm && (
            <div className="w-full max-w-sm border-l bg-gray-50 p-4 overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-semibold text-gray-900">
                  {editingSubCategory ? 'Edit Subcategory' : 'Add Subcategory'}
                </h3>
                <button
                  onClick={resetForm}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="admin-input w-full px-3 py-2 rounded-lg text-xs focus:outline-none"
                    required
                    placeholder="Enter subcategory name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    className="admin-input w-full px-3 py-2 rounded-lg text-xs focus:outline-none"
                    placeholder="Enter subcategory description"
                  />
                </div>

                <div className="flex items-center text-xs">
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={handleInputChange}
                    className="mr-2"
                    id="isActive"
                  />
                  <label htmlFor="isActive" className="font-medium text-gray-700">
                    Active
                  </label>
                </div>

                <div className="flex gap-2 pt-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="admin-button flex-1 px-3 py-2 rounded-lg text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Save className="h-4 w-4" />
                    {editingSubCategory ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubCategoryModal;
