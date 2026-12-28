'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  FileText,
  Download,
  Printer,
  BookOpen,
  Edit3,
  Layers,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Zap,
  FolderOpen,
  School,
  Info,
  ChevronDown,
  ChevronRight,
  X,
  ExternalLink,
  GraduationCap,
  BookMarked,
  ArrowRight,
  BarChart3,
  Menu,
  FileCheck,
  Users,
  ClipboardList,
  Wand2,
} from 'lucide-react';
import {
  PRIMARY_GRADES,
  LOWER_SECONDARY_GRADES,
  UPPER_SECONDARY_GRADES,
  getSubjectsForGrade,
} from '@/lib/curriculum';
import dynamic from 'next/dynamic';
import { AppSidebar } from '@/components/AppSidebar';
import { SchoolDashboardView, LevelGroupId } from '@/components/SchoolDashboardView';
import { SchoolLevelBrowserView } from '@/components/SchoolLevelBrowserView';
import { ExamStudioView } from '@/components/ExamStudioView';
import type { MeetingType } from '@/components/MeetingMinutesModal';
import { isSupabaseConnected } from '@/src/supabase/client';
import { retryChunkLoad } from '@/lib/dynamic-retry';

const ExamSkillStudioView = dynamic(
  () => retryChunkLoad(() => import('@/components/ExamSkillStudioView').then((m) => m.ExamSkillStudioView)),
  { ssr: false }
);
const GeneralInfoForm = dynamic(
  () => retryChunkLoad(() => import('@/components/GeneralInfoForm').then((m) => m.GeneralInfoForm)),
  { ssr: false }
);
const LessonSheetView = dynamic(
  () => retryChunkLoad(() => import('@/components/LessonSheetView').then((m) => m.LessonSheetView)),
  { ssr: false }
);
const WorkspaceFoldersView = dynamic(
  () => retryChunkLoad(() => import('@/components/WorkspaceFoldersView')),
  { ssr: false }
);
const PromptModal = dynamic(
  () => retryChunkLoad(() => import('@/components/PromptModal').then((m) => m.PromptModal)),
  { ssr: false }
);
const WorksheetModal = dynamic(
  () => retryChunkLoad(() => import('@/components/WorksheetModal').then((m) => m.WorksheetModal)),
  { ssr: false }
);
const PresetModal = dynamic(
  () => retryChunkLoad(() => import('@/components/PresetModal').then((m) => m.PresetModal)),
  { ssr: false }
);
const PrintPdfModal = dynamic(
  () => retryChunkLoad(() => import('@/components/PrintPdfModal').then((m) => m.PrintPdfModal)),
  { ssr: false }
);
const LessonFolderModal = dynamic(
  () => retryChunkLoad(() => import('@/components/LessonFolderModal').then((m) => m.LessonFolderModal)),
  { ssr: false }
);
const UserRoleSwitcherModal = dynamic(
  () => retryChunkLoad(() => import('@/components/UserRoleSwitcherModal').then((m) => m.UserRoleSwitcherModal)),
  { ssr: false }
);
const AdminDashboardModal = dynamic(
  () => retryChunkLoad(() => import('@/components/AdminDashboardModal').then((m) => m.AdminDashboardModal)),
  { ssr: false }
);
const SupabaseConnectModal = dynamic(
  () => retryChunkLoad(() => import('@/components/SupabaseConnectModal').then((m) => m.SupabaseConnectModal)),
  { ssr: false }
);
const GradeDocumentRepositoryModal = dynamic(
  () =>
    retryChunkLoad(() =>
      import('@/components/GradeDocumentRepositoryModal').then((m) => m.GradeDocumentRepositoryModal)
    ),
  { ssr: false }
);
const CurriculumStepWizardModal = dynamic(
  () =>
    retryChunkLoad(() =>
      import('@/components/CurriculumStepWizardModal').then((m) => m.CurriculumStepWizardModal)
    ),
  { ssr: false }
);
const MeetingMinutesModal = dynamic(
  () => retryChunkLoad(() => import('@/components/MeetingMinutesModal').then((m) => m.MeetingMinutesModal)),
  { ssr: false }
);
const QuestionBankModal = dynamic(
  () => retryChunkLoad(() => import('@/components/QuestionBankModal').then((m) => m.QuestionBankModal)),
  { ssr: false }
);
import {
  SKUN_NGS_MATH_7_SIEKMAO_PRESET,
  SKUN_NGS_PHYSICS_PRESET,
  SKUN_NGS_MATH_10_PRESET,
  COMPREHENSIVE_PRESETS,
  MATH_7_LINEAR_EQUATION_BALANCE_PRESET,
} from '@/lib/presets';
import { GradeResourceItem } from '@/lib/grade-resources';
import {
  LessonPlanData,
  TeacherInfo,
  LessonGeneralInfo,
  LessonDocumentFolder,
  LessonDocumentItem,
  LessonDocumentCategory,
} from '@/types/lesson-plan';
import { generateDefaultDocumentFolder } from '@/lib/lesson-folder';
import { UserProfile, ManagedLessonPlanRecord, PlanStatus } from '@/types/auth';
import {
  getAllUsers,
  saveAllUsers,
  getCurrentUser,
  setCurrentUserId,
  getAllManagedPlans,
  submitPlanForReview,
  reviewPlanStatus,
  DEFAULT_USERS,
  INITIAL_MANAGED_PLANS,
} from '@/lib/auth-storage';
import { generateStandaloneLessonPlanHTML, downloadFile } from '@/lib/export-html';
import { sanitizeLessonPlanData } from '@/lib/exam-math-verifier';
import { generatePedagogicalFallbackPlan } from '@/lib/pedagogical-generator';

export default function HomePage() {
  // Deterministic state initializations to guarantee SSR HTML matches initial client hydration
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [plan, setPlan] = useState<LessonPlanData>(MATH_7_LINEAR_EQUATION_BALANCE_PRESET);
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEFAULT_USERS[0]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>(DEFAULT_USERS);
  const [managedPlans, setManagedPlans] = useState<ManagedLessonPlanRecord[]>(INITIAL_MANAGED_PLANS);

  // Client-only hydration from localStorage after successful initial render
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedTheme = localStorage.getItem('krouplan_theme') as 'light' | 'dark' | null;
        if (savedTheme) {
          setTheme(savedTheme);
        } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
          setTheme('dark');
        }

        const saved = localStorage.getItem('krouplan_current_plan');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.generalInfo && parsed.teacherInfo) {
              const fullTitle = `${parsed.generalInfo.lessonTitle || ''} ${parsed.generalInfo.subTopic || ''} ${parsed.generalInfo.chapter || ''}`;
              const firstExQuestion = parsed.steps?.step3?.activities?.[0]?.exercise?.question || '';
              // Detect mismatch: Polynomial lesson but contains Grade 8 identities or Grade 7 number lines or Delta
              const isPolyLesson = fullTitle.includes('ពហុធា') || fullTitle.includes('អ័រនែ') || fullTitle.includes('ដឺក្រេនៃពហុធា');
              const hasMismatchedExercises =
                firstExQuestion.includes('(2x + 3)^2') ||
                firstExQuestion.includes("x'Ox") ||
                firstExQuestion.includes('\\Delta = b^2 - 4ac') ||
                firstExQuestion.includes('សមីការដឺក្រេទី២') ||
                firstExQuestion.includes('សួនច្បារ');

              if (isPolyLesson && hasMismatchedExercises) {
                const refreshed = generatePedagogicalFallbackPlan(parsed.teacherInfo, parsed.generalInfo);
                setPlan(sanitizeLessonPlanData(refreshed));
                localStorage.setItem('krouplan_current_plan', JSON.stringify(sanitizeLessonPlanData(refreshed)));
              } else {
                setPlan(sanitizeLessonPlanData(parsed));
              }
            }
          } catch {
            // ignore invalid JSON
          }
        }

        setAllUsers(getAllUsers());
        setCurrentUser(getCurrentUser());
        setManagedPlans(getAllManagedPlans());
      } catch {
        // ignore
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // Sync dark class on documentElement whenever theme changes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    try {
      localStorage.setItem('krouplan_theme', nextTheme);
    } catch {
      // ignore
    }
  };

  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'sheet' | 'form' | 'exam-studio' | 'exam-skill' | 'folders' | 'level-browser'>('dashboard');
  const [selectedLevelGroup, setSelectedLevelGroup] = useState<LevelGroupId | null>(null);
  const [examJumpTarget, setExamJumpTarget] = useState<{
    packageId: string;
    docTab: 'paper' | 'answer' | 'cards' | 'blueprint';
  } | null>(null);
  const [folderJumpId, setFolderJumpId] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [showPromptModal, setShowPromptModal] = useState<boolean>(false);
  const [showWorksheetModal, setShowWorksheetModal] = useState<boolean>(false);
  const [worksheetModalTab, setWorksheetModalTab] = useState<'worksheet' | 'materials'>('worksheet');
  const [showPresetModal, setShowPresetModal] = useState<boolean>(false);
  const [presetModalCategory, setPresetModalCategory] = useState<string>('all');
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showFolderModal, setShowFolderModal] = useState<boolean>(false);
  const [showDocumentRepositoryModal, setShowDocumentRepositoryModal] = useState<boolean>(false);
  const [repositoryInitialGrade, setRepositoryInitialGrade] = useState<string>('all');
  const [showCurriculumWizardModal, setShowCurriculumWizardModal] = useState<boolean>(false);
  const [showQuestionBankModal, setShowQuestionBankModal] = useState<boolean>(false);
  const [showMeetingModal, setShowMeetingModal] = useState<boolean>(false);
  const [meetingModalType, setMeetingModalType] = useState<MeetingType>('technical');
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Current Lesson Documents Folder
  const currentFolder: LessonDocumentFolder = useMemo(() => {
    return plan.documentFolder || generateDefaultDocumentFolder(plan);
  }, [plan]);

  // Admin and User Authentication / Role Management State
  const [showRoleSwitcherModal, setShowRoleSwitcherModal] = useState<boolean>(false);
  const [showAdminDashboardModal, setShowAdminDashboardModal] = useState<boolean>(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState<boolean>(false);

  // Current Lesson Plan Review Record
  const currentPlanRecord = useMemo(() => {
    return (
      managedPlans.find(
        (p) =>
          p.subject === plan.generalInfo.subject &&
          p.grade === plan.generalInfo.grade &&
          p.lessonTitle === plan.generalInfo.lessonTitle
      ) || null
    );
  }, [managedPlans, plan]);

  // Count pending reviews for Admin
  const pendingReviewCount = useMemo(() => {
    return managedPlans.filter((p) => p.status === 'submitted').length;
  }, [managedPlans]);

  // Save to localStorage
  const updatePlan = (newPlan: LessonPlanData) => {
    setPlan(newPlan);
    try {
      localStorage.setItem('krouplan_current_plan', JSON.stringify(newPlan));
    } catch {
      // ignore
    }
  };

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Auth & Role Handlers
  const handleSelectUser = (user: UserProfile) => {
    setCurrentUser(user);
    setCurrentUserId(user.id);
    if (user.role === 'user') {
      updatePlan({
        ...plan,
        teacherInfo: {
          ...plan.teacherInfo,
          teacherName: user.name,
          schoolName: user.schoolName || plan.teacherInfo.schoolName,
          phoneNumber: user.phoneNumber || plan.teacherInfo.phoneNumber,
        },
      });
    }
    showToast('info', `បានប្តូរទៅកាន់គណនី៖ ${user.name} (${user.role === 'admin' ? 'Admin នាយក' : 'User គ្រូ'})`);
  };

  const handleAddNewUser = (newUserData: Omit<UserProfile, 'id' | 'createdAt'>) => {
    const newUser: UserProfile = {
      ...newUserData,
      role: 'user',
      isPermanentAdmin: false,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    const saved = saveAllUsers([...allUsers, newUser]);
    setAllUsers(saved);
    const created = saved.find((u) => u.id === newUser.id) || newUser;
    handleSelectUser(created);
    showToast('success', `បានបង្កើត និងប្តូរទៅកាន់គណនី User៖ ${created.name} រួចរាល់!`);
  };

  const handleUpdateUsers = (updated: UserProfile[]) => {
    const prevAdmin = allUsers.find((u) => u.isPermanentAdmin || u.role === 'admin');
    const saved = saveAllUsers(updated);
    setAllUsers(saved);
    const found = saved.find((u) => u.id === currentUser.id) || saved[0];
    if (found) setCurrentUser(found);
    const nextAdmin = saved.find((u) => u.isPermanentAdmin || u.role === 'admin');
    if (prevAdmin && nextAdmin && prevAdmin.name !== nextAdmin.name) {
      showToast('success', `បានប្តូរឈ្មោះ Admin ទៅជា៖ ${nextAdmin.name}`);
    }
  };

  const handleRemoveUser = (userId: string) => {
    const target = allUsers.find((u) => u.id === userId);
    if (!target) return;
    if (target.isPermanentAdmin || target.role === 'admin') {
      showToast('error', 'មិនអាចលុបគណនី Admin បានទេ!');
      return;
    }
    const saved = saveAllUsers(allUsers.filter((u) => u.id !== userId));
    setAllUsers(saved);
    if (currentUser.id === userId) {
      const adminUser = saved.find((u) => u.isPermanentAdmin || u.role === 'admin') || saved[0];
      if (adminUser) {
        setCurrentUser(adminUser);
        setCurrentUserId(adminUser.id);
      }
    }
    showToast('success', `បានលុបគណនី User៖ ${target.name} រួចរាល់!`);
  };

  const handleSubmitPlanForReview = () => {
    submitPlanForReview(currentUser, plan);
    setManagedPlans(getAllManagedPlans());
    showToast('success', '🎉 បានដាក់ស្នើកិច្ចតែងការទៅកាន់នាយកសាលាដើម្បីត្រួតពិនិត្យ និងអនុម័ត!');
  };

  const handleReviewPlan = (planId: string, status: PlanStatus, feedback?: string) => {
    const reviewerName = currentUser.isPermanentAdmin
      ? `${currentUser.name} (Admin អចិន្ត្រៃយ៍)`
      : currentUser.name;
    reviewPlanStatus(planId, reviewerName, status, feedback);
    setManagedPlans(getAllManagedPlans());
    showToast('success', `✓ បានរក្សាទុកការត្រួតពិនិត្យ (${status === 'approved' ? 'បានអនុម័ត' : 'ស្នើសុំកែសម្រួល'}) រួចរាល់!`);
  };

  const handleUpdateTeacherInfo = (info: Partial<TeacherInfo>) => {
    updatePlan({
      ...plan,
      teacherInfo: { ...plan.teacherInfo, ...info },
    });
  };

  const handleUpdateGeneralInfo = (info: Partial<LessonGeneralInfo>) => {
    const newGeneralInfo = { ...plan.generalInfo, ...info };
    const shouldRegenerate =
      (info.grade !== undefined && info.grade !== plan.generalInfo.grade) ||
      (info.subject !== undefined && info.subject !== plan.generalInfo.subject) ||
      (info.chapter !== undefined && info.chapter !== plan.generalInfo.chapter) ||
      (info.lessonTitle !== undefined && info.lessonTitle !== plan.generalInfo.lessonTitle) ||
      (info.subTopic !== undefined && info.subTopic !== plan.generalInfo.subTopic);

    if (shouldRegenerate) {
      const refreshed = generatePedagogicalFallbackPlan(plan.teacherInfo, newGeneralInfo);
      updatePlan({
        ...refreshed,
        materials: plan.materials,
      });
    } else {
      updatePlan({
        ...plan,
        generalInfo: newGeneralInfo,
      });
    }
  };

  const handleUpdateFolder = (updatedFolder: LessonDocumentFolder) => {
    updatePlan({
      ...plan,
      documentFolder: updatedFolder,
    });
    showToast('success', `បានរក្សាទុកថតឯកសារមេរៀន (${updatedFolder.documents?.length || 0} ឯកសារ)`);
  };

  const handleOpenDocumentRepository = (grade?: string) => {
    setRepositoryInitialGrade(grade || 'all');
    setShowDocumentRepositoryModal(true);
  };

  const handleInsertContentToPlan = (type: 'objectives' | 'exercises' | 'materials', items: string[]) => {
    if (type === 'objectives') {
      updatePlan({
        ...plan,
        objectives: {
          ...plan.objectives,
          knowledge: [...plan.objectives.knowledge, ...items],
        },
      });
      showToast('success', `✓ បានបញ្ចូលវត្ថុបំណងចំនួន ${items.length} ចំណុចទៅក្នុងកិច្ចតែងការ!`);
    } else if (type === 'exercises') {
      updatePlan({
        ...plan,
        steps: {
          ...plan.steps,
          step4: {
            ...plan.steps.step4,
            exercises: [...(plan.steps.step4.exercises || []), ...items],
          },
        },
      });
      showToast('success', `✓ បានបញ្ចូលលំហាត់ចំនួន ${items.length} ទៅក្នុងជំហានទី៤ ពង្រឹងចំណេះដឹង!`);
    } else if (type === 'materials') {
      const existing = plan.materials.teacherMaterials || [];
      updatePlan({
        ...plan,
        materials: {
          ...plan.materials,
          teacherMaterials: [...existing, ...items],
        },
      });
      showToast('success', `✓ បានបញ្ចូលសម្ភារឧបទេសចំនួន ${items.length} មុខទៅក្នុងកិច្ចតែងការ!`);
    }
  };

  const handleAttachDocumentToPlan = (resource: GradeResourceItem) => {
    let cat: LessonDocumentCategory = 'reference';
    if (resource.type === 'textbook') cat = 'textbook';
    else if (resource.type === 'exercise_bank') cat = 'worksheet';
    else if (resource.type === 'teacher_guide') cat = 'curriculum';
    else if (resource.fileType === 'slide') cat = 'slide';

    const newDoc: LessonDocumentItem = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: resource.title,
      category: cat,
      categoryLabel: resource.publisher || 'ឯកសារជំនួយ',
      fileType: (resource.fileType === 'sheet' ? 'sheet' : resource.fileType === 'slide' ? 'slide' : resource.fileType === 'doc' ? 'doc' : resource.fileType === 'image' ? 'image' : 'pdf'),
      fileName: resource.fileName || `${resource.title}.${resource.fileType || 'pdf'}`,
      fileSize: resource.fileSize || 'ឯកសារភ្ជាប់',
      fileUrl: resource.fileData || resource.fileUrl || resource.description || '#',
      description: `ឯកសារជំនួយកិច្ចតែងការ (${resource.grade} • ${resource.subject}): ${resource.description}`,
      createdAt: new Date().toISOString().split('T')[0],
      uploadedAt: new Date().toISOString().split('T')[0],
    };

    const currentDocs = plan.documentFolder?.documents || [];
    const updatedDocs = [newDoc, ...currentDocs];
    const existingMaterials = plan.materials?.teacherMaterials || [];
    const newMaterial = `${resource.title} (${resource.grade} • ${resource.subject})`;
    const updatedMaterials = existingMaterials.includes(newMaterial) ? existingMaterials : [...existingMaterials, newMaterial];

    updatePlan({
      ...plan,
      documentFolder: {
        id: plan.documentFolder?.id || `folder-${Date.now()}`,
        folderName: plan.documentFolder?.folderName || `ថតឯកសារមេរៀន៖ ${plan.generalInfo.lessonTitle || 'ទូទៅ'}`,
        description: plan.documentFolder?.description || 'បណ្តុំឯកសារយោង និងធនធានជំនួយការបង្រៀន',
        documents: updatedDocs,
      },
      materials: {
        ...plan.materials,
        teacherMaterials: updatedMaterials,
      },
    });
    showToast('success', `🎉 បានភ្ជាប់ឯកសារ «${resource.title}» ជាឯកសារជំនួយក្នុងកិច្ចតែងការជោគជ័យ!`);
  };

  const handleWritePlanFromDocument = (resource: GradeResourceItem) => {
    const newGeneralInfo: LessonGeneralInfo = {
      ...plan.generalInfo,
      grade: resource.grade !== 'all' && resource.grade !== 'គ្រប់កម្រិតថ្នាក់' ? resource.grade : plan.generalInfo.grade,
      subject: resource.subject || plan.generalInfo.subject,
      lessonTitle: resource.title,
      subTopic: resource.description ? resource.description.slice(0, 60) : plan.generalInfo.subTopic,
    };
    const newPlan = generatePedagogicalFallbackPlan(plan.teacherInfo, newGeneralInfo);
    newPlan.materials = {
      ...newPlan.materials,
      teacherMaterials: Array.from(
        new Set([...(plan.materials.teacherMaterials || []), `${resource.title} (${resource.grade} • ${resource.subject})`])
      ),
    };
    updatePlan(newPlan);
    setActiveTab('sheet');
    setShowDocumentRepositoryModal(false);
    showToast('info', `📖 បានរៀបចំព័ត៌មានកិច្ចតែងការតាមឯកសារ៖ ${resource.title}`);
  };

  // Generate full plan using Gemini API with multi-model failover
  const handleGenerateAI = async () => {
    setIsGenerating(true);
    showToast('info', 'កំពុងបញ្ជូនទិន្នន័យទៅកាន់ AI ដើម្បីរៀបចំកិច្ចតែងការ...');
    try {
      const response = await fetch('/api/generate-lesson-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherInfo: plan.teacherInfo,
          generalInfo: plan.generalInfo,
          customPrompt,
        }),
      });

      const data = await response.json();
      if (data.success && data.lessonPlan) {
        updatePlan(data.lessonPlan);
        setActiveTab('sheet');
        if (data.isFallback) {
          showToast(
            'info',
            'កិច្ចតែងការបង្រៀនត្រូវបានរៀបចំរួចរាល់តាមស្តង់ដារក្រសួងអប់រំ (ម៉ាស៊ីន AI កំពុងផ្ទុកច្រើន 503)'
          );
        } else {
          showToast('success', 'កិច្ចតែងការបង្រៀនត្រូវបានបង្កើតដោយ AI ជោគជ័យ!');
        }
      } else {
        showToast(
          'error',
          data.error || 'ម៉ាស៊ីន AI កំពុងមានអ្នកប្រើប្រាស់ច្រើនបណ្តោះអាសន្ន។ សូមសាកល្បងចុចម្តងទៀត។'
        );
      }
    } catch (err: any) {
      console.warn('AI generate notice:', err?.message || err);
      showToast(
        'error',
        'ម៉ាស៊ីន AI កំពុងមានអ្នកប្រើប្រាស់ច្រើនបណ្តោះអាសន្ន (503)។ សូមសាកល្បងម្តងទៀត ឬជ្រើសរើសគំរូ។'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Enhance section with AI
  const handleEnhanceSection = async (
    sectionName: string,
    currentContent: string
  ): Promise<string | null> => {
    try {
      const response = await fetch('/api/enhance-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionName,
          currentContent,
          lessonContext: plan.generalInfo,
        }),
      });
      const data = await response.json();
      if (data.success && data.enhancedText) {
        showToast('success', `ផ្នែក "${sectionName}" ត្រូវបានកែលម្អដោយជោគជ័យ!`);
        return data.enhancedText;
      }
      return null;
    } catch (err: any) {
      console.warn('Enhance section notice:', err?.message || err);
      showToast('error', 'ម៉ាស៊ីន AI កំពុងមានអ្នកប្រើប្រាស់ច្រើនបណ្តោះអាសន្ន។');
      return null;
    }
  };

  // Instant HTML download
  const handleDownloadHtml = () => {
    const html = generateStandaloneLessonPlanHTML(plan);
    const filename = `កិច្ចតែងការ_${plan.generalInfo.subject}_${plan.generalInfo.grade}_${plan.generalInfo.subTopic.slice(0, 20)}.html`;
    downloadFile(html, filename, 'text/html');
    showToast('success', 'បានទាញយកឯកសារជា HTML ដោយជោគជ័យ! លោកគ្រូអ្នកគ្រូអាចបើកមើលបានភ្លាមៗ។');
  };

  const handlePrint = () => {
    if (activeTab !== 'sheet') {
      setActiveTab('sheet');
    }
    setShowPrintModal(true);
  };

  const handleApplyCurriculumLesson = (params: {
    grade: string;
    subject: string;
    chapter: string;
    lessonTitle: string;
    subTopic: string;
    keyConcepts?: string[];
    suggestedMaterials?: string[];
    objectives?: { knowledge: string[]; skills: string[]; attitude: string[] };
    referenceFile?: { name: string; type: string; size: string; page?: string };
    autoGenerateAI?: boolean;
  }) => {
    const newGeneralInfo: LessonGeneralInfo = {
      ...plan.generalInfo,
      grade: params.grade,
      subject: params.subject,
      chapter: params.chapter,
      lessonTitle: params.lessonTitle,
      subTopic: params.subTopic,
    };
    const updatedPlan: LessonPlanData = generatePedagogicalFallbackPlan(plan.teacherInfo, newGeneralInfo);
    if (params.objectives) {
      updatedPlan.objectives = params.objectives;
    }
    if (params.suggestedMaterials) {
      updatedPlan.materials = {
        ...updatedPlan.materials,
        teacherMaterials: params.suggestedMaterials,
      };
    }
    updatePlan(updatedPlan);
    showToast('success', `🎉 បានកំណត់មេរៀន៖ ${params.lessonTitle} (${params.subTopic})`);
    setShowCurriculumWizardModal(false);

    if (params.autoGenerateAI) {
      setActiveTab('sheet');
      handleGenerateAI();
    } else {
      setActiveTab('sheet');
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'} flex flex-col lg:flex-row font-khmer transition-colors duration-200`}>
      {/* 1. LEFT SIDEBAR MENU (Containing all features from the red box in functional order) */}
      <AppSidebar
        currentPlan={plan}
        onSelectPreset={(newPreset) => {
          updatePlan(newPreset);
          showToast('success', `បានផ្ទុកគំរូ៖ ${newPreset.generalInfo.subject} ${newPreset.generalInfo.grade} (${newPreset.teacherInfo.schoolName})`);
        }}
        onOpenPresetModal={() => setShowPresetModal(true)}
        onDownloadHtml={handleDownloadHtml}
        onPrint={handlePrint}
        onOpenPromptGuide={() => setShowPromptModal(true)}
        isGenerating={isGenerating}
        onGenerateClick={handleGenerateAI}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        currentUser={currentUser}
        pendingReviewCount={pendingReviewCount}
        currentPlanStatus={currentPlanRecord?.status || 'draft'}
        onOpenRoleSwitcher={() => setShowRoleSwitcherModal(true)}
        onOpenAdminDashboard={() => setShowAdminDashboardModal(true)}
        onSubmitPlanForReview={handleSubmitPlanForReview}
        onOpenSupabaseModal={() => setShowSupabaseModal(true)}
        isSupabaseConnected={isSupabaseConnected()}
        onOpenFolderModal={() => setShowFolderModal(true)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        selectedLevelGroup={selectedLevelGroup}
        onSelectLevelGroup={(groupId) => {
          setSelectedLevelGroup(groupId);
          setActiveTab('level-browser');
        }}
        onOpenDocumentRepository={handleOpenDocumentRepository}
        onOpenWorksheetModal={(tab) => {
          setWorksheetModalTab(tab || 'worksheet');
          setShowWorksheetModal(true);
        }}
        onSelectGrade={(grade) => {
          showToast('info', `បានជ្រើសរើស ${grade}`);
        }}
        onOpenCurriculumWizard={() => setShowCurriculumWizardModal(true)}
        onOpenQuestionBank={() => setShowQuestionBankModal(true)}
        onOpenMeetingModal={(type) => {
          setMeetingModalType(type);
          setShowMeetingModal(true);
        }}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* 2. MAIN CONTENT WRAPPER */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header with Hamburger Menu (< lg screens) */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#161d3f] text-white px-4 py-3 flex items-center justify-between border-b border-white/10 shadow-sm no-print">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
              title="បើកម៉ឺនុយខាងឆ្វេង"
            >
              <Menu className="w-5 h-5 text-amber-300" />
            </button>
            <span className="font-moul text-xs">គ្រូប្លែន MoEYS</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-amber-300 bg-black/40 px-2 py-0.5 rounded-lg border border-amber-400/30">
              {activeTab === 'dashboard'
                ? 'ផ្ទាំងដើម'
                : activeTab === 'sheet'
                ? 'កិច្ចតែងការ'
                : activeTab === 'exam-studio'
                ? 'វិញ្ញាសា & ប័ណ្ណសំណួរ'
                : activeTab === 'exam-skill'
                ? 'SKILL វិញ្ញាសាប្រឡង'
                : activeTab === 'folders'
                ? 'ថតឯកសារ'
                : activeTab === 'level-browser'
                ? 'រើសកម្រិតសាលា'
                : 'កែទិន្នន័យ'}
            </span>
          </div>
        </header>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 animate-bounce no-print">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold text-white ${
                toastMessage.type === 'success'
                  ? 'bg-emerald-600'
                  : toastMessage.type === 'info'
                  ? 'bg-sky-600'
                  : 'bg-red-600'
              }`}
            >
              {toastMessage.type === 'success' ? (
                <CheckCircle className="w-4 h-4 shrink-0" />
              ) : toastMessage.type === 'info' ? (
                <Info className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{toastMessage.text}</span>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 w-full p-4 sm:p-6 lg:p-8">
        {/* Unified Workspace Navigation & Quick Tools Bar */}
        <section
          aria-label="របាររុករក និងឧបករណ៍រហ័ស"
          className="mb-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden no-print transition-colors duration-200"
        >
          {/* Row 1: Primary Workspace Tabs (Single-Line, Equal Columns) */}
          <div className="p-2 bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                title="ផ្ទាំងដើម (Dashboard UX/UI)"
                className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  activeTab === 'dashboard'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'dashboard' ? 'text-amber-300' : 'text-indigo-500 dark:text-indigo-400'
                  }`}
                />
                <span className="truncate">ផ្ទាំងដើម (Dashboard)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sheet')}
                title="ទិដ្ឋភាពកិច្ចតែងការ (A4 Sheet Preview)"
                className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  activeTab === 'sheet'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span className="truncate">ទិដ្ឋភាពកិច្ចតែងការ (A4)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('form')}
                title="កែទិន្នន័យ & វិធីសាស្ត្រ (Setup Form)"
                className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  activeTab === 'form'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Edit3 className="w-4 h-4 shrink-0" />
                <span className="truncate">កែទិន្នន័យ & វិធីសាស្ត្រ</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('exam-studio')}
                title="វិញ្ញាសា ប័ណ្ណសំណួរ & គម្រោង"
                className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  activeTab === 'exam-studio'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span className="truncate">វិញ្ញាសា ប័ណ្ណសំណួរ & គម្រោង</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('exam-skill')}
                title="SKILL បង្កើតវិញ្ញាសាប្រឡងគ្រប់កម្រិត និងគ្រប់មុខវិជ្ជា"
                className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  activeTab === 'exam-skill'
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                    : 'text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                }`}
              >
                <Wand2
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'exam-skill' ? 'text-amber-300' : 'text-violet-600 dark:text-violet-400'
                  }`}
                />
                <span className="truncate">SKILL វិញ្ញាសាប្រឡង</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFolderJumpId(null);
                  setActiveTab('folders');
                }}
                title="ថតឯកសារ (Folder) សម្រាប់សរសេរកិច្ចតែងការ និងធ្វើវិញ្ញាសាប្រឡង"
                className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  activeTab === 'folders'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FolderOpen
                  className={`w-4 h-4 shrink-0 ${
                    activeTab === 'folders' ? 'text-slate-950' : 'text-amber-500 dark:text-amber-400'
                  }`}
                />
                <span className="truncate">ថតឯកសារ (Folder)</span>
              </button>
            </div>
          </div>

          {/* Row 2: Quick Action Tools (Uniform Responsive Grid) */}
          <div className="p-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
              <button
                type="button"
                onClick={() => {
                  setWorksheetModalTab('worksheet');
                  setShowWorksheetModal(true);
                }}
                title="បង្កើតសន្លឹកកិច្ចការសិស្ស"
                className="flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50/80 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span className="truncate">សន្លឹកកិច្ចការសិស្ស</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setWorksheetModalTab('materials');
                  setShowWorksheetModal(true);
                }}
                title="បង្កើតសម្ភារៈឧបទេស"
                className="flex items-center justify-center gap-2 px-3 py-2 bg-emerald-50/80 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0"
              >
                <Layers className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="truncate">សម្ភារៈឧបទេស</span>
              </button>

              <button
                type="button"
                onClick={() => setShowQuestionBankModal(true)}
                title="ធនាគារសំណួរ និងម៉ាស៊ីនបង្កើតវិញ្ញាសាតេស្ត/ប្រឡងតាមកម្រិត Bloom's Taxonomy ទាំង ៦"
                className="flex items-center justify-center gap-2 px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs whitespace-nowrap min-w-0"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span className="truncate">ធនាគារសំណួរ · Bloom 6</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMeetingModalType('technical');
                  setShowMeetingModal(true);
                }}
                title="បើកមើលកំណត់ហេតុប្រជុំបច្ចេកទេស (MoEYS Technical Meeting Minutes)"
                className="flex items-center justify-center gap-2 px-3 py-2 bg-sky-50/80 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0"
              >
                <FileCheck className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                <span className="truncate">ប្រជុំបច្ចេកទេស</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMeetingModalType('parents');
                  setShowMeetingModal(true);
                }}
                title="បើកមើលកំណត់ហេតុប្រជុំជួបអាណាព្យាបាលសិស្ស (Parent-Teacher Meeting Minutes)"
                className="flex items-center justify-center gap-2 px-3 py-2 bg-amber-50/80 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0"
              >
                <Users className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate">ប្រជុំអាណាព្យាបាល</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPromptModal(true)}
                title="មើល Prompt គំរូ"
                className="flex items-center justify-center gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-w-0"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
                <span className="truncate">មើល Prompt គំរូ</span>
              </button>
            </div>
          </div>
        </section>

        {/* Tab 0: School UX/UI Dashboard (modeled after reference image with Grade 7-12 icons) */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <SchoolDashboardView
              onSelectGrade={(grade) => {
                showToast('info', `បានជ្រើសរើស ${grade} • បង្ហាញស្ថិតិ និងគម្រោងមេរៀន`);
              }}
              onSelectPreset={(presetPlan) => {
                updatePlan(presetPlan);
                setActiveTab('sheet');
                showToast('success', `បានផ្ទុកគំរូមេរៀន៖ ${presetPlan.generalInfo.lessonTitle}`);
              }}
              onNavigateToTab={(tab) => setActiveTab(tab)}
              allUsers={allUsers}
              managedPlans={managedPlans}
              currentPlan={plan}
              onOpenDocumentRepository={handleOpenDocumentRepository}
              onOpenPresetModal={() => setShowPresetModal(true)}
              onOpenCurriculumWizard={() => setShowCurriculumWizardModal(true)}
            />
          </div>
        )}

        {/* Tab 0b: Sequential Right-Side School Level Browser (Level -> Grade -> Subject -> Chapter -> Lesson) */}
        {activeTab === 'level-browser' && (
          <div className="space-y-6">
            <SchoolLevelBrowserView
              key={selectedLevelGroup || 'none'}
              selectedLevelGroup={selectedLevelGroup}
              onChangeLevelGroup={setSelectedLevelGroup}
              onSelectGrade={(grade) => {
                showToast('info', `បានជ្រើសរើស ${grade}`);
              }}
              onApplyLesson={handleApplyCurriculumLesson}
              onSelectPreset={(presetPlan) => {
                updatePlan(presetPlan);
                setActiveTab('sheet');
                showToast('success', `បានផ្ទុកគំរូមេរៀន៖ ${presetPlan.generalInfo.lessonTitle}`);
              }}
              onOpenDocumentRepository={handleOpenDocumentRepository}
              onBackToDashboard={() => {
                setSelectedLevelGroup(null);
                setActiveTab('dashboard');
              }}
            />
          </div>
        )}

        {/* Tab 1: Live Interactive A4 Sheet View */}
        {activeTab === 'sheet' && (
          <div className="space-y-6">
            <LessonSheetView
              plan={plan}
              onUpdatePlan={updatePlan}
              onEnhanceSection={handleEnhanceSection}
              onOpenPrintModal={() => setShowPrintModal(true)}
              onOpenWorksheetModal={(tab) => {
                setWorksheetModalTab(tab || 'worksheet');
                setShowWorksheetModal(true);
              }}
              onOpenFolderModal={() => setShowFolderModal(true)}
              onOpenDocumentRepository={handleOpenDocumentRepository}
              onOpenWorkspaceFolders={(folderId) => {
                setFolderJumpId(folderId || null);
                setActiveTab('folders');
              }}
              currentUser={currentUser}
              planRecord={currentPlanRecord}
              onSubmitForReview={handleSubmitPlanForReview}
              onApprovePlan={(feedback) => {
                if (currentPlanRecord) {
                  handleReviewPlan(currentPlanRecord.id, 'approved', feedback);
                } else {
                  const rec = submitPlanForReview(currentUser, plan);
                  handleReviewPlan(rec.id, 'approved', feedback);
                }
              }}
            />
          </div>
        )}

        {/* Tab 2: General Info & Methodology Form */}
        {activeTab === 'form' && (
          <div className="space-y-6">
            <GeneralInfoForm
              plan={plan}
              onChangeTeacherInfo={handleUpdateTeacherInfo}
              onChangeGeneralInfo={handleUpdateGeneralInfo}
              onChangeObjectives={(objectives) =>
                updatePlan({ ...plan, objectives: { ...plan.objectives, ...objectives } })
              }
              onChangeTeachingMaterials={(materials) =>
                updatePlan({ ...plan, materials })
              }
              customPrompt={customPrompt}
              setCustomPrompt={setCustomPrompt}
              onGenerate={handleGenerateAI}
              isGenerating={isGenerating}
              onLoadPreset={(preset) => {
                updatePlan(preset);
                showToast('success', `បានផ្ទុក៖ ${preset.generalInfo.subject} ${preset.generalInfo.grade}`);
              }}
              onOpenPresetModal={() => setShowPresetModal(true)}
            />
          </div>
        )}

        {/* Tab 3: Official MoEYS Exam, Answer Key, 11-Column Blueprint & Question Cards Studio */}
        {activeTab === 'exam-studio' && (
          <div className="space-y-6">
            <ExamStudioView
              teacherInfo={plan.teacherInfo}
              defaultGrade={plan.generalInfo.grade}
              defaultSubject={plan.generalInfo.subject}
              initialPackageId={examJumpTarget?.packageId || null}
              initialDocTab={examJumpTarget?.docTab}
              onOpenFolders={(folderId) => {
                setFolderJumpId(folderId || null);
                setActiveTab('folders');
              }}
              onNotify={showToast}
            />
          </div>
        )}

        {/* Tab 3B: All-Levels & All-Subjects Exam SKILL Studio */}
        {activeTab === 'exam-skill' && (
          <div className="space-y-6">
            <ExamSkillStudioView
              teacherInfo={plan.teacherInfo}
              defaultGrade={plan.generalInfo.grade}
              defaultSubject={plan.generalInfo.subject}
              onOpenFolders={(folderId) => {
                setFolderJumpId(folderId || null);
                setActiveTab('folders');
              }}
              onOpenExamStudio={() => {
                setExamJumpTarget(null);
                setActiveTab('exam-studio');
              }}
              onNotify={showToast}
            />
          </div>
        )}

        {/* Tab 4: Dedicated Document Folders for Lesson Plan Writing & Exam Preparation */}
        {activeTab === 'folders' && (
          <div className="space-y-6">
            <WorkspaceFoldersView
              key={folderJumpId || 'folders-home'}
              initialFolderId={folderJumpId}
              onOpenLessonEditor={() => setActiveTab('form')}
              onOpenExamStudio={() => {
                setExamJumpTarget(null);
                setActiveTab('exam-studio');
              }}
              onOpenExamFile={(packageId, docTab) => {
                setExamJumpTarget({ packageId, docTab });
                setActiveTab('exam-studio');
              }}
              onOpenSavedLessonPlan={(savedPlan) => {
                updatePlan(savedPlan);
                setActiveTab('sheet');
                showToast(
                  'success',
                  `បានបើកកិច្ចតែងការ៖ ${savedPlan.generalInfo.lessonTitle} (${savedPlan.generalInfo.grade})`
                );
              }}
              onApplyLesson={handleApplyCurriculumLesson}
              onNotify={showToast}
            />
          </div>
        )}
      </main>

      {/* Footer (Hidden in print) */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-6 mt-12 text-center text-xs text-slate-500 dark:text-slate-400 no-print transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-moul text-slate-800 dark:text-slate-200">គ្រូប្លែន (KrouPlan)</span>
            <span>— គាំទ្រគ្រូបង្រៀនកម្ពុជាគ្រប់កម្រិតសិក្សា (បឋមសិក្សា អនុវិទ្យាល័យ និងវិទ្យាល័យ)</span>
          </div>
          <div>ស្តង់ដារ ៥ ជំហាន ក្រសួងអប់រំ យុវជន និងកីឡា (MoEYS)</div>
        </div>
      </footer>
      </div>

      {/* Modals (mounted on demand for low memory footprint) */}
      {showPrintModal && (
        <PrintPdfModal
          isOpen={showPrintModal}
          onClose={() => setShowPrintModal(false)}
          plan={plan}
        />
      )}

      {showPresetModal && (
        <PresetModal
          isOpen={showPresetModal}
          initialCategory={presetModalCategory}
          onClose={() => setShowPresetModal(false)}
          onSelectPreset={(newPreset) => {
            updatePlan(newPreset);
            showToast('success', `បានផ្ទុកគំរូ៖ ${newPreset.generalInfo.subject} ${newPreset.generalInfo.grade}`);
          }}
          currentPlanId={plan.id}
        />
      )}

      {showPromptModal && (
        <PromptModal
          isOpen={showPromptModal}
          onClose={() => setShowPromptModal(false)}
          plan={plan}
        />
      )}

      {showWorksheetModal && (
        <WorksheetModal
          isOpen={showWorksheetModal}
          onClose={() => setShowWorksheetModal(false)}
          plan={plan}
          onUpdatePlan={updatePlan}
          initialTab={worksheetModalTab}
        />
      )}

      {/* Lesson Documents Folder Modal */}
      {showFolderModal && (
        <LessonFolderModal
          isOpen={showFolderModal}
          onClose={() => setShowFolderModal(false)}
          folder={currentFolder}
          plan={plan}
          onUpdateFolder={handleUpdateFolder}
        />
      )}

      {/* User Role Switcher Modal */}
      {showRoleSwitcherModal && (
        <UserRoleSwitcherModal
          isOpen={showRoleSwitcherModal}
          onClose={() => setShowRoleSwitcherModal(false)}
          currentUser={currentUser}
          allUsers={allUsers}
          onSelectUser={handleSelectUser}
          onAddNewUser={handleAddNewUser}
          onUpdateUsers={handleUpdateUsers}
          onRemoveUser={handleRemoveUser}
        />
      )}

      {/* Admin Dashboard Modal */}
      {showAdminDashboardModal && (
        <AdminDashboardModal
          isOpen={showAdminDashboardModal}
          onClose={() => setShowAdminDashboardModal(false)}
          currentUser={currentUser}
          allUsers={allUsers}
          managedPlans={managedPlans}
          onReviewPlan={handleReviewPlan}
          onSelectPlanToView={(viewPlan) => {
            updatePlan(viewPlan);
            showToast('info', `បានបើកកិច្ចតែងការ៖ ${viewPlan.generalInfo.lessonTitle}`);
          }}
          onUpdateUsers={handleUpdateUsers}
          onRemoveUser={handleRemoveUser}
          onOpenSupabaseModal={() => setShowSupabaseModal(true)}
        />
      )}

      {/* Supabase Connection & Vercel Modal */}
      {showSupabaseModal && (
        <SupabaseConnectModal
          isOpen={showSupabaseModal}
          onClose={() => setShowSupabaseModal(false)}
          currentPlan={plan}
          currentUser={currentUser}
          onSyncPlansToLocal={(syncedPlans) => {
            setManagedPlans(syncedPlans);
            showToast('success', `🎉 បាន Sync កិច្ចតែងការសរុប ${syncedPlans.length} ពី Supabase ជោគជ័យ!`);
          }}
        />
      )}

      {/* MoEYS Textbooks & Grade-Level Documents Repository Modal */}
      {showDocumentRepositoryModal && (
        <GradeDocumentRepositoryModal
          isOpen={showDocumentRepositoryModal}
          onClose={() => setShowDocumentRepositoryModal(false)}
          initialGrade={repositoryInitialGrade}
          onApplyPreset={(newPreset) => {
            updatePlan(newPreset);
            setActiveTab('sheet');
            showToast('success', `🎉 បានផ្ទុកកិច្ចតែងការគំរូ MoEYS៖ ${newPreset.generalInfo.lessonTitle} (${newPreset.generalInfo.grade})`);
          }}
          onInsertContentToPlan={handleInsertContentToPlan}
          onAttachDocumentToPlan={handleAttachDocumentToPlan}
          onWritePlanFromDocument={handleWritePlanFromDocument}
        />
      )}

      {/* 5-Step Curriculum Cascade Picker Modal ("មុននិងចាប់ផ្ដើមកិច្ចតែងការ...") */}
      {showCurriculumWizardModal && (
        <CurriculumStepWizardModal
          isOpen={showCurriculumWizardModal}
          onClose={() => setShowCurriculumWizardModal(false)}
          currentGrade={plan.generalInfo.grade}
          currentSubject={plan.generalInfo.subject}
          currentChapter={plan.generalInfo.chapter}
          currentLessonTitle={plan.generalInfo.lessonTitle}
          currentSubTopic={plan.generalInfo.subTopic}
          onApplyLesson={handleApplyCurriculumLesson}
        />
      )}

      {/* Official Meeting Minutes Modal (MoEYS Standard & Hun Sen Skun High School Math Technical) */}
      {showMeetingModal && (
        <MeetingMinutesModal
          isOpen={showMeetingModal}
          onClose={() => setShowMeetingModal(false)}
          initialType={meetingModalType}
          schoolName={plan.teacherInfo.schoolName || 'វិទ្យាល័យ ហ៊ុន សែន ស្គន់'}
        />
      )}

      {/* Question Bank & Exam Paper Builder (Bloom's Taxonomy 6 Levels) */}
      {showQuestionBankModal && (
        <QuestionBankModal
          isOpen={showQuestionBankModal}
          onClose={() => setShowQuestionBankModal(false)}
          initialSubject={plan.generalInfo.subject}
          initialGrade={plan.generalInfo.grade}
        />
      )}
    </div>
  );
}
