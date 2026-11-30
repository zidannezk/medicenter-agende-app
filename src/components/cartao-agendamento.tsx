// Cartão de agendamento da área da equipe, com as ações que o perfil pode fazer.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';

import { api, mensagemDeErro } from '@/lib/api';
import { brl, dataBR, diaSemanaCurto, hojeISO } from '@/lib/formato';
import { cores, espaco, fontes, raio, sombra } from '@/lib/tema';
import type { AgendamentoEquipe, Perfil, Status } from '@/lib/tipos';
import { linkWhatsAppPaciente } from '@/lib/whatsapp';

import { Botao, EtiquetaStatus } from './ui';

const ACOES: Record<string, { titulo: string; variante: 'primario' | 'secundario' | 'perigo'; icone: 'checkmark' | 'checkmark-done' | 'person-remove' | 'close' }> = {
  confirmado: { titulo: 'Confirmar', variante: 'primario', icone: 'checkmark' },
  concluido: { titulo: 'Concluir', variante: 'primario', icone: 'checkmark-done' },
  faltou: { titulo: 'Faltou', variante: 'secundario', icone: 'person-remove' },
  cancelado: { titulo: 'Cancelar', variante: 'perigo', icone: 'close' },
};

interface Props {
  a: AgendamentoEquipe;
  perfil: Perfil;
  token: string | null;
  aoMudar: () => void;          // recarregar a lista depois de uma ação
  mostrarData?: boolean;
}

export function CartaoAgendamento({ a, perfil, token, aoMudar, mostrarData = true }: Props) {
  const [ocupado, setOcupado] = useState<string | null>(null);
  const recepcao = perfil === 'Recepcionista';
  const podeAvisar = recepcao && (a.status === 'confirmado' || a.status === 'cancelado');

  const executar = async (status: Status) => {
    setOcupado(status);
    try {
      await api(`/api/equipe/agendamentos/${a.protocolo}/status`, { metodo: 'POST', corpo: { status }, token });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      aoMudar();
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Não foi possível alterar', mensagemDeErro(e));
    } finally {
      setOcupado(null);
    }
  };

  const pedir = (status: Status) => {
    if (status === 'cancelado' || status === 'faltou') {
      Alert.alert(
        status === 'cancelado' ? 'Cancelar consulta?' : 'Registrar falta?',
        `${a.paciente} · ${dataBR(a.data)} às ${a.hora}`,
        [{ text: 'Voltar', style: 'cancel' }, { text: status === 'cancelado' ? 'Cancelar consulta' : 'Registrar falta', style: 'destructive', onPress: () => executar(status) }],
      );
    } else {
      executar(status);
    }
  };

  // Abre o WhatsApp com a mensagem pronta e registra no servidor que o paciente foi avisado.
  const avisar = async () => {
    if (a.status !== 'confirmado' && a.status !== 'cancelado') return;
    await Linking.openURL(linkWhatsAppPaciente(a, a.status));
    api(`/api/equipe/agendamentos/${a.protocolo}/avisado`, { metodo: 'POST', token }).then(aoMudar).catch(() => {});
  };

  return (
    <View style={[st.cartao, (a.status === 'cancelado' || a.status === 'concluido' || a.status === 'faltou') && { opacity: 0.78 }]}>
      <View style={st.topo}>
        <View>
          <Text style={st.hora}>{a.hora}</Text>
          {mostrarData ? <Text style={st.data}>{diaSemanaCurto(a.data)} {dataBR(a.data).slice(0, 5)}{a.data === hojeISO() ? ' · hoje' : ''}</Text> : null}
        </View>
        <EtiquetaStatus status={a.status} />
      </View>

      <View style={{ gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={st.paciente}>{a.paciente}</Text>
          {a.temConta ? <View style={st.conta}><Text style={st.contaTexto}>tem conta</Text></View> : null}
        </View>
        <Text style={st.info}>{a.telefone} · {a.convenio} · {brl(a.valor)}</Text>
        {perfil !== 'Médico' ? <Text style={st.info}>{a.medico} ({a.especialidade})</Text> : null}
        <Text style={st.protocolo}>{a.protocolo}</Text>
        {a.observacoes ? <View style={st.obs}><Text style={st.obsTexto}>Obs.: {a.observacoes}</Text></View> : null}
      </View>

      {a.acoes.length ? (
        <View style={st.botoes}>
          {a.acoes.map((s) => (
            <Botao key={s} pequeno titulo={ACOES[s].titulo} icone={ACOES[s].icone} variante={ACOES[s].variante}
              carregando={ocupado === s} desabilitado={!!ocupado && ocupado !== s} onPress={() => pedir(s)} />
          ))}
        </View>
      ) : a.status === 'confirmado' && perfil !== 'Administrador' && a.data > hojeISO() ? (
        <Text style={st.dica}>Concluir a partir do dia da consulta.</Text>
      ) : null}

      {podeAvisar ? (
        <View style={{ gap: 6 }}>
          {a.avisadoEm ? (
            <View style={st.avisado}><Ionicons name="checkmark-circle" size={16} color={cores.verdeEscuro} /><Text style={st.avisadoTexto}>Paciente avisado no WhatsApp</Text></View>
          ) : null}
          <Botao pequeno titulo={a.avisadoEm ? 'Avisar de novo' : 'Avisar no WhatsApp'} icone="logo-whatsapp" variante={a.avisadoEm ? 'secundario' : 'whatsapp'} onPress={avisar} />
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  cartao: { backgroundColor: cores.branco, borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, padding: espaco.l, gap: espaco.m, ...sombra },
  topo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  hora: { fontFamily: fontes.tituloForte, fontSize: 24, color: cores.escuro, lineHeight: 28 },
  data: { fontFamily: fontes.textoMedio, fontSize: 13, color: cores.verdeEscuro },
  paciente: { fontFamily: fontes.titulo, fontSize: 17, color: cores.tinta },
  conta: { backgroundColor: cores.menta, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  contaTexto: { fontFamily: fontes.textoForte, fontSize: 11, color: cores.verdeEscuro },
  info: { fontFamily: fontes.texto, fontSize: 13.5, color: cores.suave },
  protocolo: { fontFamily: fontes.textoMedio, fontSize: 12, color: '#8a9a90', letterSpacing: 0.4 },
  obs: { backgroundColor: cores.fundo, borderRadius: raio.s, padding: espaco.s, marginTop: 4 },
  obsTexto: { fontFamily: fontes.texto, fontSize: 13, color: cores.tinta },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s },
  dica: { fontFamily: fontes.texto, fontSize: 12.5, color: cores.suave },
  avisado: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  avisadoTexto: { fontFamily: fontes.textoMedio, fontSize: 13, color: cores.verdeEscuro },
});
