import { useState } from "react";
import { useAdminListOrders, useUpdateOrderStatus, getAdminListOrdersQueryKey, OrderStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";
import { Button } from "@/components/ui/button";
import { Search, Eye } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

export default function AdminOrdersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  
  const queryClient = useQueryClient();
  const { data, isLoading } = useAdminListOrders({ 
    q: debouncedSearch || undefined, 
    status: statusFilter === "all" ? undefined : statusFilter,
    page, 
    pageSize: 15 
  });

  const updateStatusMutation = useUpdateOrderStatus();
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
    setPage(1);
  };

  const handleStatusChange = async (orderId: number, newStatus: OrderStatus) => {
    try {
      await updateStatusMutation.mutateAsync({ id: orderId, data: { status: newStatus } });
      toast.success(`Order #${orderId} status updated`);
      queryClient.invalidateQueries({ queryKey: getAdminListOrdersQueryKey() });
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update status");
    }
  };

  const openOrderDetails = (order: any) => {
    setSelectedOrder(order);
    setIsSheetOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Order Operations</h1>
        <p className="text-muted-foreground mt-1">Monitor and fulfill customer orders.</p>
      </div>

      <div className="bg-card border rounded-lg overflow-hidden">
        <div className="p-4 border-b flex flex-col sm:flex-row justify-between items-center gap-4 bg-muted/20">
          <form onSubmit={handleSearch} className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by ID, email, name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background"
            />
          </form>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={(v: any) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status Update</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : !data?.items.length ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No orders found.</TableCell></TableRow>
            ) : (
              data.items.map((order) => (
                <TableRow key={order.id} className="cursor-pointer hover:bg-muted/30">
                  <TableCell className="font-medium">#{order.id}</TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">{order.userName}</div>
                    <div className="text-xs text-muted-foreground">{order.userEmail}</div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(order.createdAt), "MMM d, HH:mm")}
                  </TableCell>
                  <TableCell className="font-medium">${(order.totalAmount / 100).toFixed(2)}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Select value={order.status} onValueChange={(v: any) => handleStatusChange(order.id, v)}>
                      <SelectTrigger className="h-8 w-32 text-xs font-semibold">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="confirmed">Confirmed</SelectItem>
                        <SelectItem value="shipped">Shipped</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => openOrderDetails(order)}>
                      <Eye className="h-4 w-4 mr-2" /> View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        
        <div className="p-4 border-t flex justify-between items-center bg-muted/10">
          <div className="text-sm text-muted-foreground">
            Total records: {data?.total || 0}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={!data || data.items.length < 15}>Next</Button>
          </div>
        </div>
      </div>

      {/* Order Detail Sidebar */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          {selectedOrder && (
            <>
              <SheetHeader className="mb-6">
                <SheetTitle className="text-2xl">Order #{selectedOrder.id}</SheetTitle>
                <SheetDescription>
                  Placed on {format(new Date(selectedOrder.createdAt), "MMM d, yyyy 'at' HH:mm")}
                </SheetDescription>
                <div className="mt-2 inline-flex">
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>
              </SheetHeader>

              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2">Customer</h3>
                  <div className="bg-muted p-3 rounded-md text-sm space-y-1">
                    <p className="font-medium">{selectedOrder.userName}</p>
                    <p className="text-muted-foreground">{selectedOrder.userEmail}</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Shipping Address</h3>
                  <div className="bg-muted p-3 rounded-md text-sm whitespace-pre-wrap">
                    {selectedOrder.address}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">Items</h3>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item: any) => (
                      <div key={item.productId} className="flex justify-between text-sm">
                        <div className="flex gap-2 max-w-[70%]">
                          <span className="font-medium">{item.quantity}x</span>
                          <span className="truncate">{item.name}</span>
                        </div>
                        <span className="font-medium">${((item.price * item.quantity) / 100).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <Separator className="my-4" />
                  <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span>${(selectedOrder.totalAmount / 100).toFixed(2)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground text-right mt-1">
                    Via {selectedOrder.paymentMethod === "cod" ? "Cash on Delivery" : "Credit Card"}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

    </div>
  );
}