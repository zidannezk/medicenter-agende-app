// Faixa que aparece quando o celular está sem internet (modo offline).
import { useRede } from '@/hooks/use-rede';
import { quandoSalvo } from '@/lib/formato';

import { Aviso } from './ui';

export function AvisoOffline({ salvoEm, erro }: { salvoEm?: number | null; erro?: string | null }) {
  const { online } = useRede();
  if (!online) {
    return <Aviso tipo="alerta" texto={salvoEm ? `Sem internet: mostrando dados salvos em ${quandoSalvo(salvoEm)}.` : 'Sem internet. Conecte-se para carregar os dados.'} />;
  }
  if (erro && salvoEm) return <Aviso tipo="alerta" texto={`${erro} Mostrando dados salvos em ${quandoSalvo(salvoEm)}.`} />;
  if (erro) return <Aviso tipo="erro" texto={erro} />;
  return null;
}
