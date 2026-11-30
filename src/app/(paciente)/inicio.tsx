// Tela inicial do paciente: próxima consulta, atalhos e distância até a clínica.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisoOffline } from '@/components/aviso-offline';
import { CartaoConsulta } from '@/components/cartao-consulta';
import { Botao, Cartao, NomeIcone, Secao, Vazio } from '@/components/ui';
import { useSessao } from '@/contexts/sessao';
import { useConsultas } from '@/hooks/use-consultas';
import { CLINICA } from '@/lib/config';
import { distanciaKm, formatarDistancia } from '@/lib/distancia';
import { primeiroNome } from '@/lib/formato';
import { cores, espaco, fontes, raio, sombra } from '@/lib/tema';
import { linkWhatsAppClinica } from '@/lib/whatsapp';

export default function InicioPaciente() {
  const router = useRouter();
  const { usuario } = useSessao();
  const { proximas, carregando, atualizando, atualizar, erro, salvoEm } = useConsultas();
  const [distancia, setDistancia] = useState<string | null>(null);
  const proxima = proximas[0];

  // Se o paciente já deu permissão de localização, mostra a distância até a clínica.
  useEffect(() => {
    let ativo = true;
    (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) return;
      const pos = await Location.getLastKnownPositionAsync() ?? await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (pos && ativo) setDistancia(formatarDistancia(distanciaKm(pos.coords.latitude, pos.coords.longitude, CLINICA.latitude, CLINICA.longitude)));
    })().catch(() => {});
    return () => { ativo = false; };
  }, []);

  const atalhos: { icone: NomeIcone; titulo: string; texto: string; acao: () => void }[] = [
    { icone: 'add-circle', titulo: 'Agendar', texto: 'Escolha médico e horário', acao: () => router.push('/medicos') },
    { icone: 'navigate', titulo: 'Como chegar', texto: distancia ? `Você está a ${distancia}` : 'Mapa e rota', acao: () => router.push('/como-chegar') },
    { icone: 'logo-whatsapp', titulo: 'WhatsApp', texto: CLINICA.whatsappTexto, acao: () => Linking.openURL(linkWhatsAppClinica()) },
    { icone: 'call', titulo: 'Ligar', texto: CLINICA.telefones[0], acao: () => Linking.openURL('tel:' + CLINICA.telefones[0].replace(/\D/g, '')) },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{ paddingBottom: espaco.xxl }}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => atualizar(true)} tintColor={cores.verde} colors={[cores.verde]} />}>
      <View style={st.hero}>
        <SafeAreaView edges={['top']} style={{ gap: espaco.m }}>
          <Image source={require('@/assets/images/logo.png')} style={st.logo} contentFit="contain" accessibilityLabel="Medicenter" />
          <Text style={st.ola}>Olá, {usuario ? primeiroNome(usuario.nome) : ''}!</Text>
          <Text style={st.sub}>Clínica Geral, Cardiologia e exames em Caraguatatuba.</Text>
        </SafeAreaView>
      </View>

      <View style={st.corpo}>
        <AvisoOffline salvoEm={salvoEm} erro={erro} />

        <Secao titulo="Sua próxima consulta" direita={proximas.length > 1 ? (
          <Pressable onPress={() => router.push('/consultas')} hitSlop={10}><Text style={st.link}>Ver todas ({proximas.length})</Text></Pressable>
        ) : undefined}>
          {proxima ? (
            <CartaoConsulta c={proxima} onPress={() => router.push({ pathname: '/consulta/[protocolo]', params: { protocolo: proxima.protocolo } })} />
          ) : carregando ? (
            <Cartao><Text style={st.textoSuave}>Carregando suas consultas…</Text></Cartao>
          ) : (
            <Vazio icone="calendar-outline" titulo="Nenhuma consulta marcada" texto="Agende em poucos toques e receba lembretes antes da consulta.">
              <Botao titulo="Agendar consulta" icone="add" onPress={() => router.push('/medicos')} estilo={{ marginTop: espaco.s }} />
            </Vazio>
          )}
        </Secao>

        <Secao titulo="Atalhos">
          <View style={st.grade}>
            {atalhos.map((a) => (
              <Pressable key={a.titulo} onPress={a.acao} accessibilityRole="button" style={({ pressed }) => [st.atalho, pressed && { opacity: 0.85 }]}>
                <View style={st.atalhoIcone}><Ionicons name={a.icone} size={22} color={cores.verdeEscuro} /></View>
                <Text style={st.atalhoTitulo}>{a.titulo}</Text>
                <Text style={st.atalhoTexto} numberOfLines={1}>{a.texto}</Text>
              </Pressable>
            ))}
          </View>
        </Secao>

        <Cartao estilo={{ gap: 6 }}>
          <Text style={st.infoTitulo}>Atendimento</Text>
          <Text style={st.textoSuave}>{CLINICA.horario} · {CLINICA.coleta}</Text>
          <Text style={st.textoSuave}>{CLINICA.endereco}</Text>
          <Text style={[st.infoTitulo, { marginTop: espaco.s }]}>Convênios</Text>
          <Text style={st.textoSuave}>{CLINICA.convenios.join(' · ')}</Text>
        </Cartao>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: cores.escuro, paddingHorizontal: espaco.xl, paddingBottom: espaco.xxl + espaco.l, paddingTop: espaco.l },
  logo: { width: 150, height: 38, marginTop: espaco.s },
  ola: { fontFamily: fontes.titulo, fontSize: 28, color: cores.branco, marginTop: espaco.m },
  sub: { fontFamily: fontes.texto, fontSize: 15, color: cores.claroNoEscuro },
  corpo: { marginTop: -espaco.xl, paddingHorizontal: espaco.l, gap: espaco.xl },
  link: { fontFamily: fontes.textoForte, fontSize: 14, color: cores.verdeEscuro },
  textoSuave: { fontFamily: fontes.texto, fontSize: 14.5, color: cores.suave, lineHeight: 21 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.m },
  atalho: { flexBasis: '47%', flexGrow: 1, backgroundColor: cores.branco, borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, padding: espaco.l, gap: 4, ...sombra },
  atalhoIcone: { width: 42, height: 42, borderRadius: 21, backgroundColor: cores.menta, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  atalhoTitulo: { fontFamily: fontes.titulo, fontSize: 15.5, color: cores.tinta },
  atalhoTexto: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave },
  infoTitulo: { fontFamily: fontes.titulo, fontSize: 15, color: cores.tinta },
});
