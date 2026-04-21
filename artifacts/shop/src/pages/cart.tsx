import { Link, useLocation } from "wouter";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function CartPage() {
  const { cart, itemCount, updateItem, removeItem } = useCart();
  const [, setLocation] = useLocation();

  if (!cart || itemCount === 0) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-4xl text-center">
        <div className="bg-muted/30 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
          <ShoppingCart className="h-10 w-10 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-muted-foreground mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Button asChild size="lg" className="rounded-full px-8">
          <Link href="/">Start Shopping</Link>
        </Button>
      </div>
    );
  }

  // Calculate local subtotal since the server cart subtotal isn't perfectly synced instantly in all cases
  const subtotal = cart.items.reduce((acc, item) => acc + (item.product?.price || 0) * item.quantity, 0);

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <h1 className="text-3xl font-bold mb-8">Shopping Cart ({itemCount} items)</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item) => (
            <Card key={item.productId} className="overflow-hidden" data-testid={`card-cart-item-${item.productId}`}>
              <CardContent className="p-4 sm:p-6 flex gap-4 sm:gap-6 items-center sm:items-start">
                <div className="h-20 w-20 sm:h-24 sm:w-24 bg-muted rounded-md shrink-0 overflow-hidden">
                  {item.product?.imageUrl ? (
                    <img src={item.product.imageUrl} alt={item.product?.name} className="object-cover w-full h-full" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">No img</div>
                  )}
                </div>
                
                <div className="flex-1 flex flex-col sm:flex-row justify-between gap-4">
                  <div>
                    <h3 className="font-semibold line-clamp-2" data-testid={`text-item-name-${item.productId}`}>
                      {item.product?.name || 'Unknown Product'}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1" data-testid={`text-item-price-${item.productId}`}>
                      ${((item.product?.price || 0) / 100).toFixed(2)} each
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-2">
                    <div className="font-semibold">
                      ${(((item.product?.price || 0) * item.quantity) / 100).toFixed(2)}
                    </div>
                    
                    <div className="flex items-center border rounded-md h-9 bg-background">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-none border-r"
                        onClick={() => updateItem(item.productId, item.quantity - 1)}
                        data-testid={`btn-decrease-${item.productId}`}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <div className="w-10 text-center text-sm font-medium">
                        {item.quantity}
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 rounded-none border-l"
                        onClick={() => updateItem(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= (item.product?.stock || 99)}
                        data-testid={`btn-increase-${item.productId}`}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
                
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-muted-foreground hover:text-destructive shrink-0 self-start sm:self-center"
                  onClick={() => removeItem(item.productId)}
                  data-testid={`btn-remove-${item.productId}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24 bg-muted/30">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${(subtotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="font-medium">Free</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="font-medium">Calculated at checkout</span>
                </div>
              </div>
              
              <Separator className="my-4" />
              
              <div className="flex justify-between items-center mb-6">
                <span className="font-semibold text-base">Estimated Total</span>
                <span className="font-bold text-xl">${(subtotal / 100).toFixed(2)}</span>
              </div>
              
              <Button 
                className="w-full rounded-full" 
                size="lg"
                onClick={() => setLocation("/checkout")}
                data-testid="btn-checkout"
              >
                Proceed to Checkout
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              
              <p className="text-xs text-center text-muted-foreground mt-4">
                Secure checkout. 30-day returns.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}