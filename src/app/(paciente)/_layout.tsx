// Abas inferiores do paciente (ergonomia mobile: tudo ao alcance do polegar).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';

import type { NomeIcone } from '@/components/ui';
import { cores, fontes } from '@/lib/tema';

const ATIVA = cores.verdeEscuro;
const INATIVA = '#7d8c83';
// Ícone da aba: verde quando a aba está aberta.
const icone = (nome: NomeIcone) => function IconeAba({ focused, size }: { focused: boolean; size: number }) {
  return <Ionicons name={nome} size={size} color={focused ? ATIVA : INATIVA} />;
};

export default function AbasPaciente() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: cores.escuro },
        headerTintColor: cores.branco,
        headerTitleStyle: { fontFamily: fontes.titulo, fontSize: 17 },
        tabBarActiveTintColor: ATIVA,
        tabBarInactiveTintColor: INATIVA,
        tabBarLabelStyle: { fontFamily: fontes.textoMedio, fontSize: 12 },
        tabBarStyle: { borderTopColor: cores.linha },
        sceneStyle: { backgroundColor: cores.fundo },
      }}>
      <Tabs.Screen
        name="inicio"
        options={{ title: 'Início', headerShown: false, tabBarIcon: icone('home') }}
      />
      <Tabs.Screen
        name="medicos"
        options={{ title: 'Médicos', tabBarIcon: icone('medkit') }}
      />
      <Tabs.Screen
        name="consultas"
        options={{ title: 'Consultas', tabBarIcon: icone('calendar') }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', tabBarIcon: icone('person-circle') }}
      />
    </Tabs>
  );
}
