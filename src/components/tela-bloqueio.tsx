// Tela que cobre o app quando a biometria está ativada: pede digital ou rosto ao abrir.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useSessao } from '@/contexts/sessao';
import { primeiroNome } from '@/lib/formato';
import { cores, espaco, fontes } from '@/lib/tema';

import { Botao } from './ui';

export function TelaBloqueio() {
  const { usuario, desbloquear, sair } = useSessao();
  const [falhou, setFalhou] = useState(false);

  const tentar = useCallback(() => desbloquear().then((ok) => {
    if (!ok) { setFalhou(true); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); }
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }), [desbloquear]);

  // Pede a biometria assim que a tela aparece.
  useEffect(() => { tentar(); }, [tentar]);

  return (
    <View style={st.fundo} accessibilityViewIsModal>
      <Image source={require('@/assets/images/logo.png')} style={st.logo} contentFit="contain" />
      <View style={st.icone}><Ionicons name="finger-print" size={44} color={cores.verde} /></View>
      <Text style={st.titulo}>Olá, {usuario ? primeiroNome(usuario.nome) : ''}!</Text>
      <Text style={st.texto}>Use a digital ou o reconhecimento facial para abrir o app.</Text>
      {falhou ? <Text style={st.erro}>Não reconhecemos. Tente de novo.</Text> : null}
      <View style={{ alignSelf: 'stretch', gap: espaco.m, marginTop: espaco.l }}>
        <Botao titulo="Desbloquear" icone="finger-print" onPress={tentar} />
        <Botao titulo="Entrar com outra conta" variante="claro" onPress={sair} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  fundo: { ...StyleSheet.absoluteFill, backgroundColor: cores.escuro, alignItems: 'center', justifyContent: 'center', padding: espaco.xxl, gap: espaco.m },
  logo: { width: 190, height: 48, marginBottom: espaco.xl },
  icone: { width: 88, height: 88, borderRadius: 44, borderWidth: 2, borderColor: 'rgba(53,194,74,0.5)', alignItems: 'center', justifyContent: 'center' },
  titulo: { fontFamily: fontes.titulo, fontSize: 24, color: cores.branco, marginTop: espaco.m },
  texto: { fontFamily: fontes.texto, fontSize: 15, color: cores.claroNoEscuro, textAlign: 'center', lineHeight: 22 },
  erro: { fontFamily: fontes.textoMedio, fontSize: 14, color: '#ffb4ac' },
});
