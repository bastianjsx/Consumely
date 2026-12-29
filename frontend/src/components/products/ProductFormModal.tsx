import React, { useId, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  X,
  ShoppingBag,
  Calendar,
  AlertCircle,
  AlertTriangle,
  Check,
  Clock,
} from 'lucide-react'
import type { Product, ProductFormData } from '../../types/product.ts'
import { formatDateDisplay, computeFutureDate } from '../../utils/dateUtils.ts'
import { capitalizeWords } from '../../utils/stringUtils.ts'
import {
  PRODUCT_CATEGORIES,
  createProductFormSchema,
  formatRupiahInput,
  parseRupiahInput,
  type ProductFormValues,
} from '../../schemas/productSchema.ts'

export interface ProductFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (product: ProductFormData) => void
  productToEdit?: Product | null
}

const COMMON_UNITS = ['ml', 'gr', 'tablet']

const getInitialValues = (productToEdit?: Product | null): ProductFormValues => {
  if (productToEdit) {
    const isLearned = !productToEdit.dailyUsage || productToEdit.dailyUsage <= 0
    const rawUnit =
      productToEdit.unit === 'g'
        ? 'gr'
        : productToEdit.unit === 'pcs'
          ? 'tablet'
          : productToEdit.unit || 'ml'
    const packSizeVal = productToEdit.packSize || productToEdit.quantity
    return {
      name: capitalizeWords(productToEdit.name),
      brand: capitalizeWords(productToEdit.brand || ''),
      category: productToEdit.category,
      quantity: String(productToEdit.quantity),
      packSize: String(packSizeVal),
      unit: rawUnit,
      purchasePriceFormatted: formatRupiahInput(productToEdit.purchasePrice),
      purchaseDate: productToEdit.purchaseDate,
      expirationDate: productToEdit.expirationDate || '',
      dailyUsage: isLearned ? '' : String(Math.round(productToEdit.dailyUsage)),
      isUsageLearned: isLearned,
      packsBought: String(productToEdit.packsBought || 1),
    }
  }

  return {
    name: '',
    brand: '',
    category: 'Skincare',
    quantity: '',
    packSize: '',
    unit: 'ml',
    purchasePriceFormatted: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    expirationDate: '',
    dailyUsage: '',
    isUsageLearned: false,
    packsBought: '1',
  }
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  productToEdit,
}) => {
  const isEditing = Boolean(productToEdit)
  const formId = useId()
  const schema = useMemo(() => createProductFormSchema(isEditing), [isEditing])

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getInitialValues(productToEdit),
    mode: 'onTouched',
  })

  const [
    quantityVal,
    packSizeVal,
    unitVal,
    dailyUsageVal,
    isUsageLearnedVal,
    packsBoughtVal,
    expirationDateVal,
  ] = useWatch({
    control,
    name: [
      'quantity',
      'packSize',
      'unit',
      'dailyUsage',
      'isUsageLearned',
      'packsBought',
      'expirationDate',
    ],
  })

  const parsedRemaining = parseFloat(quantityVal) || 0
  const parsedPackSize = parseFloat(packSizeVal) || parsedRemaining
  const parsedUsage = isUsageLearnedVal ? 0 : parseFloat(dailyUsageVal) || 0
  const parsedPacks = parseInt(packsBoughtVal, 10) || 1

  const totalSupplyQuantity = parsedRemaining + Math.max(0, parsedPacks - 1) * parsedPackSize
  const totalDays =
    parsedUsage > 0 && totalSupplyQuantity > 0
      ? Math.floor(totalSupplyQuantity / parsedUsage)
      : null
  const currentPackDays =
    parsedUsage > 0 && parsedRemaining > 0 ? Math.floor(parsedRemaining / parsedUsage) : null

  const { runoutDateStr, willExpireBeforeRunout } = useMemo(() => {
    if (totalDays === null || totalDays <= 0) {
      return { runoutDateStr: null, willExpireBeforeRunout: false }
    }
    const runout = computeFutureDate(totalDays)
    const formatted = formatDateDisplay(runout)
    const willExpire = Boolean(
      expirationDateVal && new Date(`${expirationDateVal}T00:00:00`).getTime() < runout.getTime()
    )
    return { runoutDateStr: formatted, willExpireBeforeRunout: willExpire }
  }, [totalDays, expirationDateVal])

  const packLifespanDays =
    parsedUsage > 0 && parsedPackSize > 0 ? Math.round(parsedPackSize / parsedUsage) : null

  const onValidSubmit = (values: ProductFormValues) => {
    const finalPackSize =
      values.unit === 'tablet'
        ? Math.round(parseFloat(values.packSize) || 0)
        : parseFloat(values.packSize) || 0

    const finalRemaining = isEditing
      ? values.unit === 'tablet'
        ? Math.round(parseFloat(values.quantity) || 0)
        : parseFloat(values.quantity) || 0
      : finalPackSize

    const submissionData: ProductFormData = {
      name: capitalizeWords(values.name.trim()),
      brand: values.brand.trim() ? capitalizeWords(values.brand.trim()) : undefined,
      category: values.category,
      quantity: finalRemaining,
      packSize: finalPackSize,
      unit: values.unit.trim() || 'ml',
      purchasePrice: parseRupiahInput(values.purchasePriceFormatted),
      purchaseDate: values.purchaseDate,
      expirationDate: values.expirationDate || undefined,
      dailyUsage: values.isUsageLearned ? 0 : parseInt(values.dailyUsage, 10) || 0,
      packsBought: parseInt(values.packsBought, 10) || 1,
      openedDate: productToEdit?.openedDate,
      productImage: productToEdit?.productImage,
      notes: productToEdit?.notes,
    }

    onSave(submissionData)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${formId}-modal-title`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-3xl bg-white shadow-2xl animate-in fade-in zoom-in-95 my-6 max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle shrink-0 bg-white">
          <h3 id={`${formId}-modal-title`} className="text-lg font-bold text-dark-blue">
            {isEditing ? 'Edit Product' : 'Add Product'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-surface hover:text-dark-blue cursor-pointer transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onValidSubmit)} className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6 text-xs">
              <div>
                <div className="pb-2 border-b border-border-subtle text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3.5 flex items-center gap-1.5">
                  <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                  <span>Product Identity &amp; Size</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label htmlFor={`${formId}-name`} className="block font-semibold text-slate-700 mb-1">
                      Product Name
                    </label>
                    <input
                      id={`${formId}-name`}
                      type="text"
                      {...register('name', {
                        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                          setValue('name', capitalizeWords(e.target.value), { shouldValidate: true })
                        },
                      })}
                      placeholder="Product name"
                      className={`w-full rounded-xl border px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 ${
                        errors.name
                          ? 'border-red-300 focus:ring-red-300'
                          : 'border-border-subtle focus:ring-primary/40 bg-white'
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                        <AlertCircle className="h-3 w-3" />
                        <span>{errors.name.message}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor={`${formId}-brand`} className="block font-semibold text-slate-700 mb-1">
                      Brand <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id={`${formId}-brand`}
                      type="text"
                      {...register('brand', {
                        onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                          setValue('brand', capitalizeWords(e.target.value))
                        },
                      })}
                      placeholder="Brand name"
                      className="w-full rounded-xl border border-border-subtle px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-primary/40 bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor={`${formId}-category`} className="block font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      id={`${formId}-category`}
                      {...register('category')}
                      className="w-full rounded-xl border border-border-subtle px-3 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-primary/40 bg-white cursor-pointer font-medium"
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={`${formId}-packSize`} className="block font-semibold text-slate-700 mb-1">
                      Package Size
                    </label>
                    <div
                      className={`flex rounded-xl border bg-white focus-within:ring-2 ${
                        errors.packSize
                          ? 'border-red-300 focus-within:ring-red-300'
                          : 'border-border-subtle focus-within:ring-primary/40'
                      }`}
                    >
                      <input
                        id={`${formId}-packSize`}
                        type="number"
                        min={unitVal === 'tablet' ? '1' : '0.1'}
                        step={unitVal === 'tablet' ? '1' : 'any'}
                        {...register('packSize', {
                          onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                            const raw = e.target.value
                            const nextVal =
                              unitVal === 'tablet' ? raw.split(/[.,]/)[0].replace(/\D/g, '') : raw
                            setValue('packSize', nextVal, { shouldValidate: true })
                            if (!isEditing) {
                              setValue('quantity', nextVal)
                            }
                          },
                        })}
                        placeholder="0"
                        className="flex-1 px-3.5 py-2 text-xs text-text-primary border-none focus:outline-hidden min-w-0"
                      />
                      <select
                        {...register('unit', {
                          onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
                            const newUnit = e.target.value
                            if (newUnit === 'tablet' && packSizeVal) {
                              const parsed = parseFloat(packSizeVal.replace(',', '.'))
                              if (!Number.isNaN(parsed) && parsed > 0) {
                                const intQty = String(Math.max(1, Math.round(parsed)))
                                setValue('packSize', intQty, { shouldValidate: true })
                                if (!isEditing) setValue('quantity', intQty)
                              }
                            }
                          },
                        })}
                        className="border-l border-border-subtle bg-surface/40 min-w-23.75 pl-2.5 pr-6 py-2 text-xs font-semibold text-dark-blue focus:outline-hidden cursor-pointer"
                        aria-label="Unit of measure"
                      >
                        {COMMON_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.packSize && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                        <AlertCircle className="h-3 w-3" />
                        <span>{errors.packSize.message}</span>
                      </p>
                    )}
                  </div>

                  {isEditing ? (
                    <div>
                      <label htmlFor={`${formId}-quantity`} className="block font-semibold text-slate-700 mb-1">
                        Current Remaining ({unitVal})
                      </label>
                      <input
                        id={`${formId}-quantity`}
                        type="number"
                        min="0"
                        step={unitVal === 'tablet' ? '1' : 'any'}
                        {...register('quantity', {
                          onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                            const raw = e.target.value
                            if (unitVal === 'tablet') {
                              setValue('quantity', raw.split(/[.,]/)[0].replace(/\D/g, ''), {
                                shouldValidate: true,
                              })
                            }
                          },
                        })}
                        placeholder="0"
                        className={`w-full rounded-xl border px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 ${
                          errors.quantity
                            ? 'border-red-300 focus:ring-red-300'
                            : 'border-border-subtle focus:ring-primary/40 bg-white'
                        }`}
                      />
                      {errors.quantity && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                          <AlertCircle className="h-3 w-3" />
                          <span>{errors.quantity.message}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label htmlFor={`${formId}-packs`} className="block font-semibold text-slate-700 mb-1">
                        Stock <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        id={`${formId}-packs`}
                        type="number"
                        min="1"
                        step="1"
                        {...register('packsBought')}
                        placeholder="1"
                        className="w-full rounded-xl border border-border-subtle px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-primary/40 bg-white"
                      />
                    </div>
                  )}

                  {isEditing && (
                    <div>
                      <label htmlFor={`${formId}-packs`} className="block font-semibold text-slate-700 mb-1">
                        Stock <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        id={`${formId}-packs`}
                        type="number"
                        min="1"
                        step="1"
                        {...register('packsBought')}
                        placeholder="1"
                        className="w-full rounded-xl border border-border-subtle px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-primary/40 bg-white"
                      />
                    </div>
                  )}

                  <div className={isEditing ? '' : 'sm:col-span-2'}>
                    <label htmlFor={`${formId}-purchasePrice`} className="block font-semibold text-slate-700 mb-1">
                      Purchase Price <span className="text-slate-500 font-normal">(per item)</span>
                    </label>
                    <div
                      className={`flex rounded-xl border bg-white focus-within:ring-2 ${
                        errors.purchasePriceFormatted
                          ? 'border-red-300 focus-within:ring-red-300'
                          : 'border-border-subtle focus-within:ring-primary/40'
                      }`}
                    >
                      <span className="flex items-center px-3 bg-surface/50 text-slate-500 font-bold text-xs select-none border-r border-border-subtle/80">
                        Rp
                      </span>
                      <input
                        id={`${formId}-purchasePrice`}
                        type="text"
                        inputMode="numeric"
                        {...register('purchasePriceFormatted', {
                          onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                            setValue('purchasePriceFormatted', formatRupiahInput(e.target.value), {
                              shouldValidate: true,
                            })
                          },
                        })}
                        placeholder="0"
                        className="flex-1 px-3.5 py-2 text-xs text-text-primary border-none focus:outline-hidden min-w-0"
                      />
                    </div>
                    {errors.purchasePriceFormatted && (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                        <AlertCircle className="h-3 w-3" />
                        <span>{errors.purchasePriceFormatted.message}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="pb-2 border-b border-border-subtle text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3.5 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  <span>Daily Pace &amp; Dates</span>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor={`${formId}-dailyUsage`} className="block font-semibold text-slate-700">
                        Daily Pace ({unitVal || 'unit'}/day)
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-600 font-medium">
                        <input
                          type="checkbox"
                          {...register('isUsageLearned')}
                          className="rounded border-border-subtle text-primary focus:ring-primary/30"
                        />
                        <span>Not sure yet, learn it from my updates</span>
                      </label>
                    </div>

                    {!isUsageLearnedVal ? (
                      <>
                        <input
                          id={`${formId}-dailyUsage`}
                          type="number"
                          min="1"
                          step="1"
                          {...register('dailyUsage', {
                            onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                              setValue(
                                'dailyUsage',
                                e.target.value.split(/[.,]/)[0].replace(/\D/g, ''),
                                { shouldValidate: true }
                              )
                            },
                          })}
                          onKeyDown={(e) => {
                            if (e.key === '.' || e.key === ',') {
                              e.preventDefault()
                            }
                          }}
                          placeholder="0"
                          className={`w-full rounded-xl border px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 ${
                            errors.dailyUsage
                              ? 'border-red-300 focus:ring-red-300'
                              : 'border-border-subtle focus:ring-primary/40 bg-white'
                          }`}
                        />
                        {errors.dailyUsage && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                            <AlertCircle className="h-3 w-3" />
                            <span>{errors.dailyUsage.message}</span>
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="rounded-xl border border-accent/60 bg-accent/20 p-2.5 text-[11px] text-dark-blue">
                        Consumely will automatically calibrate your consumption rate as you log refills and updates.
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor={`${formId}-purchaseDate`} className="block font-semibold text-slate-700 mb-1">
                        Purchase Date
                      </label>
                      <input
                        id={`${formId}-purchaseDate`}
                        type="date"
                        {...register('purchaseDate')}
                        className="w-full rounded-xl border border-border-subtle px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 focus:ring-primary/40 bg-white"
                      />
                      {errors.purchaseDate && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                          <AlertCircle className="h-3 w-3" />
                          <span>{errors.purchaseDate.message}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor={`${formId}-expirationDate`} className="block font-semibold text-slate-700 mb-1">
                        Expiration Date <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        id={`${formId}-expirationDate`}
                        type="date"
                        {...register('expirationDate')}
                        className={`w-full rounded-xl border px-3.5 py-2 text-xs text-text-primary focus:outline-hidden focus:ring-2 ${
                          errors.expirationDate
                            ? 'border-red-300 focus:ring-red-300'
                            : 'border-border-subtle focus:ring-primary/40 bg-white'
                        }`}
                      />
                      {errors.expirationDate && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-red-600 font-medium">
                          <AlertCircle className="h-3 w-3" />
                          <span>{errors.expirationDate.message}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 sticky top-0 self-start">
              <div className="rounded-2xl border border-primary/20 bg-linear-to-br from-surface/50 to-accent/15 p-4 space-y-3.5 shadow-sm">
                <div className="flex items-center gap-1.5 font-bold text-xs text-dark-blue pb-2 border-b border-primary/10">
                  <Clock className="h-4 w-4 text-primary" />
                  <span>Lifespan Analytics</span>
                </div>

                {isUsageLearnedVal ? (
                  <p className="text-[11px] text-slate-600 leading-relaxed py-2">
                    Adaptive pace mode enabled. Lifespan countdown will calibrate automatically after your daily usage is tracked.
                  </p>
                ) : totalDays !== null && totalDays > 0 ? (
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-white p-3 border border-border-subtle/80 shadow-2xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold mb-1">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-primary" />
                          Est. Total Lifespan
                        </span>
                        <span className="text-primary font-bold">
                          {totalDays === 0 ? 'Depleted' : `~${totalDays} days`}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-dark-blue">{runoutDateStr}</p>
                      {parsedPacks > 1 && currentPackDays !== null && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Active pack: ~{currentPackDays}d · Reserve ({parsedPacks - 1} packs): ~
                          {Math.max(0, totalDays - currentPackDays)}d
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl bg-white p-2.5 border border-border-subtle/80 shadow-2xs text-[11px] text-slate-600 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Single Pack Lifespan</span>
                        <span className="font-bold text-dark-blue">
                          {packLifespanDays !== null ? `~${packLifespanDays} days` : '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-1.5">
                        <span className="text-slate-500 font-medium">Daily Consumption Pace</span>
                        <span className="font-semibold text-slate-700">
                          {parsedUsage} {unitVal} / day
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 text-center text-slate-500 text-[11px] space-y-1">
                    <p className="font-semibold text-slate-700">Lifespan preview pending</p>
                    <p className="text-[10px]">
                      Enter package size and daily usage pace on the left to calculate your product lifespan.
                    </p>
                  </div>
                )}

                {willExpireBeforeRunout && expirationDateVal && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-800"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                    <p className="leading-snug text-[11px]">
                      <strong>Expiry Risk:</strong> At this daily pace, this item will expire on{' '}
                      <span className="font-semibold">{formatDateDisplay(expirationDateVal)}</span>{' '}
                      before you can deplete your stock (~{runoutDateStr}).
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 bg-white border-t border-border-subtle px-6 py-3.5 flex items-center justify-end gap-2.5 z-20 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border-subtle px-4 py-2 font-semibold text-slate-700 hover:bg-surface cursor-pointer transition-colors text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 font-semibold text-white hover:bg-dark-blue cursor-pointer shadow-xs transition-colors select-none text-xs"
            >
              <Check className="h-4 w-4" />
              <span>{isEditing ? 'Save Changes' : 'Add Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProductFormModal
