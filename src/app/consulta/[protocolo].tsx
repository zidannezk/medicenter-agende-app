// Detalhe da consulta: status, QR Code para a recepção, lembretes e cancelamento.
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AvisoOffline } from '@/components/aviso-offline';
import { Aviso, Botao, Cartao, Carregando, EtiquetaStatus, Linha, Vazio } from '@/components/ui';
import { useSessao } from '@/contexts/sessao';
import { useConsultas } from '@/hooks/use-consultas';
import { useRede } from '@/hooks/use-rede';
import { api, mensagemDeErro } from '@/lib/api';
import { brl, dataPorExtenso, horaBR } from '@/lib/formato';
import { agendarLembretes, cancelarLembretes, temLembretes } from '@/lib/notificacoes';
import { conteudoQR } from '@/lib/qr';
import { cores, espaco, fontes, raio } from '@/lib/tema';

export default function DetalheConsulta() {
  const { protocolo, novo } = useLocalSearchParams<{ protocolo: string; novo?: string }>();
  const router = useRouter();
  const { token } = useSessao();
  const { online } = useRede();
  const { consultas, carregando, atualizando, atualizar, erro, salvoEm } = useConsultas();
  const c = consultas.find((x) => x.protocolo === protocolo);
  const [lembrete, setLembrete] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [msg, setMsg] = useState<string | null>(novo ? 'Pré-agendamento enviado! A clínica vai confirmar pelo WhatsApp.' : null);
  const ativa = !!c && !c.passada && (c.status === 'pendente' || c.status === 'confirmado');

  useEffect(() => { temLembretes(protocolo).then(setLembrete); }, [protocolo]);

  if (carregando && !c) return <Carregando texto="Carregando a consulta…" />;
  if (!c) return <View style={{ padding: espaco.l }}><Vazio icone="alert-circle" titulo="Consulta não encontrada" texto={erro ?? 'Puxe para atualizar na lista de consultas.'} /></View>;

  const trocarLembrete = async (ligar: boolean) => {
    if (ligar) {
      const n = await agendarLembretes(c);
      setLembrete(n > 0);
      setMsg(n > 0 ? `Lembrete${n > 1 ? 's' : ''} agendado${n > 1 ? 's' : ''} para antes da consulta.` : 'Não foi possível agendar: verifique a permissão de notificações ou se a consulta já está muito perto.');
    } else {
      await cancelarLembretes(c.protocolo);
      setLembrete(false);
    }
  };

  const cancelar = () =>
    Alert.alert('Cancelar consulta?', `${c.medico}\n${dataPorExtenso(c.data)} às ${horaBR(c.hora)}\n\nO horário ficará livre para outro paciente.`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar consulta', style: 'destructive', onPress: async () => {
          setCancelando(true);
          try {
            await api(`/api/agendamentos/${c.protocolo}/cancelar`, { metodo: 'POST', token });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await cancelarLembretes(c.protocolo);
            setLembrete(false);
            setMsg('Consulta cancelada.');
            await atualizar();
          } catch (e) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            Alert.alert('Não foi possível cancelar', mensagemDeErro(e));
          } finally {
            setCancelando(false);
          }
        },
      },
    ]);

  return (
    <ScrollView
      contentContainerStyle={{ padding: espaco.l, gap: espaco.l, paddingBottom: espaco.xxl }}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => atualizar(true)} tintColor={cores.verde} colors={[cores.verde]} />}>
      <AvisoOffline salvoEm={salvoEm} erro={erro} />
      {msg ? <Aviso tipo="sucesso" texto={msg} /> : null}

      <View style={st.topo}>
        <EtiquetaStatus status={c.status} />
        <Text style={st.data}>{dataPorExtenso(c.data)}</Text>
        <Text style={st.hora}>{horaBR(c.hora)}</Text>
        <Text style={st.medico}>{c.medico}</Text>
        <Text style={st.esp}>{c.especialidade}</Text>
      </View>

      {ativa ? (
        <Cartao estilo={{ alignItems: 'center', gap: espaco.m }}>
          <Text style={st.qrTitulo}>Mostre este QR Code na recepção</Text>
          <View style={st.qr}>
            <QRCode value={conteudoQR(c.protocolo)} size={190} color={cores.escuro} backgroundColor={cores.branco} />
          </View>
          <Text style={st.protocolo}>{c.protocolo}</Text>
          <Text style={st.qrDica}>Funciona sem internet. A recepção lê o código pelo app da equipe.</Text>
        </Cartao>
      ) : null}

      <Cartao>
        <Linha icone="location" rotulo="Local" valor="Indaiá, Caraguatatuba" />
        <Linha icone="card" rotulo="Convênio" valor={c.convenio} />
        <Linha icone="cash" rotulo="Valor" valor={brl(c.valor)} />
        <Linha icone="person" rotulo="Paciente" valor={c.paciente} />
      </Cartao>

      {ativa ? (
        <Cartao estilo={st.lembrete}>
          <View style={{ flex: 1 }}>
            <Text style={st.lembreteTitulo}>Lembrar antes da consulta</Text>
            <Text style={st.lembreteTexto}>Notificação 1 dia e 2 horas antes, mesmo sem internet.</Text>
          </View>
          <Switch value={lembrete} onValueChange={trocarLembrete} trackColor={{ true: cores.verde, false: '#cfd8d2' }} thumbColor={cores.branco} accessibilityLabel="Lembrar antes da consulta" />
        </Cartao>
      ) : null}

      <Botao titulo="Como chegar" icone="navigate" variante="secundario" onPress={() => router.push('/como-chegar')} />
      {ativa ? <Botao titulo="Cancelar consulta" icone="close-circle-outline" variante="perigo" onPress={cancelar} carregando={cancelando} desabilitado={!online} /> : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  topo: { backgroundColor: cores.branco, borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, padding: espaco.xl, gap: 4 },
  data: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.verdeEscuro, marginTop: espaco.m },
  hora: { fontFamily: fontes.tituloForte, fontSize: 40, color: cores.escuro, lineHeight: 48 },
  medico: { fontFamily: fontes.titulo, fontSize: 18, color: cores.tinta },
  esp: { fontFamily: fontes.texto, fontSize: 14, color: cores.suave },
  qrTitulo: { fontFamily: fontes.titulo, fontSize: 16, color: cores.tinta },
  qr: { padding: espaco.m, backgroundColor: cores.branco, borderRadius: raio.m, borderWidth: 1, borderColor: cores.linha },
  protocolo: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.tinta, letterSpacing: 1 },
  qrDica: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave, textAlign: 'center' },
  lembrete: { flexDirection: 'row', alignItems: 'center', gap: espaco.m },
  lembreteTitulo: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.tinta },
  lembreteTexto: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave },
});
