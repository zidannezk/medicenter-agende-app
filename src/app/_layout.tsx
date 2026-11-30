import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import * as Notifications from 'expo-notifications';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { TelaBloqueio } from '@/components/tela-bloqueio';
import { SessaoProvider, useSessao } from '@/contexts/sessao';
import '@/lib/notificacoes'; // registra como as notificações aparecem com o app aberto
import { cores, fontes } from '@/lib/tema';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontesOk] = useFonts({
    Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold,
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold,
  });
  if (!fontesOk) return null;
  return (
    <SessaoProvider>
      <Navegacao />
    </SessaoProvider>
  );
}

function Navegacao() {
  const { carregando, usuario, bloqueado } = useSessao();
  const router = useRouter();
  const paciente = usuario?.perfil === 'Paciente';
  const equipe = !!usuario && !paciente;

  useEffect(() => {
    if (!carregando) SplashScreen.hideAsync();
  }, [carregando]);

  // Tocar no lembrete abre a consulta correspondente.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((resposta) => {
      const protocolo = resposta.notification.request.content.data?.protocolo;
      if (typeof protocolo === 'string' && paciente) router.push({ pathname: '/consulta/[protocolo]', params: { protocolo } });
    });
    return () => sub.remove();   // cleanup do listener
  }, [paciente, router]);

  if (carregando) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: cores.escuro },
          headerTintColor: cores.branco,
          headerTransparent: false,
          headerTitleStyle: { fontFamily: fontes.titulo, fontSize: 17 },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: cores.fundo },
        }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />

        {/* Sem login: só a tela de entrar */}
        <Stack.Protected guard={!usuario} redirectTo="/">
          <Stack.Screen name="entrar" options={{ headerShown: false }} />
        </Stack.Protected>

        {/* Paciente */}
        <Stack.Protected guard={paciente} redirectTo="/">
          <Stack.Screen name="(paciente)" options={{ headerShown: false }} />
          <Stack.Screen name="medico/[id]" options={{ title: 'Médico' }} />
          <Stack.Screen name="agendar/[id]" options={{ title: 'Agendar consulta' }} />
          <Stack.Screen name="consulta/[protocolo]" options={{ title: 'Minha consulta' }} />
        </Stack.Protected>

        {/* Médico, recepção e administração */}
        <Stack.Protected guard={equipe} redirectTo="/">
          <Stack.Screen name="equipe/index" options={{ title: 'Área da equipe' }} />
          <Stack.Screen name="equipe/scanner" options={{ title: 'Ler QR da consulta', presentation: 'modal' }} />
        </Stack.Protected>

        <Stack.Protected guard={!!usuario} redirectTo="/">
          <Stack.Screen name="como-chegar" options={{ title: 'Como chegar' }} />
        </Stack.Protected>
      </Stack>
      {bloqueado ? <TelaBloqueio /> : null}
    </>
  );
}
