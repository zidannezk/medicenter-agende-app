// Rascunho salvo no celular: o paciente pode sair da tela (ou ficar sem internet) e continuar depois.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useRascunho<T extends object>(chave: string, inicial: T) {
  const [valor, setValor] = useState<T>(inicial);
  const [pronto, setPronto] = useState(false);
  const [recuperado, setRecuperado] = useState(false);
  const inicialRef = useRef(inicial);

  useEffect(() => {
    AsyncStorage.getItem('rascunho:' + chave).then((bruto) => {
      if (bruto) {
        try {
          setValor({ ...inicialRef.current, ...JSON.parse(bruto) });
          setRecuperado(true);
        } catch { /* rascunho corrompido: ignora */ }
      }
      setPronto(true);
    });
  }, [chave]);

  // Salva 400 ms depois da última alteração (evita gravar a cada letra).
  useEffect(() => {
    if (!pronto) return;
    const t = setTimeout(() => { AsyncStorage.setItem('rascunho:' + chave, JSON.stringify(valor)); }, 400);
    return () => clearTimeout(t);
  }, [chave, valor, pronto]);

  const alterar = useCallback((parte: Partial<T>) => setValor((v) => ({ ...v, ...parte })), []);
  const limpar = useCallback(async () => {
    await AsyncStorage.removeItem('rascunho:' + chave);
    setRecuperado(false);
  }, [chave]);

  return { valor, alterar, limpar, recuperado, pronto };
}
