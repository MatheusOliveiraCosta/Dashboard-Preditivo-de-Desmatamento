// Conteúdo ESTÁTICO do pop-up "Explorar Metodologia" da tela de Projeção (RF19 / UC12).
// Descreve o que o ETL faz em etl/pipeline/modelo.py. Se mudar o cálculo ou os parâmetros em
// etl/pipeline/config.py (JANELA_MODELO, ANOS_PROJECAO, MIN_ANOS_MODELO), atualize aqui.
// O texto deve ser revisado pela equipe do "Despertar para a Ciência" (RF21).

import type { SecaoExplicativa } from '@/content/dinamicaClimatica'

// Valores padrão do ETL.
const JANELA_ANOS = 15
const ANOS_PROJETADOS = 7
const MINIMO_ANOS = 8

export interface SecaoMetodologia extends SecaoExplicativa {
  itens?: string[]
}

export const TITULO_METODOLOGIA = 'Como a projeção é calculada'

export const INTRODUCAO_METODOLOGIA =
  'A projeção desta tela é uma estimativa estatística de tendência: ela mostra para onde a área desmatada caminha se o padrão dos últimos anos continuar. Não é uma previsão do que vai acontecer.'

export const METODOLOGIA_PROJECAO: SecaoMetodologia[] = [
  {
    titulo: '1. Os dados de partida',
    paragrafos: [
      'O cálculo usa a área desmatada por ano medida pelo PRODES, do INPE, para cada estado da Amazônia Legal e para cada bioma. A série do Brasil é a soma dos biomas.',
      'Só entram anos já consolidados: o ano mais recente, ainda parcial, fica de fora para não distorcer o resultado. O último ano usado é o "ano base" mostrado na tela.',
    ],
  },
  {
    titulo: '2. A linha de tendência',
    paragrafos: [
      `Com os últimos ${JANELA_ANOS} anos de cada região, o modelo traça a reta que melhor se ajusta aos pontos "ano × área desmatada" (regressão linear, pelo método dos mínimos quadrados). A inclinação da reta indica quanto a área tende a subir ou cair, em média, a cada ano.`,
      `Depois, a reta é prolongada por ${ANOS_PROJETADOS} anos além do ano base. Esses valores formam a linha tracejada do gráfico. Cada região é calculada separadamente, e são necessários pelo menos ${MINIMO_ANOS} anos de dados para projetar.`,
    ],
  },
  {
    titulo: '3. A margem de incerteza (95%)',
    paragrafos: [
      'A faixa colorida mostra o quanto o valor real pode se afastar da linha. Ela é calculada a partir da distância que os anos passados tiveram em relação à reta: quanto mais irregular foi o histórico, mais larga é a faixa.',
      'A faixa também se alarga para os anos mais distantes, porque quanto mais longe no futuro, menos confiável é a estimativa. Se o padrão do passado se mantiver, espera-se que cerca de 95% dos valores reais caiam dentro dela.',
    ],
  },
  {
    titulo: '4. Como o modelo é testado',
    paragrafos: [
      'Para checar se o método funciona, o modelo é ajustado apenas com dados até certo ano e tenta prever o ano seguinte, que já é conhecido. Isso é repetido para os três anos mais recentes, e as previsões são comparadas com o que realmente aconteceu.',
    ],
  },
  {
    titulo: '5. O que a projeção não considera',
    paragrafos: [
      'O modelo olha só para o histórico de desmatamento. Mudanças em políticas de fiscalização, na economia, em eventos climáticos extremos ou em outros fatores não entram no cálculo, e por isso podem tornar o resultado diferente da projeção.',
    ],
    itens: [
      'A reta não faz curvas: ela não "aprende" que uma tendência pode se inverter de repente.',
      'A área desmatada não pode ser negativa, então valores abaixo de zero são cortados em zero.',
      'Quanto maior o horizonte, maior a incerteza. Use os anos mais próximos com mais cautela do que os mais distantes.',
    ],
  },
]
