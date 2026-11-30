// Sessão do usuário: login, cadastro, saída e bloqueio por biometria.
// O token fica no SecureStore (armazenamento criptografado do celular), não no AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, ErroApi } from '@/lib/api';
import { apagarCachesDoUsuario } from '@/lib/cache';
import { cancelarTodosLembretes } from '@/lib/notificacoes';
import type { Usuario } from '@/lib/tipos';

const CHAVE_TOKEN = 'mc_token';
const CHAVE_USUARIO = 'sessao:usuario';     // cópia local para abrir o app sem internet
const CHAVE_BIOMETRIA = 'sessao:biometria'; // '1' = pedir digital/rosto ao abrir

interface ValorSessao {
  carregando: boolean;
  token: string | null;
  usuario: Usuario | null;
  bloqueado: boolean;           // sessão salva, aguardando a biometria
  biometriaAtiva: boolean;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  cadastrar: (nome: string, email: string, senha: string) => Promise<Usuario>;
  sair: () => Promise<void>;
  desbloquear: () => Promise<boolean>;
  definirBiometria: (ligar: boolean) => Promise<string | null>; // devolve mensagem de erro ou null
}

const Contexto = createContext<ValorSessao | null>(null);

export function biometriaDisponivel() {
  return Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()])
    .then(([hw, cad]) => hw && cad)
    .catch(() => false);
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [bloqueado, setBloqueado] = useState(false);
  const [biometriaAtiva, setBiometriaAtiva] = useState(false);

  // Ao abrir o app: recupera a sessão salva e confere com o servidor (se houver internet).
  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [t, u, b] = await Promise.all([
          SecureStore.getItemAsync(CHAVE_TOKEN),
          AsyncStorage.getItem(CHAVE_USUARIO),
          AsyncStorage.getItem(CHAVE_BIOMETRIA),
        ]);
        if (!ativo) return;
        const bio = b === '1';
        setBiometriaAtiva(bio);
        if (t && u) {
          setToken(t);
          setUsuario(JSON.parse(u));
          if (bio) setBloqueado(true);
          api<Usuario>('/api/me', { token: t, timeoutMs: 20000 })
            .then(async (atual) => {
              if (!ativo) return;
              setUsuario(atual);
              await AsyncStorage.setItem(CHAVE_USUARIO, JSON.stringify(atual));
            })
            .catch(async (e) => {
              // 401 = sessão expirou no servidor. Sem internet: continua com os dados salvos (modo offline).
              if (e instanceof ErroApi && e.status === 401 && ativo) await limparSessao();
            });
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => { ativo = false; };
  }, []);

  const guardarSessao = async (t: string, u: Usuario) => {
    await SecureStore.setItemAsync(CHAVE_TOKEN, t);
    await AsyncStorage.setItem(CHAVE_USUARIO, JSON.stringify(u));
    setToken(t);
    setUsuario(u);
    setBloqueado(false);
  };

  async function limparSessao() {
    await SecureStore.deleteItemAsync(CHAVE_TOKEN).catch(() => {});
    await AsyncStorage.multiRemove([CHAVE_USUARIO, CHAVE_BIOMETRIA]);
    await apagarCachesDoUsuario();
    await cancelarTodosLembretes().catch(() => {});
    setToken(null);
    setUsuario(null);
    setBloqueado(false);
    setBiometriaAtiva(false);
  }

  const entrar = useCallback(async (email: string, senha: string) => {
    const r = await api<{ token: string; usuario: Usuario }>('/api/login', { metodo: 'POST', corpo: { email, senha } });
    const completo = await api<Usuario>('/api/me', { token: r.token }).catch(() => r.usuario);
    await guardarSessao(r.token, completo);
    return completo;
  }, []);

  const cadastrar = useCallback(async (nome: string, email: string, senha: string) => {
    const r = await api<{ token: string; usuario: Usuario }>('/api/cadastro', { metodo: 'POST', corpo: { nome, email, senha } });
    await guardarSessao(r.token, r.usuario);
    return r.usuario;
  }, []);

  const sair = useCallback(async () => {
    if (token) api('/api/logout', { metodo: 'POST', token, timeoutMs: 8000 }).catch(() => {});
    await limparSessao();
  }, [token]);

  const desbloquear = useCallback(async () => {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Entrar no MedicenterAgende',
      cancelLabel: 'Cancelar',
      fallbackLabel: 'Usar senha do celular',
    });
    if (r.success) setBloqueado(false);
    return r.success;
  }, []);

  const definirBiometria = useCallback(async (ligar: boolean) => {
    if (ligar) {
      if (!(await biometriaDisponivel())) return 'Este celular não tem digital ou reconhecimento facial cadastrado.';
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirme para ativar a biometria' });
      if (!r.success) return 'A biometria não foi confirmada.';
    }
    await AsyncStorage.setItem(CHAVE_BIOMETRIA, ligar ? '1' : '0');
    setBiometriaAtiva(ligar);
    return null;
  }, []);

  const valor = useMemo(
    () => ({ carregando, token, usuario, bloqueado, biometriaAtiva, entrar, cadastrar, sair, desbloquear, definirBiometria }),
    [carregando, token, usuario, bloqueado, biometriaAtiva, entrar, cadastrar, sair, desbloquear, definirBiometria],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao() {
  const v = useContext(Contexto);
  if (!v) throw new Error('useSessao precisa estar dentro de <SessaoProvider>');
  return v;
}
