import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, BookOpen, Layers, Users, MessageSquare, Star, Flag,
  LayoutGrid, Tag, Pen, Palette, Building, Image, Settings, BarChart3, ChevronLeft, Activity
} from "lucide-react";

const sections = [
  { label: "Bảng điều khiển", path: "/admin", icon: LayoutDashboard },
  { label: "Truyện", path: "/admin/manga", icon: BookOpen },
  { label: "Chương", path: "/admin/chapters", icon: Layers },
  { label: "Người dùng", path: "/admin/users", icon: Users },
  { label: "Hoạt động online", path: "/admin/activity", icon: Activity },
  { divider: true },
  { label: "Bình luận", path: "/admin/comments", icon: MessageSquare },
  { label: "Đánh giá", path: "/admin/reviews", icon: Star },
  { label: "Báo cáo", path: "/admin/reports", icon: Flag },
  { divider: true },
  { label: "Thể loại", path: "/admin/genres", icon: LayoutGrid },
  { label: "Thẻ", path: "/admin/tags", icon: Tag },
  { label: "Tác giả", path: "/admin/authors", icon: Pen },
  { label: "Họa sĩ", path: "/admin/artists", icon: Palette },
  { label: "NXB", path: "/admin/publishers", icon: Building },
  { divider: true },
  { label: "Banner", path: "/admin/banners", icon: Image },
  { label: "Phân tích", path: "/admin/analytics", icon: BarChart3 },
  { label: "Cài đặt", path: "/admin/settings", icon: Settings },
];

export const AdminSidebar = () => {
  const location = useLocation();

  return (
    <aside className="hidden lg:flex w-60 shrink-0 flex-col glass border-r border-sidebar-border h-screen sticky top-0">
      <div className="flex items-center gap-2 px-4 h-14 border-b border-sidebar-border shrink-0">
        <Link to="/" className="p-1.5 rounded-lg hover:bg-sidebar-accent text-muted-foreground transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <span className="text-sm font-bold font-display">Quản trị</span>
      </div>
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
        {sections.map((item, i) =>
          'divider' in item ? (
            <div key={`d-${i}`} className="border-t border-sidebar-border my-2" />
          ) : (
            <Link
              key={item.path}
              to={item.path!}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                location.pathname === item.path
                  ? "bg-sidebar-accent text-sidebar-foreground"
                  : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              }`}
            >
              {item.icon && <item.icon className="h-4 w-4 shrink-0" />}
              {item.label}
            </Link>
          )
        )}
      </nav>
    </aside>
  );
};
