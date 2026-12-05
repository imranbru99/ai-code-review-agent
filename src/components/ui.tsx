import { hintClass, inputClass, labelClass } from "@/lib/styles";

export function Banner({ notice, error }: { notice?: string; error?: string }) {
  if (error) {
    return (
      <p role="alert" className="border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
        {error}
      </p>
    );
  }
  if (!notice) return null;
  return (
    <p role="status" className="border border-good/40 bg-good/10 px-3 py-2 text-sm text-good">
      {notice}
    </p>
  );
}

export function PageIntro({ eyebrow, title, lede }: { eyebrow?: string; title: string; lede?: string }) {
  return (
    <header className="max-w-3xl">
      {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{eyebrow}</p> : null}
      <h1 className="mt-2 font-serif text-4xl leading-tight md:text-5xl">{title}</h1>
      {lede ? <p className="mt-4 text-lg leading-relaxed text-muted">{lede}</p> : null}
    </header>
  );
}

export function Field({
  label,
  name,
  id,
  type = "text",
  required,
  defaultValue,
  autoComplete,
  hint,
  minLength,
  maxLength,
}: {
  label: string;
  name: string;
  id?: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  autoComplete?: string;
  hint?: string;
  minLength?: number;
  maxLength?: number;
}) {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1">
      <label className={labelClass} htmlFor={fieldId}>
        {label}
      </label>
      <input
        id={fieldId}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        minLength={minLength}
        maxLength={maxLength}
        className={inputClass}
      />
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

export function TextArea({
  label,
  name,
  id,
  required,
  defaultValue,
  rows = 8,
  hint,
  maxLength,
}: {
  label: string;
  name: string;
  id?: string;
  required?: boolean;
  defaultValue?: string;
  rows?: number;
  hint?: string;
  maxLength?: number;
}) {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1">
      <label className={labelClass} htmlFor={fieldId}>
        {label}
      </label>
      <textarea
        id={fieldId}
        name={name}
        required={required}
        defaultValue={defaultValue}
        rows={rows}
        maxLength={maxLength}
        className={inputClass}
      />
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

export function SelectField({
  label,
  name,
  id,
  defaultValue,
  required,
  children,
}: {
  label: string;
  name: string;
  id?: string;
  defaultValue?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  const fieldId = id ?? name;
  return (
    <div className="space-y-1">
      <label className={labelClass} htmlFor={fieldId}>
        {label}
      </label>
      <select id={fieldId} name={name} defaultValue={defaultValue} required={required} className={inputClass}>
        {children}
      </select>
    </div>
  );
}

const tones: Record<string, string> = {
  error: "bg-bad/15 text-bad",
  warn: "bg-warn/15 text-warn",
  info: "bg-info/15 text-info",
  queued: "bg-line text-foreground",
  reviewed: "bg-info/15 text-info",
  applied: "bg-good/15 text-good",
  draft: "bg-warn/15 text-warn",
  accepted: "bg-good/15 text-good",
  rejected: "bg-bad/15 text-bad",
  pending: "bg-warn/15 text-warn",
  succeeded: "bg-good/15 text-good",
  failed: "bg-bad/15 text-bad",
  running: "bg-info/15 text-info",
  new: "bg-info/15 text-info",
  read: "bg-line text-foreground",
  archived: "bg-line text-muted",
};

export function Badge({ value }: { value: string }) {
  return (
    <span className={`inline-flex rounded-sm px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${tones[value] ?? "bg-line text-foreground"}`}>
      {value}
    </span>
  );
}

export function EmptyState({ title, body, href, action }: { title: string; body: string; href?: string; action?: string }) {
  return (
    <div className="panel p-6">
      <h2 className="font-serif text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-muted">{body}</p>
      {href && action ? (
        <a href={href} className="mt-4 inline-flex text-sm font-semibold underline underline-offset-4">
          {action}
        </a>
      ) : null}
    </div>
  );
}
