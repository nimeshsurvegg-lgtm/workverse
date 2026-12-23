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
import { VerifyAccountPage } from '@/pages/VerifyAccountPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { SwitchContextPage } from '@/pages/SwitchContextPage';

// Module 3 — Candidate Experience (Screens 11–17)
import { CandidateDashboardPage } from '@/modules/candidate/CandidateDashboardPage';
import { CandidateProfileEditorPage } from '@/modules/candidate/CandidateProfileEditorPage';
import { CandidatePreferencesPage } from '@/modules/candidate/CandidatePreferencesPage';
import { CandidateResumePage } from '@/modules/candidate/CandidateResumePage';
import { CandidateInvitationsPage } from '@/modules/candidate/CandidateInvitationsPage';
import { CandidateActivityPage } from '@/modules/candidate/CandidateActivityPage';
import { CandidateMessagesPage } from '@/modules/candidate/CandidateMessagesPage';

// Module 4 — Recruiter Experience (Screens 18–27)
import { RecruiterDashboardPage } from '@/modules/recruiter/RecruiterDashboardPage';
import { RecruiterTalentPage } from '@/modules/recruiter/RecruiterTalentPage';
import { RecruiterCandidateDetailPage } from '@/modules/recruiter/RecruiterCandidateDetailPage';
import { RecruiterShortlistsPage } from '@/modules/recruiter/RecruiterShortlistsPage';
import { RecruiterInviteNewPage } from '@/modules/recruiter/RecruiterInviteNewPage';
import { RecruiterInterviewsPage } from '@/modules/recruiter/RecruiterInterviewsPage';
import { RecruiterPipelinePage } from '@/modules/recruiter/RecruiterPipelinePage';
import { RecruiterAnalyticsPage } from '@/modules/recruiter/RecruiterAnalyticsPage';
import { RecruiterMessagesPage } from '@/modules/recruiter/RecruiterMessagesPage';
import { RecruiterTeamSettingsPage } from '@/modules/recruiter/RecruiterTeamSettingsPage';

// Module 6 — Provider Portal (Screens 36–43)
import { ProviderDashboardPage } from '@/modules/provider/ProviderDashboardPage';
import { ProviderListingsPage } from '@/modules/provider/ProviderListingsPage';
import { ProviderAddWorkspacePage } from '@/modules/provider/ProviderAddWorkspacePage';
import { ProviderInventoryPage } from '@/modules/provider/ProviderInventoryPage';
import { ProviderAvailabilityPage } from '@/modules/provider/ProviderAvailabilityPage';
import { ProviderBookingsPage } from '@/modules/provider/ProviderBookingsPage';
import { ProviderCheckInPage } from '@/modules/provider/ProviderCheckInPage';
import { ProviderAnalyticsReviewsPage } from '@/modules/provider/ProviderAnalyticsReviewsPage';
import { AdvancedDeskOpsPage } from '@/modules/provider/AdvancedDeskOpsPage';

// Module 7 — Company Portal (Screens 44–48)
import { CompanyDashboardPage } from '@/modules/company/CompanyDashboardPage';
import { CompanyProfilePage } from '@/modules/company/CompanyProfilePage';
import { CompanyTeamPage } from '@/modules/company/CompanyTeamPage';
import { CompanySpacesPage } from '@/modules/company/CompanySpacesPage';
import { CompanyAnalyticsPage } from '@/modules/company/CompanyAnalyticsPage';

// Existing Live Feature Modules
import { TalentPage } from '@/modules/recruitment/TalentPage';
import { CandidateProfilePage } from '@/modules/recruitment/CandidateProfilePage';
import { WorkspacesPage } from '@/modules/deskshare/WorkspacesPage';
import { WorkspaceDetailPage } from '@/modules/deskshare/WorkspaceDetailPage';
import { DeskShareHomePage } from '@/modules/deskshare/DeskShareHomePage';
import { MyBookingsPage } from '@/modules/deskshare/MyBookingsPage';
import { DeskShareReviewsPage } from '@/modules/deskshare/DeskShareReviewsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { EcosystemPage } from '@/pages/EcosystemPage';
import { NetworkPage } from '@/modules/ecosystem/NetworkPage';
import { WorkspaceBenefitsPage } from '@/modules/ecosystem/WorkspaceBenefitsPage';
// Module 9 — Administration Panel (Screens 53–58)
import { AdminOverviewPage } from '@/modules/admin/AdminOverviewPage';
import { AdminUsersPage } from '@/modules/admin/AdminUsersPage';
import { AdminBusinessesPage } from '@/modules/admin/AdminBusinessesPage';
import { AdminModerationPage } from '@/modules/admin/AdminModerationPage';
import { AdminFinancePage } from '@/modules/admin/AdminFinancePage';
import { AdminAuditPage } from '@/modules/admin/AdminAuditPage';
import { AdminAnalyticsPage } from '@/modules/admin/AdminAnalyticsPage';
import { AdminSettingsPage } from '@/modules/admin/AdminSettingsPage';
import { AdminPage } from '@/pages/AdminPage';
import { AccountSettingsPage } from '@/modules/settings/AccountSettingsPage';
import { SupportCentrePage } from '@/modules/settings/SupportCentrePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotificationsPage } from '@/pages/NotificationsPage';
import { ModuleScreenView } from '@/pages/ModuleScreenView';

// Module 11 — Supporting Views (Screens 63–94)
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  MfaVerificationPage,
} from '@/modules/supporting/AuthSupportViews';
import {
  CandidateProfilePreviewPage,
  CandidateResumePreviewPage,
  InterviewDetailPage,
} from '@/modules/supporting/CandidateSupportViews';
import {
  RecruiterSavedSearchesPage,
  RecruiterCandidateComparisonPage,
  RecruiterCampaignDetailPage,
} from '@/modules/supporting/RecruiterSupportViews';
import {
  BookingDetailSupportPage,
  BookingCancellationPage,
  BookingRefundStatusPage,
  QrAccessPassPage,
} from '@/modules/supporting/DeskShareSupportViews';
import {
  ProviderFloorMapEditorPage,
  ProviderInventoryDetailPage,
  ProviderListingPreviewPage,
  ProviderPayoutDetailPage,
  CompanyBranchesPage,
  CompanyInternalInventoryPage,
  CompanyEmployeeBenefitsPage,
} from '@/modules/supporting/ProviderCompanyViews';
import {
  ConnectionRequestsPage,
  NetworkingProfilePage,
  NetworkingConversationPage,
  EventDetailPage,
  EventRegistrationConfirmPage,
  EventAttendancePage,
} from '@/modules/supporting/NetworkingEventsViews';
import {
  AdminVerificationDetailPage,
  AdminDisputeDetailPage,
  AdminModerationCasePage,
  SupportTicketDetailPage,
  SupportCreateTicketPage,
  SupportTicketConversationPage,
} from '@/modules/supporting/AdminSupportTicketViews';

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
        <Route path="/deskshare" element={<DeskShareHomePage />} />
        <Route path="/deskshare/search" element={<WorkspacesPage />} />
        <Route path="/deskshare/workspaces/:id" element={<WorkspaceDetailPage />} />
        <Route path="/deskshare/map" element={<WorkspacesPage />} />

        {/* Open Recruitment Discovery & Ecosystem */}
        <Route path="/talent" element={<TalentPage />} />
        <Route path="/talent/:id" element={<CandidateProfilePage />} />
        <Route path="/ecosystem" element={<EcosystemPage />} />
        <Route path="/events" element={<EcosystemPage />} />
        <Route path="/events/:eventId" element={<EventDetailPage />} />
      </Route>

      {/* ====================================================
          MODULE 2 — AUTH SHELL (SCREENS 05–07 + 63–65)
         ==================================================== */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify" element={<VerifyAccountPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/mfa-verification" element={<MfaVerificationPage />} />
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
          <Route path="/switch-context" element={<SwitchContextPage />} />
          <Route path="/onboarding/security" element={<SettingsPage />} />
          <Route path="/settings/security" element={<SettingsPage />} />

          {/* Module 3 — Candidate Experience (11–17) */}
          <Route path="/candidate/dashboard" element={<CandidateDashboardPage />} />
          <Route path="/candidate/profile" element={<CandidateProfileEditorPage />} />
          <Route path="/candidate/preferences" element={<CandidatePreferencesPage />} />
          <Route path="/candidate/documents" element={<CandidateResumePage />} />
          <Route path="/candidate/resume" element={<CandidateResumePage />} />
          <Route path="/candidate/invitations" element={<CandidateInvitationsPage />} />
          <Route path="/candidate/activity" element={<CandidateActivityPage />} />
          <Route path="/candidate/messages" element={<CandidateMessagesPage />} />

          {/* Module 4 — Recruiter Experience (18–27) */}
          <Route path="/recruiter/dashboard" element={<RecruiterDashboardPage />} />
          <Route path="/recruiter/discover" element={<RecruiterTalentPage />} />
          <Route path="/recruiter/talent" element={<RecruiterTalentPage />} />
          <Route path="/recruiter/candidates/:id" element={<RecruiterCandidateDetailPage />} />
          <Route path="/recruiter/shortlists" element={<RecruiterShortlistsPage />} />
          <Route path="/recruiter/invitations/new" element={<RecruiterInviteNewPage />} />
          <Route path="/recruiter/interviews" element={<RecruiterInterviewsPage />} />
          <Route path="/recruiter/pipeline" element={<RecruiterPipelinePage />} />
          <Route path="/recruiter/analytics" element={<RecruiterAnalyticsPage />} />
          <Route path="/recruiter/messages" element={<RecruiterMessagesPage />} />
          <Route path="/recruiter/settings" element={<RecruiterTeamSettingsPage />} />
          <Route path="/recruiter/team-settings" element={<RecruiterTeamSettingsPage />} />

          {/* Module 5 — Authenticated DeskShare Booking Flows (32–35) */}
          <Route path="/deskshare/book/:id" element={<WorkspaceDetailPage />} />
          <Route path="/deskshare/bookings/:id/confirmation" element={<MyBookingsPage />} />
          <Route path="/deskshare/my-bookings" element={<MyBookingsPage />} />
          <Route path="/deskshare/reviews" element={<DeskShareReviewsPage />} />
          <Route path="/deskshare/bookings/:id/review" element={<DeskShareReviewsPage />} />

          {/* Module 6 — Workspace Provider Portal (36–43) */}
          <Route path="/provider/dashboard" element={<ProviderDashboardPage />} />
          <Route path="/provider/listings" element={<ProviderListingsPage />} />
          <Route path="/provider/listings/new" element={<ProviderAddWorkspacePage />} />
          <Route path="/provider/listings/:id/edit" element={<ProviderAddWorkspacePage />} />
          <Route path="/provider/inventory" element={<ProviderInventoryPage />} />
          <Route path="/provider/pricing-availability" element={<ProviderAvailabilityPage />} />
          <Route path="/provider/bookings" element={<ProviderBookingsPage />} />
          <Route path="/provider/check-in" element={<ProviderCheckInPage />} />
          <Route path="/provider/analytics" element={<ProviderAnalyticsReviewsPage />} />
          <Route path="/provider/operations" element={<AdvancedDeskOpsPage />} />

          {/* Module 7 — Company Portal (44–48) */}
          <Route path="/company/dashboard" element={<CompanyDashboardPage />} />
          <Route path="/company/profile" element={<CompanyProfilePage />} />
          <Route path="/company/team" element={<CompanyTeamPage />} />
          <Route path="/company/spaces" element={<CompanySpacesPage />} />
          <Route path="/company/analytics" element={<CompanyAnalyticsPage />} />

          {/* Module 8 — Integrated Ecosystem (49–52) */}
          <Route path="/ecosystem/interview-spaces" element={<EcosystemPage />} />
          <Route path="/network" element={<NetworkPage />} />
          <Route path="/benefits/workspaces" element={<WorkspaceBenefitsPage />} />

          {/* Module 9 — Admin Panel (53–58, ADMIN only) */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminOverviewPage />} />
            <Route path="/admin/dashboard" element={<AdminOverviewPage />} />
            <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/organizations" element={<AdminBusinessesPage />} />
            <Route path="/admin/moderation" element={<AdminModerationPage />} />
            <Route path="/admin/finance" element={<AdminFinancePage />} />
            <Route path="/admin/audit" element={<AdminAuditPage />} />
            <Route path="/admin/audit-logs" element={<AdminAuditPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
            <Route path="/admin/legacy" element={<AdminPage />} />
          </Route>

          {/* Module 11 — Supporting Views (66–94) */}
          <Route path="/candidate/profile-preview" element={<CandidateProfilePreviewPage />} />
          <Route path="/candidate/resume-preview" element={<CandidateResumePreviewPage />} />
          <Route path="/candidate/interviews/:interviewId" element={<InterviewDetailPage />} />

          <Route path="/recruiter/saved-searches" element={<RecruiterSavedSearchesPage />} />
          <Route path="/recruiter/candidate-comparison" element={<RecruiterCandidateComparisonPage />} />
          <Route path="/recruiter/campaigns/:campaignId" element={<RecruiterCampaignDetailPage />} />

          <Route path="/workspace/bookings/:bookingId" element={<BookingDetailSupportPage />} />
          <Route path="/workspace/bookings/:bookingId/cancellation" element={<BookingCancellationPage />} />
          <Route path="/workspace/bookings/:bookingId/refund" element={<BookingRefundStatusPage />} />
          <Route path="/workspace/bookings/:bookingId/access-pass" element={<QrAccessPassPage />} />

          <Route path="/provider/floor-map-editor" element={<ProviderFloorMapEditorPage />} />
          <Route path="/provider/inventory/:inventoryId" element={<ProviderInventoryDetailPage />} />
          <Route path="/provider/listings/:listingId/preview" element={<ProviderListingPreviewPage />} />
          <Route path="/provider/payouts/:payoutId" element={<ProviderPayoutDetailPage />} />

          <Route path="/company/branches" element={<CompanyBranchesPage />} />
          <Route path="/company/internal-inventory" element={<CompanyInternalInventoryPage />} />
          <Route path="/company/employee-benefits" element={<CompanyEmployeeBenefitsPage />} />

          <Route path="/networking/connection-requests" element={<ConnectionRequestsPage />} />
          <Route path="/networking/profiles/:profileId" element={<NetworkingProfilePage />} />
          <Route path="/networking/conversations/:conversationId" element={<NetworkingConversationPage />} />

          <Route path="/events/:eventId/registration-confirmation" element={<EventRegistrationConfirmPage />} />
          <Route path="/events/:eventId/attendance" element={<EventAttendancePage />} />

          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin/verifications/:verificationId" element={<AdminVerificationDetailPage />} />
            <Route path="/admin/disputes/:disputeId" element={<AdminDisputeDetailPage />} />
            <Route path="/admin/moderation/:caseId" element={<AdminModerationCasePage />} />
          </Route>

          <Route path="/support/tickets/create" element={<SupportCreateTicketPage />} />
          <Route path="/support/tickets/:ticketId" element={<SupportTicketDetailPage />} />
          <Route path="/support/tickets/:ticketId/conversation" element={<SupportTicketConversationPage />} />

          {/* Module 10 — Settings & Support (59–62) */}
          <Route path="/settings" element={<AccountSettingsPage />} />
          <Route path="/settings/account" element={<AccountSettingsPage />} />
          <Route path="/settings/privacy-security" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/support" element={<SupportCentrePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
