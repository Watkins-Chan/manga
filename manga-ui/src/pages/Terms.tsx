import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { BookOpen, ArrowLeft } from "lucide-react";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto max-w-2xl px-4 pt-20 pb-24 md:pb-12">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" /> Về trang chủ
        </Link>

        <div className="flex items-center gap-2 mb-6">
          <div className="h-10 w-10 rounded-xl accent-gradient flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold font-display">Điều khoản sử dụng</h1>
        </div>

        <div className="prose prose-invert prose-sm max-w-none text-muted-foreground space-y-4">
          <p className="text-foreground font-medium">
            Cập nhật lần cuối: bạn có trách nhiệm đọc và tuân thủ các điều khoản dưới đây khi sử dụng MangaVault.
          </p>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">1. Nội dung & bản quyền</h2>
            <p>
              Nội dung trên nền tảng có thể thuộc bên thứ ba. Bạn chỉ được sử dụng cho mục đích cá nhân, không
              sao chép, phân phối lại hàng loạt hoặc thương mại hóa nếu vi phạm quyền của chủ sở hữu.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">2. Hành vi bị cấm</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Thu thập dữ liệu, crawl hoặc reverse-engineer API vượt quá sử dụng bình thường.</li>
              <li>Tấn công, quá tải hệ thống, hoặc vượt qua các biện pháp bảo vệ kỹ thuật.</li>
              <li>Chia sẻ tài khoản hoặc token truy cập cho bên thứ ba.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">3. Chặn truy cập</h2>
            <p>
              Chúng tôi có quyền tạm ngừng hoặc chặn IP / tài khoản vi phạm ToS hoặc lạm dụng dịch vụ mà không cần
              báo trước.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">4. Liên hệ</h2>
            <p>
              Thắc mắc về điều khoản, vui lòng liên hệ quản trị qua kênh hỗ trợ của trang. Xem thêm{" "}
              <Link to="/privacy" className="text-primary hover:underline">
                Chính sách bảo mật
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Terms;
