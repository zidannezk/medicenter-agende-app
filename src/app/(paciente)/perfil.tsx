// Perfil: dados da conta, biometria, lembretes e sair.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Aviso, Botao, Cartao, Linha, Secao } from '@/components/ui';
import { biometriaDisponivel, useSessao } from '@/contexts/sessao';
import { API_URL, CLINICA } from '@/lib/config';
import { CHAVE_ATIVOS, cancelarTodosLembretes, garantirPermissao, lembreteDeTeste, lembretesAtivos } from '@/lib/notificacoes';
import { cores, espaco, fontes } from '@/lib/tema';
import { linkWhatsAppClinica } from '@/lib/whatsapp';

export default function Perfil() {
  const { usuario, sair, biometriaAtiva, definirBiometria } = useSessao();
  const [temBiometria, setTemBiometria] = useState(false);
  const [lembretes, setLembretes] = useState(true);
  const [msg, setMsg] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);

  useEffect(() => {
    biometriaDisponivel().then(setTemBiometria);
    lembretesAtivos().then(setLembretes);
  }, []);

  const trocarBiometria = async (ligar: boolean) => {
    const erro = await definirBiometria(ligar);
    if (erro) { setMsg({ tipo: 'erro', texto: erro }); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); return; }
    setMsg({ tipo: 'sucesso', texto: ligar ? 'Biometria ativada: o app vai pedir sua digital ou rosto ao abrir.' : 'Biometria desativada.' });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const trocarLembretes = async (ligar: boolean) => {
    if (ligar && !(await garantirPermissao())) {
      setMsg({ tipo: 'erro', texto: 'Permita as notificações do app nas configurações do celular.' });
      return;
    }
    await AsyncStorage.setItem(CHAVE_ATIVOS, ligar ? '1' : '0');
    if (!ligar) await cancelarTodosLembretes();
    setLembretes(ligar);
    setMsg({ tipo: 'sucesso', texto: ligar ? 'Lembretes ligados: você será avisado 1 dia e 2 horas antes.' : 'Lembretes desligados.' });
  };

  const testar = async () => {
    const ok = await lembreteDeTeste();
    setMsg(ok ? { tipo: 'sucesso', texto: 'Feche ou minimize o app: o lembrete de teste chega em 10 segundos.' } : { tipo: 'erro', texto: 'Permita as notificações para testar.' });
  };

  const confirmarSaida = () =>
    Alert.alert('Sair da conta?', 'Os dados salvos no celular e os lembretes desta conta serão apagados.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: sair },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.xl, paddingBottom: espaco.xxl }}>
      <Cartao estilo={{ flexDirection: 'row', alignItems: 'center', gap: espaco.l }}>
        <View style={st.avatar}><Text style={st.avatarTexto}>{usuario?.nome.charAt(0).toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={st.nome}>{usuario?.nome}</Text>
          <Text style={st.email}>{usuario?.email}</Text>
          <Text style={st.perfil}>{usuario?.perfil}</Text>
        </View>
      </Cartao>

      {msg ? <Aviso tipo={msg.tipo} texto={msg.texto} /> : null}

      <Secao titulo="Segurança e avisos">
        <Cartao estilo={{ gap: espaco.l }}>
          <Opcao icone="finger-print" titulo="Entrar com biometria" texto={temBiometria ? 'Digital ou reconhecimento facial ao abrir o app' : 'Este celular não tem biometria cadastrada'}
            valor={biometriaAtiva} onChange={trocarBiometria} desabilitado={!temBiometria && !biometriaAtiva} />
          <Opcao icone="notifications" titulo="Lembretes de consulta" texto="Notificação 1 dia e 2 horas antes"
            valor={lembretes} onChange={trocarLembretes} />
          <Botao titulo="Testar lembrete (10 s)" icone="notifications-outline" variante="secundario" pequeno onPress={testar} />
        </Cartao>
      </Secao>

      <Secao titulo="Clínica">
        <Cartao>
          <Linha icone="location" rotulo="Endereço" valor="Indaiá, Caraguatatuba" />
          <Linha icone="time" rotulo="Horário" valor={CLINICA.horario} />
          <Linha icone="call" rotulo="Telefones" valor={CLINICA.telefones.join(' · ')} />
          <Botao titulo="Falar no WhatsApp" icone="logo-whatsapp" variante="whatsapp" pequeno onPress={() => Linking.openURL(linkWhatsAppClinica())} estilo={{ marginTop: espaco.m }} />
        </Cartao>
      </Secao>

      <Botao titulo="Sair da conta" icone="log-out-outline" variante="perigo" onPress={confirmarSaida} />
      <Text style={st.rodape}>MedicenterAgende · Grupo Rocket{'\n'}Servidor: {API_URL.replace(/^https?:\/\//, '')}</Text>
    </ScrollView>
  );
}

function Opcao({ icone, titulo, texto, valor, onChange, desabilitado }: {
  icone: 'finger-print' | 'notifications'; titulo: string; texto: string; valor: boolean; onChange: (v: boolean) => void; desabilitado?: boolean;
}) {
  return (
    <View style={st.opcao}>
      <Ionicons name={icone} size={22} color={cores.verdeEscuro} />
      <View style={{ flex: 1 }}>
        <Text style={st.opcaoTitulo}>{titulo}</Text>
        <Text style={st.opcaoTexto}>{texto}</Text>
      </View>
      <Switch value={valor} onValueChange={onChange} disabled={desabilitado} trackColor={{ true: cores.verde, false: '#cfd8d2' }} thumbColor={cores.branco} accessibilityLabel={titulo} />
    </View>
  );
}

const st = StyleSheet.create({
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: cores.verde, alignItems: 'center', justifyContent: 'center' },
  avatarTexto: { fontFamily: fontes.tituloForte, fontSize: 24, color: cores.branco },
  nome: { fontFamily: fontes.titulo, fontSize: 18, color: cores.tinta },
  email: { fontFamily: fontes.texto, fontSize: 14, color: cores.suave },
  perfil: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.verdeEscuro, marginTop: 2 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: espaco.m },
  opcaoTitulo: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.tinta },
  opcaoTexto: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave },
  rodape: { fontFamily: fontes.texto, fontSize: 12, color: cores.suave, textAlign: 'center', lineHeight: 18 },
});
