import React, { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom';

import Preloader from './components/Preloader';

import PublicLandingPage from './pages/PublicLandingPage';
import Login from './pages/Login';
import About from './pages/About';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import ResetOtpPassword from './pages/ResetOtpPassword';
import NewPassword from './pages/NewPassword';
import EmailVerification from './pages/EmailVerification';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import Lesson from './pages/Lesson';
import Settings from './pages/Settings';
import AITutor from './pages/AITutor';
import Profile from './pages/Profile';
import Progress from './pages/Progress';
import Quizzes from './pages/Quizzes';
import Certificate from './pages/Certificate';
import NotFound from './pages/NotFound';

import ProtectedRoute from './components/ProtectedRoute';
import StudentLayout from './components/StudentLayout';
import { TifaProvider } from './context/TifaContext.jsx';

import AdminLayout from './components/admin/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import AdminStudents from './pages/admin/AdminStudents';
import AdminStudentDetail from './pages/admin/AdminStudentDetail';
import AdminCourses from './pages/admin/AdminCourses';
import AdminCourseDetail from './pages/admin/AdminCourseDetail';
import AdminLessonEditor from './pages/admin/AdminLessonEditor';
import AdminLessons from './pages/admin/AdminLessons';
import AdminQuizzes from './pages/admin/AdminQuizzes';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminActivity from './pages/admin/AdminActivity';
import AdminAudit from './pages/admin/AdminAudit';
import AdminSettings from './pages/admin/AdminSettings';

// Scroll to top when navigating between pages
function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => {
        const target = document.querySelector(hash);

        if (target) {
          target.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        } else {
          window.scrollTo(0, 0);
        }
      }, 60);

      return () => window.clearTimeout(timer);
    }

    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);

  return null;
}

export default function App() {
  const [introDone, setIntroDone] = useState(false);

  return (
    <Router>
      {!introDone && <Preloader onDone={() => setIntroDone(true)} />}
      <ScrollToTop />
      <TifaProvider>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<PublicLandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/about" element={<About />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/email-verification" element={<EmailVerification />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/request-otp" element={<ResetOtpPassword />} />
        <Route path="/new-password" element={<NewPassword />} />

        {/* Admin Routes - Isolated entirely with AdminLayout */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin={true}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="lessons" element={<AdminLessons />} />
          <Route path="lessons/new" element={<AdminLessonEditor />} />
          <Route path="lessons/:lessonId" element={<AdminLessonEditor />} />
          <Route path="quizzes" element={<AdminQuizzes />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="students/:id" element={<AdminStudentDetail />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="courses/:id" element={<AdminCourseDetail />} />
          <Route path="courses/:id/lessons/new" element={<AdminLessonEditor />} />
          <Route path="courses/:id/lessons/:lessonId" element={<AdminLessonEditor />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="audit" element={<AdminAudit />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Protected Student Routes */}
        <Route
          element={
            <ProtectedRoute>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/lesson" element={<Lesson />} />
          <Route path="/ai-tutor" element={<AITutor />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/quizzes" element={<Quizzes />} />
        </Route>

        <Route
          path="/certificate/:courseId"
          element={
            <ProtectedRoute>
              <Certificate />
            </ProtectedRoute>
          }
        />

        {/* 404 Page */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </TifaProvider>
    </Router>
  );
}