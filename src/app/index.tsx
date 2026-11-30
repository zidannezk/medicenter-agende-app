// Porta de entrada: manda cada perfil para a sua área (mesma regra do login único do site).
import { Redirect } from 'expo-router';

import { useSessao } from '@/contexts/sessao';

export default function Inicio() {
  const { usuario } = useSessao();
  if (!usuario) return <Redirect href="/entrar" />;
  if (usuario.perfil === 'Paciente') return <Redirect href="/inicio" />;
  return <Redirect href="/equipe" />;
}
