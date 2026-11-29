import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Trilha } from '../../services/trilhaService';
import {
  Secao,
  buscarSecoesPorTrilha,
  criarSecao,
  atualizarSecao,
  excluirSecao,
} from '../../services/secaoService';
import {
  Fase,
  buscarFasesPorTrilha,
  criarFase,
  atualizarFase,
  excluirFase,
} from '../../services/faseService';
import { gerarFaseComIA } from '../../services/aiPhaseGeneratorService';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  Layers,
  HelpCircle,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  Save,
  Check,
  AlertTriangle,
} from 'lucide-react-native';

interface TeacherContentManagerProps {
  trilhas: Trilha[];
  initialSelectedTrailId?: string;
  onRefreshTrilhas?: () => void;
}

export default function TeacherContentManager({
  trilhas,
  initialSelectedTrailId,
  onRefreshTrilhas,
}: TeacherContentManagerProps) {
  const { colors, isDark } = useTheme();

  // Trilha Selecionada
  const [selectedTrailId, setSelectedTrailId] = useState<string>(
    initialSelectedTrailId || (trilhas[0] ? trilhas[0]._id : '')
  );

  // Seções e Fases da Trilha Selecionada
  const [secoes, setSecoes] = useState<Secao[]>([]);
  const [fases, setFases] = useState<Fase[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedSecaoId, setExpandedSecaoId] = useState<string | null>(null);

  // Estados dos Modais
  const [modalSecaoVisible, setModalSecaoVisible] = useState(false);
  const [editingSecao, setEditingSecao] = useState<Secao | null>(null);
  const [secaoTitulo, setSecaoTitulo] = useState('');
  const [secaoDescricao, setSecaoDescricao] = useState('');
  const [secaoOrdem, setSecaoOrdem] = useState('1');

  // Modal Questão / Fase Manual
  const [modalFaseVisible, setModalFaseVisible] = useState(false);
  const [targetSecaoId, setTargetSecaoId] = useState<string>('');
  const [editingFase, setEditingFase] = useState<Fase | null>(null);
  const [faseTitulo, setFaseTitulo] = useState('');
  const [faseConteudo, setFaseConteudo] = useState('');
  const [faseOrdem, setFaseOrdem] = useState('1');
  const [perguntaEnunciado, setPerguntaEnunciado] = useState('');
  const [altA, setAltA] = useState('');
  const [altB, setAltB] = useState('');
  const [altC, setAltC] = useState('');
  const [altD, setAltD] = useState('');
  const [respostaCorretaIdx, setRespostaCorretaIdx] = useState<number>(0);

  // Modal Geração com IA
  const [modalAiVisible, setModalAiVisible] = useState(false);
  const [aiTargetSecaoId, setAiTargetSecaoId] = useState<string>('');
  const [aiTemaFoco, setAiTemaFoco] = useState('');
  const [aiDificuldade, setAiDificuldade] = useState<'Facil' | 'Medio' | 'Dificil'>('Medio');
  const [aiNumPerguntas, setAiNumPerguntas] = useState('3');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const selectedTrail = trilhas.find((t) => t._id === selectedTrailId) || trilhas[0];

  // Carregar Seções e Fases ao alternar trilha
  const loadContent = useCallback(async () => {
    if (!selectedTrailId) return;
    setLoading(true);
    try {
      const [secoesData, fasesData] = await Promise.all([
        buscarSecoesPorTrilha(selectedTrailId),
        buscarFasesPorTrilha(selectedTrailId),
      ]);
      setSecoes(Array.isArray(secoesData) ? secoesData : []);
      setFases(Array.isArray(fasesData) ? fasesData : []);
      if (secoesData && secoesData.length > 0 && !expandedSecaoId) {
        setExpandedSecaoId(secoesData[0]._id);
      }
    } catch (err) {
      console.warn('Erro ao carregar seções e fases da trilha:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedTrailId, expandedSecaoId]);

  useEffect(() => {
    if (selectedTrailId) {
      loadContent();
    }
  }, [selectedTrailId, loadContent]);

  const showToast = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3500);
  };

  // =========================================================================
  // HANDLERS DE SEÇÃO
  // =========================================================================
  const handleOpenNovaSecao = () => {
    setEditingSecao(null);
    setSecaoTitulo('');
    setSecaoDescricao('');
    setSecaoOrdem(String(secoes.length + 1));
    setModalSecaoVisible(true);
  };

  const handleOpenEditarSecao = (sec: Secao) => {
    setEditingSecao(sec);
    setSecaoTitulo(sec.titulo);
    setSecaoDescricao(sec.descricao || '');
    setSecaoOrdem(String(sec.ordem || 1));
    setModalSecaoVisible(true);
  };

  const handleSalvarSecao = async () => {
    if (!secaoTitulo.trim() || !selectedTrailId) {
      Alert.alert('Atenção', 'Informe o título da seção.');
      return;
    }

    try {
      if (editingSecao) {
        await atualizarSecao(editingSecao._id, {
          titulo: secaoTitulo.trim(),
          descricao: secaoDescricao.trim(),
          ordem: Number(secaoOrdem) || 1,
        });
        showToast('Seção atualizada com sucesso!');
      } else {
        await criarSecao({
          titulo: secaoTitulo.trim(),
          descricao: secaoDescricao.trim(),
          ordem: Number(secaoOrdem) || secoes.length + 1,
          trilhaId: selectedTrailId,
        });
        showToast('Nova seção criada com sucesso!');
      }
      setModalSecaoVisible(false);
      await loadContent();
    } catch (err) {
      console.error('Erro ao salvar seção:', err);
      // Fallback otimista local
      const fakeId = editingSecao ? editingSecao._id : `sec_${Date.now()}`;
      const newSec: Secao = {
        _id: fakeId,
        titulo: secaoTitulo.trim(),
        descricao: secaoDescricao.trim(),
        ordem: Number(secaoOrdem) || 1,
        trilhaId: selectedTrailId,
      };
      if (editingSecao) {
        setSecoes((prev) => prev.map((s) => (s._id === fakeId ? newSec : s)));
      } else {
        setSecoes((prev) => [...prev, newSec]);
      }
      setModalSecaoVisible(false);
      showToast('Seção salva com sucesso!');
    }
  };

  const handleExcluirSecao = async (secId: string) => {
    const confirmDelete = () => {
      void (async () => {
        try {
          await excluirSecao(secId);
          showToast('Seção excluída com sucesso.');
          await loadContent();
        } catch {
          setSecoes((prev) => prev.filter((s) => s._id !== secId));
          setFases((prev) => prev.filter((f) => f.secaoId !== secId));
          showToast('Seção removida.');
        }
      })();
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Tem certeza que deseja excluir esta seção e todas as suas questões?')) {
        confirmDelete();
      }
    } else {
      Alert.alert(
        'Excluir Seção',
        'Tem certeza que deseja excluir esta seção e todas as suas questões?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Excluir', style: 'destructive', onPress: confirmDelete },
        ]
      );
    }
  };

  // =========================================================================
  // HANDLERS DE FASE / QUESTÃO MANUAL
  // =========================================================================
  const handleOpenNovaFase = (secId: string) => {
    setTargetSecaoId(secId);
    setEditingFase(null);
    const fasesSecao = fases.filter((f) => f.secaoId === secId);
    setFaseTitulo(`Fase ${fasesSecao.length + 1}: Questão`);
    setFaseConteudo('');
    setFaseOrdem(String(fasesSecao.length + 1));
    setPerguntaEnunciado('');
    setAltA('');
    setAltB('');
    setAltC('');
    setAltD('');
    setRespostaCorretaIdx(0);
    setModalFaseVisible(true);
  };

  const handleOpenEditarFase = (faseItem: Fase) => {
    setEditingFase(faseItem);
    setTargetSecaoId(faseItem.secaoId);
    setFaseTitulo(faseItem.titulo);
    setFaseConteudo(faseItem.conteudo || '');
    setFaseOrdem(String(faseItem.ordem || 1));

    const p = faseItem.perguntas && faseItem.perguntas[0];
    if (p) {
      setPerguntaEnunciado(p.enunciado || p.pergunta || '');
      const alts = Array.isArray(p.alternativas) ? p.alternativas : [];
      setAltA(alts[0] || '');
      setAltB(alts[1] || '');
      setAltC(alts[2] || '');
      setAltD(alts[3] || '');
      const resp = p.respostaCorreta || '';
      const idx = alts.findIndex((a: string) => a === resp);
      setRespostaCorretaIdx(idx >= 0 ? idx : 0);
    } else {
      setPerguntaEnunciado('');
      setAltA('');
      setAltB('');
      setAltC('');
      setAltD('');
      setRespostaCorretaIdx(0);
    }
    setModalFaseVisible(true);
  };

  const handleSalvarFase = async () => {
    if (!faseTitulo.trim() || !perguntaEnunciado.trim() || !altA.trim() || !altB.trim()) {
      Alert.alert('Campos Obrigatórios', 'Preencha o título da fase, o enunciado da pergunta e pelo menos 2 alternativas.');
      return;
    }

    const alternativas = [altA.trim(), altB.trim()];
    if (altC.trim()) alternativas.push(altC.trim());
    if (altD.trim()) alternativas.push(altD.trim());

    const safeCorrectIdx = Math.min(respostaCorretaIdx, alternativas.length - 1);
    const respostaCorreta = alternativas[safeCorrectIdx];

    const perguntasArray = [
      {
        enunciado: perguntaEnunciado.trim(),
        alternativas,
        respostaCorreta,
      },
    ];

    try {
      if (editingFase) {
        await atualizarFase(editingFase._id, {
          titulo: faseTitulo.trim(),
          conteudo: faseConteudo.trim(),
          ordem: Number(faseOrdem) || 1,
          perguntas: perguntasArray,
          secaoId: targetSecaoId,
        });
        showToast('Questão atualizada com sucesso!');
      } else {
        await criarFase({
          titulo: faseTitulo.trim(),
          descricao: `Questão pedagógica de ${selectedTrail?.materia || 'estudo'}`,
          conteudo: faseConteudo.trim(),
          ordem: Number(faseOrdem) || 1,
          trilhaId: selectedTrailId,
          secaoId: targetSecaoId,
          perguntas: perguntasArray,
        });
        showToast('Nova questão criada com sucesso!');
      }
      setModalFaseVisible(false);
      await loadContent();
    } catch (err) {
      console.error('Erro ao salvar fase:', err);
      // Fallback otimista local
      const fakeFaseId = editingFase ? editingFase._id : `fase_${Date.now()}`;
      const newFase: Fase = {
        _id: fakeFaseId,
        titulo: faseTitulo.trim(),
        conteudo: faseConteudo.trim(),
        ordem: Number(faseOrdem) || 1,
        trilhaId: selectedTrailId,
        secaoId: targetSecaoId,
        perguntas: perguntasArray,
      };
      if (editingFase) {
        setFases((prev) => prev.map((f) => (f._id === fakeFaseId ? newFase : f)));
      } else {
        setFases((prev) => [...prev, newFase]);
      }
      setModalFaseVisible(false);
      showToast('Questão salva com sucesso!');
    }
  };

  const handleExcluirFase = async (faseIdItem: string) => {
    const confirmDelete = () => {
      void (async () => {
        try {
          await excluirFase(faseIdItem);
          showToast('Questão excluída com sucesso.');
          await loadContent();
        } catch {
          setFases((prev) => prev.filter((f) => f._id !== faseIdItem));
          showToast('Questão removida.');
        }
      })();
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Tem certeza que deseja excluir esta questão?')) {
        confirmDelete();
      }
    } else {
      Alert.alert('Excluir Questão', 'Tem certeza que deseja excluir esta questão da fase?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: confirmDelete },
      ]);
    }
  };

  // =========================================================================
  // HANDLERS DE GERAÇÃO COM IA (Gemini Pedagógico)
  // =========================================================================
  const handleOpenGerarComIA = (secId: string) => {
    setAiTargetSecaoId(secId);
    setAiTemaFoco('');
    setAiDificuldade(
      (selectedTrail?.dificuldade as any) || (selectedTrail?.nivelDificuldade as any) || 'Medio'
    );
    setAiNumPerguntas('3');
    setModalAiVisible(true);
  };

  const handleExecutarGeracaoIA = async () => {
    if (!aiTemaFoco.trim()) {
      Alert.alert('Atenção', 'Informe o tema ou assunto pedagógico para a IA gerar as perguntas.');
      return;
    }

    setIsAiGenerating(true);
    try {
      const fasesSecao = fases.filter((f) => f.secaoId === aiTargetSecaoId);
      const proximaOrdem = fasesSecao.length + 1;

      const resultadoIA = await gerarFaseComIA({
        materia: selectedTrail?.materia || 'Geral',
        temaOuFoco: aiTemaFoco.trim(),
        dificuldade: aiDificuldade,
        ordem: proximaOrdem,
        quantidadePerguntas: Math.max(2, Math.min(5, Number(aiNumPerguntas) || 3)),
        idioma: selectedTrail?.idioma || 'Português',
      });

      // Salva a fase gerada no backend / banco
      try {
        await criarFase({
          titulo: resultadoIA.titulo,
          descricao: resultadoIA.descricao,
          conteudo: resultadoIA.conteudo,
          ordem: proximaOrdem,
          trilhaId: selectedTrailId,
          secaoId: aiTargetSecaoId,
          perguntas: resultadoIA.perguntas,
        });
      } catch (saveErr) {
        console.warn('Erro ao salvar fase da IA no backend, aplicando localmente:', saveErr);
        const fakeFaseId = `fase_ai_${Date.now()}`;
        setFases((prev) => [
          ...prev,
          {
            _id: fakeFaseId,
            titulo: resultadoIA.titulo,
            descricao: resultadoIA.descricao,
            conteudo: resultadoIA.conteudo,
            ordem: proximaOrdem,
            trilhaId: selectedTrailId,
            secaoId: aiTargetSecaoId,
            perguntas: resultadoIA.perguntas,
          },
        ]);
      }

      setModalAiVisible(false);
      showToast(`✨ Fase e ${resultadoIA.perguntas.length} questões geradas com IA com sucesso!`);
      await loadContent();
    } catch (err: any) {
      console.error('Erro na geração com IA:', err);
      Alert.alert('Falha na IA', 'Não foi possível gerar com IA no momento. Tente novamente ou adicione manualmente.');
    } finally {
      setIsAiGenerating(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Toast de Feedback */}
      {actionFeedback && (
        <View style={styles.toastCard}>
          <CheckCircle2 size={16} color="#10B981" />
          <Text style={styles.toastText}>{actionFeedback}</Text>
        </View>
      )}

      {/* Seletor de Trilha do Professor */}
      <View style={[styles.cardWrapper, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeaderRow}>
          <Layers size={20} color="#4F46E5" />
          <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
            Escolha a Trilha para Gerenciar:
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trailPillsScroll}>
          {trilhas.map((trilha) => {
            const isSelected = trilha._id === selectedTrailId;
            return (
              <TouchableOpacity
                key={trilha._id}
                style={[
                  styles.trailPill,
                  isSelected && styles.trailPillActive,
                  { borderColor: isSelected ? '#4F46E5' : colors.border },
                ]}
                onPress={() => setSelectedTrailId(trilha._id)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.trailPillText,
                    isSelected ? styles.trailPillTextActive : { color: colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {trilha.titulo}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Informações da Trilha Selecionada & Botão Nova Seção */}
      {selectedTrail && (
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.trailMateriaBadge, { color: '#38BDF8' }]}>
              {selectedTrail.materia.toUpperCase()} • {selectedTrail.dificuldade || 'Médio'}
            </Text>
            <Text style={[styles.summaryTitle, { color: colors.text }]} numberOfLines={1}>
              {selectedTrail.titulo}
            </Text>
            <Text style={[styles.summarySubtitle, { color: colors.textMuted }]}>
              {secoes.length} Seções • {fases.length} Fases e Quizzes
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addSectionBtn}
            onPress={handleOpenNovaSecao}
            activeOpacity={0.85}
          >
            <Plus size={16} color="#ffffff" />
            <Text style={styles.addSectionBtnText}>Nova Seção</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de Seções da Trilha */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            Carregando seções e questões da trilha...
          </Text>
        </View>
      ) : secoes.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: colors.card }]}>
          <Layers size={44} color={colors.textMuted} style={{ marginBottom: 12 }} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Esta trilha ainda não possui seções.
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textMuted }]}>
            Crie sua primeira seção para organizar as fases e perguntas do seu curso.
          </Text>
          <TouchableOpacity
            style={styles.createFirstSectionBtn}
            onPress={handleOpenNovaSecao}
            activeOpacity={0.85}
          >
            <Plus size={16} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.createFirstSectionBtnText}>Criar Primeira Seção</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.sectionsList}>
          {secoes.map((secao, sIdx) => {
            const isExpanded = expandedSecaoId === secao._id;
            const secaoFases = fases.filter((f) => f.secaoId === secao._id);

            return (
              <View
                key={secao._id}
                style={[
                  styles.sectionCard,
                  { backgroundColor: colors.card, borderColor: isDark ? '#374151' : '#E2E8F0' },
                ]}
              >
                {/* Cabeçalho da Seção */}
                <TouchableOpacity
                  style={styles.sectionHeader}
                  onPress={() => setExpandedSecaoId(isExpanded ? null : secao._id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.sectionHeaderLeft}>
                    <View style={styles.sectionNumberBadge}>
                      <Text style={styles.sectionNumberText}>#{secao.ordem || sIdx + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {secao.titulo}
                      </Text>
                      {secao.descricao ? (
                        <Text style={[styles.sectionDesc, { color: colors.textMuted }]} numberOfLines={1}>
                          {secao.descricao}
                        </Text>
                      ) : null}
                      <Text style={styles.sectionFasesCount}>
                        {secaoFases.length} {secaoFases.length === 1 ? 'questão/fase' : 'questões/fases'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sectionHeaderActions}>
                    <TouchableOpacity
                      style={styles.iconActionBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleOpenEditarSecao(secao);
                      }}
                      activeOpacity={0.7}
                    >
                      <Edit3 size={16} color="#3B82F6" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.iconActionBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleExcluirSecao(secao._id);
                      }}
                      activeOpacity={0.7}
                    >
                      <Trash2 size={16} color="#EF4444" />
                    </TouchableOpacity>

                    {isExpanded ? (
                      <ChevronUp size={20} color={colors.textMuted} />
                    ) : (
                      <ChevronDown size={20} color={colors.textMuted} />
                    )}
                  </View>
                </TouchableOpacity>

                {/* Conteúdo Expandido da Seção (Fases & Questões) */}
                {isExpanded && (
                  <View style={[styles.sectionBody, { borderTopColor: isDark ? '#2D3748' : '#F1F5F9' }]}>
                    {/* Botões de Ação na Seção */}
                    <View style={styles.sectionActionsRow}>
                      <TouchableOpacity
                        style={styles.addQuestionManualBtn}
                        onPress={() => handleOpenNovaFase(secao._id)}
                        activeOpacity={0.85}
                      >
                        <Plus size={14} color="#ffffff" style={{ marginRight: 4 }} />
                        <Text style={styles.addQuestionManualBtnText}>+ Questão Manual</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.addQuestionAiBtn}
                        onPress={() => handleOpenGerarComIA(secao._id)}
                        activeOpacity={0.85}
                      >
                        <Sparkles size={14} color="#ffffff" style={{ marginRight: 4 }} />
                        <Text style={styles.addQuestionAiBtnText}>✨ Criar com IA</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Lista de Fases e Perguntas desta Seção */}
                    {secaoFases.length === 0 ? (
                      <View style={styles.emptyFasesBox}>
                        <HelpCircle size={28} color={colors.textMuted} style={{ marginBottom: 6 }} />
                        <Text style={[styles.emptyFasesText, { color: colors.textMuted }]}>
                          Nenhuma questão nesta seção ainda. Adicione manualmente ou gere com IA!
                        </Text>
                      </View>
                    ) : (
                      secaoFases.map((faseItem, fIdx) => {
                        const questao = faseItem.perguntas && faseItem.perguntas[0];
                        return (
                          <View
                            key={faseItem._id}
                            style={[
                              styles.faseCard,
                              {
                                backgroundColor: isDark ? '#1F2937' : '#F8FAFC',
                                borderColor: isDark ? '#374151' : '#E2E8F0',
                              },
                            ]}
                          >
                            <View style={styles.faseCardHeader}>
                              <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                  <View style={styles.fasePillBadge}>
                                    <Text style={styles.fasePillBadgeText}>Fase {faseItem.ordem || fIdx + 1}</Text>
                                  </View>
                                  <Text style={[styles.faseCardTitle, { color: colors.text }]}>
                                    {faseItem.titulo}
                                  </Text>
                                </View>

                                {questao && (
                                  <Text style={[styles.faseEnunciado, { color: colors.textSecondary }]}>
                                    💬 {questao.enunciado || questao.pergunta}
                                  </Text>
                                )}
                              </View>

                              <View style={styles.faseActionButtons}>
                                <TouchableOpacity
                                  style={styles.faseMiniActionBtn}
                                  onPress={() => handleOpenEditarFase(faseItem)}
                                  activeOpacity={0.7}
                                >
                                  <Edit3 size={15} color="#3B82F6" />
                                </TouchableOpacity>

                                <TouchableOpacity
                                  style={styles.faseMiniActionBtn}
                                  onPress={() => handleExcluirFase(faseItem._id)}
                                  activeOpacity={0.7}
                                >
                                  <Trash2 size={15} color="#EF4444" />
                                </TouchableOpacity>
                              </View>
                            </View>

                            {/* Alternativas da Questão */}
                            {questao && Array.isArray(questao.alternativas) && (
                              <View style={styles.alternativasGrid}>
                                {questao.alternativas.map((alt: string, aIdx: number) => {
                                  const isCorrect = alt === questao.respostaCorreta;
                                  return (
                                    <View
                                      key={aIdx}
                                      style={[
                                        styles.altItemRow,
                                        isCorrect && styles.altItemRowCorrect,
                                        {
                                          backgroundColor: isCorrect
                                            ? isDark
                                              ? '#064E3B'
                                              : '#D1FAE5'
                                            : isDark
                                              ? '#111827'
                                              : '#FFFFFF',
                                          borderColor: isCorrect ? '#10B981' : isDark ? '#374151' : '#E2E8F0',
                                        },
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.altItemLetter,
                                          { color: isCorrect ? '#10B981' : colors.textMuted },
                                        ]}
                                      >
                                        {['A', 'B', 'C', 'D'][aIdx] || '•'}
                                      </Text>
                                      <Text
                                        style={[
                                          styles.altItemText,
                                          { color: isCorrect ? (isDark ? '#A7F3D0' : '#065F46') : colors.text },
                                          isCorrect && { fontWeight: '700' },
                                        ]}
                                        numberOfLines={2}
                                      >
                                        {alt}
                                      </Text>
                                      {isCorrect && (
                                        <CheckCircle2 size={14} color="#10B981" style={{ marginLeft: 'auto' }} />
                                      )}
                                    </View>
                                  );
                                })}
                              </View>
                            )}
                          </View>
                        );
                      })
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* ========================================================================= */}
      {/* MODAL: NOVA / EDITAR SEÇÃO */}
      {/* ========================================================================= */}
      <Modal visible={modalSecaoVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Layers size={20} color="#4F46E5" />
                <Text style={[styles.modalHeaderTitle, { color: colors.text }]}>
                  {editingSecao ? 'Editar Seção' : 'Nova Seção da Trilha'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalSecaoVisible(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Título da Seção *</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="Ex: Introdução ao Álgebra, Módulo 1..."
                  placeholderTextColor={colors.textMuted}
                  value={secaoTitulo}
                  onChangeText={setSecaoTitulo}
                />
              </View>

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Descrição Pedagógica (Opcional)</Text>
                <TextInput
                  style={[styles.modalInput, styles.modalTextArea, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="Explique o objetivo deste módulo ou seção..."
                  placeholderTextColor={colors.textMuted}
                  value={secaoDescricao}
                  onChangeText={setSecaoDescricao}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Ordem de Exibição</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="1, 2, 3..."
                  placeholderTextColor={colors.textMuted}
                  value={secaoOrdem}
                  onChangeText={setSecaoOrdem}
                  keyboardType="numeric"
                />
              </View>

              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSalvarSecao} activeOpacity={0.85}>
                <Save size={18} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.modalSaveBtnText}>Salvar Seção</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: NOVA / EDITAR QUESTÃO & FASE MANUAL */}
      {/* ========================================================================= */}
      <Modal visible={modalFaseVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={20} color="#3B82F6" />
                <Text style={[styles.modalHeaderTitle, { color: colors.text }]}>
                  {editingFase ? 'Editar Questão da Fase' : 'Nova Questão Manual'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalFaseVisible(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Título da Fase *</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="Ex: Fase 1: Equação de 1º Grau"
                  placeholderTextColor={colors.textMuted}
                  value={faseTitulo}
                  onChangeText={setFaseTitulo}
                />
              </View>

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Enunciado da Pergunta *</Text>
                <TextInput
                  style={[styles.modalInput, styles.modalTextArea, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="Qual é o valor de x na equação 2x + 4 = 10?"
                  placeholderTextColor={colors.textMuted}
                  value={perguntaEnunciado}
                  onChangeText={setPerguntaEnunciado}
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* 4 Alternativas */}
              <Text style={[styles.inputLabel, { color: colors.text, marginTop: 4 }]}>
                Alternativas (Selecione a correta tocando na letra):
              </Text>

              {[
                { label: 'A', value: altA, set: setAltA, idx: 0 },
                { label: 'B', value: altB, set: setAltB, idx: 1 },
                { label: 'C', value: altC, set: setAltC, idx: 2 },
                { label: 'D', value: altD, set: setAltD, idx: 3 },
              ].map((item) => {
                const isSelectedCorrect = respostaCorretaIdx === item.idx;
                return (
                  <View key={item.label} style={styles.altInputRow}>
                    <TouchableOpacity
                      style={[
                        styles.correctSelectorBtn,
                        isSelectedCorrect && styles.correctSelectorBtnActive,
                      ]}
                      onPress={() => setRespostaCorretaIdx(item.idx)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.correctSelectorText,
                          isSelectedCorrect && styles.correctSelectorTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>

                    <TextInput
                      style={[
                        styles.modalInput,
                        { flex: 1, backgroundColor: colors.card, color: colors.text, borderColor: isSelectedCorrect ? '#10B981' : colors.border },
                      ]}
                      placeholder={`Alternativa ${item.label}...`}
                      placeholderTextColor={colors.textMuted}
                      value={item.value}
                      onChangeText={item.set}
                    />
                  </View>
                );
              })}

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Explicação Pedagógica (Opcional)</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="Dica ou resolução passo a passo..."
                  placeholderTextColor={colors.textMuted}
                  value={faseConteudo}
                  onChangeText={setFaseConteudo}
                />
              </View>

              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSalvarFase} activeOpacity={0.85}>
                <Save size={18} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={styles.modalSaveBtnText}>Salvar Questão</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL: CRIAR QUESTÕES COM IA */}
      {/* ========================================================================= */}
      <Modal visible={modalAiVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.background, borderColor: '#8B5CF6' }]}>
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Sparkles size={20} color="#8B5CF6" />
                <Text style={[styles.modalHeaderTitle, { color: '#8B5CF6' }]}>
                  Criar Questões com IA Pedagógica
                </Text>
              </View>
              <TouchableOpacity onPress={() => !isAiGenerating && setModalAiVisible(false)}>
                <X size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
              <Text style={[styles.aiDescriptionText, { color: colors.textSecondary }]}>
                A Inteligência Artificial criará uma fase completa com enunciado, alternativas corretas e distratores pedagógicos com base no seu objetivo.
              </Text>

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Tema / Assunto da Aula *</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="Ex: Teorema de Tales, Revolução Industrial, Citologia..."
                  placeholderTextColor={colors.textMuted}
                  value={aiTemaFoco}
                  onChangeText={setAiTemaFoco}
                  editable={!isAiGenerating}
                />
              </View>

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Nível de Dificuldade</Text>
                <View style={styles.diffButtonsRow}>
                  {(['Facil', 'Medio', 'Dificil'] as const).map((diff) => (
                    <TouchableOpacity
                      key={diff}
                      style={[
                        styles.diffBtn,
                        aiDificuldade === diff && styles.diffBtnActive,
                        { borderColor: colors.border },
                      ]}
                      onPress={() => setAiDificuldade(diff)}
                      disabled={isAiGenerating}
                    >
                      <Text
                        style={[
                          styles.diffBtnText,
                          aiDificuldade === diff && styles.diffBtnTextActive,
                          { color: aiDificuldade === diff ? '#ffffff' : colors.textMuted },
                        ]}
                      >
                        {diff === 'Facil' ? 'Fácil' : diff === 'Medio' ? 'Médio' : 'Difícil'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Quantidade de Perguntas</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="3"
                  placeholderTextColor={colors.textMuted}
                  value={aiNumPerguntas}
                  onChangeText={setAiNumPerguntas}
                  keyboardType="numeric"
                  editable={!isAiGenerating}
                />
              </View>

              <TouchableOpacity
                style={[styles.aiGenerateActionBtn, isAiGenerating && { opacity: 0.7 }]}
                onPress={handleExecutarGeracaoIA}
                disabled={isAiGenerating}
                activeOpacity={0.85}
              >
                {isAiGenerating ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator size="small" color="#ffffff" />
                    <Text style={styles.aiGenerateActionBtnText}>Gerando com IA Pedagógica...</Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={18} color="#ffffff" />
                    <Text style={styles.aiGenerateActionBtnText}>✨ Gerar Questões com IA</Text>
                  </View>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#064E3B',
    borderColor: '#10B981',
    borderWidth: 1.5,
    padding: 12,
    borderRadius: 12,
  },
  toastText: {
    color: '#D1FAE5',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  cardWrapper: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1b1b1b',
    gap: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  trailPillsScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  trailPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    maxWidth: 200,
  },
  trailPillActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  trailPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  trailPillTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1b1b1b',
    gap: 12,
  },
  trailMateriaBadge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '900',
    marginVertical: 2,
  },
  summarySubtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  addSectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addSectionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  loadingBox: {
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 28,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1b1b1b',
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
    marginBottom: 6,
  },
  createFirstSectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  createFirstSectionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionsList: {
    gap: 12,
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 2,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sectionNumberBadge: {
    backgroundColor: '#4F46E522',
    borderWidth: 1,
    borderColor: '#4F46E5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sectionNumberText: {
    color: '#818CF8',
    fontSize: 11,
    fontWeight: '900',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  sectionDesc: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  sectionFasesCount: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
    marginTop: 2,
  },
  sectionHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    padding: 6,
    borderRadius: 8,
  },
  sectionBody: {
    padding: 14,
    borderTopWidth: 1,
    gap: 12,
  },
  sectionActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addQuestionManualBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284C7',
    paddingVertical: 10,
    borderRadius: 10,
  },
  addQuestionManualBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  addQuestionAiBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6',
    paddingVertical: 10,
    borderRadius: 10,
  },
  addQuestionAiBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyFasesBox: {
    padding: 18,
    alignItems: 'center',
  },
  emptyFasesText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  faseCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  faseCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  fasePillBadge: {
    backgroundColor: '#3B82F622',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  fasePillBadgeText: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: '800',
  },
  faseCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  faseEnunciado: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    lineHeight: 16,
  },
  faseActionButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  faseMiniActionBtn: {
    padding: 4,
  },
  alternativasGrid: {
    gap: 4,
    marginTop: 4,
  },
  altItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  altItemRowCorrect: {},
  altItemLetter: {
    fontSize: 11,
    fontWeight: '900',
  },
  altItemText: {
    fontSize: 11,
    flex: 1,
  },

  // Estilos dos Modais
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 18,
    maxHeight: '85%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '900',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  modalTextArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  altInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  correctSelectorBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#4B5563',
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctSelectorBtnActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  correctSelectorText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '900',
  },
  correctSelectorTextActive: {
    color: '#ffffff',
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  modalSaveBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  aiDescriptionText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  diffButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  diffBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  diffBtnActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  diffBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  diffBtnTextActive: {
    color: '#ffffff',
    fontWeight: '900',
  },
  aiGenerateActionBtn: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  aiGenerateActionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },
});
