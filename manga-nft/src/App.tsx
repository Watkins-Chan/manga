import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RoleProvider } from "@/contexts/RoleContext";
import { RoleGuard } from "@/components/RoleGuard";
import { UserPresenceReporter } from "@/components/UserPresenceReporter";
import { Skeleton } from "@/components/ui/skeleton";

const Index = lazy(() => import("./pages/Index"));
const Explore = lazy(() => import("./pages/Explore"));
const Latest = lazy(() => import("./pages/Latest"));
const Popular = lazy(() => import("./pages/Popular"));
const Genres = lazy(() => import("./pages/Genres"));
const Rankings = lazy(() => import("./pages/Rankings"));
const Community = lazy(() => import("./pages/Community"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const MangaDetail = lazy(() => import("./pages/MangaDetail"));
const Reader = lazy(() => import("./pages/Reader"));
const Bookshelf = lazy(() => import("./pages/Bookshelf"));
const Profile = lazy(() => import("./pages/Profile"));
const History = lazy(() => import("./pages/History"));
const Bookmarks = lazy(() => import("./pages/Bookmarks"));
const Settings = lazy(() => import("./pages/Settings"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const NotFound = lazy(() => import("./pages/NotFound"));
const StudioDashboard = lazy(() => import("./pages/studio/StudioDashboard"));
const StudioMangaList = lazy(() => import("./pages/studio/StudioMangaList"));
const StudioMangaEdit = lazy(() => import("./pages/studio/StudioMangaEdit"));
const StudioChapters = lazy(() => import("./pages/studio/StudioChapters"));
const StudioChapterEdit = lazy(() => import("./pages/studio/StudioChapterEdit"));
const StudioAnalytics = lazy(() => import("./pages/studio/StudioAnalytics"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminManga = lazy(() => import("./pages/admin/AdminManga"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminActivity = lazy(() => import("./pages/admin/AdminActivity"));
const AdminGenericList = lazy(() => import("./pages/admin/AdminGenericList"));
const AdminChapters = lazy(() => import("./pages/admin/AdminChapters"));
const AdminTaxonomy = lazy(() => import("./pages/admin/AdminTaxonomy"));

const RouteFallback = () => (
  <div className="min-h-screen bg-background">
    <div className="container mx-auto px-4 pt-20 pb-24 space-y-4">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  </div>
);

const App = () => (
  <RoleProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <UserPresenceReporter />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Index />} />
            <Route path="/home" element={<Index />} />
            <Route path="/browse" element={<Explore />} />
            <Route path="/latest" element={<Latest />} />
            <Route path="/latest-updates" element={<Latest />} />
            <Route path="/popular" element={<Popular />} />
            <Route path="/genres" element={<Genres />} />
            <Route path="/genres/:slug" element={<Genres />} />
            <Route path="/rankings" element={<Rankings />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/manga/:id" element={<MangaDetail />} />
            <Route path="/manga/:id/chapters" element={<MangaDetail />} />
            <Route path="/manga/:id/reviews" element={<MangaDetail />} />
            <Route path="/manga/:id/read/:chapter" element={<Reader />} />
            <Route path="/reader/:id/:chapter" element={<Reader />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />

            {/* User (requires at least user role) */}
            <Route path="/community" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Community /></RoleGuard>} />
            <Route path="/community/discussions" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Community /></RoleGuard>} />
            <Route path="/community/reviews" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Community /></RoleGuard>} />
            <Route path="/library" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Bookshelf /></RoleGuard>} />
            <Route path="/me" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Profile /></RoleGuard>} />
            <Route path="/me/library" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Bookshelf /></RoleGuard>} />
            <Route path="/me/history" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><History /></RoleGuard>} />
            <Route path="/me/bookmarks" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Bookmarks /></RoleGuard>} />
            <Route path="/me/settings" element={<RoleGuard allowedRoles={["user", "creator", "moderator", "admin"]}><Settings /></RoleGuard>} />
            <Route path="/profile/:username" element={<Profile />} />

            {/* Creator (Studio) */}
            <Route path="/studio" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioDashboard /></RoleGuard>} />
            <Route path="/studio/dashboard" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioDashboard /></RoleGuard>} />
            <Route path="/studio/manga" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioMangaList /></RoleGuard>} />
            <Route path="/studio/manga/create" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioMangaEdit /></RoleGuard>} />
            <Route path="/studio/manga/:id/edit" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioMangaEdit /></RoleGuard>} />
            <Route path="/studio/manga/:id/chapters" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioChapters /></RoleGuard>} />
            <Route path="/studio/manga/:id/chapters/create" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioChapterEdit /></RoleGuard>} />
            <Route path="/studio/manga/:id/chapters/:chapterId/edit" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioChapterEdit /></RoleGuard>} />
            <Route path="/studio/analytics" element={<RoleGuard allowedRoles={["creator", "admin"]}><StudioAnalytics /></RoleGuard>} />

            {/* Admin */}
            <Route path="/admin" element={<RoleGuard allowedRoles={["admin"]}><AdminDashboard /></RoleGuard>} />
            <Route path="/admin/dashboard" element={<RoleGuard allowedRoles={["admin"]}><AdminDashboard /></RoleGuard>} />
            <Route path="/admin/manga" element={<RoleGuard allowedRoles={["admin"]}><AdminManga /></RoleGuard>} />
            <Route path="/admin/manga/create" element={<RoleGuard allowedRoles={["admin"]}><StudioMangaEdit /></RoleGuard>} />
            <Route path="/admin/manga/:id/edit" element={<RoleGuard allowedRoles={["admin"]}><StudioMangaEdit /></RoleGuard>} />
            <Route path="/admin/users" element={<RoleGuard allowedRoles={["admin"]}><AdminUsers /></RoleGuard>} />
            <Route path="/admin/activity" element={<RoleGuard allowedRoles={["admin"]}><AdminActivity /></RoleGuard>} />
            <Route path="/admin/chapters" element={<RoleGuard allowedRoles={["admin"]}><AdminChapters /></RoleGuard>} />
            <Route path="/admin/comments" element={<RoleGuard allowedRoles={["admin"]}><AdminGenericList /></RoleGuard>} />
            <Route path="/admin/reviews" element={<RoleGuard allowedRoles={["admin"]}><AdminGenericList /></RoleGuard>} />
            <Route path="/admin/reports" element={<RoleGuard allowedRoles={["admin"]}><AdminGenericList /></RoleGuard>} />
            <Route path="/admin/genres" element={<RoleGuard allowedRoles={["admin"]}><AdminTaxonomy /></RoleGuard>} />
            <Route path="/admin/tags" element={<RoleGuard allowedRoles={["admin"]}><AdminTaxonomy /></RoleGuard>} />
            <Route path="/admin/authors" element={<RoleGuard allowedRoles={["admin"]}><AdminTaxonomy /></RoleGuard>} />
            <Route path="/admin/artists" element={<RoleGuard allowedRoles={["admin"]}><AdminTaxonomy /></RoleGuard>} />
            <Route path="/admin/publishers" element={<RoleGuard allowedRoles={["admin"]}><AdminTaxonomy /></RoleGuard>} />
            <Route path="/admin/banners" element={<RoleGuard allowedRoles={["admin"]}><AdminGenericList /></RoleGuard>} />
            <Route path="/admin/analytics" element={<RoleGuard allowedRoles={["admin"]}><AdminGenericList /></RoleGuard>} />
            <Route path="/admin/settings" element={<RoleGuard allowedRoles={["admin"]}><AdminGenericList /></RoleGuard>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </RoleProvider>
);

export default App;
