import { ShopLinks } from "../shop-links"
import type { Collection } from "@/lib/shopify/types"

interface HomeSidebarProps {
  collections: Collection[]
}

export function HomeSidebar({ collections }: HomeSidebarProps) {
  return (
    <aside className="lg:col-span-4 lg:sticky lg:top-8 lg:h-fit">
      <div className="bg-card rounded-xl p-6 lg:p-8 shadow-sm border">
        <div className="space-y-8">
          <div className="space-y-4">
            <p className="text-lg font-medium text-muted-foreground italic tracking-tight">
              Refined. Minimal. Never boring.
            </p>

            <div className="space-y-3 text-base leading-relaxed text-foreground/80">
              <p>Furniture that speaks softly, but stands out loud.</p>
              <p>Clean lines, crafted with wit.</p>
              <p>Elegance with a wink — style first</p>
            </div>
          </div>

          <div className="pt-4 border-t border-border/50">
            <ShopLinks collections={collections} />
          </div>
        </div>
      </div>
    </aside>
  )
}
