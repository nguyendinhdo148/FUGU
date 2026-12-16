import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { api } from "@/lib/api";
import { CONTENT_GROUPS, CONTENT_KEYS } from "@/lib/contentKeys";
import { Button, Card, ErrorText, Input, PageHeader, Spinner, Textarea, useToast } from "@/component/admin/ui";

// Every translatable text is two saved blocks: "<key>" (English) and "<key>.vi" (Vietnamese).
const BLOCKS = CONTENT_KEYS.flatMap((c) => (c.vi ? [{ ...c, lang: "English" }, { ...c, key: `${c.key}.vi`, fallback: c.vi, lang: "Tiếng Việt" }] : [c]));

export default function ContentPage() {
  const toast = useToast();
  const [saved, setSaved] = useState({});
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => {
    api("/content/manage")
      .then((d) => {
        const map = Object.fromEntries(d.items.map((i) => [i.key, i]));
        setSaved(map);
        setDraft(
          Object.fromEntries(BLOCKS.map((c) => [c.key, map[c.key]?.value ?? c.fallback]))
        );
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const save = async (block) => {
    setSavingKey(block.key);
    try {
      const data = await api(`/content/${block.key}`, {
        method: "PUT",
        body: { value: draft[block.key] ?? "", label: block.lang ? `${block.label} (${block.lang})` : block.label },
      });
      setSaved((s) => ({ ...s, [block.key]: data.item }));
      toast("Đã lưu nội dung");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Nội dung"
        description="Chỉnh sửa tiêu đề và các đoạn chữ trên trang web, riêng cho bản tiếng Anh và tiếng Việt. Thay đổi có hiệu lực sau khoảng 1 phút."
      />
      <ErrorText>{error}</ErrorText>

      <div className="space-y-8">
        {CONTENT_GROUPS.map((groupName, group) => (
          <section key={groupName} className="space-y-4">
            <h2 className="text-lg font-semibold">{groupName}</h2>
        {BLOCKS.filter((block) => block.group === group).map((block) => {
          const current = saved[block.key]?.value ?? block.fallback;
          const dirty = (draft[block.key] ?? "") !== current;
          const Control = block.multiline ? Textarea : Input;
          return (
            <Card key={block.key}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {block.label}
                    {block.lang && <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">{block.lang}</span>}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">{block.key}</p>
                </div>
                {saved[block.key]?.updatedBy && (
                  <p className="text-xs text-muted-foreground">
                    Sửa bởi {saved[block.key].updatedBy.name} ·{" "}
                    {new Date(saved[block.key].updatedAt).toLocaleString("vi-VN")}
                  </p>
                )}
              </div>
              <Control
                value={draft[block.key] ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, [block.key]: e.target.value }))}
                rows={block.multiline ? (block.rich ? 2 : 4) : undefined}
              />
              {block.hint && <p className="mt-1.5 text-xs text-muted-foreground">{block.hint}</p>}
              {block.rich && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Bọc chữ trong dấu sao để tô vàng nghiêng, ví dụ: Maxim Saigon *Signature*
                  {block.multiline ? ". Xuống dòng để ngắt dòng tiêu đề." : "."}
                </p>
              )}
              <div className="mt-3 flex justify-end gap-2">
                {dirty && (
                  <Button variant="ghost" onClick={() => setDraft((d) => ({ ...d, [block.key]: current }))}>
                    <RotateCcw className="h-4 w-4" /> Hoàn tác
                  </Button>
                )}
                <Button onClick={() => save(block)} loading={savingKey === block.key} disabled={!dirty}>
                  <Save className="h-4 w-4" /> Lưu
                </Button>
              </div>
            </Card>
          );
        })}
          </section>
        ))}
      </div>
    </>
  );
}
