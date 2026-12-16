import { useState } from "react";
import { Languages } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Field, Input, Textarea } from "@/component/admin/ui";

const NAMES = { en: "tiếng Anh", vi: "tiếng Việt" };

const splitList = (text) => text.split(",").map((s) => s.trim()).filter(Boolean);

/**
 * The other-language version of a dish or post, filled by hand or by AI.
 * fields: [{ key, label, type?: "area" | "list", max }]; `endpoint` + `request(target)` describe the AI call.
 */
export const Translation = ({ target, value = {}, onChange, fields, endpoint, request, ready, onTranslated, children }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const filled = fields.some((f) => (f.type === "list" ? value[f.key]?.length : value[f.key]?.trim()));

  const run = async () => {
    if (filled && !window.confirm("Bản dịch đang có sẽ được thay bằng bản AI mới. Tiếp tục?")) return;
    setBusy(true);
    setError("");
    try {
      const data = await api(endpoint, { method: "POST", body: request(target) });
      onChange(data);
      onTranslated?.(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <Languages className="h-4 w-4 text-primary" /> Bản {NAMES[target]}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Khách chọn {NAMES[target]} sẽ thấy bản này. Bỏ trống thì hiện bản gốc. Sửa bản gốc thì nhớ dịch lại.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={run} loading={busy} disabled={!ready || busy}>
          {busy ? "AI đang dịch…" : "Dịch bằng AI"}
        </Button>
      </div>
      {error && <p className="text-xs font-medium text-red-500">{error}</p>}
      {fields.map((f) => {
        const set = (v) => onChange({ ...value, [f.key]: v });
        return (
          <Field key={f.key} label={f.label} hint={f.type === "list" ? "Cách nhau bằng dấu phẩy." : undefined}>
            {f.type === "area" ? (
              <Textarea value={value[f.key] || ""} onChange={(e) => set(e.target.value)} maxLength={f.max} />
            ) : f.type === "list" ? (
              <ListInput value={value[f.key] || []} onChange={set} />
            ) : (
              <Input value={value[f.key] || ""} onChange={(e) => set(e.target.value)} maxLength={f.max} />
            )}
          </Field>
        );
      })}
      {children}
    </section>
  );
};

/** Comma-separated list; keeps the raw text while typing. */
const ListInput = ({ value, onChange }) => {
  const [text, setText] = useState(null);
  return (
    <Input
      value={text ?? value.join(", ")}
      onChange={(e) => {
        setText(e.target.value);
        onChange(splitList(e.target.value));
      }}
      onBlur={() => setText(null)}
    />
  );
};
