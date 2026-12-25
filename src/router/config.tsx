import { lazy } from "react";
import type { RouteObject } from "react-router-dom";

// Marketing pages load up front; the dashboard, Studio, builder and invite pages
// load on demand, so a first visit (or a guest opening an invite) downloads less.
import NotFound from "../pages/NotFound";
import LeaveApp from "../pages/LeaveApp";
import Home from "../pages/home/page";
import Services from "../pages/services/page";
import MilestoneEventsWebsite from "../pages/services/milestone/page";
import MonogramDesignService from "../pages/services/monogram/page";
import DigitalSaveTheDate from "../pages/services/savethedate/page";
import StationeryDesign from "../pages/services/stationery/page";
import RsvpManagement from "../pages/services/rsvp/page";
import Collections from "../pages/collections/page";
import Portfolio from "../pages/portfolio/page";
import PortfolioDetail from "../pages/portfolio/detail";
import Faqs from "../pages/faqs/page";
const ContactPage = lazy(() => import("../pages/contact/page"));
import Enquire from "../pages/enquire/page";
import PartnerInquiry from "../pages/enquire/partner";
import Blog from "../pages/blog/page";
import Privacy from "../pages/legal/privacy";
import Terms from "../pages/legal/terms";
const RatePage = lazy(() => import("../pages/rate/page"));
const PayPage = lazy(() => import("../pages/pay/PayPage"));
const PackagePage = lazy(() => import("../pages/package/PackagePage"));
const PackageNextPage = lazy(() => import("../pages/package/NextPage"));
const StudioAgreements = lazy(() => import("../pages/studio/pages/AgreementsPage"));
const BlogPost = lazy(() => import("../pages/blog/post"));
const StudioBlog = lazy(() => import("../pages/studio/pages/BlogPage"));
const StudioRevenue = lazy(() => import("../pages/studio/pages/RevenuePage"));
const StudioCosts = lazy(() => import("../pages/studio/pages/CostsPage"));
const PartnerLink = lazy(() => import("../pages/partners/PartnerLink"));
const PortalPartner = lazy(() => import("../pages/account/portal/pages/PartnerPage"));
const StudioPartners = lazy(() => import("../pages/studio/pages/PartnersPage"));
const StudioOutreach = lazy(() => import("../pages/studio/pages/OutreachPage"));
const AccountOnboarding = lazy(() => import("../pages/account/onboarding"));
const AccountJoin = lazy(() => import("../pages/account/join"));
const PortalLayout = lazy(() => import("../pages/account/portal/PortalLayout"));
const PortalHome = lazy(() => import("../pages/account/portal/pages/HomePage"));
const PortalProjects = lazy(() => import("../pages/account/portal/pages/ProjectsPage"));
const PortalClients = lazy(() => import("../pages/account/portal/pages/ClientsPage"));
const PortalProjectDetail = lazy(() => import("../pages/account/portal/pages/ProjectDetailPage"));
const PortalBilling = lazy(() => import("../pages/account/portal/pages/BillingPage"));
const PortalInvoice = lazy(() => import("../pages/account/portal/pages/InvoicePage"));
const PortalAccount = lazy(() => import("../pages/account/portal/pages/AccountPage"));
const PortalMessages = lazy(() => import("../pages/account/portal/pages/MessagesPage"));
const PortalHelp = lazy(() => import("../pages/account/portal/pages/HelpPage"));
const PortalContactSupport = lazy(() => import("../pages/account/portal/pages/ContactSupportPage"));
const PortalGuide = lazy(() => import("../pages/account/portal/pages/GuidePage"));
const StudioLayout = lazy(() => import("../pages/studio/StudioLayout"));
const StudioOverview = lazy(() => import("../pages/studio/pages/OverviewPage"));
const StudioWebsite = lazy(() => import("../pages/studio/pages/WebsitePage"));
const StudioProjects = lazy(() => import("../pages/studio/pages/ProjectsPage"));
const StudioInboxPage = lazy(() => import("../pages/studio/pages/InboxPage"));
const StudioInvoices = lazy(() => import("../pages/studio/pages/InvoicesPage"));
const StudioClients = lazy(() => import("../pages/studio/pages/ClientsPage"));
const StudioTeam = lazy(() => import("../pages/studio/pages/TeamPage"));
const StudioSupport = lazy(() => import("../pages/studio/pages/SupportPage"));
const StudioLeads = lazy(() => import("../pages/studio/pages/LeadsPage"));
const StudioEmails = lazy(() => import("../pages/studio/pages/EmailsPage"));
const StudioTemplates = lazy(() => import("../pages/studio/templates/TemplatesPage"));
const StudioTemplateNew = lazy(() => import("../pages/studio/templates/TemplateNewPage"));
const StudioTemplateDetail = lazy(() => import("../pages/studio/templates/TemplateDetailPage"));
const StudioTemplateImport = lazy(() => import("../pages/studio/templates/TemplateImportPage"));
const PreviewHarnessPage = lazy(() => import("../pages/wedding-sites/preview/PreviewHarnessPage"));
const PanelMockPage = lazy(() => import("../pages/wedding-sites/builder/mock/PanelMockPage"));
const PublicEventSitePage = lazy(() => import("../pages/wedding-sites/public/PublicEventSitePage"));
const FindTablePage = lazy(() => import("../pages/wedding-sites/public/FindTablePage"));
const GuestPhotosPage = lazy(() => import("../pages/wedding-sites/public/GuestPhotosPage"));
const BuilderShellPage = lazy(() => import("../pages/wedding-sites/builder/BuilderShellPage"));
const TemplateGalleryPage = lazy(() => import("../pages/wedding-sites/builder/TemplateGalleryPage"));
const BuildLandingPage = lazy(() => import("../pages/wedding-sites/builder/BuildLandingPage"));
const DebutPage = lazy(() => import("../pages/landing/LandingPages").then((m) => ({ default: m.DebutPage })));
const ChristeningPage = lazy(() => import("../pages/landing/LandingPages").then((m) => ({ default: m.ChristeningPage })));
const PricingPage = lazy(() => import("../pages/landing/LandingPages").then((m) => ({ default: m.PricingPage })));
const TemplatePreviewPage = lazy(() => import("../pages/wedding-sites/public/TemplatePreviewPage"));
const CollectionDemoPage = lazy(() => import("../pages/wedding-sites/public/CollectionDemoPage"));
const SeatPlannerPage = lazy(() => import("../pages/tools/seating/SeatPlannerPage"));
const BunotPage = lazy(() => import("../pages/tools/bunot/BunotPage"));
const BunotNew = lazy(() => import("../pages/tools/bunot/NewExchange"));
const BunotDashboard = lazy(() => import("../pages/tools/bunot/Dashboard"));
const BunotParty = lazy(() => import("../pages/tools/bunot/PartyScreen"));
const BunotJoin = lazy(() => import("../pages/tools/bunot/JoinPage"));
const SeatPlanView = lazy(() => import("../pages/tools/seating/ViewPage"));
const SeatDayPage = lazy(() => import("../pages/tools/seating/DayOfPage"));
const PamaskoPage = lazy(() => import("../pages/tools/pamasko/PamaskoPage"));
const PamaskoTree = lazy(() => import("../pages/tools/pamasko/TreePage"));
const PamaskoScenePreview = lazy(() => import("../pages/tools/pamasko/scene/ScenePreview"));

const routes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/services", element: <Services /> },
  { path: "/services/milestone", element: <MilestoneEventsWebsite /> },
  { path: "/services/monogram", element: <MonogramDesignService /> },
  { path: "/services/save-the-date", element: <DigitalSaveTheDate /> },
  { path: "/services/stationery", element: <StationeryDesign /> },
  { path: "/services/rsvp", element: <RsvpManagement /> },
  { path: "/collections", element: <Collections /> },
  // a semi-custom design live with its sample content ("See it live" on /collections)
  { path: "/collections/:slug", element: <CollectionDemoPage /> },
  { path: "/portfolio", element: <Portfolio /> },
  { path: "/portfolio/:slug", element: <PortfolioDetail /> },
  { path: "/faqs", element: <Faqs /> },
  { path: "/pricing", element: <PricingPage /> },
  { path: "/debut-invitation-website", element: <DebutPage /> },
  { path: "/christening-invitation-website", element: <ChristeningPage /> },
  { path: "/contact", element: <ContactPage /> },
  { path: "/blog", element: <Blog /> },
  { path: "/blog/:slug", element: <BlogPost /> },
  { path: "/enquire", element: <Enquire /> },
  { path: "/enquire/partner", element: <PartnerInquiry /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "/terms", element: <Terms /> },
  { path: "/rate", element: <RatePage /> },
  { path: "/pay/:paymentId", element: <PayPage /> },
  { path: "/package/:token", element: <PackagePage /> },
  { path: "/package/:token/next", element: <PackageNextPage /> },
  { path: "/p/:code", element: <PartnerLink /> },
  { path: "/partners", element: <PartnerInquiry /> },
  { path: "/creators", element: <PartnerInquiry /> },
  {
    path: "/account",
    element: <PortalLayout />,
    children: [
      { index: true, element: <PortalHome /> },
      { path: "projects", element: <PortalProjects /> },
      { path: "clients", element: <PortalClients /> },
      { path: "projects/:projectId", element: <PortalProjectDetail /> },
      { path: "billing", element: <PortalBilling /> },
      { path: "billing/:invoiceId", element: <PortalInvoice /> },
      { path: "settings", element: <PortalAccount /> },
      { path: "messages", element: <PortalMessages /> },
      { path: "help", element: <PortalHelp /> },
      { path: "partner", element: <PortalPartner /> },
      { path: "help/contact", element: <PortalContactSupport /> },
      { path: "help/guides/:slug", element: <PortalGuide /> },
    ],
  },
  { path: "/account/onboarding", element: <AccountOnboarding /> },
  { path: "/account/join", element: <AccountJoin /> },
  {
    path: "/studio",
    element: <StudioLayout />,
    children: [
      { index: true, element: <StudioOverview /> },
      { path: "projects", element: <StudioProjects /> },
      { path: "inbox", element: <StudioInboxPage /> },
      { path: "support", element: <StudioSupport /> },
      { path: "leads", element: <StudioLeads /> },
      { path: "emails", element: <StudioEmails /> },
      { path: "partners", element: <StudioPartners /> },
      { path: "outreach", element: <StudioOutreach /> },
      { path: "blog", element: <StudioBlog /> },
      { path: "website", element: <StudioWebsite /> },
      { path: "revenue", element: <StudioRevenue /> },
      { path: "costs", element: <StudioCosts /> },
      { path: "invoices", element: <StudioInvoices /> },
      { path: "agreements", element: <StudioAgreements /> },
      { path: "clients", element: <StudioClients /> },
      { path: "team", element: <StudioTeam /> },
      { path: "templates", element: <StudioTemplates /> },
      { path: "templates/new", element: <StudioTemplateNew /> },
      { path: "templates/import", element: <StudioTemplateImport /> },
      { path: "templates/:templateId", element: <StudioTemplateDetail /> },
    ],
  },
  { path: "/invite/:slug", element: <PublicEventSitePage /> },
  { path: "/invite/:slug/photos", element: <GuestPhotosPage /> },
  { path: "/invite/:slug/table", element: <FindTablePage /> },
  { path: "/build", element: <BuildLandingPage /> },
  { path: "/pickleball", element: <BuildLandingPage key="pickleball" theme="pickleball" /> },
  { path: "/tools/bunot", element: <BunotPage /> },
  { path: "/tools/bunot/new", element: <BunotNew /> },
  { path: "/tools/bunot/:id", element: <BunotDashboard /> },
  { path: "/tools/bunot/:id/party", element: <BunotParty /> },
  { path: "/bunot/p/:token", element: <BunotJoin /> },
  { path: "/bunot/:code", element: <BunotJoin /> },
  { path: "/tools/seating-chart-maker", element: <SeatPlannerPage /> },
  { path: "/tools/seating-chart-maker/view/:token", element: <SeatPlanView /> },
  { path: "/tools/seating-chart-maker/day/:token", element: <SeatDayPage /> },
  // the 2027 quiz is its own page outside this app (public/2027): coming back to it after signing in needs a real page load
  { path: "/2027", element: <LeaveApp /> },
  { path: "/2027/:who", element: <LeaveApp /> },
  { path: "/pamasko", element: <PamaskoPage /> },
  { path: "/pamasko/:code", element: <PamaskoTree /> },
  { path: "/build/preview/:templateId", element: <TemplatePreviewPage /> },
  { path: "/account/events/:eventId/site-builder", element: <TemplateGalleryPage /> },
  { path: "/account/events/:eventId/site-builder/edit", element: <BuilderShellPage /> },
  // Dev-only harness for building/QA-ing event-site templates against
  // fixture content — never shipped to production.
  ...(import.meta.env.DEV
    ? [
        { path: "/internal/event-site-preview", element: <PreviewHarnessPage /> },
        { path: "/internal/panel-mock", element: <PanelMockPage /> },
        { path: "/internal/pamasko-scene", element: <PamaskoScenePreview /> },
      ]
    : []),
  { path: "*", element: <NotFound /> },
];

export default routes;
