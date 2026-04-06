import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Mail, Lock, ArrowRight } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { useRole } from "@/contexts/RoleContext";
import { toast } from "@/components/ui/sonner";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useRole();

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const auth = await api.login(email, password);
      login(auth);
      toast.success("Đăng nhập thành công.");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Đăng nhập thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="h-10 w-10 rounded-xl accent-gradient flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold font-display">MangaVault</span>
          </Link>
          <h1 className="text-2xl font-bold font-display">Đăng nhập</h1>
          <p className="text-sm text-muted-foreground mt-1">Chào mừng bạn quay trở lại</p>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mật khẩu"
              className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-1.5 text-muted-foreground">
              <input type="checkbox" className="rounded" /> Ghi nhớ
            </label>
            <Link to="/forgot-password" className="text-primary hover:underline">Quên mật khẩu?</Link>
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full rounded-xl accent-gradient py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Đang đăng nhập..." : <>Đăng nhập <ArrowRight className="h-4 w-4" /></>}
          </button>

          <div className="relative py-3">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
            <div className="relative flex justify-center"><span className="bg-background px-3 text-[10px] text-muted-foreground">hoặc</span></div>
          </div>

          <button className="w-full rounded-xl bg-card border border-border py-2.5 text-sm font-medium hover:bg-card-hover transition-colors">
            Tiếp tục với Google
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Chưa có tài khoản? <Link to="/register" className="text-primary hover:underline">Đăng ký</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
