import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

// Module 1 — Public Website
import { LandingPage } from '@/pages/LandingPage';
import { AboutPage, HowItWorksPage, HelpCentrePage } from '@/pages/InfoPages';
import { PricingPage } from '@/pages/PricingPage';
import {
  TermsPage,
  PrivacyPage,
  CancellationPolicyPage,
  ContactPage,
} from '@/pages/LegalPages';

// Module 2 — Auth & Onboarding
import { LoginPage, RegisterPage } from '@/pages/AuthPages';
import { OnboardingPage } from '@/pages/OnboardingPage';

// Existing Live Feature Modules
import { TalentPage } from '@/modules/recruitment/TalentPage';
import { CandidateProfilePage } from '@/modules/recruitment/CandidateProfilePage';
import { WorkspacesPage } from '@/modules/deskshare/WorkspacesPage';
import { WorkspaceDetailPage } from '@/modules/deskshare/WorkspaceDetailPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EcosystemPage } from '@/pages/EcosystemPage';
import { AdminPage } from '@/pages/AdminPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { ModuleScreenView } from '@/pages/ModuleScreenView';

export function AppRoutes() {
  return (
    <Routes>
      {/* ====================================================
          SURFACE A — PUBLIC WEBSITE (MODULE 1: SCREENS 01–04)
          + OPEN MARKETPLACE DISCOVERY
         ==================================================== */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/pricing" element={<PricingPage />} />

        {/* Legal & Support */}
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/cancellation-policy" element={<CancellationPolicyPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/help" element={<HelpCentrePage />} />

        {/* Public DeskShare Discovery (Module 5: 28–31) */}
        <Route path="/workspaces" element={<WorkspacesPage />} />
        <Route path="/workspaces/:id" element={<WorkspaceDetailPage />} />
        <Route path="/deskshare" element={<WorkspacesPage />} />
        <Route path="/deskshare/search" element={<WorkspacesPage />} />
        <Route path="/deskshare/workspaces/:id" element={<WorkspaceDetailPage />} />
        <Route path="/deskshare/map" element={<WorkspacesPage />} />

        {/* Open Recruitment Discovery & Ecosystem */}
        <Route path="/talent" element={<TalentPage />} />
        <Route path="/talent/:id" element={<CandidateProfilePage />} />
        <Route path="/ecosystem" element={<EcosystemPage />} />
        <Route path="/events" element={<EcosystemPage />} />
      </Route>

      {/* ====================================================
          MODULE 2 — AUTH SHELL (SCREENS 05–07)
         ==================================================== */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/verify"
          element={
            <ModuleScreenView
              screenNumber="07"
              moduleName="Module 2 — Auth"
              title="Account Verification"
              purpose="Dual-channel Email & Mobile (+91) 6-digit OTP verification before unlocking full platform capabilities."
              status="PLANNED_BACKEND"
              capabilities={[
                'SHA-256 hashed 6-digit OTP challenges with 5–10 min expiry',
                'Single-use validation with max 3 attempts & 60s resend cooldown',
                'Provider adapter pattern for SMTP / SMS OTP delivery',
              ]}
              note="Real SMS/email OTP delivery requires external provider credentials (e.g. Twilio / Resend)."
              primaryAction={{ label: 'Continue to Onboarding', to: '/onboarding' }}
              secondaryAction={{ label: 'Back to Login', to: '/login' }}
            />
          }
        />
      </Route>

      {/* ====================================================
          SURFACE B & C — PROTECTED WORKSPACE SHELL
         ==================================================== */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Legacy Shared Hub */}
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Module 2 (08–10) */}
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route
            path="/switch-context"
            element={
              <ModuleScreenView
                screenNumber="09"
                moduleName="Module 2 — Auth & Identity"
                title="Active Workspace Context Switcher"
                purpose="Instant server-verified switching between personal Candidate/DeskShare contexts and authorized Company/Provider memberships."
                status="CONNECTED_VIA_HUB"
                capabilities={[
                  'Single primary account across Reverse Recruitment & DeskShare',
                  'Use the top-bar Context Switcher dropdown anytime',
                  'Backend RBAC enforcement on every protected endpoint',
                ]}
                primaryAction={{ label: 'Open Unified Dashboard', to: '/dashboard' }}
              />
            }
          />
          <Route path="/onboarding/security" element={<SettingsPage />} />
          <Route path="/settings/security" element={<SettingsPage />} />

          {/* Module 3 — Candidate Experience (11–17) */}
          <Route path="/candidate/dashboard" element={<DashboardPage />} />
          <Route path="/candidate/profile" element={<DashboardPage />} />
          <Route path="/candidate/preferences" element={<DashboardPage />} />
          <Route
            path="/candidate/documents"
            element={
              <ModuleScreenView
                screenNumber="14"
                moduleName="Module 3 — Candidate"
                title="Resume & Portfolio Vault"
                purpose="Versioned PDF resume storage with private S3 signed URLs and structured portfolio links."
                status="PLANNED_BACKEND"
                capabilities={[
                  'Portfolio, GitHub & LinkedIn links live inside Candidate Profile',
                  'Private S3-compatible PDF vault with 15-min signed URLs planned',
                  'Recruiter resume access audit trail',
                ]}
                primaryAction={{ label: 'Edit Profile & Links', to: '/dashboard' }}
              />
            }
          />
          <Route path="/candidate/invitations" element={<DashboardPage />} />
          <Route path="/candidate/activity" element={<DashboardPage />} />
          <Route path="/candidate/messages" element={<DashboardPage />} />

          {/* Module 4 — Recruiter Experience (18–27) */}
          <Route path="/recruiter/dashboard" element={<DashboardPage />} />
          <Route path="/recruiter/discover" element={<TalentPage />} />
          <Route path="/recruiter/candidates/:id" element={<CandidateProfilePage />} />
          <Route path="/recruiter/shortlists" element={<DashboardPage />} />
          <Route path="/recruiter/invitations/new" element={<TalentPage />} />
          <Route path="/recruiter/interviews" element={<DashboardPage />} />
          <Route path="/recruiter/pipeline" element={<DashboardPage />} />
          <Route
            path="/recruiter/analytics"
            element={
              <ModuleScreenView
                screenNumber="25"
                moduleName="Module 4 — Recruiter"
                title="Recruitment Funnel Analytics"
                purpose="Conversion tracking across Discovered → Shortlisted → Invited → Accepted → Selected stages."
                status="CONNECTED_VIA_HUB"
                capabilities={[
                  'Live role & invitation counts via Dashboard Stats API',
                  '8-stage Kanban pipeline active inside Company Dashboard',
                  'CSV export & Recharts funnel visualizations planned',
                ]}
                primaryAction={{ label: 'Open Company Dashboard', to: '/dashboard' }}
              />
            }
          />
          <Route path="/recruiter/messages" element={<DashboardPage />} />
          <Route path="/recruiter/settings" element={<DashboardPage />} />

          {/* Module 5 — Authenticated DeskShare Booking Flows (32–35) */}
          <Route path="/deskshare/book/:id" element={<WorkspaceDetailPage />} />
          <Route path="/deskshare/bookings/:id/confirmation" element={<DashboardPage />} />
          <Route path="/deskshare/my-bookings" element={<DashboardPage />} />
          <Route path="/deskshare/bookings/:id/review" element={<WorkspacesPage />} />

          {/* Module 6 — Workspace Provider Portal (36–43) */}
          <Route path="/provider/dashboard" element={<DashboardPage />} />
          <Route path="/provider/listings" element={<DashboardPage />} />
          <Route path="/provider/listings/new" element={<DashboardPage />} />
          <Route path="/provider/listings/:id/edit" element={<DashboardPage />} />
          <Route path="/provider/inventory" element={<DashboardPage />} />
          <Route path="/provider/pricing-availability" element={<DashboardPage />} />
          <Route path="/provider/bookings" element={<DashboardPage />} />
          <Route path="/provider/check-in" element={<DashboardPage />} />
          <Route
            path="/provider/analytics"
            element={
              <ModuleScreenView
                screenNumber="43"
                moduleName="Module 6 — Provider"
                title="Provider Analytics & Reviews"
                purpose="Occupancy tracking, late-exit fee audits, gross-vs-net INR summaries, and verified guest review responses."
                status="CONNECTED_VIA_HUB"
                capabilities={[
                  'Live overdue checked-in tracking via /api/ops/overdue',
                  'Late-exit grace period & overtime fee breakdown on check-out',
                  'Provider-level customer blocklist active via /api/ops/blocks',
                ]}
                primaryAction={{ label: 'Open Provider Dashboard', to: '/dashboard' }}
              />
            }
          />

          {/* Module 7 — Company Portal (44–48) */}
          <Route path="/company/dashboard" element={<DashboardPage />} />
          <Route path="/company/profile" element={<DashboardPage />} />
          <Route path="/company/team" element={<DashboardPage />} />
          <Route path="/company/spaces" element={<DashboardPage />} />
          <Route
            path="/company/analytics"
            element={
              <ModuleScreenView
                screenNumber="48"
                moduleName="Module 7 — Company"
                title="Company Business Analytics"
                purpose="Dual-axis hiring velocity and unused office real-estate cost recovery dashboard."
                status="CONNECTED_VIA_HUB"
                capabilities={[
                  'Unified company stats & corporate workspace credits live',
                  'Separate HR & Facility revenue views via Dashboard',
                  'Scheduled CSV reports & payout reconciliation planned',
                ]}
                primaryAction={{ label: 'Open Company Portal', to: '/dashboard' }}
              />
            }
          />

          {/* Module 8 — Integrated Ecosystem (49–52) */}
          <Route path="/ecosystem/interview-spaces" element={<EcosystemPage />} />
          <Route
            path="/network"
            element={
              <ModuleScreenView
                screenNumber="50"
                moduleName="Module 8 — Ecosystem"
                title="Professional Networking"
                purpose="Verified professional graph built on real WORKVERSE identities without exposing private job-search flags."
                status="PLANNED_BACKEND"
                capabilities={[
                  'Strict isolation from candidate salary, notice period & resume',
                  'Mutual connection request workflow planned',
                  'Mumbai, Navi Mumbai & Pune community events live today',
                ]}
                primaryAction={{ label: 'Explore Events', to: '/events' }}
              />
            }
          />
          <Route
            path="/benefits/workspaces"
            element={
              <ModuleScreenView
                screenNumber="52"
                moduleName="Module 8 — Ecosystem"
                title="Corporate Workspace Benefits"
                purpose="Company-funded DeskShare credit wallets for distributed employees."
                status="CONNECTED_VIA_HUB"
                capabilities={[
                  'Corporate workspace credits displayed in Company Dashboard',
                  'Atomic credit reservation & booking deduction wired in backend',
                  'Individual booking locations stay private from recruiters',
                ]}
                primaryAction={{ label: 'Browse Eligible Workspaces', to: '/deskshare' }}
              />
            }
          />

          {/* Module 9 — Admin Panel (53–58, ADMIN only) */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/dashboard" element={<AdminPage />} />
            <Route path="/admin/users" element={<AdminPage />} />
            <Route path="/admin/organizations" element={<AdminPage />} />
            <Route path="/admin/moderation" element={<AdminPage />} />
            <Route path="/admin/finance" element={<AdminPage />} />
            <Route path="/admin/audit-logs" element={<AdminPage />} />
          </Route>

          {/* Module 10 — Settings & Support (59–62) */}
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/account" element={<SettingsPage />} />
          <Route path="/settings/privacy-security" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/support" element={<HelpCentrePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
