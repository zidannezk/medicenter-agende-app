// Componentes reutilizáveis do design system do MedicenterAgende.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';

import { ROTULO_STATUS } from '@/lib/formato';
import { cores, espaco, fontes, raio, sombra } from '@/lib/tema';
import type { Status } from '@/lib/tipos';

export type NomeIcone = ComponentProps<typeof Ionicons>['name'];

// ---------- Botão (com vibração leve ao tocar) ----------
type Variante = 'primario' | 'secundario' | 'perigo' | 'claro' | 'whatsapp';
interface BotaoProps {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  icone?: NomeIcone;
  carregando?: boolean;
  desabilitado?: boolean;
  pequeno?: boolean;
  estilo?: StyleProp<ViewStyle>;
}

export function Botao({ titulo, onPress, variante = 'primario', icone, carregando, desabilitado, pequeno, estilo }: BotaoProps) {
  const v = VARIANTES[variante];
  const inativo = desabilitado || carregando;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inativo, busy: !!carregando }}
      disabled={inativo}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      style={({ pressed }) => [
        s.botao, pequeno && s.botaoPequeno,
        { backgroundColor: v.fundo, borderColor: v.borda },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        inativo && { opacity: 0.5 },
        estilo,
      ]}>
      {carregando ? <ActivityIndicator color={v.texto} /> : (
        <>
          {icone ? <Ionicons name={icone} size={pequeno ? 16 : 19} color={v.texto} /> : null}
          <Text style={[s.botaoTexto, pequeno && { fontSize: 14 }, { color: v.texto }]}>{titulo}</Text>
        </>
      )}
    </Pressable>
  );
}

const VARIANTES: Record<Variante, { fundo: string; texto: string; borda: string }> = {
  primario: { fundo: cores.verde, texto: cores.branco, borda: cores.verde },
  secundario: { fundo: cores.branco, texto: cores.escuro, borda: cores.linha },
  perigo: { fundo: cores.branco, texto: cores.erro, borda: '#f3c7c3' },
  claro: { fundo: 'transparent', texto: cores.branco, borda: 'rgba(255,255,255,0.35)' },
  whatsapp: { fundo: '#25d366', texto: cores.branco, borda: '#25d366' },
};

// ---------- Cartão ----------
export function Cartao({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  return <View style={[s.cartao, estilo]}>{children}</View>;
}

// ---------- Etiqueta de status ----------
const COR_STATUS: Record<Status, { fundo: string; texto: string }> = {
  pendente: { fundo: cores.alertaFundo, texto: cores.alerta },
  confirmado: { fundo: cores.menta, texto: cores.verdeEscuro },
  concluido: { fundo: cores.azulFundo, texto: cores.azul },
  faltou: { fundo: cores.erroFundo, texto: cores.erro },
  cancelado: { fundo: '#eef1ef', texto: cores.suave },
};
export function EtiquetaStatus({ status }: { status: Status }) {
  const c = COR_STATUS[status];
  return (
    <View style={[s.etiqueta, { backgroundColor: c.fundo }]}>
      <Text style={[s.etiquetaTexto, { color: c.texto }]}>{ROTULO_STATUS[status]}</Text>
    </View>
  );
}

// ---------- Chip (filtros e opções) ----------
export function Chip({ texto, ativo, onPress, desabilitado }: { texto: string; ativo?: boolean; onPress: () => void; desabilitado?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativo, disabled: !!desabilitado }}
      disabled={desabilitado}
      onPress={() => { Haptics.selectionAsync(); onPress(); }}
      style={[s.chip, ativo && s.chipAtivo, desabilitado && { opacity: 0.4 }]}>
      <Text style={[s.chipTexto, ativo && { color: cores.branco }]}>{texto}</Text>
    </Pressable>
  );
}

// ---------- Campo de texto ----------
export function Campo({ rotulo, erro, ...props }: TextInputProps & { rotulo: string; erro?: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <TextInput placeholderTextColor="#8a9a90" {...props} style={[s.campo, !!erro && { borderColor: cores.erro }, props.style]} />
      {erro ? <Text style={s.erroCampo}>{erro}</Text> : null}
    </View>
  );
}

// ---------- Linha de informação (rótulo: valor) ----------
export function Linha({ icone, rotulo, valor }: { icone?: NomeIcone; rotulo: string; valor: string }) {
  return (
    <View style={s.linha}>
      {icone ? <Ionicons name={icone} size={18} color={cores.verdeEscuro} style={{ width: 22 }} /> : null}
      <Text style={s.linhaRotulo}>{rotulo}</Text>
      <Text style={s.linhaValor}>{valor}</Text>
    </View>
  );
}

// ---------- Estados de tela ----------
export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <View style={s.centro}>
      <ActivityIndicator size="large" color={cores.verde} />
      <Text style={s.textoSuave}>{texto}</Text>
    </View>
  );
}

export function Vazio({ icone, titulo, texto, children }: { icone: NomeIcone; titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <View style={s.vazio}>
      <View style={s.vazioIcone}><Ionicons name={icone} size={30} color={cores.verdeEscuro} /></View>
      <Text style={s.vazioTitulo}>{titulo}</Text>
      {texto ? <Text style={[s.textoSuave, { textAlign: 'center' }]}>{texto}</Text> : null}
      {children}
    </View>
  );
}

export function Aviso({ tipo = 'info', texto, icone }: { tipo?: 'info' | 'erro' | 'alerta' | 'sucesso'; texto: string; icone?: NomeIcone }) {
  const mapa = {
    info: { fundo: cores.azulFundo, cor: cores.azul, ic: 'information-circle' as NomeIcone },
    erro: { fundo: cores.erroFundo, cor: cores.erro, ic: 'alert-circle' as NomeIcone },
    alerta: { fundo: cores.alertaFundo, cor: cores.alerta, ic: 'cloud-offline' as NomeIcone },
    sucesso: { fundo: cores.menta, cor: cores.verdeEscuro, ic: 'checkmark-circle' as NomeIcone },
  }[tipo];
  return (
    <View style={[s.aviso, { backgroundColor: mapa.fundo }]} accessibilityRole="alert">
      <Ionicons name={icone ?? mapa.ic} size={18} color={mapa.cor} />
      <Text style={[s.avisoTexto, { color: mapa.cor }]}>{texto}</Text>
    </View>
  );
}

export function Secao({ titulo, children, direita }: { titulo: string; children: ReactNode; direita?: ReactNode }) {
  return (
    <View style={{ gap: espaco.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={s.secaoTitulo}>{titulo}</Text>
        {direita}
      </View>
      {children}
    </View>
  );
}

export const s = StyleSheet.create({
  botao: {
    minHeight: 50, borderRadius: raio.pilula, borderWidth: 1.5, paddingHorizontal: espaco.xl,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaco.s,
  },
  botaoPequeno: { minHeight: 40, paddingHorizontal: espaco.l },
  botaoTexto: { fontFamily: fontes.titulo, fontSize: 15.5 },
  cartao: { backgroundColor: cores.branco, borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, padding: espaco.l, ...sombra },
  etiqueta: { alignSelf: 'flex-start', borderRadius: raio.pilula, paddingHorizontal: 10, paddingVertical: 4 },
  etiquetaTexto: { fontFamily: fontes.textoForte, fontSize: 12 },
  chip: {
    borderRadius: raio.pilula, borderWidth: 1.5, borderColor: cores.linha, backgroundColor: cores.branco,
    paddingHorizontal: 14, minHeight: 40, justifyContent: 'center',
  },
  chipAtivo: { backgroundColor: cores.escuro, borderColor: cores.escuro },
  chipTexto: { fontFamily: fontes.textoMedio, fontSize: 14, color: cores.tinta },
  rotulo: { fontFamily: fontes.textoForte, fontSize: 13, color: cores.verdeEscuro },
  campo: {
    minHeight: 50, borderRadius: raio.m, borderWidth: 1.5, borderColor: cores.linha, backgroundColor: cores.branco,
    paddingHorizontal: espaco.l, fontFamily: fontes.texto, fontSize: 16, color: cores.tinta,
  },
  erroCampo: { fontFamily: fontes.textoMedio, fontSize: 13, color: cores.erro },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: cores.linha, gap: espaco.s },
  linhaRotulo: { fontFamily: fontes.texto, fontSize: 14, color: cores.suave },
  linhaValor: { flex: 1, textAlign: 'right', fontFamily: fontes.textoForte, fontSize: 14, color: cores.tinta },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espaco.m, padding: espaco.xl },
  textoSuave: { fontFamily: fontes.texto, fontSize: 14.5, color: cores.suave, lineHeight: 21 },
  vazio: { alignItems: 'center', gap: espaco.s, padding: espaco.xl, backgroundColor: cores.branco, borderRadius: raio.l, borderWidth: 1, borderColor: cores.linha, borderStyle: 'dashed' },
  vazioIcone: { width: 60, height: 60, borderRadius: 30, backgroundColor: cores.menta, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  vazioTitulo: { fontFamily: fontes.titulo, fontSize: 17, color: cores.tinta, textAlign: 'center' },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: espaco.s, borderRadius: raio.m, paddingHorizontal: espaco.m, paddingVertical: 10 },
  avisoTexto: { flex: 1, fontFamily: fontes.textoMedio, fontSize: 13.5, lineHeight: 19 },
  secaoTitulo: { fontFamily: fontes.titulo, fontSize: 18, color: cores.tinta },
});
