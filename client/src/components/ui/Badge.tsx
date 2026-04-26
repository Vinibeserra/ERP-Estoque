import { Role, SaleStatus, PaymentMethod } from '../../types';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'green' | 'red' | 'yellow' | 'blue' | 'gray' | 'purple';
}

const variants = {
  green: 'bg-green-100 text-green-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  blue: 'bg-blue-100 text-blue-700',
  gray: 'bg-gray-100 text-gray-700',
  purple: 'bg-purple-100 text-purple-700',
};

export function Badge({ children, variant = 'gray' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]}`}>
      {children}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  const config = {
    ADMIN: { label: 'Admin', variant: 'purple' as const },
    GERENTE: { label: 'Gerente', variant: 'blue' as const },
    VENDEDOR: { label: 'Vendedor', variant: 'gray' as const },
  };
  const { label, variant } = config[role];
  return <Badge variant={variant}>{label}</Badge>;
}

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  const config = {
    CONCLUIDA: { label: 'Concluída', variant: 'green' as const },
    PENDENTE: { label: 'Pendente', variant: 'yellow' as const },
    CANCELADA: { label: 'Cancelada', variant: 'red' as const },
  };
  const { label, variant } = config[status];
  return <Badge variant={variant}>{label}</Badge>;
}

export function PaymentBadge({ method }: { method: PaymentMethod }) {
  const labels = {
    PIX: 'Pix',
    CARTAO: 'Cartão',
    DINHEIRO: 'Dinheiro',
    BOLETO: 'Boleto',
  };
  return <Badge variant="blue">{labels[method]}</Badge>;
}
