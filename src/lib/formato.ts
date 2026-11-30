// Formatação de datas, valores e horários em português.
import type { Status } from './tipos';

const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// "2026-12-03" -> Date ao meio-dia (evita erro de fuso ao pegar o dia da semana)
export const dataDeISO = (iso: string) => new Date(iso + 'T12:00:00');

export const isoDeData = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const hojeISO = () => isoDeData(new Date());

export const dataBR = (iso: string) => iso.split('-').reverse().join('/');                     // 03/12/2026
export const diaSemana = (iso: string) => DIAS[dataDeISO(iso).getDay()];                      // Quinta-feira
export const diaSemanaCurto = (iso: string) => DIAS_CURTOS[dataDeISO(iso).getDay()];          // Qui
export const diaEMes = (iso: string) => {
  const [, m, d] = iso.split('-');
  return { dia: d, mes: MESES[Number(m) - 1] };                                                // { dia: '03', mes: 'dez' }
};
export const dataPorExtenso = (iso: string) => diaSemana(iso) + ', ' + dataBR(iso);           // Quinta-feira, 03/12/2026
export const horaBR = (hhmm: string) => hhmm.replace(':', 'h');                                 // 08h30

export const brl = (v: number | null) =>
  v == null ? 'Valor a confirmar' : 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Data e hora da consulta no fuso da clínica (Brasília, UTC-3)
export const momentoDaConsulta = (data: string, hora: string) => new Date(`${data}T${hora}:00-03:00`);

export const quandoSalvo = (ms: number) => {
  const d = new Date(ms);
  return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' às ' +
    String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

export const ROTULO_STATUS: Record<Status, string> = {
  pendente: 'Aguardando confirmação',
  confirmado: 'Confirmada',
  concluido: 'Realizada',
  faltou: 'Não compareceu',
  cancelado: 'Cancelada',
};

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] || nome;
export const apenasDigitos = (t: string) => t.replace(/\D/g, '');

// (12) 99999-0000 enquanto digita
export const mascaraTelefone = (t: string) => {
  const d = apenasDigitos(t).slice(0, 11);
  if (d.length <= 2) return d.length ? '(' + d : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};
