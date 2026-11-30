// Cliente da API REST do MedicenterAgende (mesmo servidor do site).
import { API_URL } from './config';

export class ErroApi extends Error {
  status: number;
  semConexao: boolean;
  constructor(mensagem: string, status = 0, semConexao = false) {
    super(mensagem);
    this.status = status;
    this.semConexao = semConexao;
  }
}

interface Opcoes {
  metodo?: 'GET' | 'POST';
  corpo?: unknown;
  token?: string | null;
  timeoutMs?: number;
}

// O plano gratuito do Render "dorme" depois de 15 min sem acesso e leva ~1 min para acordar,
// por isso o tempo limite padrão é longo.
export async function api<T>(caminho: string, { metodo = 'GET', corpo, token, timeoutMs = 60000 }: Opcoes = {}): Promise<T> {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), timeoutMs);
  let resposta: Response;
  try {
    resposta = await fetch(API_URL + caminho, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: controle.signal,
    });
  } catch (e) {
    const tempoEsgotado = e instanceof Error && e.name === 'AbortError';
    throw new ErroApi(
      tempoEsgotado ? 'O servidor demorou para responder. Tente de novo em alguns segundos.' : 'Sem conexão com o servidor. Verifique sua internet.',
      0,
      true,
    );
  } finally {
    clearTimeout(relogio);
  }
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const msg = (dados && typeof dados === 'object' && 'erro' in dados && typeof dados.erro === 'string') ? dados.erro : 'Não foi possível concluir. Tente novamente.';
    throw new ErroApi(msg, resposta.status);
  }
  return dados as T;
}

export const mensagemDeErro = (e: unknown) => (e instanceof Error ? e.message : 'Algo deu errado. Tente novamente.');
