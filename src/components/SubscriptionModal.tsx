import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, Loader2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export interface EditableSubscription {
  id: string
  name: string
  cost: number
  billing_cycle: string
  category: string
}

interface SubscriptionModalProps {
  open: boolean
  /** When provided, the modal edits this record; otherwise it creates a new one. */
  subscription?: EditableSubscription | null
  onClose: () => void
  onSaved: () => void
}

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition-colors focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900'

const emptyForm = {
  name: '',
  cost: '',
  billing_cycle: 'monthly',
  category: '',
}

export default function SubscriptionModal({
  open,
  subscription,
  onClose,
  onSaved,
}: SubscriptionModalProps) {
  const { user } = useAuth()
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isEditing = Boolean(subscription)

  // Seed the form each time the modal opens: pre-fill when editing, reset when adding.
  useEffect(() => {
    if (!open) return
    if (subscription) {
      setForm({
        name: subscription.name,
        cost: String(subscription.cost),
        billing_cycle: subscription.billing_cycle,
        category: subscription.category,
      })
    } else {
      setForm(emptyForm)
    }
    setError(null)
  }, [open, subscription])

  // Close on Escape for a native modal feel.
  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!user) return

    setSubmitting(true)
    setError(null)

    const payload = {
      name: form.name.trim(),
      cost: Number(form.cost),
      billing_cycle: form.billing_cycle,
      category: form.category.trim(),
    }

    const { error: saveError } = subscription
      ? await supabase
          .from('subscriptions')
          .update(payload)
          .eq('id', subscription.id)
          .eq('user_id', user.id)
      : await supabase
          .from('subscriptions')
          .insert({ ...payload, user_id: user.id })

    setSubmitting(false)

    if (saveError) {
      setError(saveError.message)
      return
    }

    setForm(emptyForm)
    onSaved()
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal panel */}
      <div className="relative w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2
              id="subscription-modal-title"
              className="text-xl font-bold text-gray-900"
            >
              {isEditing ? 'Edit subscription' : 'Add subscription'}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {isEditing
                ? 'Update the details of this recurring expense.'
                : 'Track a new recurring expense.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="sub-name"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Name
            </label>
            <input
              id="sub-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Netflix"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sub-cost"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Cost
              </label>
              <input
                id="sub-cost"
                type="number"
                required
                min="0"
                step="0.01"
                value={form.cost}
                onChange={(e) => updateField('cost', e.target.value)}
                placeholder="9.99"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="sub-billing-cycle"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Billing cycle
              </label>
              <select
                id="sub-billing-cycle"
                value={form.billing_cycle}
                onChange={(e) => updateField('billing_cycle', e.target.value)}
                className={inputClass}
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="sub-category"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Category
            </label>
            <input
              id="sub-category"
              type="text"
              required
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
              placeholder="Entertainment"
              className={inputClass}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? 'Saving…'
                : isEditing
                  ? 'Save changes'
                  : 'Add subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
