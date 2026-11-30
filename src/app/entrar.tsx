// Login único e cadastro do paciente (o perfil vem da própria conta, como no site).
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso, Botao, Campo, Chip } from '@/components/ui';
import { useSessao } from '@/contexts/sessao';
import { mensagemDeErro } from '@/lib/api';
import { cores, espaco, fontes, raio } from '@/lib/tema';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Entrar() {
  const { entrar, cadastrar } = useSessao();
  const router = useRouter();
  const [modo, setModo] = useState<'entrar' | 'cadastro'>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);

  const emailOk = EMAIL_RE.test(email.trim());
  const erros = {
    nome: modo === 'cadastro' && nome.trim().length < 3 ? 'Informe seu nome completo.' : null,
    email: !emailOk ? 'Informe um e-mail válido.' : null,
    senha: senha.length < 6 ? 'Mínimo de 6 caracteres.' : null,
    senha2: modo === 'cadastro' && senha2 !== senha ? 'As senhas não conferem.' : null,
  };
  const valido = !Object.values(erros).some(Boolean);

  const enviar = async () => {
    setTentou(true);
    setErro(null);
    if (!valido) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); return; }
    setEnviando(true);
    try {
      if (modo === 'entrar') await entrar(email.trim().toLowerCase(), senha);
      else await cadastrar(nome.trim(), email.trim().toLowerCase(), senha);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/');
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : null);

  return (
    <View style={{ flex: 1, backgroundColor: cores.escuro }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
            <View style={st.topo}>
              <Image source={require('@/assets/images/logo.png')} style={st.logo} contentFit="contain" accessibilityLabel="Medicenter" />
              <Text style={st.titulo}>Cuidado médico completo, <Text style={{ color: cores.verde }}>na palma da mão.</Text></Text>
              <Text style={st.sub}>Agende consultas, receba lembretes e mostre o QR Code na recepção.</Text>
            </View>

            <View style={st.folha}>
              <View style={{ flexDirection: 'row', gap: espaco.s }}>
                <Chip texto="Entrar" ativo={modo === 'entrar'} onPress={() => { setModo('entrar'); setErro(null); setTentou(false); }} />
                <Chip texto="Criar conta" ativo={modo === 'cadastro'} onPress={() => { setModo('cadastro'); setErro(null); setTentou(false); }} />
              </View>

              {modo === 'cadastro' ? (
                <Campo rotulo="Nome completo" value={nome} onChangeText={setNome} placeholder="Seu nome" autoComplete="name" textContentType="name" erro={mostrar('nome')} />
              ) : null}
              <Campo rotulo="E-mail" value={email} onChangeText={setEmail} placeholder="voce@exemplo.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" erro={mostrar('email')} />
              <Campo rotulo="Senha" value={senha} onChangeText={setSenha} placeholder={modo === 'cadastro' ? 'Mínimo 6 caracteres' : 'Sua senha'} secureTextEntry autoComplete={modo === 'cadastro' ? 'new-password' : 'current-password'} erro={mostrar('senha')} />
              {modo === 'cadastro' ? (
                <Campo rotulo="Confirmar senha" value={senha2} onChangeText={setSenha2} placeholder="Repita a senha" secureTextEntry autoComplete="new-password" erro={mostrar('senha2')} />
              ) : null}

              {erro ? <Aviso tipo="erro" texto={erro} /> : null}

              <Botao titulo={modo === 'entrar' ? 'Entrar' : 'Criar conta e entrar'} onPress={enviar} carregando={enviando} />
              <Text style={st.nota}>
                {modo === 'entrar'
                  ? 'Pacientes, médicos, recepção e administração entram por aqui: o app abre a área certa para cada conta.'
                  : 'A conta é de paciente. O primeiro acesso pode levar até 1 minuto enquanto o servidor acorda.'}
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  topo: { padding: espaco.xl, paddingTop: espaco.xxl, gap: espaco.m },
  logo: { width: 180, height: 46, marginBottom: espaco.l },
  titulo: { fontFamily: fontes.titulo, fontSize: 28, lineHeight: 34, color: cores.branco },
  sub: { fontFamily: fontes.texto, fontSize: 15.5, lineHeight: 23, color: cores.claroNoEscuro },
  folha: {
    flexGrow: 1, backgroundColor: cores.fundo, borderTopLeftRadius: raio.l + 6, borderTopRightRadius: raio.l + 6,
    padding: espaco.xl, gap: espaco.l, marginTop: espaco.l,
  },
  nota: { fontFamily: fontes.texto, fontSize: 13, color: cores.suave, textAlign: 'center', lineHeight: 19 },
});
