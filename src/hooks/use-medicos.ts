import { api } from '@/lib/api';
import type { Medico } from '@/lib/tipos';

import { useDadosComCache } from './use-dados-com-cache';

const buscarMedicos = () => api<Medico[]>('/api/medicos');

// Lista de médicos (com cache offline).
export function useMedicos() {
  const r = useDadosComCache<Medico[]>('medicos', buscarMedicos);
  return { ...r, medicos: r.dados ?? [] };
}

export function useMedico(id: number) {
  const r = useMedicos();
  return { ...r, medico: r.medicos.find((m) => m.id === id) ?? null };
}
