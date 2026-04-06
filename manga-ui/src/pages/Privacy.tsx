import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { BookOpen, ArrowLeft } from "lucide-react";

const Privacy = () => {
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
          <h1 className="text-2xl font-bold font-display">Chính sách bảo mật</h1>
        </div>

        <div className="prose prose-invert prose-sm max-w-none text-muted-foreground space-y-4">
          <p className="text-foreground font-medium">
            MangaVault cam kết tôn trọng quyền riêng tư của bạn. Trang này mô tả cách chúng tôi xử lý thông tin
            liên quan đến tài khoản và việc sử dụng dịch vụ.
          </p>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">1. Dữ liệu chúng tôi thu thập</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Thông tin đăng ký: tên hiển thị, email (khi bạn tạo tài khoản).</li>
              <li>Dữ liệu sử dụng: lịch sử đọc, bookmark hoặc tương tác trên nền tảng (nếu bạn bật tính năng).</li>
              <li>Nhật ký kỹ thuật: địa chỉ IP, loại trình duyệt, thời gian truy cập — phục vụ bảo mật và vận hành.</li>
              <li>
                Ứng dụng có thể gửi định kỳ đường dẫn trang và tiêu đề tab tới máy chủ: với khách, một mã định danh
                ẩn danh được lưu trên trình duyệt (localStorage); khi đăng nhập thì gắn với tài khoản. Mục đích hỗ trợ
                quản trị vận hành; không ghi nội dung bạn gõ trong form.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">2. Mục đích sử dụng</h2>
            <p>
              Cung cấp và cải thiện dịch vụ, xác thực tài khoản, gửi thông báo cần thiết, phòng chống lạm dụng và
              tuân thủ pháp luật khi có yêu cầu hợp pháp.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">3. Cookie & lưu trữ cục bộ</h2>
            <p>
              Ứng dụng có thể lưu token đăng nhập hoặc tùy chọn giao diện trên thiết bị của bạn. Bạn có thể xóa dữ
              liệu trình duyệt bất cứ lúc nào; việc này có thể yêu cầu đăng nhập lại.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">4. Chia sẻ với bên thứ ba</h2>
            <p>
              Chúng tôi không bán dữ liệu cá nhân. Chỉ chia sẻ khi có nghĩa vụ pháp lý hoặc với nhà cung cấp hạ
              tầng (hosting, email) trong phạm vi cần thiết để vận hành dịch vụ.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mt-6 mb-2">5. Liên hệ</h2>
            <p>
              Mọi thắc mắc về bảo mật, vui lòng liên hệ quản trị qua kênh hỗ trợ của trang. Xem thêm{" "}
              <Link to="/terms" className="text-primary hover:underline">
                Điều khoản sử dụng
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Privacy;
