import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Edit3, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { addFood, deleteFood, updateFood } from '../lib/database'
import { formatAvailability, getAvailability } from '../lib/domain'
import { foodFormSchema } from '../lib/validation'

const blankFood = { name: '', category: '', note: '', weight: 1 }

export default function FoodManager({
  session,
  foods,
  pickLogs,
  categoryFilter,
  onCategoryFilter,
  onChanged,
  onError,
}) {
  const [editingId, setEditingId] = useState(null)
  const form = useForm({
    resolver: zodResolver(foodFormSchema),
    defaultValues: blankFood,
  })
  const { reset } = form

  useEffect(() => {
    const food = foods.find((item) => item.id === editingId)
    reset(food ? {
      name: food.name,
      category: food.category,
      note: food.note,
      weight: food.weight,
    } : blankFood)
  }, [editingId, foods, reset])

  const categories = useMemo(
    () => [...new Set(foods.map((food) => food.category.trim()).filter(Boolean))].sort(),
    [foods],
  )

  async function saveFood(values) {
    try {
      if (editingId) {
        await updateFood(editingId, values)
      } else {
        await addFood(session.id, values)
      }
      setEditingId(null)
      reset(blankFood)
      await onChanged()
    } catch (error) {
      onError(error)
    }
  }

  async function toggleActive(food) {
    try {
      await updateFood(food.id, { isActive: !food.isActive })
      await onChanged()
    } catch (error) {
      onError(error)
    }
  }

  async function removeFood(food) {
    if (!window.confirm(`Hapus "${food.name}" dari daftar? Riwayat pilihannya tetap tersimpan.`)) {
      return
    }
    try {
      await deleteFood(food.id)
      if (editingId === food.id) {
        setEditingId(null)
      }
      await onChanged()
    } catch (error) {
      onError(error)
    }
  }

  function editFood(food) {
    setEditingId(food.id)
  }

  function cancelEdit() {
    setEditingId(null)
    reset(blankFood)
  }

  return (
    <section className="panel foods-panel" aria-labelledby="foods-heading">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">DAFTAR PILIHAN</span>
          <h2 id="foods-heading">Makanan <span className="count-pill">{foods.length}</span></h2>
        </div>
        <label className="filter-control">
          <span className="sr-only">Filter kategori roda</span>
          <select
            className="input filter-select"
            value={categoryFilter}
            onChange={(event) => onCategoryFilter(event.target.value)}
            aria-label="Filter kategori roda"
          >
            <option value="">Semua kategori</option>
            {categories.map((category) => <option value={category} key={category}>{category}</option>)}
          </select>
        </label>
      </div>

      <form className="food-form" onSubmit={form.handleSubmit(saveFood)}>
        <div className="food-form-main">
          <label className="sr-only" htmlFor="food-name">Nama makanan</label>
          <input
            id="food-name"
            className="input"
            placeholder="Tambah makanan baru..."
            maxLength={80}
            {...form.register('name')}
          />
          <label className="sr-only" htmlFor="food-category">Kategori</label>
          <input
            id="food-category"
            className="input"
            placeholder="Kategori"
            maxLength={40}
            {...form.register('category')}
          />
          <label className="sr-only" htmlFor="food-weight">Bobot peluang</label>
          <input
            id="food-weight"
            className="input weight-input"
            type="number"
            min="1"
            max="1000"
            title="Bobot peluang"
            {...form.register('weight')}
          />
        </div>
        {form.formState.errors.name && <span className="field-error">{form.formState.errors.name.message}</span>}
        <label className="sr-only" htmlFor="food-note">Catatan makanan (opsional)</label>
        <input
          id="food-note"
          className="input note-input"
          placeholder="Catatan singkat (opsional)"
          maxLength={120}
          {...form.register('note')}
        />
        <div className="form-actions">
          <button type="submit" className="button button-primary">
            {editingId ? <Check size={16} /> : <Plus size={16} />}
            {editingId ? 'Simpan perubahan' : 'Tambah makanan'}
          </button>
          {editingId && <button type="button" className="button button-quiet" onClick={cancelEdit}>Batal</button>}
        </div>
      </form>

      {foods.length ? (
        <ul className="food-list">
          {foods.map((food) => {
            const availability = getAvailability(food, pickLogs, session)
            const visible = !categoryFilter || food.category === categoryFilter
            return (
              <li className={`food-row${food.isActive ? '' : ' is-inactive'}${visible ? '' : ' is-filtered'}`} key={food.id}>
                <button
                  type="button"
                  className={`food-state${food.isActive ? ' active' : ''}`}
                  onClick={() => toggleActive(food)}
                  aria-label={`${food.isActive ? 'Nonaktifkan' : 'Aktifkan'} ${food.name}`}
                  title={food.isActive ? 'Nonaktifkan sementara' : 'Aktifkan kembali'}
                >
                  {food.isActive ? <Check size={14} /> : <RotateCcw size={14} />}
                </button>
                <div className="food-info">
                  <div className="food-name-line">
                    <strong>{food.name}</strong>
                    <span className="weight-badge">×{food.weight}</span>
                  </div>
                  <div className="food-meta">
                    {food.category && <span className="category-tag">{food.category}</span>}
                    {!availability.eligible && availability.availableAt && (
                      <span className="cooldown-tag">{formatAvailability(availability.availableAt)}</span>
                    )}
                    {food.note && <span className="food-note">{food.note}</span>}
                    {!food.isActive && <span className="inactive-label">Nonaktif</span>}
                  </div>
                </div>
                <div className="food-row-actions">
                  <button type="button" className="icon-button small" onClick={() => editFood(food)} aria-label={`Edit ${food.name}`}>
                    <Edit3 size={15} />
                  </button>
                  <button type="button" className="icon-button small danger-hover" onClick={() => removeFood(food)} aria-label={`Hapus ${food.name}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            )
          })}
          {foods.every((food) => categoryFilter && food.category !== categoryFilter) && (
            <li className="empty-note">Tidak ada makanan untuk kategori ini.</li>
          )}
        </ul>
      ) : (
        <div className="empty-note foods-empty">
          <span className="empty-emoji" aria-hidden="true">🥢</span>
          <p>Daftar masih kosong. Tambahkan makanan favoritmu di atas.</p>
        </div>
      )}
      {categoryFilter && (
        <button type="button" className="text-button clear-filter" onClick={() => onCategoryFilter('')}>
          <X size={14} /> Hapus filter kategori
        </button>
      )}
      <p className="field-hint">Bobot lebih tinggi memberi peluang lebih besar saat diputar.</p>
    </section>
  )
}
