import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { Layout, RequireAuth } from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import { GreekKeyboardProvider } from "./context/GreekKeyboard";
import { ProgressProvider } from "./context/ProgressContext";
import { LanguageProvider } from "./i18n";
import { About } from "./pages/About";
import { ForgotPassword, ResetPassword, VerifyEmail } from "./pages/AccountPages";
import { AuthPage } from "./pages/AuthPage";
import { Dictionary } from "./pages/Dictionary";
import { Forum } from "./pages/Forum";
import { ForumNew } from "./pages/ForumNew";
import { ForumThread } from "./pages/ForumThread";
import { Home } from "./pages/Home";
import { LessonPage } from "./pages/LessonPage";
import { ModulePage } from "./pages/ModulePage";
import { NotFound } from "./pages/NotFound";
import { Privacy } from "./pages/Privacy";
import { StoryPage } from "./pages/StoryPage";
import { Support, SupportThanks } from "./pages/Support";
import { TestPage } from "./pages/TestPage";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
      <AuthProvider>
        <ProgressProvider>
          <GreekKeyboardProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="forum" element={<Forum />} />
                <Route path="forum/:id" element={<ForumThread />} />
                <Route path="dictionary" element={<Dictionary />} />
                <Route path="about" element={<About />} />
                <Route path="support" element={<Support />} />
                <Route path="support/thanks" element={<SupportThanks />} />
                <Route path="privacy" element={<Privacy />} />
                <Route path="login" element={<AuthPage mode="login" />} />
                <Route path="signup" element={<AuthPage mode="signup" />} />
                <Route path="verify-email" element={<VerifyEmail />} />
                <Route path="forgot-password" element={<ForgotPassword />} />
                <Route path="reset-password" element={<ResetPassword />} />
                <Route element={<RequireAuth />}>
                  <Route path="forum/new" element={<ForumNew />} />
                  <Route path="module-1" element={<ModulePage />} />
                  <Route path="module-1/story" element={<StoryPage />} />
                  <Route path="module-1/test" element={<TestPage />} />
                  {/* /module-1/lesson-3 */}
                  <Route path="module-1/:lessonSlug" element={<LessonPage />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </GreekKeyboardProvider>
        </ProgressProvider>
      </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>
);
