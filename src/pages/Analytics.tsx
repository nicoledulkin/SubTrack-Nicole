import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  Crown,
  Layers,
  Loader2,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import {
  currency,
  monthlyCost,
  type Subscription,
} from '../lib/subscriptions'

// A cohesive palette that complements the app's slate-forward look.
const CHART_COLORS = [
  '#111827',
  '#4f46e5',
  '#0d9488',
  '#d97706',
  '#db2777',
  '#2563eb',
  '#65a30d',
  '#7c3aed',
  '#dc2626',
  '#0891b2',
]

export default function Analytics() {
  const { user } = useAuth()
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSubscriptions = useCallback(async () => {
    if (!user) return

    setLoading(true)
    setError(null)

    const { data, error } = await supabase
      .from('subscriptions')
      .select('id, name, cost, billing_cycle, category, start_date')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setSubscriptions(data ?? [])
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchSubscriptions()
  }, [fetchSubscriptions])

  const {
    totalMonthly,
    categoryData,
    subscriptionData,
    mostExpensive,
    categoryCount,
  } = useMemo(() => {
    const byCategory = new Map<string, number>()
    for (const sub of subscriptions) {
      const key = sub.category?.trim() || 'Uncategorized'
      byCategory.set(key, (byCategory.get(key) ?? 0) + monthlyCost(sub))
    }

    const subscriptionData = subscriptions
      .map((sub) => ({ name: sub.name, monthly: monthlyCost(sub) }))
      .sort((a, b) => b.monthly - a.monthly)

    return {
      totalMonthly: subscriptions.reduce((sum, s) => sum + monthlyCost(s), 0),
      categoryData: Array.from(byCategory, ([name, value]) => ({
        name,
        value,
      })).sort((a, b) => b.value - a.value),
      subscriptionData,
      mostExpensive: subscriptionData[0] ?? null,
      categoryCount: byCategory.size,
    }
  }, [subscriptions])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="mt-4 text-sm">Crunching your numbers…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Couldn't load analytics</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  const header = (
    <div>
      <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
      <p className="mt-1 text-gray-600">
        Insights into how your subscription spending breaks down.
      </p>
    </div>
  )

  if (subscriptions.length === 0) {
    return (
      <div className="space-y-8">
        {header}
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-gray-400" />
          <p className="mt-3 font-medium text-gray-900">Nothing to analyze yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Add a few subscriptions on the Dashboard and your spending charts
            will appear here.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {header}

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={<Wallet className="h-5 w-5" />}
          label="Total monthly cost"
          value={currency.format(totalMonthly)}
        />
        <KpiCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Total yearly cost"
          value={currency.format(totalMonthly * 12)}
        />
        <KpiCard
          icon={<Crown className="h-5 w-5" />}
          label="Most expensive"
          value={mostExpensive?.name ?? '—'}
          sub={
            mostExpensive
              ? `${currency.format(mostExpensive.monthly)}/mo`
              : undefined
          }
        />
        <KpiCard
          icon={<Layers className="h-5 w-5" />}
          label="Categories"
          value={String(categoryCount)}
          sub={`${subscriptions.length} subscription${
            subscriptions.length === 1 ? '' : 's'
          }`}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category breakdown */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-gray-900">Spending by category</h2>
          <p className="mt-1 text-sm text-gray-500">
            Monthly expense share per category.
          </p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  stroke="none"
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={moneyTooltip}
                  contentStyle={tooltipStyle}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Per-subscription comparison */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-gray-900">Cost per subscription</h2>
          <p className="mt-1 text-sm text-gray-500">
            Normalized monthly cost of each subscription.
          </p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subscriptionData}
                margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e5e7eb' }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickFormatter={(value: number) => currency.format(value)}
                  width={70}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                  formatter={moneyTooltip}
                  contentStyle={tooltipStyle}
                />
                <Bar dataKey="monthly" radius={[6, 6, 0, 0]}>
                  {subscriptionData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

const tooltipStyle = {
  borderRadius: 12,
  border: '1px solid #e5e7eb',
  fontSize: 12,
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
} as const

// Recharts hands the formatter a loosely-typed value; coerce to a money string.
function moneyTooltip(value: unknown): [string, string] {
  return [`${currency.format(Number(value))}/mo`, 'Monthly']
}

function KpiCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub?: string
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-gray-500">
        <span className="rounded-lg bg-gray-100 p-1.5 text-gray-700">
          {icon}
        </span>
        <span className="text-sm font-medium">{label}</span>
      </div>
      <p className="mt-3 truncate text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
    </div>
  )
}
