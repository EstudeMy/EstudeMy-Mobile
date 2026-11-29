import api from './api';
import { API_ENDPOINTS } from '../config/api.config';

export interface Secao {
  _id: string;
  titulo: string;
  descricao?: string;
  ordem: number;
  trilhaId: string;
}

export const buscarSecoesPorTrilha = async (trilhaId: string): Promise<Secao[]> => {
  const response = await api.get(API_ENDPOINTS.SECOES.POR_TRILHA(trilhaId));
  return response.data || [];
};

export const buscarSecaoPorId = async (id: string): Promise<Secao> => {
  const response = await api.get(API_ENDPOINTS.SECOES.POR_ID(id));
  return response.data;
};

export const criarSecao = async (dados: {
  titulo: string;
  descricao?: string;
  ordem?: number;
  trilhaId: string;
}): Promise<Secao> => {
  const payload = {
    titulo: dados.titulo.trim(),
    descricao: dados.descricao?.trim() || '',
    ordem: dados.ordem !== undefined ? Number(dados.ordem) : 1,
    trilhaId: dados.trilhaId,
  };
  const response = await api.post('/api/secoes', payload);
  return response.data;
};

export const atualizarSecao = async (
  id: string,
  dados: Partial<{ titulo: string; descricao: string; ordem: number }>
): Promise<Secao> => {
  const response = await api.put(`/api/secoes/${id}`, dados);
  return response.data;
};

export const excluirSecao = async (id: string): Promise<void> => {
  await api.delete(`/api/secoes/${id}`);
};
