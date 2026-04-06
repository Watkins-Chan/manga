import "dotenv/config";
import mongoose from "mongoose";
import { connectMongo, User } from "@manga/db";
import { hashPassword, registerUser } from "../api/services/auth.service.js";

function usage() {
  console.error(`
Tạo tài khoản admin (MongoDB + hash giống API đăng ký).

Cách 1 — biến môi trường:
  ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='mat-khau-manh' ADMIN_NAME='Admin' npm run create-admin

Cách 2 — tham số:
  npm run create-admin -- <email> <password> [tên-hiển-thị]

Nếu email đã tồn tại, thêm --promote để nâng lên admin (và đặt lại mật khẩu nếu có password):
  npm run create-admin -- admin@test.com mypass "Admin" --promote

Cần: MONGO_URI (hoặc mặc định mongodb://127.0.0.1:27017/manga), AUTH_SECRET (giống server).
`);
}

async function main() {
  const raw = process.argv.slice(2);
  const promote = raw.includes("--promote");
  const argv = raw.filter((a) => !a.startsWith("--"));

  const email =
    process.env.ADMIN_EMAIL?.trim() || argv[0]?.trim();
  const password =
    process.env.ADMIN_PASSWORD ?? argv[1];
  const name =
    process.env.ADMIN_NAME?.trim() || argv[2]?.trim() || "Administrator";

  if (!email || password === undefined || password === "") {
    usage();
    process.exit(1);
  }

  await connectMongo();

  try {
    const result = await registerUser({
      name,
      email,
      password,
      role: "admin",
    });
    console.log("Đã tạo admin:", result.user.email, "| role:", result.user.role);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === "Email already in use") {
      if (!promote) {
        console.error("Email đã được dùng. Chạy lại với --promote để nâng user này lên admin.");
        process.exit(1);
      }
      const normalizedEmail = email.trim().toLowerCase();
      const { passwordHash, passwordSalt } = hashPassword(password);
      const updated = await User.findOneAndUpdate(
        { email: normalizedEmail },
        {
          role: "admin",
          passwordHash,
          passwordSalt,
          name: name.trim(),
          isBanned: false,
        },
        { returnDocument: "after" }
      );
      if (!updated) {
        console.error("Không tìm thấy user với email:", normalizedEmail);
        process.exit(1);
      }
      console.log("Đã nâng lên admin và cập nhật mật khẩu:", normalizedEmail);
    } else {
      throw err;
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
