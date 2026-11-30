// Leitor de QR Code (câmera): a recepção ou o médico lê o QR que o paciente mostra no app
// e abre a consulta na hora, com as ações (confirmar, concluir...).
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { CartaoAgendamento } from '@/components/cartao-agendamento';
import { Aviso, Botao, Carregando } from '@/components/ui';
import { useSessao } from '@/contexts/sessao';
import { api, mensagemDeErro } from '@/lib/api';
import { isoDeData } from '@/lib/formato';
import { protocoloDoQR } from '@/lib/qr';
import { cores, espaco, fontes, raio } from '@/lib/tema';
import type { AgendamentoEquipe } from '@/lib/tipos';

const somarDias = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return isoDeData(d); };

export default function Scanner() {
  const router = useRouter();
  const { token, usuario } = useSessao();
  const [permissao, pedirPermissao] = useCameraPermissions();
  const [lendo, setLendo] = useState(true);
  const [buscando, setBuscando] = useState(false);
  const [achado, setAchado] = useState<AgendamentoEquipe | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const travado = useRef(false); // evita ler o mesmo QR várias vezes seguidas

  const buscar = async (protocolo: string) => {
    setBuscando(true);
    try {
      const lista = await api<AgendamentoEquipe[]>(`/api/equipe/agendamentos?de=${somarDias(-90)}&ate=${somarDias(365)}`, { token });
      const a = lista.find((x) => x.protocolo === protocolo);
      if (!a) throw new Error(usuario?.perfil === 'Médico' ? 'Esta consulta não está na sua agenda.' : 'Consulta não encontrada.');
      setAchado(a);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      setErro(mensagemDeErro(e));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBuscando(false);
    }
  };

  const aoLer = ({ data }: { data: string }) => {
    if (travado.current) return;
    travado.current = true;
    setLendo(false);
    const protocolo = protocoloDoQR(data);
    if (!protocolo) {
      setErro('Este QR Code não é de uma consulta do Medicenter.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    buscar(protocolo);
  };

  const lerOutro = () => { setAchado(null); setErro(null); setLendo(true); travado.current = false; };

  if (!permissao) return <Carregando texto="Abrindo a câmera…" />;
  if (!permissao.granted) {
    return (
      <View style={st.centro}>
        <Text style={st.titulo}>Permita o uso da câmera</Text>
        <Text style={st.texto}>A câmera é usada só para ler o QR Code que o paciente mostra no app.</Text>
        <Botao titulo="Permitir câmera" icone="camera" onPress={pedirPermissao} />
        <Botao titulo="Voltar" variante="secundario" onPress={() => router.back()} />
      </View>
    );
  }

  if (lendo) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={aoLer} />
        <View style={st.moldura} pointerEvents="none"><View style={st.quadrado} /></View>
        <View style={st.rodape}><Text style={st.rodapeTexto}>Aponte para o QR Code na tela do paciente</Text></View>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.l }}>
      {buscando ? <Carregando texto="Buscando a consulta…" /> : null}
      {erro ? <Aviso tipo="erro" texto={erro} /> : null}
      {achado ? (
        <>
          <Aviso tipo="sucesso" texto="Consulta encontrada." />
          <CartaoAgendamento a={achado} perfil={usuario?.perfil ?? 'Médico'} token={token} aoMudar={() => buscar(achado.protocolo)} />
        </>
      ) : null}
      {!buscando ? <Botao titulo="Ler outro QR Code" icone="qr-code" variante="secundario" onPress={lerOutro} /> : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  centro: { flex: 1, padding: espaco.xl, justifyContent: 'center', gap: espaco.l },
  titulo: { fontFamily: fontes.titulo, fontSize: 20, color: cores.tinta, textAlign: 'center' },
  texto: { fontFamily: fontes.texto, fontSize: 15, color: cores.suave, textAlign: 'center', lineHeight: 22 },
  moldura: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  quadrado: { width: 240, height: 240, borderRadius: raio.l, borderWidth: 3, borderColor: cores.verde },
  rodape: { position: 'absolute', bottom: 48, left: 24, right: 24, backgroundColor: 'rgba(15,43,24,0.85)', borderRadius: raio.pilula, padding: espaco.m },
  rodapeTexto: { fontFamily: fontes.textoForte, fontSize: 14.5, color: cores.branco, textAlign: 'center' },
});
