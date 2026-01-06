
export enum PetSpecies {
  DOG = 'Cachorro',
  CAT = 'Gato',
  BIRD = 'Pássaro',
  OTHER = 'Outro'
}

export interface WeightRecord {
  date: string;
  weight: number;
}

export interface HealthRecord {
  id: string;
  type: 'Vacina' | 'Vermífugo' | 'Consulta' | 'Medicamento';
  title: string;
  date: string;
  notes?: string;
  completed: boolean;
  signature?: string; // Base64 da assinatura
  vetName?: string;
  vetCRMV?: string;
  signedAt?: string;
}

export interface Pet {
  id: string;
  name: string;
  species: PetSpecies;
  breed: string;
  birthDate: string;
  weightHistory: WeightRecord[];
  healthRecords: HealthRecord[];
  photo?: string;
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
