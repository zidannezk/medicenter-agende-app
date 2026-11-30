// Corpo clínico: busca, filtro por especialidade e lista (FlatList) com cache offline.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AvisoOffline } from '@/components/aviso-offline';
import { Carregando, Chip, Vazio } from '@/components/ui';
import { useMedicos } from '@/hooks/use-medicos';
import { brl } from '@/lib/formato';
import { cores, espaco, fontes, raio, sombra } from '@/lib/tema';
import type { Medico } from '@/lib/tipos';

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Medicos() {
  const router = useRouter();
  const { medicos, carregando, atualizando, atualizar, erro, salvoEm } = useMedicos();
  const [busca, setBusca] = useState('');
  const [esp, setEsp] = useState<string | null>(null);

  const especialidades = useMemo(() => [...new Set(medicos.map((m) => m.esp))], [medicos]);
  const filtrados = useMemo(() => medicos.filter((m) =>
    (!esp || m.esp === esp) && (!busca || semAcento(m.nome + ' ' + m.esp).includes(semAcento(busca)))), [medicos, esp, busca]);

  if (carregando && !medicos.length) return <Carregando texto="Buscando o corpo clínico…" />;

  return (
    <FlatList
      data={filtrados}
      keyExtractor={(m) => String(m.id)}
      contentContainerStyle={{ padding: espaco.l, gap: espaco.m, paddingBottom: espaco.xxl }}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => atualizar(true)} tintColor={cores.verde} colors={[cores.verde]} />}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: espaco.m, marginBottom: espaco.s }}>
          <AvisoOffline salvoEm={salvoEm} erro={erro} />
          <View style={st.busca}>
            <Ionicons name="search" size={18} color={cores.suave} />
            <TextInput value={busca} onChangeText={setBusca} placeholder="Buscar por nome ou especialidade" placeholderTextColor="#8a9a90" style={st.buscaCampo} returnKeyType="search" />
            {busca ? <Pressable onPress={() => setBusca('')} hitSlop={10}><Ionicons name="close-circle" size={18} color={cores.suave} /></Pressable> : null}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espaco.s }}>
            <Chip texto="Todas" ativo={!esp} onPress={() => setEsp(null)} />
            {especialidades.map((e) => <Chip key={e} texto={e} ativo={esp === e} onPress={() => setEsp(esp === e ? null : e)} />)}
          </ScrollView>
          <Text style={st.contagem}>{filtrados.length} {filtrados.length === 1 ? 'profissional' : 'profissionais'}</Text>
        </View>
      }
      ListEmptyComponent={<Vazio icone="search" titulo="Nenhum profissional encontrado" texto="Tente outro nome ou especialidade." />}
      renderItem={({ item }) => <CartaoMedico m={item} onPress={() => router.push({ pathname: '/medico/[id]', params: { id: String(item.id) } })} />}
    />
  );
}

function CartaoMedico({ m, onPress }: { m: Medico; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [st.cartao, pressed && { opacity: 0.9 }]}>
      <View style={st.avatar}><Text style={st.avatarTexto}>{m.nome.replace(/^Dra?\.\s*/, '').charAt(0)}</Text></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={st.esp} numberOfLines={1}>{m.esp}</Text>
        <Text style={st.nome}>{m.nome}</Text>
        <Text style={st.info}>{m.dias} · {m.hor}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <Text style={st.preco}>{brl(m.preco)}</Text>
        <Ionicons name="chevron-forward" size={20} color={cores.suave} />
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  busca: { flexDirection: 'row', alignItems: 'center', gap: espaco.s, backgroundColor: cores.branco, borderRadius: raio.pilula, borderWidth: 1.5, borderColor: cores.linha, paddingHorizontal: espaco.l, minHeight: 48 },
  buscaCampo: { flex: 1, fontFamily: fontes.texto, fontSize: 16, color: cores.tinta, paddingVertical: 10 },
  contagem: { fontFamily: fontes.textoMedio, fontSize: 13, color: cores.suave },
  cartao: { flexDirection: 'row', alignItems: 'center', gap: espaco.m, backgroundColor: cores.branco, borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, padding: espaco.l, ...sombra },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: cores.escuro, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { fontFamily: fontes.titulo, fontSize: 19, color: cores.verde },
  esp: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.verdeEscuro, textTransform: 'uppercase', letterSpacing: 0.3 },
  nome: { fontFamily: fontes.titulo, fontSize: 16, color: cores.tinta },
  info: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave },
  preco: { fontFamily: fontes.titulo, fontSize: 14, color: cores.tinta },
});
