export function formatViews(views: number) {
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
  return String(views);
}

export const genreColors: Record<string, string> = {
  Action: "0 84% 60%",
  Adventure: "32 95% 55%",
  Comedy: "48 96% 53%",
  Drama: "262 83% 58%",
  Fantasy: "217 91% 60%",
  Horror: "346 77% 49%",
  Romance: "330 81% 60%",
  SciFi: "189 94% 43%",
  "Sci-Fi": "189 94% 43%",
  Thriller: "24 9% 10%",
  Mystery: "271 81% 56%",
}

export const genreDescriptions: Record<string, string> = {
  Action: "Nhung tran chien day toc do va kich tinh.",
  Adventure: "Hanh trinh kham pha nhung the gioi moi.",
  Comedy: "Nhe nhang, hai huoc va giai tri.",
  Drama: "Cam xuc, xung dot va chieu sau nhan vat.",
  Fantasy: "Phep thuat, quai vat va the gioi tuong tuong.",
  Horror: "Bi an, kinh di va gay can.",
  Romance: "Tinh cam va nhung moi quan he dang nho.",
  SciFi: "Cong nghe, tuong lai va kham pha.",
  "Sci-Fi": "Cong nghe, tuong lai va kham pha.",
  Thriller: "Hoi hop, cang thang va kho doan.",
  Mystery: "Bi an va nhung cau hoi can loi giai.",
}

export const trendingSearches = [
  "Action",
  "Fantasy",
  "Romance",
  "Manhwa",
  "Ongoing",
  "Adventure",
];
