// Cartão de uma consulta do paciente (lista e tela inicial).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { diaEMes, diaSemanaCurto } from '@/lib/formato';
import { cores, espaco, fontes, raio, sombra } from '@/lib/tema';
import type { Consulta } from '@/lib/tipos';

import { EtiquetaStatus } from './ui';

export function CartaoConsulta({ c, onPress }: { c: Consulta; onPress: () => void }) {
  const { dia, mes } = diaEMes(c.data);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Consulta com ${c.medico}, ${dia} de ${mes} às ${c.hora}`}
      style={({ pressed }) => [st.cartao, pressed && { opacity: 0.9 }, c.status === 'cancelado' && { opacity: 0.6 }]}>
      <View style={st.data}>
        <Text style={st.semana}>{diaSemanaCurto(c.data)}</Text>
        <Text style={st.dia}>{dia}</Text>
        <Text style={st.mes}>{mes}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={st.hora}>{c.hora}</Text>
        <Text style={st.medico} numberOfLines={1}>{c.medico}</Text>
        <Text style={st.esp} numberOfLines={1}>{c.especialidade}</Text>
        <EtiquetaStatus status={c.status} />
      </View>
      <Ionicons name="chevron-forward" size={20} color={cores.suave} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  cartao: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.l, backgroundColor: cores.branco,
    borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, padding: espaco.l, ...sombra,
  },
  data: { width: 62, alignItems: 'center', paddingVertical: 8, borderRadius: raio.m, backgroundColor: cores.menta },
  semana: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.verdeEscuro },
  dia: { fontFamily: fontes.tituloForte, fontSize: 24, color: cores.escuro, lineHeight: 30 },
  mes: { fontFamily: fontes.textoMedio, fontSize: 12, color: cores.verdeEscuro, textTransform: 'uppercase' },
  hora: { fontFamily: fontes.textoForte, fontSize: 13, color: cores.verdeEscuro },
  medico: { fontFamily: fontes.titulo, fontSize: 16, color: cores.tinta },
  esp: { fontFamily: fontes.texto, fontSize: 13.5, color: cores.suave },
});
