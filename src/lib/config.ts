// Configuração do app.
// O app usa o MESMO back-end do site (Node.js + SQLite publicado no Render).
// Para testar com o servidor rodando no seu computador, crie um arquivo .env na raiz com:
//   EXPO_PUBLIC_API_URL=http://SEU-IP-NA-REDE:3000
// (o celular e o computador precisam estar na mesma rede Wi-Fi; "localhost" não funciona no celular).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://medicenter-agende.onrender.com').replace(/\/+$/, '');

export const CLINICA = {
  nome: 'Medicenter Caraguatatuba',
  endereco: 'Av. Dr. Carlos de Almeida Rodrigues, 495 – Indaiá',
  enderecoCompleto: 'Av. Dr. Carlos de Almeida Rodrigues, 495 - Indaiá, Caraguatatuba - SP, 11665-220',
  horario: 'Seg. a sex., 8h às 18h',
  coleta: 'Coleta de exames: 8h às 10h',
  telefones: ['(12) 3883-9715', '(12) 3883-9722'],
  whatsapp: '5512991639660',
  whatsappTexto: '(12) 99163-9660',
  // Ponto da avenida (aproximado). Na tela "Como chegar" o app pede ao celular o endereço exato do número 495.
  latitude: -23.6317162,
  longitude: -45.4268994,
  convenios: ['Particular', 'Unimed', 'Bradesco Saúde', 'SulAmérica', 'Porto Saúde', 'Cassi', 'Cabesp', 'Vivest', 'São Francisco Vida'],
};
