// Agendar consulta: datas de atendimento, horários livres em tempo real, convênio e dados.
// O formulário é salvo como rascunho no celular (AsyncStorage) enquanto o paciente preenche.
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Aviso, Botao, Campo, Carregando, Chip, Secao, Vazio } from '@/components/ui';
import { useSessao } from '@/contexts/sessao';
import { useMedico } from '@/hooks/use-medicos';
import { useHorarios } from '@/hooks/use-horarios';
import { useRascunho } from '@/hooks/use-rascunho';
import { useRede } from '@/hooks/use-rede';
import { api, ErroApi, mensagemDeErro } from '@/lib/api';
import { apenasDigitos, brl, dataPorExtenso, diaEMes, diaSemanaCurto, isoDeData, mascaraTelefone } from '@/lib/formato';
import { agendarLembretes } from '@/lib/notificacoes';
import { cores, espaco, fontes, raio } from '@/lib/tema';

interface FormAgendar { data: string | null; hora: string | null; convenio: string | null; telefone: string; obs: string }

// Próximos 30 dias em que o médico atende.
function proximasDatas(diasSemana: number[]) {
  const lista: string[] = [];
  const d = new Date();
  for (let i = 0; i < 45 && lista.length < 30; i++) {
    if (diasSemana.includes(d.getDay())) lista.push(isoDeData(d));
    d.setDate(d.getDate() + 1);
  }
  return lista;
}

export default function Agendar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token, usuario } = useSessao();
  const { online } = useRede();
  const { medico, carregando } = useMedico(Number(id));
  const { valor: f, alterar, limpar, recuperado } = useRascunho<FormAgendar>('agendar:' + id, { data: null, hora: null, convenio: null, telefone: '', obs: '' });
  const { horarios, carregando: carregandoHoras, erro: erroHoras, recarregar } = useHorarios(Number(id), f.data);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);

  const datas = useMemo(() => (medico ? proximasDatas(medico.diasSemana) : []), [medico]);
  const convenios = useMemo(() => (medico ? medico.convenios.split(',').map((c) => c.trim()) : []), [medico]);

  if (carregando && !medico) return <Carregando />;
  if (!medico) return <View style={{ padding: espaco.l }}><Vazio icone="alert-circle" titulo="Médico não encontrado" /></View>;

  const horaValida = !!f.hora && horarios.includes(f.hora);
  const faltando = [
    !f.data && 'a data',
    !horaValida && 'o horário',
    !f.convenio && 'o convênio',
    apenasDigitos(f.telefone).length < 10 && 'o telefone com DDD',
  ].filter(Boolean) as string[];

  const confirmar = async () => {
    setTentou(true);
    setErro(null);
    if (faltando.length) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); return; }
    setEnviando(true);
    try {
      const r = await api<{ protocolo: string }>('/api/agendamentos', {
        metodo: 'POST', token,
        corpo: { medicoId: medico.id, data: f.data, hora: f.hora, convenio: f.convenio, nome: usuario?.nome, email: usuario?.email, telefone: f.telefone, obs: f.obs },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await limpar();
      await agendarLembretes({ protocolo: r.protocolo, data: f.data!, hora: f.hora!, medico: medico.nome }).catch(() => 0);
      router.replace({ pathname: '/consulta/[protocolo]', params: { protocolo: r.protocolo, novo: '1' } });
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (e instanceof ErroApi && e.status === 409) { alterar({ hora: null }); recarregar(); }
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.xl, paddingBottom: espaco.xxl }} keyboardShouldPersistTaps="handled">
        <View style={st.resumo}>
          <Text style={st.resumoEsp}>{medico.esp}</Text>
          <Text style={st.resumoNome}>{medico.nome}</Text>
          <Text style={st.resumoInfo}>{medico.dias} · {medico.hor} · {brl(medico.preco)}</Text>
        </View>

        {!online ? <Aviso tipo="alerta" texto="Sem internet: o rascunho continua salvo. Conecte-se para ver os horários e confirmar." /> : null}
        {recuperado ? <Aviso tipo="info" icone="document-text" texto="Recuperamos o que você tinha preenchido antes." /> : null}

        <Secao titulo="1. Data">
          <FlatList
            horizontal
            data={datas}
            keyExtractor={(d) => d}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: espaco.s }}
            renderItem={({ item }) => {
              const { dia, mes } = diaEMes(item);
              const ativo = f.data === item;
              return (
                <Pressable
                  onPress={() => { Haptics.selectionAsync(); alterar({ data: item, hora: null }); }}
                  accessibilityRole="button" accessibilityState={{ selected: ativo }}
                  style={[st.dataItem, ativo && st.dataItemAtivo]}>
                  <Text style={[st.dataSemana, ativo && { color: cores.verde }]}>{diaSemanaCurto(item)}</Text>
                  <Text style={[st.dataDia, ativo && { color: cores.branco }]}>{dia}</Text>
                  <Text style={[st.dataMes, ativo && { color: cores.claroNoEscuro }]}>{mes}</Text>
                </Pressable>
              );
            }}
          />
          {tentou && !f.data ? <Text style={st.erro}>Escolha uma data.</Text> : null}
        </Secao>

        <Secao titulo="2. Horário">
          {!f.data ? <Text style={st.dica}>Escolha a data para ver os horários livres.</Text>
            : carregandoHoras ? <Text style={st.dica}>Buscando horários livres…</Text>
            : erroHoras ? <Aviso tipo="erro" texto={erroHoras} />
            : horarios.length === 0 ? <Aviso tipo="info" texto="Não há horários livres nesse dia. Escolha outra data." />
            : (
              <View style={st.grade}>
                {horarios.map((h) => <Chip key={h} texto={h} ativo={f.hora === h} onPress={() => alterar({ hora: h })} />)}
              </View>
            )}
          {f.data && horarios.length ? <Text style={st.dica}>{dataPorExtenso(f.data)} · só aparecem os horários ainda livres.</Text> : null}
        </Secao>

        <Secao titulo="3. Convênio">
          <View style={st.grade}>
            {convenios.map((c) => <Chip key={c} texto={c} ativo={f.convenio === c} onPress={() => alterar({ convenio: c })} />)}
          </View>
          <Text style={st.dica}>Confirme a cobertura do seu plano com a recepção.</Text>
        </Secao>

        <Secao titulo="4. Seus dados">
          <View style={st.paciente}>
            <Text style={st.pacienteNome}>{usuario?.nome}</Text>
            <Text style={st.dica}>{usuario?.email}</Text>
          </View>
          <Campo rotulo="Telefone / WhatsApp" value={f.telefone} onChangeText={(t) => alterar({ telefone: mascaraTelefone(t) })}
            placeholder="(12) 99999-0000" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber"
            erro={tentou && apenasDigitos(f.telefone).length < 10 ? 'Informe o telefone com DDD.' : null} />
          <Campo rotulo="Observações (opcional)" value={f.obs} onChangeText={(t) => alterar({ obs: t })} placeholder="Ex.: primeira consulta, sintomas…"
            multiline style={{ minHeight: 90, textAlignVertical: 'top', paddingTop: 12 }} maxLength={500} />
        </Secao>

        {erro ? <Aviso tipo="erro" texto={erro} /> : null}
        {tentou && faltando.length ? <Aviso tipo="alerta" icone="alert-circle" texto={'Falta escolher ' + faltando.join(', ') + '.'} /> : null}
        <Botao titulo="Confirmar pré-agendamento" icone="checkmark-circle" onPress={confirmar} carregando={enviando} desabilitado={!online} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  resumo: { backgroundColor: cores.escuro, borderRadius: raio.l, padding: espaco.l, gap: 3 },
  resumoEsp: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.verde, textTransform: 'uppercase' },
  resumoNome: { fontFamily: fontes.titulo, fontSize: 19, color: cores.branco },
  resumoInfo: { fontFamily: fontes.texto, fontSize: 13.5, color: cores.claroNoEscuro },
  dataItem: { width: 64, paddingVertical: 10, alignItems: 'center', borderRadius: raio.m, borderWidth: 1.5, borderColor: cores.linha, backgroundColor: cores.branco },
  dataItemAtivo: { backgroundColor: cores.escuro, borderColor: cores.escuro },
  dataSemana: { fontFamily: fontes.textoForte, fontSize: 12, color: cores.verdeEscuro },
  dataDia: { fontFamily: fontes.tituloForte, fontSize: 22, color: cores.tinta, lineHeight: 28 },
  dataMes: { fontFamily: fontes.textoMedio, fontSize: 12, color: cores.suave, textTransform: 'uppercase' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.s },
  dica: { fontFamily: fontes.texto, fontSize: 13.5, color: cores.suave, lineHeight: 19 },
  erro: { fontFamily: fontes.textoMedio, fontSize: 13, color: cores.erro },
  paciente: { backgroundColor: cores.menta, borderRadius: raio.m, padding: espaco.m },
  pacienteNome: { fontFamily: fontes.textoForte, fontSize: 15, color: cores.tinta },
});
