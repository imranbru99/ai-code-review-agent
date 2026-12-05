import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export function done(path: string, notice: string, extra: string[] = []): never {
  revalidatePath(path);
  for (const item of extra) revalidatePath(item);
  const join = path.includes("?") ? "&" : "?";
  redirect(`${path}${join}notice=${encodeURIComponent(notice)}`);
}
