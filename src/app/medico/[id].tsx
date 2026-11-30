// Detalhe do médico.
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AvisoOffline } from '@/components/aviso-offline';
import { Botao, Cartao, Carregando, Linha, Vazio } from '@/components/ui';
import { useMedico } from '@/hooks/use-medicos';
import { useRede } from '@/hooks/use-rede';
import { brl } from '@/lib/formato';
import { cores, espaco, fontes } from '@/lib/tema';

export default function DetalheMedico() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { online } = useRede();
  const { medico, carregando, erro, salvoEm } = useMedico(Number(id));

  if (carregando && !medico) return <Carregando />;
  if (!medico) return <View style={{ padding: espaco.l }}><Vazio icone="alert-circle" titulo="Médico não encontrado" texto={erro ?? undefined} /></View>;

  return (
    <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.l, paddingBottom: espaco.xxl }}>
      <Stack.Screen options={{ title: medico.nome.split(' ').slice(0, 2).join(' ') }} />
      <AvisoOffline salvoEm={salvoEm} erro={erro} />
      <View style={st.topo}>
        <Text style={st.esp}>{medico.esp}</Text>
        <Text style={st.nome}>{medico.nome}</Text>
        <Text style={st.crm}>{medico.crm}</Text>
      </View>
      <Cartao>
        <Linha icone="calendar" rotulo="Atende" valor={medico.dias} />
        <Linha icone="time" rotulo="Horário" valor={medico.hor} />
        <Linha icone="hourglass" rotulo="Duração" valor={medico.duracao} />
        <Linha icone="location" rotulo="Local" valor="Indaiá, Caraguatatuba" />
        <Linha icone="cash" rotulo="Valor" valor={brl(medico.preco)} />
      </Cartao>
      <Cartao estilo={{ gap: 6 }}>
        <Text style={st.sobreTitulo}>Sobre</Text>
        <Text style={st.texto}>{medico.sobre}</Text>
        <Text style={[st.sobreTitulo, { marginTop: espaco.s }]}>Convênios</Text>
        <Text style={st.texto}>{medico.convenios.split(',').map((c) => c.trim()).join(' · ')}</Text>
      </Cartao>
      <Botao titulo="Agendar consulta" icone="calendar" desabilitado={!online}
        onPress={() => router.push({ pathname: '/agendar/[id]', params: { id: String(medico.id) } })} />
      {!online ? <Text style={st.offline}>Conecte-se à internet para ver os horários livres.</Text> : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  topo: { backgroundColor: cores.escuro, borderRadius: 22, padding: espaco.xl, gap: 4 },
  esp: { fontFamily: fontes.textoForte, fontSize: 12.5, color: cores.verde, textTransform: 'uppercase', letterSpacing: 0.4 },
  nome: { fontFamily: fontes.titulo, fontSize: 24, color: cores.branco, lineHeight: 30 },
  crm: { fontFamily: fontes.texto, fontSize: 14, color: cores.claroNoEscuro },
  sobreTitulo: { fontFamily: fontes.titulo, fontSize: 15, color: cores.tinta },
  texto: { fontFamily: fontes.texto, fontSize: 14.5, lineHeight: 22, color: cores.suave },
  offline: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave, textAlign: 'center' },
});
