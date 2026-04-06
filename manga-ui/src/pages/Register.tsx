import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Mail, Lock, User, ArrowRight } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { useRole } from "@/contexts/RoleContext";
import { toast } from "@/components/ui/sonner";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useRole();

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const auth = await api.register(name, email, password, "user");
      login(auth);
      toast.success("Tạo tài khoản thành công.");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Đăng ký thất bại.");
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
          <h1 className="text-2xl font-bold font-display">Tạo tài khoản</h1>
          <p className="text-sm text-muted-foreground mt-1">Tham gia cộng đồng MangaVault</p>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Tên hiển thị"
              className="w-full rounded-xl bg-card border border-border pl-10 pr-4 py-2.5 text-sm outline-none focus:border-primary transition-colors"
            />
          </div>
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
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Bằng cách đăng ký, bạn đồng ý với{" "}
            <Link to="/terms" className="text-primary hover:underline">
              Điều khoản sử dụng
            </Link>{" "}
            và{" "}
            <Link to="/privacy" className="text-primary hover:underline">
              Chính sách bảo mật
            </Link>
            .
          </p>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full rounded-xl accent-gradient py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? "Đang tạo tài khoản…" : (
              <>
                Tạo tài khoản <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Đã có tài khoản? <Link to="/login" className="text-primary hover:underline">Đăng nhập</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
