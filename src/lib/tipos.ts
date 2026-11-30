// Formatos dos dados que a API do MedicenterAgende devolve.

export type Perfil = 'Paciente' | 'Recepcionista' | 'Médico' | 'Administrador';
export type Status = 'pendente' | 'confirmado' | 'concluido' | 'faltou' | 'cancelado';

export interface Usuario {
  nome: string;
  email: string;
  perfil: Perfil;
  medicoId?: number | null;
  medico?: string | null;
}

export interface Medico {
  id: number;
  nome: string;
  esp: string;            // especialidade
  crm: string;
  dias: string;           // "Seg a Sex"
  diasSemana: number[];   // [1,2,3,4,5] (0 = domingo)
  hor: string;            // "08h–18h"
  duracao: string;
  preco: number | null;   // null = valor a confirmar
  local: string;
  convenios: string;      // "Particular, Unimed, ..."
  sobre: string;
}

// Consulta do paciente (GET /api/minhas-consultas)
export interface Consulta {
  protocolo: string;
  data: string;           // AAAA-MM-DD
  hora: string;           // HH:MM
  status: Status;
  convenio: string;
  paciente: string;
  medicoId: number;
  medico: string;
  especialidade: string;
  local: string;
  valor: number | null;
  passada: boolean;
}

// Agendamento visto pela equipe (GET /api/equipe/agendamentos)
export interface AgendamentoEquipe {
  protocolo: string;
  data: string;
  hora: string;
  status: Status;
  convenio: string;
  paciente: string;
  email: string;
  telefone: string;
  observacoes: string | null;
  temConta: boolean;
  medicoId: number;
  medico: string;
  especialidade: string;
  valor: number | null;
  avisadoEm: string | null;
  acoes: Status[];        // mudanças de status que este usuário pode fazer agora
}
