import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import SubscriptionModal from '../components/SubscriptionModal'
import {
  currency,
  monthlyCost,
  type Subscription,
} from '../lib/subscriptions'

export default function Dashboard() {
  const { user } = useAuth()
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editing, setEditing] = useState<Subscription | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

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

  function openAddModal() {
    setEditing(null)
    setIsModalOpen(true)
  }

  function openEditModal(sub: Subscription) {
    setEditing(sub)
    setIsModalOpen(true)
  }

  async function handleDelete(sub: Subscription) {
    if (!user) return
    if (!window.confirm(`Delete "${sub.name}"? This can't be undone.`)) return

    setDeletingId(sub.id)

    const { error: deleteError } = await supabase
      .from('subscriptions')
      .delete()
      .eq('id', sub.id)
      .eq('user_id', user.id)

    setDeletingId(null)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    await fetchSubscriptions()
  }

  const totalMonthly = subscriptions.reduce(
    (sum, sub) => sum + monthlyCost(sub),
    0
  )

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="mt-4 text-sm">Loading your subscriptions…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Couldn't load subscriptions</p>
            <p className="mt-1 text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-gray-600">
            An overview of your recurring subscriptions.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700"
        >
          <Plus className="h-4 w-4" />
          Add subscription
        </button>
      </div>

      {/* Summary card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 to-gray-700 p-6 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/10 p-2.5">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-300">
              Total monthly expense
            </p>
            <p className="mt-1 text-4xl font-bold tracking-tight">
              {currency.format(totalMonthly)}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-gray-300">
          Across {subscriptions.length}{' '}
          {subscriptions.length === 1 ? 'subscription' : 'subscriptions'}
          {' · '}
          {currency.format(totalMonthly * 12)} per year
        </p>
      </div>

      {/* Subscriptions list */}
      {subscriptions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <CreditCard className="mx-auto h-10 w-10 text-gray-400" />
          <p className="mt-3 font-medium text-gray-900">No subscriptions yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Subscriptions you add will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((sub) => (
            <div
              key={sub.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-gray-900">{sub.name}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                  <Tag className="h-3 w-3" />
                  {sub.category}
                </span>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {currency.format(sub.cost)}
                  </p>
                  <p className="text-xs capitalize text-gray-500">
                    {sub.billing_cycle}
                  </p>
                </div>
                <p className="text-right text-xs text-gray-400">
                  {currency.format(monthlyCost(sub))}/mo
                </p>
              </div>

              <div className="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => openEditModal(sub)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(sub)}
                  disabled={deletingId === sub.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId === sub.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <SubscriptionModal
        open={isModalOpen}
        subscription={editing}
        onClose={() => setIsModalOpen(false)}
        onSaved={fetchSubscriptions}
      />
    </div>
  )
}
