import { changeTransfer } from "../change";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  return changeTransfer(request, (await context.params).id);
}

export { PATCH as DELETE };
