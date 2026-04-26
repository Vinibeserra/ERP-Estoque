import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Plus, Search, Edit, Trash2, AlertTriangle, Loader2, Package } from 'lucide-react';
import api from '../services/api';
import { Product, Category, PaginatedResponse } from '../types';
import { Table, Pagination } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDate } from '../utils/format';
import { toast } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';

interface ProductForm {
  nome: string;
  descricao: string;
  preco: number;
  custo: number;
  quantidade: number;
  estoqueMinimo: number;
  sku: string;
  codigoBarras: string;
  categoryId: string;
  ativo: boolean;
}

export function Products() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const canEdit = user?.role !== 'VENDEDOR';
  const isAdmin = user?.role === 'ADMIN';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery<PaginatedResponse<Product>>({
    queryKey: ['products', page, search, categoryFilter],
    queryFn: () =>
      api.get('/products', { params: { page, limit: 10, search, categoryId: categoryFilter || undefined } })
        .then((r) => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/categories').then((r) => r.data),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ProductForm>();

  const saveMutation = useMutation({
    mutationFn: (formData: FormData) =>
      editingProduct
        ? api.put(`/products/${editingProduct.id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
        : api.post('/products', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(editingProduct ? 'Produto atualizado!' : 'Produto criado!');
      closeModal();
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao salvar produto');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Produto desativado!');
      setDeleteConfirm(null);
    },
  });

  const closeModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
    setImageFile(null);
    reset();
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setValue('nome', product.nome);
    setValue('descricao', product.descricao || '');
    setValue('preco', product.preco);
    setValue('custo', product.custo);
    setValue('quantidade', product.quantidade);
    setValue('estoqueMinimo', product.estoqueMinimo);
    setValue('sku', product.sku);
    setValue('codigoBarras', product.codigoBarras || '');
    setValue('categoryId', product.categoryId);
    setModalOpen(true);
  };

  const onSubmit = (formData: ProductForm) => {
    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') fd.append(k, String(v));
    });
    if (imageFile) fd.append('imagem', imageFile);
    saveMutation.mutate(fd);
  };

  const columns = [
    {
      key: 'nome', label: 'Produto', render: (p: Product) => (
        <div className="flex items-center gap-3">
          {p.imagem ? (
            <img src={p.imagem} alt={p.nome} className="w-10 h-10 object-cover rounded-lg" />
          ) : (
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
              <Package className="w-5 h-5 text-gray-400" />
            </div>
          )}
          <div>
            <p className="font-medium text-gray-900">{p.nome}</p>
            <p className="text-xs text-gray-400">{p.sku}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Categoria', render: (p: Product) => p.category?.nome || '-' },
    { key: 'preco', label: 'Preço', render: (p: Product) => formatCurrency(p.preco) },
    {
      key: 'quantidade', label: 'Estoque', render: (p: Product) => (
        <div className="flex items-center gap-2">
          {p.estoquebaixo && <AlertTriangle className="w-4 h-4 text-amber-500" />}
          <span className={`font-medium ${p.estoquebaixo ? 'text-amber-600' : 'text-gray-900'}`}>
            {p.quantidade} un
          </span>
        </div>
      ),
    },
    {
      key: 'ativo', label: 'Status', render: (p: Product) => (
        <span className={p.ativo ? 'badge-green' : 'badge-red'}>{p.ativo ? 'Ativo' : 'Inativo'}</span>
      ),
    },
    { key: 'createdAt', label: 'Criado em', render: (p: Product) => formatDate(p.createdAt) },
    ...(canEdit ? [{
      key: 'actions', label: 'Ações', render: (p: Product) => (
        <div className="flex items-center gap-1">
          <button onClick={() => openEdit(p)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit className="w-4 h-4" /></button>
          {isAdmin && <button onClick={() => setDeleteConfirm(p)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>}
        </div>
      ),
    }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Produtos</h1>
          <p className="text-sm text-gray-500 mt-1">Gerencie o catálogo de produtos</p>
        </div>
        {canEdit && (
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Novo Produto
          </button>
        )}
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome, SKU ou código de barras..."
              className="input pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            className="input w-full sm:w-48"
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          >
            <option value="">Todas as categorias</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </div>

        <Table columns={columns} data={data?.data || []} loading={isLoading} keyExtractor={(p) => p.id} emptyMessage="Nenhum produto encontrado" />
        <Pagination page={page} totalPages={data?.totalPages || 1} total={data?.total || 0} onPageChange={setPage} />
      </div>

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} title={editingProduct ? 'Editar Produto' : 'Novo Produto'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Nome do produto</label>
              <input className={`input ${errors.nome ? 'border-red-400' : ''}`} {...register('nome', { required: 'Nome obrigatório' })} placeholder="Ex: Notebook Dell Inspiron 15" />
              {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="label">Descrição</label>
              <textarea className="input resize-none" rows={2} {...register('descricao')} placeholder="Descrição do produto..." />
            </div>
            <div>
              <label className="label">Preço de venda (R$)</label>
              <input type="number" step="0.01" className={`input ${errors.preco ? 'border-red-400' : ''}`} {...register('preco', { required: true, valueAsNumber: true })} placeholder="0,00" />
            </div>
            <div>
              <label className="label">Custo (R$)</label>
              <input type="number" step="0.01" className={`input ${errors.custo ? 'border-red-400' : ''}`} {...register('custo', { required: true, valueAsNumber: true })} placeholder="0,00" />
            </div>
            <div>
              <label className="label">Quantidade em estoque</label>
              <input type="number" className="input" {...register('quantidade', { required: true, valueAsNumber: true })} placeholder="0" />
            </div>
            <div>
              <label className="label">Estoque mínimo</label>
              <input type="number" className="input" {...register('estoqueMinimo', { valueAsNumber: true })} placeholder="5" />
            </div>
            <div>
              <label className="label">SKU</label>
              <input className={`input ${errors.sku ? 'border-red-400' : ''}`} {...register('sku', { required: 'SKU obrigatório' })} placeholder="Ex: NB-DELL-001" />
              {errors.sku && <p className="text-xs text-red-500 mt-1">{errors.sku.message}</p>}
            </div>
            <div>
              <label className="label">Código de barras</label>
              <input className="input" {...register('codigoBarras')} placeholder="Ex: 7891234567890" />
            </div>
            <div>
              <label className="label">Categoria</label>
              <select className={`input ${errors.categoryId ? 'border-red-400' : ''}`} {...register('categoryId', { required: 'Categoria obrigatória' })}>
                <option value="">Selecione...</option>
                {categories?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
              {errors.categoryId && <p className="text-xs text-red-500 mt-1">{errors.categoryId.message}</p>}
            </div>
            <div>
              <label className="label">Imagem do produto</label>
              <input
                type="file"
                accept="image/*"
                className="input py-1.5 text-sm file:mr-3 file:border-0 file:bg-primary-50 file:text-primary-700 file:rounded file:px-2 file:py-1 file:text-xs file:cursor-pointer"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary flex-1 justify-center">Cancelar</button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary flex-1 justify-center">
              {saveMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</> : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.id)}
        title="Desativar produto"
        message={`Tem certeza que deseja desativar o produto "${deleteConfirm?.nome}"?`}
        confirmText="Desativar"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
