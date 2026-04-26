import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Plus, Search, Edit, Power, Key, Loader2 } from 'lucide-react';
import api from '../services/api';
import { User, Role, PaginatedResponse } from '../types';
import { Table, Pagination } from '../components/ui/Table';
import { Modal } from '../components/ui/Modal';
import { RoleBadge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatDate } from '../utils/format';
import { toast } from '../store/toastStore';
import axios from 'axios';

interface UserForm {
  nome: string;
  email: string;
  senha: string;
  role: Role;
}

interface ResetPasswordForm {
  novaSenha: string;
  confirmarSenha: string;
}

export function Users() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toggleConfirm, setToggleConfirm] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resetUserId, setResetUserId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<PaginatedResponse<User>>({
    queryKey: ['users', page, search, roleFilter],
    queryFn: () =>
      api.get('/users', { params: { page, limit: 10, search, role: roleFilter || undefined } })
        .then((r) => r.data),
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<UserForm>();
  const { register: registerReset, handleSubmit: handleReset, reset: resetPwForm, watch, formState: { errors: resetErrors } } = useForm<ResetPasswordForm>();

  const createMutation = useMutation({
    mutationFn: (data: UserForm) =>
      editingUser
        ? api.put(`/users/${editingUser.id}`, data)
        : api.post('/users', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(editingUser ? 'Usuário atualizado!' : 'Usuário criado!');
      closeModal();
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao salvar usuário');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/users/${id}/active`),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      const user = data?.data.find((u) => u.id === id);
      toast.success(`Usuário ${user?.ativo ? 'desativado' : 'ativado'}!`);
      setToggleConfirm(null);
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro');
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ id, novaSenha }: { id: string; novaSenha: string }) =>
      api.patch(`/users/${id}/reset-password`, { novaSenha }),
    onSuccess: () => {
      toast.success('Senha redefinida com sucesso!');
      setResetModalOpen(false);
      resetPwForm();
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao redefinir senha');
    },
  });

  const closeModal = () => {
    setModalOpen(false);
    setEditingUser(null);
    reset();
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setValue('nome', user.nome);
    setValue('email', user.email);
    setValue('role', user.role);
    setModalOpen(true);
  };

  const openResetPassword = (userId: string) => {
    setResetUserId(userId);
    setResetModalOpen(true);
  };

  const onSubmit = (formData: UserForm) => createMutation.mutate(formData);

  const onResetPassword = (formData: ResetPasswordForm) => {
    if (formData.novaSenha !== formData.confirmarSenha) {
      toast.error('As senhas não conferem');
      return;
    }
    if (resetUserId) {
      resetPasswordMutation.mutate({ id: resetUserId, novaSenha: formData.novaSenha });
    }
  };

  const columns = [
    { key: 'nome', label: 'Nome', render: (u: User) => (
      <div>
        <p className="font-medium text-gray-900">{u.nome}</p>
        <p className="text-xs text-gray-400">{u.email}</p>
      </div>
    )},
    { key: 'role', label: 'Perfil', render: (u: User) => <RoleBadge role={u.role} /> },
    { key: 'ativo', label: 'Status', render: (u: User) => (
      <span className={u.ativo ? 'badge-green' : 'badge-red'}>
        {u.ativo ? 'Ativo' : 'Inativo'}
      </span>
    )},
    { key: 'createdAt', label: 'Criado em', render: (u: User) => formatDate(u.createdAt) },
    { key: 'actions', label: 'Ações', render: (u: User) => (
      <div className="flex items-center gap-1">
        <button onClick={() => openEdit(u)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Editar">
          <Edit className="w-4 h-4" />
        </button>
        <button onClick={() => openResetPassword(u.id)} className="p-1.5 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors" title="Redefinir senha">
          <Key className="w-4 h-4" />
        </button>
        <button onClick={() => setToggleConfirm(u)} className={`p-1.5 rounded-lg transition-colors ${u.ativo ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`} title={u.ativo ? 'Desativar' : 'Ativar'}>
          <Power className="w-4 h-4" />
        </button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
          <p className="text-sm text-gray-500 mt-1">Gerencie os usuários do sistema</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Novo Usuário
        </button>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome ou email..."
              className="input pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            className="input w-full sm:w-48"
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          >
            <option value="">Todos os perfis</option>
            <option value="ADMIN">Admin</option>
            <option value="GERENTE">Gerente</option>
            <option value="VENDEDOR">Vendedor</option>
          </select>
        </div>

        <Table
          columns={columns}
          data={data?.data || []}
          loading={isLoading}
          keyExtractor={(u) => u.id}
          emptyMessage="Nenhum usuário encontrado"
        />
        <Pagination
          page={page}
          totalPages={data?.totalPages || 1}
          total={data?.total || 0}
          onPageChange={setPage}
        />
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingUser ? 'Editar Usuário' : 'Novo Usuário'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Nome completo</label>
            <input className={`input ${errors.nome ? 'border-red-400' : ''}`} {...register('nome', { required: 'Nome obrigatório' })} placeholder="João da Silva" />
            {errors.nome && <p className="text-xs text-red-500 mt-1">{errors.nome.message}</p>}
          </div>
          <div>
            <label className="label">E-mail</label>
            <input type="email" className={`input ${errors.email ? 'border-red-400' : ''}`} {...register('email', { required: 'Email obrigatório' })} placeholder="joao@empresa.com" />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
          </div>
          {!editingUser && (
            <div>
              <label className="label">Senha</label>
              <input type="password" className={`input ${errors.senha ? 'border-red-400' : ''}`} {...register('senha', { required: 'Senha obrigatória', minLength: { value: 6, message: 'Mínimo 6 caracteres' } })} placeholder="••••••••" />
              {errors.senha && <p className="text-xs text-red-500 mt-1">{errors.senha.message}</p>}
            </div>
          )}
          <div>
            <label className="label">Perfil</label>
            <select className="input" {...register('role', { required: true })}>
              <option value="VENDEDOR">Vendedor</option>
              <option value="GERENTE">Gerente</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary flex-1 justify-center">Cancelar</button>
            <button type="submit" disabled={createMutation.isPending} className="btn-primary flex-1 justify-center">
              {createMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</> : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal isOpen={resetModalOpen} onClose={() => { setResetModalOpen(false); resetPwForm(); }} title="Redefinir Senha" size="sm">
        <form onSubmit={handleReset(onResetPassword)} className="space-y-4">
          <div>
            <label className="label">Nova senha</label>
            <input type="password" className={`input ${resetErrors.novaSenha ? 'border-red-400' : ''}`} {...registerReset('novaSenha', { required: true, minLength: { value: 6, message: 'Mínimo 6 caracteres' } })} placeholder="••••••••" />
            {resetErrors.novaSenha && <p className="text-xs text-red-500 mt-1">{resetErrors.novaSenha.message}</p>}
          </div>
          <div>
            <label className="label">Confirmar nova senha</label>
            <input type="password" className={`input ${resetErrors.confirmarSenha ? 'border-red-400' : ''}`} {...registerReset('confirmarSenha', {
              required: true,
              validate: (v) => v === watch('novaSenha') || 'Senhas não conferem',
            })} placeholder="••••••••" />
            {resetErrors.confirmarSenha && <p className="text-xs text-red-500 mt-1">{resetErrors.confirmarSenha.message}</p>}
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => { setResetModalOpen(false); resetPwForm(); }} className="btn-secondary flex-1 justify-center">Cancelar</button>
            <button type="submit" disabled={resetPasswordMutation.isPending} className="btn-primary flex-1 justify-center">
              {resetPasswordMutation.isPending ? 'Redefinindo...' : 'Redefinir'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Toggle Confirm */}
      <ConfirmDialog
        isOpen={!!toggleConfirm}
        onClose={() => setToggleConfirm(null)}
        onConfirm={() => toggleConfirm && toggleMutation.mutate(toggleConfirm.id)}
        title={toggleConfirm?.ativo ? 'Desativar usuário' : 'Ativar usuário'}
        message={`Tem certeza que deseja ${toggleConfirm?.ativo ? 'desativar' : 'ativar'} o usuário ${toggleConfirm?.nome}?`}
        confirmText={toggleConfirm?.ativo ? 'Desativar' : 'Ativar'}
        confirmVariant={toggleConfirm?.ativo ? 'danger' : 'primary'}
        loading={toggleMutation.isPending}
      />
    </div>
  );
}
