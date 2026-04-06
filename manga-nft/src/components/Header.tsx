import { Link, useLocation } from "react-router-dom";
import { Search, BookOpen, Compass, Clock, Flame, LayoutGrid, Trophy, Users, Library, Menu, X, Bell, User, ChevronDown, Palette, Shield, LogOut, Settings, Star, History } from "lucide-react";
import { useState } from "react";
import { SearchModal } from "./SearchModal";
import { useRole } from "@/contexts/RoleContext";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const guestNav = [
  { label: "Trang chủ", path: "/", icon: BookOpen },
  { label: "Khám phá", path: "/browse", icon: Compass },
  { label: "Mới nhất", path: "/latest", icon: Clock },
  { label: "Phổ biến", path: "/popular", icon: Flame },
  { label: "Thể loại", path: "/genres", icon: LayoutGrid },
  { label: "Xếp hạng", path: "/rankings", icon: Trophy },
];

const userNav = [
  ...guestNav,
  { label: "Cộng đồng", path: "/community", icon: Users },
];

const creatorNav = [
  ...userNav,
  { label: "Studio", path: "/studio", icon: Palette },
];

const adminNav = [
  ...userNav,
  { label: "Admin", path: "/admin", icon: Shield },
];

const guestMobileNav = [
  { label: "Trang chủ", path: "/", icon: BookOpen },
  { label: "Khám phá", path: "/browse", icon: Compass },
  { label: "Tìm kiếm", path: "/search", icon: Search },
  { label: "Đăng nhập", path: "/login", icon: User },
];

const userMobileNav = [
  { label: "Trang chủ", path: "/", icon: BookOpen },
  { label: "Khám phá", path: "/browse", icon: Compass },
  { label: "Tìm kiếm", path: "/search", icon: Search },
  { label: "Thư viện", path: "/library", icon: Library },
  { label: "Hồ sơ", path: "/me", icon: User },
];

export const Header = () => {
  const location = useLocation();
  const { role, isAtLeast, user, token, logout } = useRole();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isGuest = role === "guest";
  const navItems = role === "admin" ? adminNav : role === "creator" ? creatorNav : isAtLeast("user") ? userNav : guestNav;
  const mobileNav = isGuest ? guestMobileNav : userMobileNav;

  const handleLogout = async () => {
    try {
      if (user && token) {
        await api.logout(token);
      }
    } catch {
      // Local logout should still proceed if the API call fails.
    }

    logout();
    toast.success("Đã đăng xuất.");
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 glass-nav">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-5">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg accent-gradient">
                <BookOpen className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold font-display tracking-tight hidden sm:block">MangaVault</span>
            </Link>

            <nav className="hidden items-center gap-0.5 lg:flex">
              {navItems.map((item) => {
                const active = location.pathname === item.path || (item.path !== "/" && location.pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                      active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-secondary/80 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline text-xs">Tìm kiếm...</span>
              <kbd className="hidden md:inline-flex h-5 items-center rounded bg-background/80 px-1.5 text-[10px] font-medium text-muted-foreground">⌘K</kbd>
            </button>

            {isAtLeast("user") && (
              <button className="relative hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                <Bell className="h-4 w-4" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary" />
              </button>
            )}

            {isGuest ? (
              <div className="hidden lg:flex items-center gap-2">
                <Link to="/login" className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                  Đăng nhập
                </Link>
                <Link to="/register" className="rounded-lg accent-gradient px-3 py-1.5 text-sm font-semibold text-primary-foreground">
                  Đăng ký
                </Link>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="hidden lg:flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-accent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:[&_svg:last-child]:rotate-180"
                  >
                    <div className="h-7 w-7 rounded-full accent-gradient flex items-center justify-center text-xs font-bold text-primary-foreground">
                      {role[0].toUpperCase()}
                    </div>
                    <ChevronDown className="h-3 w-3 text-muted-foreground transition-transform" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-56 rounded-xl border border-border bg-background p-0 shadow-2xl z-[200]"
                >
                  <DropdownMenuLabel className="px-3 py-2.5 font-normal border-b border-border">
                    <p className="text-xs font-medium">{user?.name || "MangaReader"}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{user?.email || ""}</p>
                    <p className="text-[10px] text-muted-foreground capitalize">{role}</p>
                  </DropdownMenuLabel>
                  <div className="py-1">
                    <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                      <Link to="/me" className="flex w-full items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" /> Hồ sơ
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                      <Link to="/library" className="flex w-full items-center gap-2">
                        <Library className="h-4 w-4 text-muted-foreground" /> Thư viện
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                      <Link to="/me/history" className="flex w-full items-center gap-2">
                        <History className="h-4 w-4 text-muted-foreground" /> Lịch sử
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                      <Link to="/me/bookmarks" className="flex w-full items-center gap-2">
                        <Star className="h-4 w-4 text-muted-foreground" /> Bookmarks
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                      <Link to="/me/settings" className="flex w-full items-center gap-2">
                        <Settings className="h-4 w-4 text-muted-foreground" /> Cài đặt
                      </Link>
                    </DropdownMenuItem>
                  </div>
                  {role === "creator" && (
                    <>
                      <DropdownMenuSeparator className="my-0" />
                      <div className="py-1">
                        <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                          <Link to="/studio" className="flex w-full items-center gap-2">
                            <Palette className="h-4 w-4 text-muted-foreground" /> Studio
                          </Link>
                        </DropdownMenuItem>
                      </div>
                    </>
                  )}
                  {role === "admin" && (
                    <>
                      <DropdownMenuSeparator className="my-0" />
                      <div className="py-1">
                        <DropdownMenuItem asChild className="cursor-pointer rounded-none px-3 py-2">
                          <Link to="/admin" className="flex w-full items-center gap-2">
                            <Shield className="h-4 w-4 text-muted-foreground" /> Admin Panel
                          </Link>
                        </DropdownMenuItem>
                      </div>
                    </>
                  )}
                  <DropdownMenuSeparator className="my-0" />
                  <div className="py-1">
                    <DropdownMenuItem
                      className="cursor-pointer rounded-none px-3 py-2 text-muted-foreground focus:text-foreground flex items-center gap-2"
                      onClick={() => void handleLogout()}
                    >
                      <LogOut className="h-4 w-4" /> Đăng xuất
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="border-t border-border bg-card/95 backdrop-blur-xl p-2 lg:hidden animate-fade-in">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                    active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            {isGuest && (
              <>
                <div className="border-t border-border my-2" />
                <Link to="/login" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground">
                  <User className="h-4 w-4" /> Đăng nhập
                </Link>
              </>
            )}
          </nav>
        )}
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-border bg-background/95 backdrop-blur-xl md:hidden">
        {mobileNav.map((item) => {
          const active = location.pathname === item.path || (item.path !== "/" && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className="h-4.5 w-4.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
};
