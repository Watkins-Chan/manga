import { AdminSidebar } from "@/components/AdminSidebar";
import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, BookOpen } from "lucide-react";
import { useState } from "react";

// Mobile admin nav items
const mobileItems = [
  { label: "Bảng điều khiển", path: "/admin" },
  { label: "Truyện", path: "/admin/manga" },
  { label: "Chương", path: "/admin/chapters" },
  { label: "Người dùng", path: "/admin/users" },
  { label: "Hoạt động", path: "/admin/activity" },
  { label: "Cài đặt", path: "/admin/settings" },
];

export const AdminLayout = ({ children }: { children: ReactNode }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between h-14 border-b border-border px-4 bg-background/80 backdrop-blur-xl sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg accent-gradient flex items-center justify-center">
                <BookOpen className="h-3.5 w-3.5 text-primary-foreground" />
              </div>
              <span className="text-sm font-bold font-display">Quản trị</span>
            </Link>
          </div>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-lg hover:bg-accent text-muted-foreground">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>
        {mobileOpen && (
          <nav className="lg:hidden border-b border-border bg-card/95 backdrop-blur-xl p-2">
            {mobileItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  location.pathname === item.path ? "bg-accent text-foreground" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
