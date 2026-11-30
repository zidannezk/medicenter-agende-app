import { useCallback, useEffect, useMemo } from 'react';

import { useSessao } from '@/contexts/sessao';
import { api } from '@/lib/api';
import { cancelarLembretes } from '@/lib/notificacoes';
import type { Consulta } from '@/lib/tipos';

import { useDadosComCache } from './use-dados-com-cache';

// Consultas do paciente logado (com cache offline).
export function useConsultas() {
  const { token, usuario } = useSessao();
  const buscar = useCallback(() => api<Consulta[]>('/api/minhas-consultas', { token }), [token]);
  const r = useDadosComCache<Consulta[]>(usuario ? 'consultas:' + usuario.email : null, buscar);
  const consultas = useMemo(() => r.dados ?? [], [r.dados]);

  const proximas = useMemo(
    () => consultas
      .filter((c) => !c.passada && (c.status === 'pendente' || c.status === 'confirmado'))
      .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)),
    [consultas],
  );
  const historico = useMemo(() => consultas.filter((c) => !proximas.includes(c)), [consultas, proximas]);

  // Se a clínica cancelou uma consulta, remove os lembretes que estavam agendados para ela.
  useEffect(() => {
    consultas.filter((c) => c.status === 'cancelado').forEach((c) => { cancelarLembretes(c.protocolo); });
  }, [consultas]);

  return { ...r, consultas, proximas, historico };
}
