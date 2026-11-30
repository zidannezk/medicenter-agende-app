// Custom Hook genérico: busca dados na API e guarda uma cópia local.
// 1) mostra na hora o que está salvo no celular (funciona offline);
// 2) busca a versão nova no servidor e atualiza a tela e o cache.
// O estado fica "carimbado" com a chave: ao trocar de chave (ex.: outro período da agenda)
// os dados antigos somem e a tela mostra carregando, sem setState dentro do efeito.
import { useCallback, useEffect, useRef, useState } from 'react';

import { mensagemDeErro } from '@/lib/api';
import { lerCache, salvarCache } from '@/lib/cache';

interface Estado<T> { chave: string | null; dados: T | null; salvoEm: number | null; doCache: boolean; pronto: boolean }

export function useDadosComCache<T>(chave: string | null, buscar: () => Promise<T>) {
  const [estado, setEstado] = useState<Estado<T>>({ chave: null, dados: null, salvoEm: null, doCache: false, pronto: false });
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<{ chave: string; texto: string } | null>(null);
  const buscarRef = useRef(buscar);
  useEffect(() => { buscarRef.current = buscar; }, [buscar]);

  const atualizar = useCallback(async (puxou = false) => {
    if (!chave) return;
    if (puxou) setAtualizando(true);
    try {
      const novo = await buscarRef.current();
      const salvoEm = await salvarCache(chave, novo);
      setEstado({ chave, dados: novo, salvoEm, doCache: false, pronto: true });
      setErro(null);
    } catch (e) {
      setErro({ chave, texto: mensagemDeErro(e) });
      setEstado((s) => (s.chave === chave ? { ...s, pronto: true } : { chave, dados: null, salvoEm: null, doCache: false, pronto: true }));
    } finally {
      setAtualizando(false);
    }
  }, [chave]);

  useEffect(() => {
    if (!chave) return;
    let ativo = true;
    lerCache<T>(chave).then((c) => {
      if (!ativo) return;
      if (c) setEstado({ chave, dados: c.dados, salvoEm: c.salvoEm, doCache: true, pronto: true });
      atualizar();
    });
    return () => { ativo = false; };   // cleanup: não atualiza estado de uma tela que já saiu
  }, [chave, atualizar]);

  const daChave = estado.chave === chave;
  const setDados = useCallback((d: T) => setEstado((s) => ({ ...s, chave, dados: d })), [chave]);
  return {
    dados: daChave ? estado.dados : null,
    carregando: !!chave && !(daChave && estado.pronto),
    atualizando,
    erro: erro && erro.chave === chave ? erro.texto : null,
    salvoEm: daChave ? estado.salvoEm : null,
    doCache: daChave && estado.doCache,
    atualizar,
    setDados,
  };
}
