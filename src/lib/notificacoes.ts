// Lembretes locais de consulta (expo-notifications).
// São notificações agendadas no próprio celular: funcionam mesmo com o app fechado e sem internet.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { horaBR, momentoDaConsulta } from './formato';
import type { Consulta } from './tipos';

const CANAL = 'lembretes';
const CHAVE_IDS = 'lembretes:ids';            // { [protocolo]: string[] } ids das notificações agendadas
export const CHAVE_ATIVOS = 'lembretes:ativos'; // '1' ou '0' (preferência do paciente)

// Como mostrar a notificação quando o app está aberto.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function lembretesAtivos() {
  return (await AsyncStorage.getItem(CHAVE_ATIVOS)) !== '0';
}

// Pede permissão (e cria o canal no Android). Devolve true se pode notificar.
export async function garantirPermissao() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Lembretes de consulta',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#35c24a',
    });
  }
  const atual = await Notifications.getPermissionsAsync();
  if (atual.granted) return true;
  if (!atual.canAskAgain) return false;
  const pedido = await Notifications.requestPermissionsAsync();
  return pedido.granted;
}

async function lerIds(): Promise<Record<string, string[]>> {
  try { return JSON.parse((await AsyncStorage.getItem(CHAVE_IDS)) || '{}'); } catch { return {}; }
}

// Agenda dois lembretes: 1 dia antes e 2 horas antes da consulta (só os que ainda estão no futuro).
export async function agendarLembretes(c: Pick<Consulta, 'protocolo' | 'data' | 'hora' | 'medico'>) {
  if (!(await lembretesAtivos()) || !(await garantirPermissao())) return 0;
  await cancelarLembretes(c.protocolo);
  const consulta = momentoDaConsulta(c.data, c.hora).getTime();
  const avisos = [
    { antes: 24 * 3600 * 1000, titulo: 'Sua consulta é amanhã', corpo: `${c.medico} às ${horaBR(c.hora)}. Toque para ver os detalhes e o QR Code.` },
    { antes: 2 * 3600 * 1000, titulo: 'Sua consulta é daqui a 2 horas', corpo: `${c.medico} às ${horaBR(c.hora)} no Medicenter. Veja como chegar no app.` },
  ];
  const ids: string[] = [];
  for (const a of avisos) {
    const quando = consulta - a.antes;
    if (quando < Date.now() + 60 * 1000) continue;
    ids.push(await Notifications.scheduleNotificationAsync({
      content: { title: a.titulo, body: a.corpo, data: { protocolo: c.protocolo } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: quando, channelId: CANAL },
    }));
  }
  const mapa = await lerIds();
  mapa[c.protocolo] = ids;
  await AsyncStorage.setItem(CHAVE_IDS, JSON.stringify(mapa));
  return ids.length;
}

export async function cancelarLembretes(protocolo: string) {
  const mapa = await lerIds();
  for (const id of mapa[protocolo] || []) {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  }
  delete mapa[protocolo];
  await AsyncStorage.setItem(CHAVE_IDS, JSON.stringify(mapa));
}

export async function temLembretes(protocolo: string) {
  return ((await lerIds())[protocolo] || []).length > 0;
}

export async function cancelarTodosLembretes() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(CHAVE_IDS);
}

// Para a apresentação: mostra um lembrete de exemplo daqui a 10 segundos.
export async function lembreteDeTeste() {
  if (!(await garantirPermissao())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Lembrete de consulta (teste)', body: 'É assim que o MedicenterAgende avisa antes da sua consulta.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 10, channelId: CANAL },
  });
  return true;
}
