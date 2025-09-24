import { VariantOptionSelector } from "@/components/products/variant-selector"
import type { Product } from "@/lib/shopify/types"
import { Suspense } from "react"

function VariantSelectorFallback({ product }: { product: Product }) {
  const { options } = product

  const hasNoOptionsOrJustOneOption = !options.length || (options.length === 1 && options[0]?.values.length === 1)

  if (hasNoOptionsOrJustOneOption) {
    return null
  }

  return (
    <>
      {options.map((option) => (
        <div key={option.id} className="rounded-lg bg-popover py-2.5 px-3 justify-between flex items-start gap-4">
          <div className="text-base font-semibold leading-7">{option.name}</div>
          <div className="flex flex-wrap gap-2">
            {option.values.map((value) => (
              <div key={value.id} className="min-w-[40px] h-9 bg-muted rounded animate-pulse" />
            ))}
          </div>
        </div>
      ))}
    </>
  )
}

function VariantSelectorContent({ product }: { product: Product }) {
  const { options } = product

  const hasNoOptionsOrJustOneOption = !options.length || (options.length === 1 && options[0]?.values.length === 1)

  if (hasNoOptionsOrJustOneOption) {
    return null
  }

  return (
    <>
      {options.map((option) => (
        <Suspense
          key={option.id}
          fallback={
            <div className="rounded-lg bg-popover py-2.5 px-3 justify-between flex items-start gap-4">
              <div className="text-base font-semibold leading-7">{option.name}</div>
              <div className="flex flex-wrap gap-2">
                {option.values.map((value) => (
                  <div key={value.id} className="min-w-[40px] h-9 bg-muted rounded animate-pulse" />
                ))}
              </div>
            </div>
          }
        >
          <VariantOptionSelector option={option} product={product} variant="card" />
        </Suspense>
      ))}
    </>
  )
}

export function VariantSelectorSlots({ product, fallback }: { product: Product; fallback?: boolean }) {
  if (fallback) {
    return <VariantSelectorFallback product={product} />
  }

  return <VariantSelectorContent product={product} />
}
