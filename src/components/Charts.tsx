import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COLORS = ['#24d6c5', '#6f7cff', '#a6e75b', '#f8b84e', '#e875a8', '#63b5ff'];

export interface SeriesItem {
  name: string;
  value: number;
}

export function HistoryChart({ data }: { data: Array<{ week: string; value: number }> }) {
  return (
    <ChartFrame title="Evolução semanal" description="Quantidade monitorada por semana">
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#25445d" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="week" stroke="#9cb2c3" tickLine={false} axisLine={false} />
          <YAxis stroke="#9cb2c3" tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatNumber(Number(value))} />
          <Line
            type="monotone"
            dataKey="value"
            name="Vagas"
            stroke="#24d6c5"
            strokeWidth={3}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function HorizontalBarChart({
  title,
  description,
  data,
}: {
  title: string;
  description: string;
  data: SeriesItem[];
}) {
  return (
    <ChartFrame title={title} description={description}>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 18 }}>
          <CartesianGrid stroke="#25445d" strokeDasharray="4 4" horizontal={false} />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={95}
            stroke="#b8c9d5"
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatNumber(Number(value))} />
          <Bar dataKey="value" name="Vagas" fill="#6f7cff" radius={[0, 5, 5, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function DistributionChart({
  title,
  description,
  data,
}: {
  title: string;
  description: string;
  data: SeriesItem[];
}) {
  return (
    <ChartFrame title={title} description={description}>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={3}
          >
            {data.map((item, index) => (
              <Cell key={item.name} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatNumber(Number(value))} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function ChartFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="chart-card" aria-label={title}>
      <header>
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      {children}
    </section>
  );
}

const tooltipStyle = { backgroundColor: '#0d2940', border: '1px solid #31516a', borderRadius: 8 };
const formatNumber = (value: number) => new Intl.NumberFormat('pt-BR').format(value);
