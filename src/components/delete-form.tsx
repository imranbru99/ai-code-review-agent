import { SubmitButton } from "@/components/submit-button";
import { buttonDangerClass } from "@/lib/styles";

export function DeleteForm({
  action,
  id,
  label = "Delete",
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label?: string;
}) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-1 text-xs text-muted">
        <input type="checkbox" name="confirm" value="yes" required />
        Confirm
      </label>
      <SubmitButton className={buttonDangerClass} pendingLabel="Deleting">
        {label}
      </SubmitButton>
    </form>
  );
}
