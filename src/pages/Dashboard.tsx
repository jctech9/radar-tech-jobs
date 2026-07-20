import { lazy, Suspense, useMemo, useState } from 'react';
import type { JobCategory } from '../../shared/job';
import { JOB_CATEGORIES } from '../../shared/job';
import type { SeriesItem } from '../components/Charts';
import { MetricCard } from '../components/MetricCard';
import { useDashboardData } from '../hooks/useDashboardData';

const CATEGORY_LABELS: Record<JobCategory, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full stack',
  mobile: 'Mobile',
  data_ai: 'Dados & IA',
  devops_cloud: 'DevOps & Cloud',
  infrastructure_networks: 'Infra & Redes',
  cybersecurity: 'Cibersegurança',
  qa_testing: 'QA & Testes',
  support: 'Suporte',
  automation: 'Automação',
  other_it: 'Outras TI',
};
const SENIORITY_LABELS: Record<string, string> = {
  internship: 'Estágio',
  junior: 'Júnior',
  mid: 'Pleno',
  senior: 'Sênior',
  lead: 'Liderança',
  unspecified: 'Não informada',
};
const WORK_MODEL_LABELS: Record<string, string> = {
  remote: 'Remoto',
  hybrid: 'Híbrido',
  onsite: 'Presencial',
  unspecified: 'Não informado',
};
const DASHBOARD_LOADED_AT = Date.now();
const HistoryChart = lazy(() =>
  import('../components/Charts').then((module) => ({ default: module.HistoryChart })),
);
const HorizontalBarChart = lazy(() =>
  import('../components/Charts').then((module) => ({ default: module.HorizontalBarChart })),
);
const DistributionChart = lazy(() =>
  import('../components/Charts').then((module) => ({ default: module.DistributionChart })),
);

export function Dashboard() {
  const { snapshots, loading, error, isDemo } = useDashboardData();
  const [period, setPeriod] = useState(12);
  const [category, setCategory] = useState<'all' | JobCategory>('all');
  const visible = useMemo(() => snapshots.slice(-period), [snapshots, period]);
  const latest = visible.at(-1);
  const previous = visible.at(-2);

  if (loading)
    return (
      <StatusPage title="Carregando indicadores…" detail="Consultando os snapshots semanais." />
    );
  if (error) return <StatusPage title="Não foi possível carregar o radar" detail={error} error />;
  if (!latest)
    return (
      <StatusPage
        title="Ainda não há dados"
        detail="Execute a coleta para criar o primeiro snapshot semanal."
      />
    );

  const currentValue = category === 'all' ? latest.totalActive : latest.byCategory[category];
  const previousValue = previous
    ? category === 'all'
      ? previous.totalActive
      : previous.byCategory[category]
    : null;
  const variation = previousValue ? ((currentValue - previousValue) / previousValue) * 100 : null;
  const stale = DASHBOARD_LOADED_AT - new Date(latest.collectedAt).getTime() > 10 * 86_400_000;
  const history = visible.map((item) => ({
    week: item.weekId.replace(/^\d{4}-/, ''),
    value: category === 'all' ? item.totalActive : item.byCategory[category],
  }));

  return (
    <main>
      <header className="hero">
        <div className="brand-mark" aria-hidden="true">
          <span />
        </div>
        <div className="hero-copy">
          <div className="eyebrow">INTELIGÊNCIA DE MERCADO · BRASIL</div>
          <h1>
            Radar <em>Tech Jobs</em>
          </h1>
          <p>Monitoramento semanal de vagas em Tecnologia da Informação</p>
        </div>
        <div className="hero-status">
          {isDemo && <span className="demo-badge">Modo demonstração · dados fictícios</span>}
          <span>
            Última coleta <strong>{formatDate(latest.collectedAt)}</strong>
          </span>
        </div>
      </header>

      {(stale || Object.keys(latest.errorsBySource).length > 0) && (
        <div className="notice" role="status">
          {stale ? 'Os dados estão desatualizados. ' : ''}
          {Object.keys(latest.errorsBySource).length > 0
            ? 'Uma ou mais fontes tiveram falhas na última coleta.'
            : ''}
        </div>
      )}

      <section className="filters" aria-label="Filtros do dashboard">
        <label>
          Período
          <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            <option value={6}>6 semanas</option>
            <option value={12}>12 semanas</option>
            <option value={26}>26 semanas</option>
            <option value={52}>52 semanas</option>
          </select>
        </label>
        <label>
          Categoria
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as 'all' | JobCategory)}
          >
            <option value="all">Todas as categorias</option>
            {JOB_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {CATEGORY_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="metrics" aria-label="Indicadores principais">
        <MetricCard
          label={category === 'all' ? 'Vagas ativas' : CATEGORY_LABELS[category]}
          value={formatNumber(currentValue)}
          detail={`${latest.totalSources} fontes monitoradas`}
        />
        <MetricCard
          label="Novas nesta semana"
          value={formatNumber(latest.totalNew)}
          detail={`${((latest.totalNew / latest.totalActive) * 100).toFixed(1)}% do total`}
          accent="lime"
        />
        <MetricCard
          label="Variação semanal"
          value={variation === null ? '—' : `${variation >= 0 ? '+' : ''}${variation.toFixed(1)}%`}
          detail={previous ? `comparado a ${previous.weekId}` : 'sem semana anterior'}
          accent={variation !== null && variation < 0 ? 'amber' : 'cyan'}
        />
      </section>

      <Suspense fallback={<div className="chart-loading">Preparando visualizações…</div>}>
        <section className="chart-grid">
          <div className="chart-grid__wide">
            <HistoryChart data={history} />
          </div>
          <HorizontalBarChart
            title="Vagas por categoria"
            description="Distribuição no snapshot mais recente"
            data={toSeries(latest.byCategory, CATEGORY_LABELS).sort(desc).slice(0, 8)}
          />
          <HorizontalBarChart
            title="Tecnologias em destaque"
            description="Menções nas vagas monitoradas"
            data={latest.topTechnologies.map(({ name, count }) => ({ name, value: count }))}
          />
          <DistributionChart
            title="Senioridade"
            description="Nível informado ou identificado"
            data={toSeries(latest.bySeniority, SENIORITY_LABELS)}
          />
          <DistributionChart
            title="Modelo de trabalho"
            description="Modalidade identificada"
            data={toSeries(latest.byWorkModel, WORK_MODEL_LABELS)}
          />
          <DistributionChart
            title="Fontes monitoradas"
            description="Uma vaga pode aparecer em mais de uma fonte"
            data={toSeries(latest.bySource, {})}
          />
        </section>
      </Suspense>

      <footer>
        <p>
          Os números refletem apenas as fontes autorizadas monitoradas e não representam todo o
          mercado de trabalho.
        </p>
        <span>
          Snapshot {latest.weekId} · {formatNumber(latest.totalActive)} registros ativos
        </span>
      </footer>
    </main>
  );
}

function StatusPage({
  title,
  detail,
  error = false,
}: {
  title: string;
  detail: string;
  error?: boolean;
}) {
  return (
    <main className="status-page" role={error ? 'alert' : 'status'}>
      <div className="brand-mark">
        <span />
      </div>
      <h1>{title}</h1>
      <p>{detail}</p>
    </main>
  );
}
function toSeries(values: Record<string, number>, labels: Record<string, string>): SeriesItem[] {
  return Object.entries(values)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name: labels[name] ?? name, value }));
}
const desc = (left: SeriesItem, right: SeriesItem) => right.value - left.value;
const formatNumber = (value: number) => new Intl.NumberFormat('pt-BR').format(value);
const formatDate = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(value));
