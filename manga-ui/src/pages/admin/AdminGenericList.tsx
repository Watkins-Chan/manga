import { AdminLayout } from "@/layouts/AdminLayout";
import { motion } from "framer-motion";
import { useLocation, Link } from "react-router-dom";
import { Construction } from "lucide-react";

const pageMeta: Record<string, { title: string; description: string }> = {
  "/admin/comments": {
    title: "Quản lý bình luận",
    description:
      "Chưa kết nối API. Danh sách và kiểm duyệt bình luận sẽ hiển thị tại đây khi backend sẵn sàng — không còn dữ liệu mẫu.",
  },
  "/admin/reviews": {
    title: "Quản lý đánh giá",
    description:
      "Chưa kết nối API. Đánh giá từ người đọc sẽ quản lý tại đây trong bản cập nhật sau.",
  },
  "/admin/reports": {
    title: "Quản lý báo cáo",
    description:
      "Chưa kết nối API. Báo cáo vi phạm sẽ được xử lý tại đây khi có endpoint tương ứng.",
  },
  "/admin/banners": {
    title: "Quản lý banner",
    description:
      "Chưa kết nối API. Upload và lên lịch banner trang chủ sẽ bổ sung sau.",
  },
  "/admin/analytics": {
    title: "Phân tích",
    description: "Thống kê lượt xem, retention và nguồn traffic — đang trong lộ trình phát triển.",
  },
  "/admin/settings": {
    title: "Cài đặt",
    description: "Cấu hình hệ thống và tích hợp — đang trong lộ trình phát triển.",
  },
};

const AdminGenericList = () => {
  const location = useLocation();
  const page = pageMeta[location.pathname] ?? {
    title: "Admin",
    description: "Trang chưa được cấu hình.",
  };

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold font-display mb-6">{page.title}</h1>
        <div className="rounded-xl bg-card border border-border p-10 text-center space-y-4 max-w-lg mx-auto">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Construction className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">{page.description}</p>
          <p className="text-xs text-muted-foreground">
            <Link to="/admin" className="text-primary hover:underline">
              Về bảng điều khiển admin
            </Link>
          </p>
        </div>
      </motion.div>
    </AdminLayout>
  );
};

export default AdminGenericList;
