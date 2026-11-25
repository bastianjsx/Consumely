import React from 'react'
import { Sparkles, Scissors, Bath, Pill, Droplets, Smile } from 'lucide-react'

export interface ProductThumbnailProps {
  name: string
  category?: string
  brand?: string
  size?: 'sm' | 'md' | 'lg'
  imageUrl?: string
  className?: string
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  name,
  category,
  size = 'md',
  imageUrl,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'h-8 w-8 rounded-lg',
    md: 'h-10 w-10 rounded-xl',
    lg: 'h-12 w-12 rounded-xl',
  }

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  }

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`${sizeClasses[size]} object-cover border border-border-subtle shrink-0 ${className}`}
      />
    )
  }

  const normalizedCategory = (category || '').toLowerCase()
  const normalizedName = name.toLowerCase()

  const isVitamins =
    normalizedCategory.includes('vitamin') ||
    normalizedCategory.includes('supplement') ||
    normalizedName.includes('vitamin') ||
    normalizedName.includes('omega') ||
    normalizedName.includes('capsule') ||
    normalizedName.includes('softgel')

  const isHaircare =
    normalizedCategory.includes('hair') ||
    normalizedCategory.includes('scalp') ||
    normalizedName.includes('shampoo') ||
    normalizedName.includes('conditioner') ||
    normalizedName.includes('hair') ||
    normalizedName.includes('scalp')

  const isMouthcare =
    normalizedCategory.includes('mouth') ||
    normalizedCategory.includes('oral') ||
    normalizedCategory.includes('dental') ||
    normalizedName.includes('toothpaste') ||
    normalizedName.includes('mouthwash') ||
    normalizedName.includes('floss') ||
    normalizedName.includes('toothbrush')

  const isBodycare =
    normalizedCategory.includes('body') ||
    normalizedCategory.includes('toilet') ||
    normalizedCategory.includes('bath') ||
    normalizedCategory.includes('shower') ||
    normalizedName.includes('body wash') ||
    normalizedName.includes('soap') ||
    normalizedName.includes('deodorant') ||
    normalizedName.includes('lotion')

  let IconComponent = Sparkles
  let colorClasses = 'bg-sky-50 text-sky-700 border-sky-200/70'
  let categoryLabel = 'Skincare'

  if (isVitamins) {
    IconComponent = Pill
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
    categoryLabel = 'Vitamins'
  } else if (isHaircare) {
    IconComponent = Scissors
    colorClasses = 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
    categoryLabel = 'Haircare'
  } else if (isMouthcare) {
    IconComponent = Smile
    colorClasses = 'bg-cyan-50 text-cyan-700 border-cyan-200/70'
    categoryLabel = 'Mouthcare'
  } else if (isBodycare) {
    IconComponent = Bath
    colorClasses = 'bg-teal-50 text-teal-700 border-teal-200/70'
    categoryLabel = 'Bodycare'
  } else if (
    !normalizedCategory.includes('skin') &&
    !normalizedName.includes('sunscreen') &&
    !normalizedName.includes('cleanser') &&
    !normalizedName.includes('serum') &&
    !normalizedName.includes('cream') &&
    !normalizedName.includes('exfoliant')
  ) {
    IconComponent = Droplets
    colorClasses = 'bg-surface text-primary border-border-subtle'
    categoryLabel = category || 'General'
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center border select-none transition-colors ${colorClasses} ${sizeClasses[size]} ${className}`}
      title={`${name} (${categoryLabel})`}
      aria-label={`${name} - ${categoryLabel}`}
    >
      <IconComponent className={iconSizes[size]} aria-hidden="true" />
    </div>
  )
}

export default ProductThumbnail
