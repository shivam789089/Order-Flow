import { useState } from "react";
import { useLocation } from "wouter";
import { useCart } from "@/hooks/use-cart";
import { usePlaceOrder, PaymentMethod } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";

export default function CheckoutPage() {
  const { cart, itemCount, clearCart } = useCart();
  const [, setLocation] = useLocation();
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  
  const placeOrderMutation = usePlaceOrder();

  // Guard: Empty cart
  if (!cart || itemCount === 0) {
    setLocation("/cart");
    return null;
  }

  const subtotal = cart.items.reduce((acc, item) => acc + (item.product?.price || 0) * item.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (address.trim().length < 5) {
      toast.error("Please enter a valid shipping address");
      return;
    }

    try {
      const res = await placeOrderMutation.mutateAsync({
        data: {
          address,
          paymentMethod
        }
      });
      
      toast.success("Order placed successfully!");
      clearCart();
      setLocation(`/orders/${res.id}`); // Assuming API returns created order
    } catch (error: any) {
      toast.error(error.message || "Failed to place order");
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-8">
          
          <Card>
            <CardHeader>
              <CardTitle>1. Shipping Address</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="address">Full Delivery Address</Label>
                  <Textarea 
                    id="address" 
                    placeholder="Enter your street address, city, state, and ZIP"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                    rows={4}
                    data-testid="input-address"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Payment Method</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)} className="space-y-4">
                <div className="flex items-center space-x-3 border p-4 rounded-lg cursor-pointer hover:bg-muted/50" onClick={() => setPaymentMethod("card")}>
                  <RadioGroupItem value="card" id="card" data-testid="radio-card" />
                  <Label htmlFor="card" className="flex-1 cursor-pointer">Credit Card (Demo)</Label>
                </div>
                <div className="flex items-center space-x-3 border p-4 rounded-lg cursor-pointer hover:bg-muted/50" onClick={() => setPaymentMethod("cod")}>
                  <RadioGroupItem value="cod" id="cod" data-testid="radio-cod" />
                  <Label htmlFor="cod" className="flex-1 cursor-pointer">Cash on Delivery</Label>
                </div>
              </RadioGroup>

              {paymentMethod === "card" && (
                <div className="mt-6 space-y-4 p-4 bg-muted/30 rounded-lg border border-dashed">
                  <p className="text-sm text-muted-foreground font-medium mb-4">💳 Demo Card Information</p>
                  <div className="space-y-2">
                    <Label>Card Number</Label>
                    <Input placeholder="4111 1111 1111 1111" disabled />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Expiry Date</Label>
                      <Input placeholder="MM/YY" disabled />
                    </div>
                    <div className="space-y-2">
                      <Label>CVC</Label>
                      <Input placeholder="123" disabled />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader className="pb-4">
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 mb-6">
                {cart.items.map((item) => (
                  <div key={item.productId} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2 max-w-[70%]">
                      <span className="font-medium bg-muted w-6 h-6 rounded flex items-center justify-center shrink-0">
                        {item.quantity}
                      </span>
                      <span className="truncate" title={item.product?.name}>{item.product?.name}</span>
                    </div>
                    <span className="font-medium">${(((item.product?.price || 0) * item.quantity) / 100).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              
              <Separator className="my-4" />
              
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${(subtotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>Free</span>
                </div>
              </div>
              
              <Separator className="my-4" />
              
              <div className="flex justify-between items-center mb-6">
                <span className="font-bold text-base">Total</span>
                <span className="font-bold text-xl">${(subtotal / 100).toFixed(2)}</span>
              </div>
              
              <Button 
                type="submit"
                className="w-full rounded-full" 
                size="lg"
                disabled={placeOrderMutation.isPending}
                data-testid="btn-place-order"
              >
                {placeOrderMutation.isPending ? "Processing..." : "Place Order"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}