import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Plus, Search, Edit, User, Loader2 } from 'lucide-react';
import api from '../services/api';
import { Client, PaginatedResponse } from '../types';
import { Table, Pagination } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { formatDate } from '../utils/format';
import { toast } from '../store/toastStore';
import axios from 'axios';

interface ClientForm {
  nome: string;
  telefone: string;
  email: string;
  cpfCnpj: string;
  endereco: string;
}

export function Clients() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const { data, isLoading } = useQuery<PaginatedResponse<Client>>({
    queryKey: ['clients', page, search],
    queryFn: () =>
      api.get('/clients', { params: { page, limit: 10, search } }).then((r) => r.data),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ClientForm>();

  const saveMutation = useMutation({
    mutationFn: (data: ClientForm) =>
      editingClient
        ? api.put(`/clients/${editingClient.id}`, data)
        : api.post('/clients', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast.success(editingClient ? 'Cliente atualizado!' : 'Cliente criado!');
      closeModal();
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao salvar cliente');
    },
  });

  const closeModal = () => {
    setModalOpen(false);
    setEditingClient(null);
    reset();
  };

  const openEdit = (client: Client) => {
    setEditingClient(client);
    setValue('nome', client.nome);
    setValue('telefone', client.telefone || '');
    setValue('email', client.email || '');
    setValue('cpfCnpj', client.cpfCnpj || '');
    setValue('endereco', client.endereco || '');
    setModalOpen(true);
  };

  const columns = [
    {
      key: 'nome', label: 'Cliente', render: (c: Client) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-primary-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{c.nome}</p>
            {c.email && <p className="text-xs text-gray-400">{c.email}</p>}
          </div>
        </div>
      ),
    },
    { key: 'telefone', label: 'Telefone', render: (c: Client) => c.telefone || '-' },
    { key: 'cpfCnpj', label: 'CPF/CNPJ', render: (c: Client) => c.cpfCnpj || '-' },
    { key: 'endereco', label: 'Endereço', render: (c: Client) => (
      <span className="text-sm text-gray-600 max-w-xs truncate block">{c.endereco || '-'}</span>
    )},
    { key: 'createdAt', label: 'Cadastrado em', render: (c: Client) => formatDate(c.createdAt) },
    {
      key: 'actions', label: 'Ações', render: (c: Client) => (
        <button onClick={() => openEdit(c)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
          <Edit className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-sm text-gray-500 mt-1">Gerencie a base de clientes</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Novo Cliente
        </button>
      </div>

      <div className="card">
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome, email ou CPF/CNPJ..."
              className="input pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        <Table columns={columns} data={data?.data || []} loading={isLoading} keyExtractor={(c) => c.id} emptyMessage="Nenhum cliente encontrado" />
        <Pagination page={page} totalPages={data?.totalPages || 1} total={data?.total || 0} onPageChange={setPage} />
      </div>

      <Modal isOpen={modalOpen} onClose={closeModal} title={editingClient ? 'Editar Cliente' : 'Novo Cliente'} size="lg">
        <form onSubmit={handleSubmit((d) => saveMutation.mutate(d))} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Nome completo / Razão social</label>
              <input className={`input ${errors.nome ? 'border-red-400' : ''}`} {...register('nome', { required: 'Nome obrigatório' })} placeholder="João da Silva" />
              {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
            </div>
            <div>
              <label className="label">Telefone</label>
              <input className="input" {...register('telefone')} placeholder="(11) 99999-9999" />
            </div>
            <div>
              <label className="label">E-mail</label>
              <input type="email" className="input" {...register('email')} placeholder="joao@email.com" />
            </div>
            <div>
              <label className="label">CPF / CNPJ</label>
              <input className="input" {...register('cpfCnpj')} placeholder="000.000.000-00" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Endereço</label>
              <input className="input" {...register('endereco')} placeholder="Rua das Flores, 123 - São Paulo/SP" />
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
    </div>
  );
}
