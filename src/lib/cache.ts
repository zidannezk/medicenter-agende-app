// Cache local (modo offline): guarda as últimas respostas da API no AsyncStorage.
// Sem internet, o app mostra esses dados e avisa a hora em que foram salvos.
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ItemCache<T> {
  dados: T;
  salvoEm: number; // Date.now() de quando foi salvo
}

export async function lerCache<T>(chave: string): Promise<ItemCache<T> | null> {
  try {
    const bruto = await AsyncStorage.getItem('cache:' + chave);
    return bruto ? (JSON.parse(bruto) as ItemCache<T>) : null;
  } catch {
    return null;
  }
}

export async function salvarCache<T>(chave: string, dados: T): Promise<number> {
  const salvoEm = Date.now();
  try {
    await AsyncStorage.setItem('cache:' + chave, JSON.stringify({ dados, salvoEm }));
  } catch {
    // sem espaço ou erro de escrita: o app continua funcionando, só sem cache
  }
  return salvoEm;
}

export async function apagarCachesDoUsuario() {
  const chaves = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(chaves.filter((k) => k.startsWith('cache:consultas') || k.startsWith('rascunho:')));
}
