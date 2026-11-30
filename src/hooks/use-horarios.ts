import { useCallback, useEffect, useState } from 'react';

import { api, mensagemDeErro } from '@/lib/api';

interface Resultado { pedido: string; horarios: string[]; erro: string | null }

// Horários livres de um médico numa data (sempre online: muda a cada agendamento).
// O resultado guarda de qual pedido veio; enquanto não chega o do pedido atual, está carregando.
export function useHorarios(medicoId: number, data: string | null) {
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const pedido = data ? `${medicoId}|${data}|${versao}` : null;

  useEffect(() => {
    if (!pedido || !data) return;
    let ativo = true;
    api<{ horarios: string[] }>(`/api/medicos/${medicoId}/horarios?data=${data}`)
      .then((r) => { if (ativo) setResultado({ pedido, horarios: r.horarios, erro: null }); })
      .catch((e) => { if (ativo) setResultado({ pedido, horarios: [], erro: mensagemDeErro(e) }); });
    return () => { ativo = false; };   // troca de data rápida: ignora a resposta antiga
  }, [pedido, medicoId, data]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  const atual = resultado && resultado.pedido === pedido ? resultado : null;
  return { horarios: atual?.horarios ?? [], carregando: !!pedido && !atual, erro: atual?.erro ?? null, recarregar };
}
