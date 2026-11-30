// Minhas consultas: próximas e histórico (FlatList, puxar para atualizar, cache offline).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { AvisoOffline } from '@/components/aviso-offline';
import { CartaoConsulta } from '@/components/cartao-consulta';
import { Botao, Carregando, Chip, Vazio } from '@/components/ui';
import { useConsultas } from '@/hooks/use-consultas';
import { cores, espaco, fontes } from '@/lib/tema';

export default function Consultas() {
  const router = useRouter();
  const { proximas, historico, carregando, atualizando, atualizar, erro, salvoEm, consultas } = useConsultas();
  const [aba, setAba] = useState<'proximas' | 'historico'>('proximas');
  const lista = aba === 'proximas' ? proximas : historico;

  if (carregando && !consultas.length) return <Carregando texto="Buscando suas consultas…" />;

  return (
    <FlatList
      data={lista}
      keyExtractor={(c) => c.protocolo}
      contentContainerStyle={{ padding: espaco.l, gap: espaco.m, paddingBottom: espaco.xxl }}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => atualizar(true)} tintColor={cores.verde} colors={[cores.verde]} />}
      ListHeaderComponent={
        <View style={{ gap: espaco.m, marginBottom: espaco.s }}>
          <AvisoOffline salvoEm={salvoEm} erro={erro} />
          <View style={{ flexDirection: 'row', gap: espaco.s }}>
            <Chip texto={`Próximas (${proximas.length})`} ativo={aba === 'proximas'} onPress={() => setAba('proximas')} />
            <Chip texto={`Histórico (${historico.length})`} ativo={aba === 'historico'} onPress={() => setAba('historico')} />
          </View>
          <Text style={st.dica}>Puxe para baixo para atualizar. Toque numa consulta para ver o QR Code.</Text>
        </View>
      }
      ListEmptyComponent={aba === 'proximas' ? (
        <Vazio icone="calendar-outline" titulo="Você ainda não tem consultas marcadas">
          <Botao titulo="Agendar consulta" icone="add" onPress={() => router.push('/medicos')} estilo={{ marginTop: espaco.s }} />
        </Vazio>
      ) : <Vazio icone="time-outline" titulo="Nenhuma consulta no histórico" />}
      renderItem={({ item }) => (
        <CartaoConsulta c={item} onPress={() => router.push({ pathname: '/consulta/[protocolo]', params: { protocolo: item.protocolo } })} />
      )}
    />
  );
}

const st = StyleSheet.create({
  dica: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave },
});
