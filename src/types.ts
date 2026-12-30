export type UserRole = 'student' | 'creator' | 'developer' | 'buyer' | 'admin';

export type ProjectCategory =
  | 'AI'
  | 'Machine Learning'
  | 'Web'
  | 'App'
  | 'IoT'
  | 'Cybersecurity'
  | 'Data Science'
  | 'Cloud'
  | 'Robotics'
  | 'Hardware'
  | 'Final Year';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LicenseType =
  | 'Academic Personal License'
  | 'Research & Team License'
  | 'Commercial Single-Use License'
  | 'Full Ownership Transfer';

export type TrackingStage =
  | 'Requested'
  | 'Team Assigned'
  | 'Development Started'
  | 'In Progress'
  | 'Testing'
  | 'Final Review'
  | 'Completed'
  | 'Delivered';

export type PageId =
  | 'home'
  | 'login'
  | 'register'
  | 'terms'
  | 'dashboard'
  | 'buy-ideas'
  | 'project-detail'
  | 'sell-ideas'
  | 'get-ideas'
  | 'developers'
  | 'developer-profile'
  | 'teams'
  | 'jobs'
  | 'job-application'
  | 'funding'
  | 'payment'
  | 'wallet'
  | 'tracking'
  | 'reviews'
  | 'submission'
  | 'profile'
  | 'admin'
  | 'messages'
  | 'support'
  | 'thank-you';

export interface PublicUser {
  id: string;
  name: string;
  email?: string;
  mobile?: string;
  college: string;
  department: string;
  roles: UserRole[];
  emailVerified: boolean;
  termsAccepted: boolean;
  shareContact: boolean;
  avatarInitials: string;
  walletBalance: number;
  pendingBalance: number;
  joinedAt: string;
  bio?: string;
}

export type ProofType =
  | 'Git Repository / Commit History'
  | 'College / Lab Certificate'
  | 'Prototype Photo / Demo Video'
  | 'Research Paper / Draft PDF'
  | 'Patent / Disclosure Reference'
  | 'Signed Originality Declaration';

export interface ProjectListing {
  id: string;
  title: string;
  category: ProjectCategory;
  shortSummary: string;
  problem: string;
  solution: string;
  uniqueness?: string;
  techStack: string[];
  estimatedBudget: number;
  price: number;
  difficulty: DifficultyLevel;
  licence: LicenseType;
  sellerId: string;
  sellerName: string;
  sellerCollege: string;
  ownershipConfirmed: boolean;
  proofType?: ProofType;
  proofRef?: string;
  proofFileId?: string;
  proofFileName?: string;
  imageUrl?: string;
  accentColor: string;
  rating: number;
  reviewCount: number;
  featured?: boolean;
  status: 'Active' | 'Pending Review' | 'Archived';
  createdAt: string;
  deliverables: string[];
}

export interface IdeaSubmission {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  category: ProjectCategory;
  problem: string;
  solution: string;
  uniqueness: string;
  techStack: string[];
  expectedPrice: number;
  estimatedBudget?: number;
  difficulty?: DifficultyLevel;
  licence?: LicenseType;
  deliverables?: string[];
  ownershipDeclared: boolean;
  proofType?: ProofType;
  proofRef?: string;
  proofFileId?: string;
  proofFileName?: string;
  linkedProjectId?: string;
  status: 'Submitted' | 'Under Review' | 'Offer Made' | 'Agreement Signed' | 'Paid' | 'Declined';
  adminOffer?: number;
  adminNotes?: string;
  agreementAccepted?: boolean;
  createdAt: string;
}

export interface UserActivityLog {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  action: string;
  category: 'Auth' | 'Project' | 'Proof' | 'Payment' | 'Team' | 'Job' | 'Funding' | 'Tracking' | 'Support' | 'Admin';
  page: string;
  details: string;
  targetId?: string;
  createdAt: string;
}

export interface IdeaBankItem {
  id: string;
  title: string;
  category: ProjectCategory;
  difficulty: DifficultyLevel;
  estimatedBudget: number;
  accessPrice: number;
  isFree: boolean;
  summary: string;
  problemOutline: string;
  suggestedStack: string[];
  moduleOutline: string[];
  unlockedBy?: string[];
  unlocked?: boolean;
}

export interface DeveloperProfile {
  id: string;
  userId: string;
  name: string;
  title: string;
  college: string;
  department: string;
  skills: string[];
  bio: string;
  portfolio: Array<{ name: string; summary: string; tech: string }>;
  rating: number;
  completedProjects: number;
  availability: 'Available Now' | 'Part-Time' | 'Booked Until Next Month';
  expectedRate: number;
  rateUnit: string;
  shareContact: boolean;
  contactEmail?: string;
  contactMobile?: string;
  contactPermissionRequested?: boolean;
  accentColor: string;
}

export interface TeamInvitation {
  id: string;
  teamId: string;
  teamName: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  roleNeeded: string;
  message: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
  createdAt: string;
}

export interface ProjectTeam {
  id: string;
  name: string;
  projectTitle: string;
  category: ProjectCategory;
  description: string;
  ownerId: string;
  ownerName: string;
  openRoles: string[];
  members: Array<{ userId: string; name: string; role: string; department: string }>;
  status: 'Recruiting' | 'Active' | 'Completed';
  createdAt: string;
}

export interface JobPosting {
  id: string;
  title: string;
  postedById: string;
  postedByName: string;
  organization: string;
  category: ProjectCategory;
  workType: 'Fixed Milestone' | 'Hourly Contract' | 'Part-Time';
  budgetMin: number;
  budgetMax: number;
  duration: string;
  skills: string[];
  description: string;
  deliverables: string[];
  status: 'Open' | 'Closed';
  applicantsCount: number;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  applicantId: string;
  applicantName: string;
  resumeFileId?: string;
  resumeFileName: string;
  coverNote: string;
  expectedPay: number;
  portfolioUrl?: string;
  status: 'Submitted' | 'Shortlisted' | 'Interview' | 'Accepted' | 'Rejected';
  createdAt: string;
}

export interface FundingBudgetItem {
  label: string;
  amount: number;
}

export type FundingProofType =
  | 'Faculty / HOD Endorsement Letter'
  | 'Vendor Quotation / Cost Estimate'
  | 'Prototype Photo / Lab Report'
  | 'College ID & Bonafide Certificate'
  | 'Prior Grant / Sponsor Letter'
  | 'Bank Account / UPI Verification Slip';

export interface FundingApplication {
  id: string;
  applicantId: string;
  applicantName: string;
  college: string;
  projectTitle: string;
  category: ProjectCategory;
  fundingType: 'Seed Grant' | 'Hardware Sponsorship' | 'Research Micro-Grant';
  requestedAmount: number;
  summary: string;
  developmentPlan: string;
  teamDetails: string;
  budgetBreakdown: FundingBudgetItem[];
  academicIntegrityConfirmed: boolean;
  proofType?: FundingProofType;
  proofRef?: string;
  proofFileId?: string;
  proofFileName?: string;
  status: 'Pending' | 'Under Review' | 'Approved' | 'Changes Requested' | 'Declined';
  reviewerNote?: string;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  reference: string;
  userId: string;
  userName: string;
  counterpartyId?: string;
  counterpartyName?: string;
  itemType: 'project' | 'idea-access' | 'developer-hire' | 'idea-buyout' | 'grant' | 'refund' | 'payout';
  itemId: string;
  itemTitle: string;
  baseAmount: number;
  platformFee: number;
  totalAmount: number;
  method: 'UPI (Test Mode)' | 'Card (Test Mode)' | 'Simulated Wallet' | 'Platform Grant';
  maskedInstrument: string;
  status: 'Verified' | 'Pending' | 'Refunded';
  createdAt: string;
}

export interface TrackedProject {
  id: string;
  reference: string;
  title: string;
  category: ProjectCategory;
  buyerId: string;
  buyerName: string;
  developerId?: string;
  developerName?: string;
  stage: TrackingStage;
  progressPercent: number;
  dueDate: string;
  updates: Array<{
    id: string;
    stage: TrackingStage;
    note: string;
    author: string;
    createdAt: string;
  }>;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  targetType: 'project' | 'developer' | 'platform';
  targetId: string;
  targetTitle: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  rating: number;
  title: string;
  comment: string;
  status: 'Published' | 'Pending Moderation' | 'Flagged' | 'Hidden';
  createdAt: string;
}

export interface ProjectSubmissionItem {
  id: string;
  trackedProjectId: string;
  projectTitle: string;
  submittedById: string;
  submittedByName: string;
  sourceCodeRef: string;
  reportFileName: string;
  documentationFileName: string;
  screenshotFileNames: string[];
  demoVideoUrl: string;
  notes: string;
  uploadedFileIds: string[];
  status: 'Submitted' | 'Approved' | 'Revision Requested';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'Payment' | 'Project' | 'Team' | 'Job' | 'Funding' | 'System';
  read: boolean;
  linkPage?: PageId;
  createdAt: string;
}

export interface MessageItem {
  id: string;
  threadId: string;
  threadTitle: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId?: string;
  name: string;
  email: string;
  type: 'Help' | 'Feedback' | 'Complaint' | 'Refund Request';
  subject: string;
  relatedRef?: string;
  message: string;
  status: 'Open' | 'In Review' | 'Resolved';
  adminReply?: string;
  createdAt: string;
}

export interface SiteContentNotice {
  announcementBanner: string;
  academicIntegrityNotice: string;
  heroSubheadline: string;
}

export interface CheckoutDraft {
  itemType: 'project' | 'idea-access' | 'developer-hire';
  itemId: string;
  title: string;
  baseAmount: number;
  counterpartyId?: string;
  counterpartyName?: string;
  licence?: string;
  category?: ProjectCategory;
}

export interface ThankYouContext {
  title: string;
  subtitle: string;
  reference: string;
  amount?: number;
  nextPage: PageId;
  nextLabel: string;
  secondaryPage?: PageId;
  secondaryLabel?: string;
}

export interface UploadedFileMeta {
  id: string;
  ownerId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  purpose: 'resume' | 'submission' | 'document';
  createdAt: string;
}
