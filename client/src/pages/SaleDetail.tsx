import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Package, User, CreditCard, Calendar } from 'lucide-react';
import api from '../services/api';
import { Sale } from '../types';
import { SaleStatusBadge, PaymentBadge } from '../components/ui/Badge';
import { formatCurrency, formatDateTime } from '../utils/format';

export function SaleDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: sale, isLoading } = useQuery<Sale>({
    queryKey: ['sale', id],
    queryFn: () => api.get(`/sales/${id}`).then((r) => r.data),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="text-center py-24 text-gray-400">
        <p>Venda não encontrada</p>
        <button onClick={() => navigate('/vendas')} className="btn-secondary mt-4">
          <ArrowLeft className="w-4 h-4" />
          Voltar às Vendas
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/vendas')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Venda #{sale.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-sm text-gray-500">{formatDateTime(sale.createdAt)}</p>
        </div>
        <div className="ml-auto flex gap-2">
          <SaleStatusBadge status={sale.status} />
          <PaymentBadge method={sale.metodoPagamento} />
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card flex items-start gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <User className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Cliente</p>
            <p className="font-medium text-gray-900">{sale.client?.nome || 'Não identificado'}</p>
          </div>
        </div>
        <div className="card flex items-start gap-3">
          <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <User className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Vendedor</p>
            <p className="font-medium text-gray-900">{sale.user?.nome || '-'}</p>
          </div>
        </div>
        <div className="card flex items-start gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Total</p>
            <p className="font-bold text-xl text-green-600">{formatCurrency(sale.total)}</p>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-primary-600" />
          Itens da Venda
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left font-medium text-gray-600">Produto</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Preço Unit.</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Qtd</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item) => (
                <tr key={item.id} className="border-b border-gray-100">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{item.product?.nome}</p>
                    <p className="text-xs text-gray-400">{item.product?.sku}</p>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{formatCurrency(item.preco)}</td>
                  <td className="px-4 py-3 text-center text-gray-700">{item.quantidade}</td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatCurrency(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="border-t border-gray-200 pt-4 mt-2 space-y-2 max-w-xs ml-auto">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Subtotal</span>
            <span>{formatCurrency(Number(sale.total) + Number(sale.desconto))}</span>
          </div>
          {Number(sale.desconto) > 0 && (
            <div className="flex justify-between text-sm text-red-600">
              <span>Desconto</span>
              <span>-{formatCurrency(sale.desconto)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-gray-900 text-lg">
            <span>Total</span>
            <span className="text-green-600">{formatCurrency(sale.total)}</span>
          </div>
        </div>
      </div>

      {sale.observacao && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-2">Observações</h3>
          <p className="text-gray-600 text-sm">{sale.observacao}</p>
        </div>
      )}
    </div>
  );
}
