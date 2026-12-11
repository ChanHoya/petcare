import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { RiskLevel } from '../types/petcare';

interface RiskBadgeProps {
  level: RiskLevel;
  label?: string;
  size?: 'sm' | 'md';
}

const DEFAULT_LABELS: Record<RiskLevel, string> = {
  1: '1단계 · 일반 관찰',
  2: '2단계 · 주의 필요',
  3: '3단계 · 신속한 진료 필요',
};

export function RiskBadge({ level, label, size = 'md' }: RiskBadgeProps) {
  const badgeClass = level === 3 ? 'badge-danger' : level === 2 ? 'badge-warn' : 'badge-safe';
  const Icon = level === 3 ? AlertOctagon : level === 2 ? AlertTriangle : CheckCircle2;
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${badgeClass} ${padding}`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
      <span>{label ?? DEFAULT_LABELS[level]}</span>
    </span>
  );
}
