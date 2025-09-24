import { HomeSidebar } from "@/components/layout/sidebar/home-sidebar"
import { PageLayout } from "@/components/layout/page-layout"
import { LatestProductCard } from "@/components/products/latest-product-card"
import { Badge } from "@/components/ui/badge"
import { getCollectionProducts, getCollections, getProducts } from "@/lib/shopify"
import { getLabelPosition } from "../lib/utils"
import type { Product } from "../lib/shopify/types"
import { getDrivers } from "@/lib/openf1/client"

export default async function Home() {
  const collections = await getCollections()
  const drivers = await getDrivers({ year: new Date().getFullYear() })

  let featuredProducts: Product[] = []

  try {
    if (collections.length > 0) {
      featuredProducts = await getCollectionProducts({ collection: collections[0].handle })
    } else {
      const allProducts = await getProducts({})
      featuredProducts = allProducts.slice(0, 8)
    }
  } catch (error) {
    console.error("Error fetching featured products:", error)
    featuredProducts = []
  }

  const [lastProduct, ...restProducts] = featuredProducts

  return (
    <PageLayout>
      <div className="min-h-screen">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <HomeSidebar collections={collections} />

            <main className="lg:col-span-8 space-y-8">
              <div className="flex justify-center lg:justify-start">
                <Badge variant="outline" className="text-sm font-medium px-4 py-2">
                  Latest Drop
                </Badge>
              </div>

              {drivers?.length > 0 && (
                <div className="rounded-md border p-4">
                  <h2 className="text-sm font-semibold mb-3">Current Drivers</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {drivers.slice(0, 10).map(d => (
                      <li key={`${d.driver_number}-${d.name_acronym}`} className="text-sm text-muted-foreground">
                        #{d.driver_number} {d.full_name || d.broadcast_name} — {d.team_name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {featuredProducts.length > 0 && (
                <div className="space-y-8">
                  <div className="mb-12">
                    <LatestProductCard product={lastProduct} principal className="w-full" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                    {restProducts.map((product: Product, index: number) => (
                      <LatestProductCard
                        key={product.id}
                        product={product}
                        labelPosition={getLabelPosition(index)}
                        className="w-full"
                      />
                    ))}
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
