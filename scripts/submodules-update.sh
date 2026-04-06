#!/usr/bin/env bash
# Chỉ dùng khi repo gốc (manga/) là meta-repo với git submodule.
# Monorepo thường: không cần script này — chỉ `git pull` ở thư mục gốc.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

git pull --ff-only

git submodule sync --recursive
git submodule update --init --recursive

# Cập nhật submodule lên commit mới nhất của nhánh đã khai báo trong .gitmodules (field branch).
# Nếu chưa set branch, chỉnh .gitmodules hoặc vào từng thư mục con và git pull tay.
git submodule update --remote --merge
