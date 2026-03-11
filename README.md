# ClassEdu - Enterprise E-Learning Platform

This is a professional, production-ready e-learning platform with a modular architecture and domain-driven design.

## 🏗 Project Structure

- `components/admin/`: Central management tools, system configurations, and staff controls.
- `components/auth/`: Secure onboarding and authentication flows.
- `components/course/`: Media players, assessments, and curriculum viewers.
- `components/shared/`: Cross-domain utilities (Chat, AI, UI Primitives).
- `components/student/`: Contextual dashboards for Primary, Secondary, and University levels.
- `components/teacher/`: Pedagogical management and analytics.
- `hooks/`: Reusable logic for permissions and media sync.
- `services/`: Core business services (LogService, MediaBridge).

## 🛡 Security Architecture

- **Domain-Based Permissions**: Role-based access control (RBAC) managed via `usePermissions`.
- **Media Deobfuscation**: Direct Telegram links are masked via a platform proxy for privacy.
- **Audit Logs**: Every administrative action is logged in `system/admin_logs`.

## 🚀 Performance

- **Lazy Loading**: 100% of routes are lazy-loaded via `React.lazy`.
- **Skeleton States**: Integrated loaders for seamless user transitions.
- **Optimized Imports**: Minimal bundle size by tree-shaking `lucide-react`.

## 🛠 Tech Stack

- **Frontend**: React 19 (TypeScript)
- **Styling**: Tailwind CSS
- **Database**: Firebase Realtime Database
- **Media**: Telegram Bot API Cloud Storage (Bridge)

---
© 2026 ClassEdu Engineering Team.
