import { Badge } from "@/components/ui/badge";
import { OrderStatus } from "@workspace/api-client-react";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  let variant: "default" | "secondary" | "destructive" | "outline" = "default";
  let text = status;

  switch (status) {
    case "pending":
      variant = "outline";
      break;
    case "confirmed":
      variant = "secondary";
      break;
    case "shipped":
      variant = "default";
      break;
    case "delivered":
      variant = "default";
      // We can add a custom color if needed but sticking to variants is safer
      break;
    case "cancelled":
      variant = "destructive";
      break;
  }

  return (
    <Badge variant={variant} className="capitalize" data-testid={`status-${status}`}>
      {text}
    </Badge>
  );
}