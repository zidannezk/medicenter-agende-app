// Mensagens de confirmação e cancelamento enviadas pela recepção (mesmo texto do site).
import { CLINICA } from './config';
import { dataPorExtenso, horaBR } from './formato';
import type { AgendamentoEquipe } from './tipos';

export function textoWhatsApp(a: AgendamentoEquipe, status: 'confirmado' | 'cancelado') {
  const rotuloMedico = /^Dra\./.test(a.medico) ? 'Médica' : 'Médico';
  const rotuloEsp = /\se\s|,/.test(a.especialidade) ? 'Especialidades' : 'Especialidade';
  const detalhes = [
    `Data: ${dataPorExtenso(a.data)}`,
    `Horário: ${horaBR(a.hora)}`,
    `${rotuloMedico}: ${a.medico}`,
    `${rotuloEsp}: ${a.especialidade}`,
    'Endereço:',
    'Av. Dr. Carlos de Almeida Rodrigues, 495 – Indaiá, Caraguatatuba.',
    `Protocolo de atendimento: ${a.protocolo}`,
  ];
  if (status === 'confirmado') {
    return [
      'Olá! Tudo bem?',
      'Aqui é da equipe do Medicenter Caraguatatuba.',
      'Estamos entrando em contato para confirmar que sua consulta está CONFIRMADA. Confira abaixo os detalhes do seu agendamento:',
      ...detalhes,
      'Pedimos a gentileza de chegar com alguns minutos de antecedência para facilitar o seu atendimento.',
      'Caso não possa comparecer na data e horário agendados, solicitamos que nos avise por este canal, para que possamos realizar o devido ajuste em nossa agenda.',
      'Agradecemos pela confiança e desejamos uma excelente consulta!',
      'Medicenter Caraguatatuba',
    ].join('\n');
  }
  return [
    'Olá! Tudo bem?',
    'Aqui é da equipe do Medicenter Caraguatatuba.',
    'Estamos entrando em contato para informar que sua consulta foi CANCELADA. Confira abaixo os detalhes do agendamento cancelado:',
    ...detalhes,
    'Caso queira remarcar, é só nos responder por este canal ou fazer um novo agendamento pelo nosso site, que encontraremos o melhor horário para você.',
    'Agradecemos pela compreensão!',
    'Medicenter Caraguatatuba',
  ].join('\n');
}

const numeroWhatsApp = (telefone: string) => {
  const d = telefone.replace(/\D/g, '');
  return d.startsWith('55') && d.length >= 12 ? d : '55' + d;
};

export const linkWhatsAppPaciente = (a: AgendamentoEquipe, status: 'confirmado' | 'cancelado') =>
  `https://wa.me/${numeroWhatsApp(a.telefone)}?text=${encodeURIComponent(textoWhatsApp(a, status))}`;

export const linkWhatsAppClinica = (texto = 'Olá! Vim pelo app MedicenterAgende e gostaria de falar com a recepção.') =>
  `https://wa.me/${CLINICA.whatsapp}?text=${encodeURIComponent(texto)}`;
