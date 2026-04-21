import { useParams, Link } from "wouter";
import { useGetOrder, useCancelOrder, getGetOrderQueryKey, getListMyOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { ArrowLeft, Package, MapPin, CreditCard, Ban } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = parseInt(id || "0", 10);
  const queryClient = useQueryClient();

  const { data: order, isLoading, error } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) }
  });

  const cancelMutation = useCancelOrder();

  const handleCancel = async () => {
    try {
      await cancelMutation.mutateAsync({ id: orderId });
      toast.success("Order cancelled successfully");
      queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
      queryClient.invalidateQueries({ queryKey: getListMyOrdersQueryKey() });
    } catch (err: any) {
      toast.error(err.message || "Failed to cancel order");
    }
  };

  if (isLoading) {
    return <div className="container mx-auto px-4 py-8 text-center">Loading order details...</div>;
  }

  if (error || !order) {
    return <div className="container mx-auto px-4 py-8 text-center text-destructive">Order not found.</div>;
  }

  const canCancel = order.status === "pending" || order.status === "confirmed";

  // Simple timeline implementation
  const timelineSteps = ["pending", "confirmed", "shipped", "delivered"];
  const currentStepIndex = timelineSteps.indexOf(order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Button variant="ghost" asChild className="mb-6 pl-0 hover:bg-transparent" data-testid="link-back-orders">
        <Link href="/orders">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Orders
        </Link>
      </Button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Order #{order.id}</h1>
          <p className="text-muted-foreground mt-1">
            Placed on {format(new Date(order.createdAt), "MMMM d, yyyy 'at' h:mm a")}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <OrderStatusBadge status={order.status} />
          
          {canCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" data-testid="btn-cancel-order">
                  <Ban className="mr-2 h-4 w-4" />
                  Cancel Order
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently cancel your order. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>No, keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={handleCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Yes, cancel order
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Status Timeline */}
      <Card className="mb-8 overflow-hidden">
        <CardContent className="p-6">
          <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">Tracking</h3>
          {isCancelled ? (
            <div className="bg-destructive/10 text-destructive p-4 rounded-lg flex items-center border border-destructive/20">
              <Ban className="mr-3 h-5 w-5" />
              <div>
                <p className="font-semibold">Order Cancelled</p>
                <p className="text-sm opacity-80">This order has been cancelled and will not be fulfilled.</p>
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-muted"></div>
              <div className="space-y-6">
                {timelineSteps.map((step, index) => {
                  const isCompleted = currentStepIndex >= index;
                  const isCurrent = currentStepIndex === index;
                  
                  return (
                    <div key={step} className="flex items-start gap-4 relative z-10">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 
                        ${isCompleted ? 'bg-primary border-primary text-primary-foreground' : 'bg-background border-muted text-muted-foreground'}
                        ${isCurrent ? 'ring-4 ring-primary/20' : ''}
                      `}>
                        {isCompleted ? <div className="w-2.5 h-2.5 bg-current rounded-full" /> : null}
                      </div>
                      <div className="pt-1.5">
                        <p className={`font-medium capitalize ${isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>{step}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-5 w-5 text-muted-foreground" />
                Items ({order.items.reduce((acc, item) => acc + item.quantity, 0)})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {order.items.map((item) => (
                  <div key={item.productId} className="p-4 flex gap-4">
                    <div className="h-16 w-16 bg-muted rounded object-cover overflow-hidden shrink-0">
                       {item.imageUrl ? (
                         <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">Img</div>
                       )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{item.name}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Qty: {item.quantity} × ${(item.price / 100).toFixed(2)}
                      </p>
                    </div>
                    <div className="font-medium text-right shrink-0">
                      ${((item.price * item.quantity) / 100).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                Delivery Details
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-4">
              <div>
                <p className="text-muted-foreground mb-1">Shipping Address</p>
                <p className="font-medium whitespace-pre-wrap">{order.address}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-muted-foreground" />
                Payment Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <div className="space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${(order.totalAmount / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>$0.00</span>
                </div>
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between font-bold text-base mb-4">
                <span>Total</span>
                <span>${(order.totalAmount / 100).toFixed(2)}</span>
              </div>
              <div className="bg-muted p-3 rounded-md">
                <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Method</p>
                <p className="font-medium capitalize">{order.paymentMethod === "cod" ? "Cash on Delivery" : "Credit Card"}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}