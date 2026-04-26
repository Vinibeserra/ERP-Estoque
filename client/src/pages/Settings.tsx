import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Plus, Tag, Edit, Loader2 } from 'lucide-react';
import api from '../services/api';
import { Category } from '../types';
import { Modal } from '../components/ui/Modal';
import { toast } from '../store/toastStore';
import axios from 'axios';

export function Settings() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const { data: categories, isLoading } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<{ nome: string }>();

  const saveMutation = useMutation({
    mutationFn: (data: { nome: string }) =>
      editingCategory
        ? api.put(`/categories/${editingCategory.id}`, data)
        : api.post('/categories', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success(editingCategory ? 'Categoria atualizada!' : 'Categoria criada!');
      closeModal();
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao salvar');
    },
  });

  const closeModal = () => {
    setModalOpen(false);
    setEditingCategory(null);
    reset();
  };

  const openEdit = (category: Category) => {
    setEditingCategory(category);
    setValue('nome', category.nome);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
        <p className="text-sm text-gray-500 mt-1">Gerencie as configurações do sistema</p>
      </div>

      {/* Categories */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary-600" />
            Categorias de Produtos
          </h3>
          <button onClick={() => setModalOpen(true)} className="btn-primary text-sm">
            <Plus className="w-4 h-4" />
            Nova Categoria
          </button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-gray-400">Carregando...</div>
        ) : (
          <div className="space-y-2">
            {categories?.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                    <Tag className="w-4 h-4 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{cat.nome}</p>
                    <p className="text-xs text-gray-400">{cat._count?.products || 0} produtos</p>
                  </div>
                </div>
                <button onClick={() => openEdit(cat)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit className="w-4 h-4" />
                </button>
              </div>
            ))}
            {(!categories || categories.length === 0) && (
              <p className="text-gray-400 text-sm text-center py-4">Nenhuma categoria cadastrada</p>
            )}
          </div>
        )}
      </div>

      {/* System Info */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Sobre o Sistema</h3>
        <div className="space-y-3 text-sm">
          {[
            { label: 'Sistema', value: 'StockPro ERP' },
            { label: 'Versão', value: '1.0.0' },
            { label: 'Stack', value: 'React + TypeScript + Node.js + PostgreSQL' },
            { label: 'Banco de Dados', value: 'PostgreSQL com Prisma ORM' },
            { label: 'Autenticação', value: 'JWT (JSON Web Tokens)' },
          ].map((item) => (
            <div key={item.label} className="flex justify-between">
              <span className="text-gray-500">{item.label}</span>
              <span className="font-medium text-gray-900">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} title={editingCategory ? 'Editar Categoria' : 'Nova Categoria'} size="sm">
        <form onSubmit={handleSubmit((d) => saveMutation.mutate(d))} className="space-y-4">
          <div>
            <label className="label">Nome da categoria</label>
            <input
              className={`input ${errors.nome ? 'border-red-400' : ''}`}
              {...register('nome', { required: 'Nome obrigatório', minLength: { value: 2, message: 'Mínimo 2 caracteres' } })}
              placeholder="Ex: Eletrônicos"
            />
            {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary flex-1 justify-center">Cancelar</button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary flex-1 justify-center">
              {saveMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</> : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
