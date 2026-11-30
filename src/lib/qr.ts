// Conteúdo do QR Code da consulta: o app da equipe lê e encontra o agendamento pelo protocolo.
export const conteudoQR = (protocolo: string) => 'MEDICENTER:' + protocolo;

export function protocoloDoQR(lido: string) {
  const m = lido.trim().match(/^MEDICENTER:(MA-\d{8}-\d{4})$/) || lido.trim().match(/^(MA-\d{8}-\d{4})$/);
  return m ? m[1] : null;
}
