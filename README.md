# MedicenterAgende — App

Aplicativo mobile (React Native + Expo) de agendamento de consultas da **Medicenter Caraguatatuba**.
O paciente escolhe o médico, vê os horários livres em tempo real e faz o pré-agendamento.
A clínica confirma pelo WhatsApp e, no dia, a recepção lê o **QR Code** da consulta direto da tela do paciente.

É a versão mobile do nosso site [MedicenterAgende](https://github.com/zidannezk/medicenter-agende). Os dois usam o **mesmo back-end** (Node.js + SQLite no Render), então a conta, os médicos e as consultas são os mesmos no site e no app.

> Não é um "Web Wrapper": o app usa câmera, GPS e mapa nativo, biometria, notificações locais, vibração (haptics) e funciona offline com dados salvos no celular.

## Telas

| Login | Início | Médicos | Agendar |
|---|---|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Início](docs/screenshots/02-inicio.png) | ![Médicos](docs/screenshots/03-medicos.png) | ![Agendar](docs/screenshots/04-agendar.png) |

| Consulta + QR Code | Como chegar (GPS) | Agenda da equipe | Leitor de QR |
|---|---|---|---|
| ![Consulta](docs/screenshots/05-consulta-qr.png) | ![Mapa](docs/screenshots/06-como-chegar.png) | ![Equipe](docs/screenshots/07-equipe.png) | ![Scanner](docs/screenshots/08-scanner.png) |

## Recursos nativos (o que o app faz que o site não faz)

| Recurso | Biblioteca | Onde aparece |
|---|---|---|
| Câmera / QR Code | `expo-camera`, `react-native-qrcode-svg` | O paciente mostra o QR da consulta e a recepção lê com a câmera (Equipe → ícone de QR) |
| GPS + mapa | `expo-location`, `react-native-maps` | "Como chegar": posição do usuário, distância até a clínica, rota no Google Maps ou Waze |
| Biometria | `expo-local-authentication` | Perfil → "Entrar com biometria": digital ou rosto ao abrir o app |
| Notificações locais | `expo-notifications` | Lembrete 1 dia e 2 horas antes da consulta (funciona sem internet). Também há o botão "Testar lembrete (10 s)" |
| Vibração | `expo-haptics` | Ao tocar botões, confirmar, errar ou ler um QR |
| Offline | `@react-native-async-storage/async-storage`, `@react-native-community/netinfo` | Médicos e consultas ficam salvos no celular; o formulário de agendamento vira rascunho |
| Login seguro | `expo-secure-store` | O token de sessão fica no armazenamento criptografado do celular |
| Navegação nativa | `expo-router` (Stack + Tabs) | Abas Início, Médicos, Consultas e Perfil |

## Como rodar

Pré-requisitos: [Node.js](https://nodejs.org) 20 ou mais novo e o app **Expo Go (SDK 58)** no celular ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779)).

```bash
git clone <url-deste-repositorio>
cd medicenter-agende-app
npm install
npx expo start
```

1. Abra o **Expo Go** e leia o QR Code que aparece no terminal (no iPhone, use a câmera).
2. O celular e o computador precisam estar **na mesma rede Wi-Fi**. Se a rede bloquear, rode `npx expo start --tunnel`.
3. O primeiro acesso pode levar cerca de 1 minuto: o servidor gratuito do Render "acorda" na primeira requisição.

### Logins de teste

| Perfil | E-mail | Senha |
|---|---|---|
| Paciente | paciente@medicenter.demo (ou crie uma conta no app) | Medicenter@123 |
| Recepção | recepcao@medicenter.demo | Medicenter@123 |
| Médico | medico@medicenter.demo | Medicenter@123 |
| Administrador (só visualiza) | admin@medicenter.demo | Medicenter@123 |

## Servidor (back-end)

| | |
|---|---|
| **URL da API e do site** | https://medicenter-agende.onrender.com |
| **Ambiente** | Demonstração (projeto acadêmico), hospedado no Render plano Free |

**Limitações:** o servidor "dorme" depois de 15 minutos sem acesso, e o primeiro acesso pode levar até 1 minuto. Quando ele reinicia ou dorme, o banco volta ao estado inicial: contas e agendamentos criados nos testes podem sumir, mas as contas de demonstração acima são recriadas.

### Usar outro servidor (opcional)

O app usa `https://medicenter-agende.onrender.com`. Para apontar para o back-end rodando no seu computador, crie um arquivo `.env`:

```
EXPO_PUBLIC_API_URL=http://SEU-IP-NA-REDE:3000
```

## Estrutura

```
src/
  app/                 telas (Expo Router: cada arquivo é uma rota)
    (paciente)/        abas do paciente: inicio, medicos, consultas, perfil
    medico/[id].tsx    detalhe do médico
    agendar/[id].tsx   agendamento (data, horário, convênio, rascunho offline)
    consulta/[protocolo].tsx   consulta, QR Code, lembretes, cancelar
    como-chegar.tsx    mapa + GPS
    equipe/            agenda da equipe e leitor de QR Code
    entrar.tsx         login e cadastro
  components/          componentes reutilizáveis (botões, cartões, tela de bloqueio)
  contexts/sessao.tsx  login, token seguro e biometria (Context API)
  hooks/               Custom Hooks: useMedicos, useConsultas, useHorarios, useRascunho, useRede, useDadosComCache
  lib/                 API, cache, notificações, formatação, tema e configurações
```

Requisitos técnicos da disciplina atendidos: Expo Router, `useState`/`useEffect`/Custom Hooks, `AsyncStorage`, `FlatList` nas listas e todo texto dentro de `<Text>`.

## Dependências principais

- `expo` ~58.1.0, `react-native` 0.88.1, `react` 19.3.0, TypeScript
- `expo-router`: navegação (Stack + Tabs)
- `expo-camera`: leitura de QR Code
- `expo-location` e `react-native-maps`: GPS e mapa
- `expo-local-authentication`: biometria
- `expo-notifications`: lembretes locais
- `expo-haptics`: vibração
- `expo-secure-store`: token de login criptografado
- `@react-native-async-storage/async-storage`: cache offline e rascunhos
- `@react-native-community/netinfo`: detecta se está sem internet
- `react-native-qrcode-svg` e `react-native-svg`: gera o QR Code da consulta
- `@expo/vector-icons`, `@expo-google-fonts/poppins`, `@expo-google-fonts/inter`: ícones e fontes (as mesmas do site)

A lista completa está no `package.json`.

## Integrantes — Grupo Rocket

| Nome | GitHub |
|---|---|
| Zidanne Breno De Souza Cruz | [@zidannezk](https://github.com/zidannezk) |
| Daniel Luiz Conceição | [@DanielLuiz67](https://github.com/DanielLuiz67) |
| Jhonathan Augusto Calixto da Silva | [@usuario](https://github.com/usuario) |
| Gustavo Vinnícius Ribeiro Cazzeli Vaz | [@usuario](https://github.com/usuario) |
| Felipe Pereira De Paula | [@usuario](https://github.com/usuario) |
| Igor Pinheiro Andrade | [@usuario](https://github.com/usuario) |
