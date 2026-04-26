import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Package, TrendingDown, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { StatCard } from '../components/ui/StatCard';

interface LowStockProduct {
  id: string;
  nome: string;
  quantidade: number;
  estoqueMinimo: number;
  sku: string;
}

export function Stock() {
  const { data: lowStock, isLoading } = useQuery<LowStockProduct[]>({
    queryKey: ['low-stock'],
    queryFn: () => api.get('/products/low-stock').then((r) => r.data),
  });

  const { data: productsData } = useQuery({
    queryKey: ['products-summary'],
    queryFn: () => api.get('/products?limit=100').then((r) => r.data),
  });

  const products = productsData?.data || [];
  const totalActive = products.filter((p: { ativo: boolean }) => p.ativo).length;
  const totalLowStock = lowStock?.length || 0;
  const totalOutOfStock = products.filter((p: { quantidade: number }) => p.quantidade === 0).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Controle de Estoque</h1>
        <p className="text-sm text-gray-500 mt-1">Monitore os níveis de estoque dos produtos</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Produtos Ativos"
          value={totalActive}
          icon={Package}
          iconColor="text-blue-600"
          iconBg="bg-blue-100"
        />
        <StatCard
          title="Estoque Baixo"
          value={totalLowStock}
          icon={TrendingDown}
          iconColor="text-amber-600"
          iconBg="bg-amber-100"
          subtitle="Abaixo do mínimo"
        />
        <StatCard
          title="Sem Estoque"
          value={totalOutOfStock}
          icon={AlertTriangle}
          iconColor="text-red-600"
          iconBg="bg-red-100"
        />
      </div>

      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          <h3 className="font-semibold text-gray-900">Produtos com Estoque Baixo</h3>
          {totalLowStock > 0 && (
            <span className="badge-yellow">{totalLowStock} produtos</span>
          )}
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-gray-400">Carregando...</div>
        ) : totalLowStock === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <p className="font-medium text-gray-900">Todos os produtos estão em estoque adequado</p>
            <p className="text-sm text-gray-400 mt-1">Nenhum produto abaixo do nível mínimo</p>
          </div>
        ) : (
          <div className="space-y-3">
            {lowStock?.map((product) => {
              const percentage = Math.min((product.quantidade / product.estoqueMinimo) * 100, 100);
              const isOut = product.quantidade === 0;

              return (
                <div key={product.id} className={`p-4 rounded-xl border ${isOut ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-gray-900">{product.nome}</p>
                      <p className="text-xs text-gray-500">SKU: {product.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${isOut ? 'text-red-600' : 'text-amber-600'}`}>
                        {product.quantidade} un
                      </p>
                      <p className="text-xs text-gray-500">Mín: {product.estoqueMinimo} un</p>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${isOut ? 'bg-red-500' : 'bg-amber-500'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All products overview */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Visão Geral do Estoque</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left font-medium text-gray-600">Produto</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">SKU</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Qtd Atual</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Qtd Mínima</th>
                <th className="px-4 py-3 text-center font-medium text-gray-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {products.slice(0, 20).map((p: { id: string; nome: string; sku: string; quantidade: number; estoqueMinimo: number }) => {
                const isLow = p.quantidade <= p.estoqueMinimo;
                const isOut = p.quantidade === 0;
                return (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{p.nome}</td>
                    <td className="px-4 py-3 text-gray-500">{p.sku}</td>
                    <td className="px-4 py-3 text-center font-medium">{p.quantidade}</td>
                    <td className="px-4 py-3 text-center text-gray-500">{p.estoqueMinimo}</td>
                    <td className="px-4 py-3 text-center">
                      {isOut ? (
                        <span className="badge-red">Sem estoque</span>
                      ) : isLow ? (
                        <span className="badge-yellow">Estoque baixo</span>
                      ) : (
                        <span className="badge-green">OK</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
