import { useState } from "react";
import { useParams, Link } from "wouter";
import { useGetProduct, getGetProductQueryKey } from "@workspace/api-client-react";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, Minus, Plus, ShoppingCart } from "lucide-react";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const productId = parseInt(id || "0", 10);
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();

  const { data: product, isLoading, error } = useGetProduct(productId, {
    query: {
      enabled: !!productId,
      queryKey: getGetProductQueryKey(productId),
    }
  });

  const handleAddToCart = () => {
    if (product) {
      addItem(product.id, quantity);
      toast.success("Added to cart", {
        description: `${quantity}x ${product.name}`,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="mb-6">
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <Skeleton className="h-[500px] w-full rounded-xl" />
          <div className="space-y-6">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-1/4" />
            <Skeleton className="h-32 w-full" />
            <div className="flex gap-4">
              <Skeleton className="h-12 w-32" />
              <Skeleton className="h-12 w-48" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">Product not found</h2>
        <Button asChild variant="outline">
          <Link href="/">Return to products</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <Button variant="ghost" asChild className="mb-6 pl-0 hover:bg-transparent" data-testid="link-back">
        <Link href="/">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to products
        </Link>
      </Button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Product Image */}
        <div className="rounded-2xl overflow-hidden bg-muted aspect-square relative flex items-center justify-center">
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.name} 
              className="object-cover w-full h-full"
              data-testid="img-product"
            />
          ) : (
            <div className="text-muted-foreground">No image available</div>
          )}
          {product.stock <= 0 && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center backdrop-blur-sm">
              <Badge variant="destructive" className="text-xl py-2 px-4 shadow-lg">Out of Stock</Badge>
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="flex flex-col justify-center">
          <div className="mb-2">
            <Badge variant="secondary" className="uppercase tracking-wider text-xs" data-testid="badge-category">
              {product.category}
            </Badge>
          </div>
          
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4" data-testid="text-product-name">
            {product.name}
          </h1>
          
          <p className="text-2xl font-medium mb-6" data-testid="text-product-price">
            ${(product.price / 100).toFixed(2)}
          </p>
          
          <div className="prose prose-sm md:prose-base dark:prose-invert mb-8 text-muted-foreground" data-testid="text-product-description">
            {product.description || "No description provided."}
          </div>
          
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">Quantity</span>
              <div className="flex items-center border rounded-md">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-none border-r"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1 || product.stock <= 0}
                  data-testid="btn-decrease-qty"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <div className="w-12 text-center font-medium" data-testid="text-qty">
                  {quantity}
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 rounded-none border-l"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={quantity >= product.stock || product.stock <= 0}
                  data-testid="btn-increase-qty"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <span className="text-sm text-muted-foreground" data-testid="text-stock">
                {product.stock} available
              </span>
            </div>
            
            <Button 
              size="lg" 
              className="w-full md:w-auto h-12 px-8 text-base rounded-full"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              data-testid="btn-add-to-cart"
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              Add to Cart
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}