import { Header } from "@/components/Header";
import { Settings as SettingsIcon, User, Bell, Shield, Palette } from "lucide-react";

const Settings = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 pt-20 pb-24 md:pb-16 max-w-2xl">
        <div className="mb-6 flex items-center gap-2.5">
          <SettingsIcon className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold font-display tracking-tight">Cài đặt</h1>
        </div>

        <div className="space-y-3">
          <SettingsSection icon={User} title="Hồ sơ" desc="Cập nhật thông tin cá nhân">
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Tên hiển thị</label>
                <input className="w-full rounded-lg bg-card border border-border px-3 py-2 text-sm outline-none focus:border-primary" defaultValue="MangaReader" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Bio</label>
                <textarea className="w-full rounded-lg bg-card border border-border px-3 py-2 text-sm outline-none focus:border-primary resize-none h-20" defaultValue="Yêu thích manga và manhwa." />
              </div>
            </div>
          </SettingsSection>

          <SettingsSection icon={Bell} title="Thông báo" desc="Quản lý thông báo">
            <div className="space-y-2">
              <ToggleSetting label="Chương mới" desc="Thông báo khi manga bạn theo dõi có chương mới" />
              <ToggleSetting label="Bình luận" desc="Thông báo khi có người trả lời bình luận" />
            </div>
          </SettingsSection>

          <SettingsSection icon={Palette} title="Giao diện" desc="Tùy chỉnh trải nghiệm đọc">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Chế độ đọc mặc định</p>
                  <p className="text-[10px] text-muted-foreground">Chọn chế độ đọc mặc định</p>
                </div>
                <select className="bg-card border border-border rounded-lg px-2 py-1 text-xs outline-none">
                  <option>Cuộn dọc</option>
                  <option>Từng trang</option>
                  <option>Webtoon</option>
                </select>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection icon={Shield} title="Bảo mật" desc="Bảo mật tài khoản">
            <button className="rounded-lg bg-secondary px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
              Đổi mật khẩu
            </button>
          </SettingsSection>
        </div>
      </main>
    </div>
  );
};

const SettingsSection = ({ icon: Icon, title, desc, children }: { icon: React.ElementType; title: string; desc: string; children: React.ReactNode }) => (
  <div className="rounded-xl bg-card border border-border p-4">
    <div className="flex items-center gap-2.5 mb-4">
      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-[10px] text-muted-foreground">{desc}</p>
      </div>
    </div>
    {children}
  </div>
);

const ToggleSetting = ({ label, desc }: { label: string; desc: string }) => (
  <div className="flex items-center justify-between">
    <div>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-[10px] text-muted-foreground">{desc}</p>
    </div>
    <button className="h-5 w-9 rounded-full bg-primary/30 relative transition-colors">
      <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-primary transition-transform" />
    </button>
  </div>
);

export default Settings;
