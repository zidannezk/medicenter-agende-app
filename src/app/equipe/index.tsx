// Área da equipe: médico vê a própria agenda; recepção vê todas e avisa os pacientes; administrador só visualiza.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { AvisoOffline } from '@/components/aviso-offline';
import { CartaoAgendamento } from '@/components/cartao-agendamento';
import { Carregando, Chip, Vazio } from '@/components/ui';
import { useSessao } from '@/contexts/sessao';
import { useDadosComCache } from '@/hooks/use-dados-com-cache';
import { api } from '@/lib/api';
import { hojeISO, isoDeData } from '@/lib/formato';
import { cores, espaco, fontes, raio } from '@/lib/tema';
import type { AgendamentoEquipe } from '@/lib/tipos';

const PERIODOS = [
  { chave: 'hoje', titulo: 'Hoje', dias: 0 },
  { chave: '7', titulo: '7 dias', dias: 7 },
  { chave: '30', titulo: '30 dias', dias: 30 },
] as const;

const somarDias = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDeData(d); };

export default function AreaEquipe() {
  const router = useRouter();
  const { usuario, token, sair } = useSessao();
  const perfil = usuario?.perfil ?? 'Médico';
  const recepcao = perfil === 'Recepcionista';
  const [aba, setAba] = useState<'agenda' | 'avisos'>('agenda');
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]>(PERIODOS[1]);

  const buscarAgenda = useCallback(
    () => api<AgendamentoEquipe[]>(`/api/equipe/agendamentos?de=${hojeISO()}&ate=${somarDias(periodo.dias)}`, { token }),
    [token, periodo],
  );
  const agenda = useDadosComCache<AgendamentoEquipe[]>(usuario ? `equipe:${usuario.email}:${periodo.chave}` : null, buscarAgenda);

  const buscarAvisos = useCallback(() => api<AgendamentoEquipe[]>('/api/equipe/avisos', { token }), [token]);
  const avisos = useDadosComCache<AgendamentoEquipe[]>(recepcao && usuario ? `equipe:${usuario.email}:avisos` : null, buscarAvisos);

  const lista = useMemo(() => (aba === 'avisos' ? avisos.dados : agenda.dados) ?? [], [aba, avisos.dados, agenda.dados]);
  const atual = aba === 'avisos' ? avisos : agenda;
  const recarregarTudo = useCallback(() => { agenda.atualizar(); if (recepcao) avisos.atualizar(); }, [agenda, avisos, recepcao]);

  const contagem = useMemo(() => {
    const dados = agenda.dados ?? [];
    return { pend: dados.filter((a) => a.status === 'pendente').length, conf: dados.filter((a) => a.status === 'confirmado').length };
  }, [agenda.dados]);

  const confirmarSaida = () => Alert.alert('Sair da conta?', '', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: sair }]);

  return (
    <>
      <Stack.Screen options={{
        title: perfil === 'Médico' ? 'Minha agenda' : 'Agenda da clínica',
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: 18 }}>
            {perfil !== 'Administrador' ? (
              <Pressable onPress={() => router.push('/equipe/scanner')} hitSlop={10} accessibilityLabel="Ler QR Code da consulta">
                <Ionicons name="qr-code" size={22} color={cores.branco} />
              </Pressable>
            ) : null}
            <Pressable onPress={confirmarSaida} hitSlop={10} accessibilityLabel="Sair"><Ionicons name="log-out-outline" size={24} color={cores.branco} /></Pressable>
          </View>
        ),
      }} />
      {atual.carregando && !atual.dados ? <Carregando texto="Carregando a agenda…" /> : (
        <FlatList
          data={lista}
          keyExtractor={(a) => a.protocolo}
          contentContainerStyle={{ padding: espaco.l, gap: espaco.m, paddingBottom: espaco.xxl }}
          refreshControl={<RefreshControl refreshing={atual.atualizando} onRefresh={() => atual.atualizar(true)} tintColor={cores.verde} colors={[cores.verde]} />}
          ListHeaderComponent={
            <View style={{ gap: espaco.m, marginBottom: espaco.s }}>
              <View style={st.boasVindas}>
                <Text style={st.perfil}>{perfil}</Text>
                <Text style={st.nome}>{usuario?.nome}</Text>
                <View style={st.contadores}>
                  <Text style={st.contador}><Text style={st.contadorNum}>{contagem.pend}</Text> aguardando</Text>
                  <Text style={st.contador}><Text style={st.contadorNum}>{contagem.conf}</Text> confirmadas</Text>
                </View>
                {perfil === 'Administrador' ? <View style={st.soLeitura}><Text style={st.soLeituraTexto}>Somente visualização</Text></View> : null}
              </View>
              <AvisoOffline salvoEm={atual.salvoEm} erro={atual.erro} />
              {recepcao ? (
                <View style={{ flexDirection: 'row', gap: espaco.s }}>
                  <Chip texto="Agenda" ativo={aba === 'agenda'} onPress={() => setAba('agenda')} />
                  <Chip texto={`Avisar pacientes (${avisos.dados?.length ?? 0})`} ativo={aba === 'avisos'} onPress={() => setAba('avisos')} />
                </View>
              ) : null}
              {aba === 'agenda' ? (
                <View style={{ flexDirection: 'row', gap: espaco.s }}>
                  {PERIODOS.map((p) => <Chip key={p.chave} texto={p.titulo} ativo={periodo.chave === p.chave} onPress={() => setPeriodo(p)} />)}
                </View>
              ) : (
                <Text style={st.dica}>Consultas confirmadas ou canceladas que o paciente ainda não recebeu aviso. O WhatsApp abre com a mensagem pronta.</Text>
              )}
            </View>
          }
          ListEmptyComponent={aba === 'avisos'
            ? <Vazio icone="checkmark-done-circle" titulo="Tudo em dia" texto="Nenhum paciente aguardando aviso." />
            : <Vazio icone="calendar-outline" titulo="Nenhum agendamento no período" texto="Puxe para baixo para atualizar." />}
          renderItem={({ item }) => <CartaoAgendamento a={item} perfil={perfil} token={token} aoMudar={recarregarTudo} />}
        />
      )}
    </>
  );
}

const st = StyleSheet.create({
  boasVindas: { backgroundColor: cores.escuro, borderRadius: raio.l, padding: espaco.l, gap: 2 },
  perfil: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.verde, textTransform: 'uppercase', letterSpacing: 0.5 },
  nome: { fontFamily: fontes.titulo, fontSize: 20, color: cores.branco },
  contadores: { flexDirection: 'row', gap: espaco.l, marginTop: espaco.s },
  contador: { fontFamily: fontes.texto, fontSize: 13.5, color: cores.claroNoEscuro },
  contadorNum: { fontFamily: fontes.tituloForte, fontSize: 17, color: cores.branco },
  soLeitura: { alignSelf: 'flex-start', backgroundColor: cores.azulFundo, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: espaco.s },
  soLeituraTexto: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.azul },
  dica: { fontFamily: fontes.texto, fontSize: 13.5, color: cores.suave, lineHeight: 19 },
});
