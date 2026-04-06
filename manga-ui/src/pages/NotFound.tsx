import { Link } from "react-router-dom";
import { BookOpen, ArrowLeft } from "lucide-react";

const NotFound = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="text-center">
        <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-card border border-border">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="text-5xl font-bold font-display accent-gradient-text mb-2">404</h1>
        <p className="text-muted-foreground text-sm mb-6">Trang bạn tìm không tồn tại.</p>
        <Link to="/" className="inline-flex items-center gap-2 rounded-lg accent-gradient px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          <ArrowLeft className="h-4 w-4" /> Về trang chủ
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
