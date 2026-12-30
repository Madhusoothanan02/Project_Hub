import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { StoreState, StoredUser } from './seed.ts';

let cachedClient: SupabaseClient | null = null;
let bucketChecked = false;

export function isSupabaseConfigured(): boolean {
  const url = process.env['SUPABASE_URL']?.trim();
  const key = process.env['SUPABASE_SERVICE_ROLE_KEY']?.trim();
  return Boolean(url && key && url.startsWith('https://'));
}

export function getStorageBucketName(): string {
  return process.env['SUPABASE_STORAGE_BUCKET']?.trim() || 'projecthub-files';
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env['SUPABASE_URL']!.trim(),
      process.env['SUPABASE_SERVICE_ROLE_KEY']!.trim(),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }
  return cachedClient;
}

function mapUserToRow(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    mobile: u.mobile,
    college: u.college,
    department: u.department,
    roles: u.roles,
    password_hash: u.passwordHash,
    password_salt: u.passwordSalt,
    email_verified: u.emailVerified,
    verification_code: u.verificationCode ?? null,
    terms_accepted: u.termsAccepted,
    share_contact: u.shareContact,
    avatar_initials: u.avatarInitials,
    wallet_balance: u.walletBalance,
    pending_balance: u.pendingBalance,
    joined_at: u.joinedAt,
    bio: u.bio ?? '',
  };
}

function mapRowToUser(r: any): StoredUser {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    mobile: r.mobile || '',
    college: r.college,
    department: r.department,
    roles: Array.isArray(r.roles) ? r.roles : ['student'],
    passwordHash: r.password_hash,
    passwordSalt: r.password_salt,
    emailVerified: Boolean(r.email_verified),
    verificationCode: r.verification_code || undefined,
    termsAccepted: Boolean(r.terms_accepted),
    shareContact: Boolean(r.share_contact),
    avatarInitials: r.avatar_initials || 'PH',
    walletBalance: Number(r.wallet_balance || 0),
    pendingBalance: Number(r.pending_balance || 0),
    joinedAt: r.joined_at,
    bio: r.bio || '',
  };
}

export async function loadStoreFromSupabase(): Promise<StoreState | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const [
      usersRes,
      projectsRes,
      ideasRes,
      bankRes,
      devsRes,
      teamsRes,
      invsRes,
      jobsRes,
      appsRes,
      fundingRes,
      txnsRes,
      trackedRes,
      reviewsRes,
      subsRes,
      notifsRes,
      msgsRes,
      ticketsRes,
      uploadsRes,
      contentRes,
      adminRes,
      activityRes,
    ] = await Promise.all([
      client.from('users').select('*'),
      client.from('projects').select('*'),
      client.from('idea_submissions').select('*'),
      client.from('idea_bank').select('*'),
      client.from('developers').select('*'),
      client.from('teams').select('*'),
      client.from('team_invitations').select('*'),
      client.from('jobs').select('*'),
      client.from('job_applications').select('*'),
      client.from('funding_applications').select('*'),
      client.from('transactions').select('*'),
      client.from('tracked_projects').select('*'),
      client.from('reviews').select('*'),
      client.from('project_submissions').select('*'),
      client.from('notifications').select('*'),
      client.from('messages').select('*'),
      client.from('support_tickets').select('*'),
      client.from('uploads').select('*'),
      client.from('site_content').select('*').eq('id', 1).maybeSingle(),
      client.from('admin_credentials').select('*').eq('id', 1).maybeSingle(),
      client.from('user_activity_logs').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    if (usersRes.error) {
      console.error('Supabase read error (run supabase/schema.sql first):', usersRes.error.message);
      return null;
    }

    if (!usersRes.data || usersRes.data.length === 0) {
      // Tables exist but are empty -> caller will seed them
      return {
        users: [],
        projects: [],
        ideaSubmissions: [],
        ideaBank: [],
        developers: [],
        teams: [],
        invitations: [],
        jobs: [],
        applications: [],
        funding: [],
        transactions: [],
        trackedProjects: [],
        reviews: [],
        submissions: [],
        notifications: [],
        messages: [],
        tickets: [],
        uploads: [],
        activityLogs: [],
        siteContent: contentRes.data
          ? {
              announcementBanner: contentRes.data.announcement_banner,
              academicIntegrityNotice: contentRes.data.academic_integrity_notice,
              heroSubheadline: contentRes.data.hero_subheadline,
            }
          : {
              announcementBanner: '',
              academicIntegrityNotice: '',
              heroSubheadline: '',
            },
      };
    }

    return {
      users: usersRes.data.map(mapRowToUser),
      projects: (projectsRes.data || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        shortSummary: r.short_summary,
        problem: r.problem,
        solution: r.solution,
        techStack: r.tech_stack || [],
        estimatedBudget: Number(r.estimated_budget || 0),
        price: Number(r.price || 0),
        difficulty: r.difficulty,
        licence: r.licence,
        sellerId: r.seller_id,
        sellerName: r.seller_name,
        sellerCollege: r.seller_college,
        ownershipConfirmed: Boolean(r.ownership_confirmed),
        uniqueness: r.uniqueness || undefined,
        proofType: r.proof_type || undefined,
        proofRef: r.proof_ref || undefined,
        proofFileId: r.proof_file_id || undefined,
        proofFileName: r.proof_file_name || undefined,
        imageUrl: r.image_url || undefined,
        accentColor: r.accent_color || '#1d4ed8',
        rating: Number(r.rating || 0),
        reviewCount: Number(r.review_count || 0),
        featured: Boolean(r.featured),
        status: r.status,
        createdAt: r.created_at,
        deliverables: r.deliverables || [],
      })),
      ideaSubmissions: (ideasRes.data || []).map((r: any) => ({
        id: r.id,
        ownerId: r.owner_id,
        ownerName: r.owner_name,
        title: r.title,
        category: r.category,
        problem: r.problem,
        solution: r.solution,
        uniqueness: r.uniqueness,
        techStack: r.tech_stack || [],
        expectedPrice: Number(r.expected_price || 0),
        estimatedBudget: r.estimated_budget !== null && r.estimated_budget !== undefined ? Number(r.estimated_budget) : undefined,
        difficulty: r.difficulty || undefined,
        licence: r.licence || undefined,
        deliverables: r.deliverables || undefined,
        ownershipDeclared: Boolean(r.ownership_declared),
        proofType: r.proof_type || undefined,
        proofRef: r.proof_ref || undefined,
        proofFileId: r.proof_file_id || undefined,
        proofFileName: r.proof_file_name || undefined,
        linkedProjectId: r.linked_project_id || undefined,
        status: r.status,
        adminOffer: r.admin_offer !== null ? Number(r.admin_offer) : undefined,
        adminNotes: r.admin_notes || undefined,
        agreementAccepted: Boolean(r.agreement_accepted),
        createdAt: r.created_at,
      })),
      ideaBank: (bankRes.data || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        difficulty: r.difficulty,
        estimatedBudget: Number(r.estimated_budget || 0),
        accessPrice: Number(r.access_price || 0),
        isFree: Boolean(r.is_free),
        summary: r.summary,
        problemOutline: r.problem_outline,
        suggestedStack: r.suggested_stack || [],
        moduleOutline: r.module_outline || [],
        unlockedBy: r.unlocked_by || [],
      })),
      developers: (devsRes.data || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        name: r.name,
        title: r.title,
        college: r.college,
        department: r.department,
        skills: r.skills || [],
        bio: r.bio,
        portfolio: Array.isArray(r.portfolio) ? r.portfolio : [],
        rating: Number(r.rating || 5),
        completedProjects: Number(r.completed_projects || 0),
        availability: r.availability,
        expectedRate: Number(r.expected_rate || 0),
        rateUnit: r.rate_unit || 'per hour',
        shareContact: Boolean(r.share_contact),
        contactEmail: r.contact_email || undefined,
        contactMobile: r.contact_mobile || undefined,
        accentColor: r.accent_color || '#0284c7',
      })),
      teams: (teamsRes.data || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        projectTitle: r.project_title,
        category: r.category,
        description: r.description,
        ownerId: r.owner_id,
        ownerName: r.owner_name,
        openRoles: r.open_roles || [],
        members: Array.isArray(r.members) ? r.members : [],
        status: r.status,
        createdAt: r.created_at,
      })),
      invitations: (invsRes.data || []).map((r: any) => ({
        id: r.id,
        teamId: r.team_id,
        teamName: r.team_name,
        fromUserId: r.from_user_id,
        fromUserName: r.from_user_name,
        toUserId: r.to_user_id,
        toUserName: r.to_user_name,
        roleNeeded: r.role_needed,
        message: r.message,
        status: r.status,
        createdAt: r.created_at,
      })),
      jobs: (jobsRes.data || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        postedById: r.posted_by_id,
        postedByName: r.posted_by_name,
        organization: r.organization,
        category: r.category,
        workType: r.work_type,
        budgetMin: Number(r.budget_min || 0),
        budgetMax: Number(r.budget_max || 0),
        duration: r.duration,
        skills: r.skills || [],
        description: r.description,
        deliverables: r.deliverables || [],
        status: r.status,
        applicantsCount: Number(r.applicants_count || 0),
        createdAt: r.created_at,
      })),
      applications: (appsRes.data || []).map((r: any) => ({
        id: r.id,
        jobId: r.job_id,
        jobTitle: r.job_title,
        applicantId: r.applicant_id,
        applicantName: r.applicant_name,
        resumeFileId: r.resume_file_id || undefined,
        resumeFileName: r.resume_file_name,
        coverNote: r.cover_note,
        expectedPay: Number(r.expected_pay || 0),
        portfolioUrl: r.portfolio_url || undefined,
        status: r.status,
        createdAt: r.created_at,
      })),
      funding: (fundingRes.data || []).map((r: any) => ({
        id: r.id,
        applicantId: r.applicant_id,
        applicantName: r.applicant_name,
        college: r.college,
        projectTitle: r.project_title,
        category: r.category,
        fundingType: r.funding_type,
        requestedAmount: Number(r.requested_amount || 0),
        summary: r.summary,
        developmentPlan: r.development_plan,
        teamDetails: r.team_details,
        budgetBreakdown: Array.isArray(r.budget_breakdown) ? r.budget_breakdown : [],
        academicIntegrityConfirmed: Boolean(r.academic_integrity_confirmed),
        proofType: r.proof_type || undefined,
        proofRef: r.proof_ref || undefined,
        proofFileId: r.proof_file_id || undefined,
        proofFileName: r.proof_file_name || undefined,
        status: r.status,
        reviewerNote: r.reviewer_note || undefined,
        createdAt: r.created_at,
      })),
      transactions: (txnsRes.data || []).map((r: any) => ({
        id: r.id,
        reference: r.reference,
        userId: r.user_id,
        userName: r.user_name,
        counterpartyId: r.counterparty_id || undefined,
        counterpartyName: r.counterparty_name || undefined,
        itemType: r.item_type,
        itemId: r.item_id,
        itemTitle: r.item_title,
        baseAmount: Number(r.base_amount || 0),
        platformFee: Number(r.platform_fee || 0),
        totalAmount: Number(r.total_amount || 0),
        method: r.method,
        maskedInstrument: r.masked_instrument,
        status: r.status,
        createdAt: r.created_at,
      })),
      trackedProjects: (trackedRes.data || []).map((r: any) => ({
        id: r.id,
        reference: r.reference,
        title: r.title,
        category: r.category,
        buyerId: r.buyer_id,
        buyerName: r.buyer_name,
        developerId: r.developer_id || undefined,
        developerName: r.developer_name || undefined,
        stage: r.stage,
        progressPercent: Number(r.progress_percent || 0),
        dueDate: r.due_date,
        updates: Array.isArray(r.updates) ? r.updates : [],
        updatedAt: r.updated_at,
      })),
      reviews: (reviewsRes.data || []).map((r: any) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        targetTitle: r.target_title,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        rating: Number(r.rating || 5),
        title: r.title,
        comment: r.comment,
        status: r.status,
        createdAt: r.created_at,
      })),
      submissions: (subsRes.data || []).map((r: any) => ({
        id: r.id,
        trackedProjectId: r.tracked_project_id,
        projectTitle: r.project_title,
        submittedById: r.submitted_by_id,
        submittedByName: r.submitted_by_name,
        sourceCodeRef: r.source_code_ref,
        reportFileName: r.report_file_name,
        documentationFileName: r.documentation_file_name,
        screenshotFileNames: r.screenshot_file_names || [],
        demoVideoUrl: r.demo_video_url,
        notes: r.notes || '',
        uploadedFileIds: r.uploaded_file_ids || [],
        status: r.status,
        createdAt: r.created_at,
      })),
      notifications: (notifsRes.data || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        title: r.title,
        body: r.body,
        category: r.category,
        read: Boolean(r.read),
        linkPage: r.link_page || undefined,
        createdAt: r.created_at,
      })),
      messages: (msgsRes.data || []).map((r: any) => ({
        id: r.id,
        threadId: r.thread_id,
        threadTitle: r.thread_title,
        fromUserId: r.from_user_id,
        fromUserName: r.from_user_name,
        toUserId: r.to_user_id,
        toUserName: r.to_user_name,
        body: r.body,
        createdAt: r.created_at,
      })),
      tickets: (ticketsRes.data || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id || undefined,
        name: r.name,
        email: r.email,
        type: r.type,
        subject: r.subject,
        relatedRef: r.related_ref || undefined,
        message: r.message,
        status: r.status,
        adminReply: r.admin_reply || undefined,
        createdAt: r.created_at,
      })),
      uploads: (uploadsRes.data || []).map((r: any) => ({
        id: r.id,
        ownerId: r.owner_id,
        originalName: r.original_name,
        mimeType: r.mime_type,
        sizeBytes: Number(r.size_bytes || 0),
        purpose: r.purpose,
        createdAt: r.created_at,
      })),
      activityLogs: (activityRes.data || []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        userEmail: r.user_email || undefined,
        action: r.action,
        category: r.category,
        page: r.page,
        details: r.details,
        targetId: r.target_id || undefined,
        createdAt: r.created_at,
      })),
      siteContent: contentRes.data
        ? {
            announcementBanner: contentRes.data.announcement_banner,
            academicIntegrityNotice: contentRes.data.academic_integrity_notice,
            heroSubheadline: contentRes.data.hero_subheadline,
          }
        : {
            announcementBanner: '',
            academicIntegrityNotice: '',
            heroSubheadline: '',
          },
      adminCredential: adminRes.data
        ? {
            email: adminRes.data.email,
            hash: adminRes.data.password_hash,
            salt: adminRes.data.password_salt,
            claimedAt: adminRes.data.claimed_at,
          }
        : undefined,
    };
  } catch (err) {
    console.error('Supabase loadStore failed:', err);
    return null;
  }
}

export async function syncStoreToSupabase(state: StoreState): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  try {
    const ops: Array<PromiseLike<any>> = [];

    if (state.users.length) {
      ops.push(client.from('users').upsert(state.users.map(mapUserToRow)));
    }
    if (state.projects.length) {
      ops.push(
        client.from('projects').upsert(
          state.projects.map((p) => ({
            id: p.id,
            title: p.title,
            category: p.category,
            short_summary: p.shortSummary,
            problem: p.problem,
            solution: p.solution,
            tech_stack: p.techStack,
            estimated_budget: p.estimatedBudget,
            price: p.price,
            difficulty: p.difficulty,
            licence: p.licence,
            seller_id: p.sellerId,
            seller_name: p.sellerName,
            seller_college: p.sellerCollege,
            ownership_confirmed: p.ownershipConfirmed,
            uniqueness: p.uniqueness ?? null,
            proof_type: p.proofType ?? null,
            proof_ref: p.proofRef ?? null,
            proof_file_id: p.proofFileId ?? null,
            proof_file_name: p.proofFileName ?? null,
            image_url: p.imageUrl ?? null,
            accent_color: p.accentColor,
            rating: p.rating,
            review_count: p.reviewCount,
            featured: Boolean(p.featured),
            status: p.status,
            created_at: p.createdAt,
            deliverables: p.deliverables,
          })),
        ),
      );
    }
    if (state.ideaSubmissions.length) {
      ops.push(
        client.from('idea_submissions').upsert(
          state.ideaSubmissions.map((s) => ({
            id: s.id,
            owner_id: s.ownerId,
            owner_name: s.ownerName,
            title: s.title,
            category: s.category,
            problem: s.problem,
            solution: s.solution,
            uniqueness: s.uniqueness,
            tech_stack: s.techStack,
            expected_price: s.expectedPrice,
            estimated_budget: s.estimatedBudget ?? null,
            difficulty: s.difficulty ?? null,
            licence: s.licence ?? null,
            deliverables: s.deliverables ?? [],
            ownership_declared: s.ownershipDeclared,
            proof_type: s.proofType ?? null,
            proof_ref: s.proofRef ?? null,
            proof_file_id: s.proofFileId ?? null,
            proof_file_name: s.proofFileName ?? null,
            linked_project_id: s.linkedProjectId ?? null,
            status: s.status,
            admin_offer: s.adminOffer ?? null,
            admin_notes: s.adminNotes ?? null,
            agreement_accepted: Boolean(s.agreementAccepted),
            created_at: s.createdAt,
          })),
        ),
      );
    }
    if (state.ideaBank.length) {
      ops.push(
        client.from('idea_bank').upsert(
          state.ideaBank.map((i) => ({
            id: i.id,
            title: i.title,
            category: i.category,
            difficulty: i.difficulty,
            estimated_budget: i.estimatedBudget,
            access_price: i.accessPrice,
            is_free: i.isFree,
            summary: i.summary,
            problem_outline: i.problemOutline,
            suggested_stack: i.suggestedStack,
            module_outline: i.moduleOutline,
            unlocked_by: i.unlockedBy || [],
          })),
        ),
      );
    }
    if (state.developers.length) {
      ops.push(
        client.from('developers').upsert(
          state.developers.map((d) => ({
            id: d.id,
            user_id: d.userId,
            name: d.name,
            title: d.title,
            college: d.college,
            department: d.department,
            skills: d.skills,
            bio: d.bio,
            portfolio: d.portfolio,
            rating: d.rating,
            completed_projects: d.completedProjects,
            availability: d.availability,
            expected_rate: d.expectedRate,
            rate_unit: d.rateUnit,
            share_contact: d.shareContact,
            contact_email: d.contactEmail ?? null,
            contact_mobile: d.contactMobile ?? null,
            accent_color: d.accentColor,
          })),
        ),
      );
    }
    if (state.teams.length) {
      ops.push(
        client.from('teams').upsert(
          state.teams.map((t) => ({
            id: t.id,
            name: t.name,
            project_title: t.projectTitle,
            category: t.category,
            description: t.description,
            owner_id: t.ownerId,
            owner_name: t.ownerName,
            open_roles: t.openRoles,
            members: t.members,
            status: t.status,
            created_at: t.createdAt,
          })),
        ),
      );
    }
    if (state.invitations.length) {
      ops.push(
        client.from('team_invitations').upsert(
          state.invitations.map((inv) => ({
            id: inv.id,
            team_id: inv.teamId,
            team_name: inv.teamName,
            from_user_id: inv.fromUserId,
            from_user_name: inv.fromUserName,
            to_user_id: inv.toUserId,
            to_user_name: inv.toUserName,
            role_needed: inv.roleNeeded,
            message: inv.message,
            status: inv.status,
            created_at: inv.createdAt,
          })),
        ),
      );
    }
    if (state.jobs.length) {
      ops.push(
        client.from('jobs').upsert(
          state.jobs.map((j) => ({
            id: j.id,
            title: j.title,
            posted_by_id: j.postedById,
            posted_by_name: j.postedByName,
            organization: j.organization,
            category: j.category,
            work_type: j.workType,
            budget_min: j.budgetMin,
            budget_max: j.budgetMax,
            duration: j.duration,
            skills: j.skills,
            description: j.description,
            deliverables: j.deliverables,
            status: j.status,
            applicants_count: j.applicantsCount,
            created_at: j.createdAt,
          })),
        ),
      );
    }
    if (state.applications.length) {
      ops.push(
        client.from('job_applications').upsert(
          state.applications.map((a) => ({
            id: a.id,
            job_id: a.jobId,
            job_title: a.jobTitle,
            applicant_id: a.applicantId,
            applicant_name: a.applicantName,
            resume_file_id: a.resumeFileId ?? null,
            resume_file_name: a.resumeFileName,
            cover_note: a.coverNote,
            expected_pay: a.expectedPay,
            portfolio_url: a.portfolioUrl ?? null,
            status: a.status,
            created_at: a.createdAt,
          })),
        ),
      );
    }
    if (state.funding.length) {
      ops.push(
        client.from('funding_applications').upsert(
          state.funding.map((f) => ({
            id: f.id,
            applicant_id: f.applicantId,
            applicant_name: f.applicantName,
            college: f.college,
            project_title: f.projectTitle,
            category: f.category,
            funding_type: f.fundingType,
            requested_amount: f.requestedAmount,
            summary: f.summary,
            development_plan: f.developmentPlan,
            team_details: f.teamDetails,
            budget_breakdown: f.budgetBreakdown,
            academic_integrity_confirmed: f.academicIntegrityConfirmed,
            proof_type: f.proofType ?? null,
            proof_ref: f.proofRef ?? null,
            proof_file_id: f.proofFileId ?? null,
            proof_file_name: f.proofFileName ?? null,
            status: f.status,
            reviewer_note: f.reviewerNote ?? null,
            created_at: f.createdAt,
          })),
        ),
      );
    }
    if (state.transactions.length) {
      ops.push(
        client.from('transactions').upsert(
          state.transactions.map((t) => ({
            id: t.id,
            reference: t.reference,
            user_id: t.userId,
            user_name: t.userName,
            counterparty_id: t.counterpartyId ?? null,
            counterparty_name: t.counterpartyName ?? null,
            item_type: t.itemType,
            item_id: t.itemId,
            item_title: t.itemTitle,
            base_amount: t.baseAmount,
            platform_fee: t.platformFee,
            total_amount: t.totalAmount,
            method: t.method,
            masked_instrument: t.maskedInstrument,
            status: t.status,
            created_at: t.createdAt,
          })),
        ),
      );
    }
    if (state.trackedProjects.length) {
      ops.push(
        client.from('tracked_projects').upsert(
          state.trackedProjects.map((tp) => ({
            id: tp.id,
            reference: tp.reference,
            title: tp.title,
            category: tp.category,
            buyer_id: tp.buyerId,
            buyer_name: tp.buyerName,
            developer_id: tp.developerId ?? null,
            developer_name: tp.developerName ?? null,
            stage: tp.stage,
            progress_percent: tp.progressPercent,
            due_date: tp.dueDate,
            updates: tp.updates,
            updated_at: tp.updatedAt,
          })),
        ),
      );
    }
    if (state.reviews.length) {
      ops.push(
        client.from('reviews').upsert(
          state.reviews.map((r) => ({
            id: r.id,
            target_type: r.targetType,
            target_id: r.targetId,
            target_title: r.targetTitle,
            author_id: r.authorId,
            author_name: r.authorName,
            author_role: r.authorRole,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            status: r.status,
            created_at: r.createdAt,
          })),
        ),
      );
    }
    if (state.submissions.length) {
      ops.push(
        client.from('project_submissions').upsert(
          state.submissions.map((s) => ({
            id: s.id,
            tracked_project_id: s.trackedProjectId,
            project_title: s.projectTitle,
            submitted_by_id: s.submittedById,
            submitted_by_name: s.submittedByName,
            source_code_ref: s.sourceCodeRef,
            report_file_name: s.reportFileName,
            documentation_file_name: s.documentationFileName,
            screenshot_file_names: s.screenshotFileNames,
            demo_video_url: s.demoVideoUrl,
            notes: s.notes,
            uploaded_file_ids: s.uploadedFileIds,
            status: s.status,
            created_at: s.createdAt,
          })),
        ),
      );
    }
    if (state.notifications.length) {
      ops.push(
        client.from('notifications').upsert(
          state.notifications.map((n) => ({
            id: n.id,
            user_id: n.userId,
            title: n.title,
            body: n.body,
            category: n.category,
            read: n.read,
            link_page: n.linkPage ?? null,
            created_at: n.createdAt,
          })),
        ),
      );
    }
    if (state.messages.length) {
      ops.push(
        client.from('messages').upsert(
          state.messages.map((m) => ({
            id: m.id,
            thread_id: m.threadId,
            thread_title: m.threadTitle,
            from_user_id: m.fromUserId,
            from_user_name: m.fromUserName,
            to_user_id: m.toUserId,
            to_user_name: m.toUserName,
            body: m.body,
            created_at: m.createdAt,
          })),
        ),
      );
    }
    if (state.tickets.length) {
      ops.push(
        client.from('support_tickets').upsert(
          state.tickets.map((t) => ({
            id: t.id,
            user_id: t.userId ?? null,
            name: t.name,
            email: t.email,
            type: t.type,
            subject: t.subject,
            related_ref: t.relatedRef ?? null,
            message: t.message,
            status: t.status,
            admin_reply: t.adminReply ?? null,
            created_at: t.createdAt,
          })),
        ),
      );
    }
    if (state.uploads.length) {
      ops.push(
        client.from('uploads').upsert(
          state.uploads.map((u) => ({
            id: u.id,
            owner_id: u.ownerId,
            original_name: u.originalName,
            mime_type: u.mimeType,
            size_bytes: u.sizeBytes,
            purpose: u.purpose,
            created_at: u.createdAt,
          })),
        ),
      );
    }
    if (state.activityLogs.length) {
      ops.push(
        client.from('user_activity_logs').upsert(
          state.activityLogs.slice(0, 200).map((a) => ({
            id: a.id,
            user_id: a.userId,
            user_name: a.userName,
            user_email: a.userEmail ?? null,
            action: a.action,
            category: a.category,
            page: a.page,
            details: a.details,
            target_id: a.targetId ?? null,
            created_at: a.createdAt,
          })),
        ),
      );
    }
    ops.push(
      client.from('site_content').upsert({
        id: 1,
        announcement_banner: state.siteContent.announcementBanner,
        academic_integrity_notice: state.siteContent.academicIntegrityNotice,
        hero_subheadline: state.siteContent.heroSubheadline,
        updated_at: new Date().toISOString(),
      }),
    );
    if (state.adminCredential) {
      ops.push(
        client.from('admin_credentials').upsert({
          id: 1,
          email: state.adminCredential.email,
          password_hash: state.adminCredential.hash,
          password_salt: state.adminCredential.salt,
          claimed_at: state.adminCredential.claimedAt,
        }),
      );
    }

    const results = await Promise.all(ops);
    const failed = results.find((r) => r && r.error);
    if (failed?.error) {
      console.error('Supabase sync warning:', failed.error.message);
    }
  } catch (err) {
    console.error('Supabase sync failed:', err);
  }
}

export async function uploadFileToSupabaseStorage(
  storagePath: string,
  buffer: Buffer,
  contentType: string,
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  const bucket = getStorageBucketName();
  try {
    if (!bucketChecked) {
      bucketChecked = true;
      await client.storage.createBucket(bucket, { public: false }).catch(() => {});
    }
    const { error } = await client.storage.from(bucket).upload(storagePath, buffer, {
      contentType,
      upsert: true,
    });
    if (error) {
      console.error('Supabase storage upload error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Supabase storage upload failed:', err);
    return false;
  }
}

export async function downloadFileFromSupabaseStorage(
  storagePath: string,
): Promise<Buffer | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client.storage.from(getStorageBucketName()).download(storagePath);
    if (error || !data) return null;
    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch {
    return null;
  }
}
