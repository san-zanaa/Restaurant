import { createOrder } from "@/lib/create-order";

export async function POST(request: Request) {
  return createOrder(request);
}
