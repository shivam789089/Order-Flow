import { useState } from "react";
import { useListProducts, useListCategories, ListProductsSort } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Search, ShoppingCart, SlidersHorizontal } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { toast } from "sonner";

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  const [sort, setSort] = useState<ListProductsSort>("newest");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const { data: categories } = useListCategories();
  const { data: productsData, isLoading } = useListProducts({
    q: debouncedSearch || undefined,
    category: category || undefined,
    sort,
    page,
    pageSize,
  });

  const { addItem } = useCart();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
    setPage(1);
  };

  const handleAddToCart = (e: React.MouseEvent, productId: number) => {
    e.preventDefault();
    addItem(productId, 1);
    toast.success("Added to cart");
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Hero Section */}
      <div className="mb-12 rounded-2xl bg-primary/5 p-8 md:p-12 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="max-w-2xl">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
            Curated essentials for everyday life.
          </h1>
          <p className="text-lg text-muted-foreground mb-8">
            Discover our collection of premium products, designed with care and built to last.
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar Filters */}
        <div className="w-full md:w-64 shrink-0 space-y-8">
          <div>
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </form>
          </div>

          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Categories
            </h3>
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={category === "" ? "default" : "secondary"}
                className="cursor-pointer"
                onClick={() => { setCategory(""); setPage(1); }}
                data-testid="category-all"
              >
                All
              </Badge>
              {categories?.map((c) => (
                <Badge
                  key={c.category}
                  variant={category === c.category ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => { setCategory(c.category); setPage(1); }}
                  data-testid={`category-${c.category}`}
                >
                  {c.category} ({c.count})
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-semibold">
              {category ? category : "All Products"}
            </h2>
            <Select value={sort} onValueChange={(val: any) => { setSort(val); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest Arrivals</SelectItem>
                <SelectItem value="price_asc">Price: Low to High</SelectItem>
                <SelectItem value="price_desc">Price: High to Low</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="overflow-hidden border-none shadow-sm">
                  <Skeleton className="h-64 w-full" />
                  <CardContent className="p-4">
                    <Skeleton className="h-5 w-2/3 mb-2" />
                    <Skeleton className="h-4 w-1/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : productsData?.items.length === 0 ? (
            <div className="text-center py-20 bg-muted/20 rounded-xl">
              <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">No products found</h3>
              <p className="text-muted-foreground">Try adjusting your search or filters.</p>
              <Button variant="outline" className="mt-4" onClick={() => { setSearch(""); setDebouncedSearch(""); setCategory(""); }}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {productsData?.items.map((product) => (
                  <Link key={product.id} href={`/products/${product.id}`}>
                    <Card className="overflow-hidden border-none shadow-sm hover:shadow-md transition-shadow cursor-pointer group h-full flex flex-col" data-testid={`card-product-${product.id}`}>
                      <div className="aspect-square bg-muted relative overflow-hidden">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            No image
                          </div>
                        )}
                        {product.stock <= 0 && (
                          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                            <Badge variant="destructive" className="text-lg py-1 px-3">Out of Stock</Badge>
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4 flex-1">
                        <div className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">{product.category}</div>
                        <h3 className="font-semibold text-lg line-clamp-1 mb-2">{product.name}</h3>
                        <p className="font-medium">${(product.price / 100).toFixed(2)}</p>
                      </CardContent>
                      <CardFooter className="p-4 pt-0">
                        <Button 
                          className="w-full rounded-full" 
                          disabled={product.stock <= 0}
                          onClick={(e) => handleAddToCart(e, product.id)}
                          data-testid={`btn-add-cart-${product.id}`}
                        >
                          Add to Cart
                        </Button>
                      </CardFooter>
                    </Card>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {productsData && productsData.total > pageSize && (
                <div className="flex justify-center gap-2 mt-12">
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center px-4 font-medium text-sm">
                    Page {page} of {Math.ceil(productsData.total / pageSize)}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= Math.ceil(productsData.total / pageSize)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}