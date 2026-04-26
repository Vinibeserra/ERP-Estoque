import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, XCircle } from 'lucide-react';
import api from '../services/api';
import { Sale, PaginatedResponse } from '../types';
import { Table, Pagination } from '../components/ui/Table';
import { SaleStatusBadge, PaymentBadge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDateTime } from '../utils/format';
import { toast } from '../store/toastStore';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';

export function Sales() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const canCancel = user?.role !== 'VENDEDOR';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cancelConfirm, setCancelConfirm] = useState<Sale | null>(null);

  const { data, isLoading } = useQuery<PaginatedResponse<Sale>>({
    queryKey: ['sales', page, startDate, endDate],
    queryFn: () =>
      api.get('/sales', {
        params: { page, limit: 10, startDate: startDate || undefined, endDate: endDate || undefined },
      }).then((r) => r.data),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/sales/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Venda cancelada com sucesso!');
      setCancelConfirm(null);
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) toast.error(err.response?.data?.message || 'Erro ao cancelar venda');
    },
  });

  const columns = [
    {
      key: 'id', label: 'Venda', render: (s: Sale) => (
        <div>
          <p className="font-mono text-xs text-gray-500">#{s.id.slice(0, 8).toUpperCase()}</p>
          <p className="text-xs text-gray-400">{formatDateTime(s.createdAt)}</p>
        </div>
      ),
    },
    { key: 'client', label: 'Cliente', render: (s: Sale) => s.client?.nome || <span className="text-gray-400">Sem cliente</span> },
    { key: 'user', label: 'Vendedor', render: (s: Sale) => s.user?.nome || '-' },
    { key: 'total', label: 'Total', render: (s: Sale) => <span className="font-semibold text-gray-900">{formatCurrency(s.total)}</span> },
    { key: 'metodoPagamento', label: 'Pagamento', render: (s: Sale) => <PaymentBadge method={s.metodoPagamento} /> },
    { key: 'status', label: 'Status', render: (s: Sale) => <SaleStatusBadge status={s.status} /> },
    {
      key: 'actions', label: 'Ações', render: (s: Sale) => (
        <div className="flex items-center gap-1">
          <button onClick={() => navigate(`/vendas/${s.id}`)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg" title="Ver detalhes">
            <Eye className="w-4 h-4" />
          </button>
          {canCancel && s.status !== 'CANCELADA' && (
            <button onClick={() => setCancelConfirm(s)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" title="Cancelar venda">
              <XCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendas</h1>
          <p className="text-sm text-gray-500 mt-1">Histórico e gestão de vendas</p>
        </div>
        <button onClick={() => navigate('/vendas/nova')} className="btn-primary">
          <Plus className="w-4 h-4" />
          Nova Venda
        </button>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Buscar..." className="input pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <input type="date" className="input w-full sm:w-40" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <input type="date" className="input w-full sm:w-40" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>

        <Table columns={columns} data={data?.data || []} loading={isLoading} keyExtractor={(s) => s.id} emptyMessage="Nenhuma venda encontrada" />
        <Pagination page={page} totalPages={data?.totalPages || 1} total={data?.total || 0} onPageChange={setPage} />
      </div>

      <ConfirmDialog
        isOpen={!!cancelConfirm}
        onClose={() => setCancelConfirm(null)}
        onConfirm={() => cancelConfirm && cancelMutation.mutate(cancelConfirm.id)}
        title="Cancelar venda"
        message="Tem certeza que deseja cancelar esta venda? O estoque será restaurado automaticamente."
        confirmText="Cancelar Venda"
        loading={cancelMutation.isPending}
      />
    </div>
  );
}
