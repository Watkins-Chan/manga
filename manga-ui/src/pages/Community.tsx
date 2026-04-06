import { useState } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Users } from "lucide-react";

const tabs = [
  { label: "Thảo luận", value: "discussions" },
  { label: "Đánh giá", value: "reviews" },
  { label: "Đề xuất", value: "recommendations" },
  { label: "Top reviewers", value: "top" },
] as const;

const Community = () => {
  const [tab, setTab] = useState<(typeof tabs)[number]["value"]>("discussions");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-2xl">
        <div className="mb-6 flex items-center gap-2.5">
          <Users className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Cộng đồng</h1>
        </div>

        <div className="mb-6 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === t.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-card p-6 text-center space-y-3">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Mục <span className="text-foreground font-medium">{tabs.find((x) => x.value === tab)?.label}</span> đang
            được phát triển. Dữ liệu thảo luận và đánh giá sẽ kết nối API trong bản cập nhật sau — hiện không còn
            nội dung mẫu.
          </p>
          <p className="text-xs text-muted-foreground">
            Bạn có thể{" "}
            <Link to="/browse" className="text-primary hover:underline">
              khám phá truyện
            </Link>{" "}
            hoặc{" "}
            <Link to="/latest" className="text-primary hover:underline">
              xem cập nhật mới
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
};

export default Community;
