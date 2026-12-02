'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  FileText,
  UploadCloud,
  Link as LinkIcon,
  StickyNote,
  Search,
  Trash2,
  Download,
  Eye,
  X,
  Plus,
  Edit3,
  Check,
  ArrowRightLeft,
  ClipboardList,
  BookOpen,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  Award,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  WorkspaceFolder,
  WorkspaceFolderFile,
  FolderDomain,
  FolderAccent,
  WorkspaceFileType,
  ExamAutoDocTab,
  DEFAULT_WORKSPACE_FOLDERS,
  loadWorkspaceFolders,
  saveWorkspaceFolders,
  saveWorkspaceFileBinary,
  loadWorkspaceFileBinary,
  deleteWorkspaceFileBinary,
} from '@/lib/workspace-folders';
import { toKhmerDigits } from '@/types/exam';

const PdfCanvasViewer = dynamic(() => import('@/components/PdfCanvasViewer'), {
  ssr: false,
});

interface WorkspaceFoldersViewProps {
  initialFolderId?: string | null;
  onOpenLessonEditor?: () => void;
  onOpenExamStudio?: () => void;
  onOpenExamFile?: (examPackageId: string, docTab: ExamAutoDocTab) => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
}

const ACCENT_STYLES: Record<
  FolderAccent,
  { iconBg: string; borderActive: string; badge: string }
> = {
  emerald: {
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
    borderActive: 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35',
    badge: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300',
  },
  sky: {
    iconBg: 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
    borderActive: 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/35',
    badge: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300',
  },
  indigo: {
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
    borderActive: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/35',
    badge: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300',
  },
  amber: {
    iconBg: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
    borderActive: 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/35',
    badge: 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300',
  },
  navy: {
    iconBg: 'bg-[#152552]/10 dark:bg-blue-950/60 text-[#152552] dark:text-blue-300',
    borderActive: 'border-[#152552] dark:border-amber-400 bg-slate-100/90 dark:bg-[#162244]',
    badge: 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200',
  },
  rose: {
    iconBg: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300',
    borderActive: 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/35',
    badge: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300',
  },
};

const GRADE_OPTIONS = [
  'គ្រប់កម្រិតថ្នាក់',
  'ថ្នាក់ទី៧',
  'ថ្នាក់ទី៨',
  'ថ្នាក់ទី៩',
  'ថ្នាក់ទី១០',
  'ថ្នាក់ទី១១',
  'ថ្នាក់ទី១២',
  'ថ្នាក់ទី៧ – ទី១២',
];

const SUBJECT_OPTIONS = [
  'គ្រប់មុខវិជ្ជា',
  'គណិតវិទ្យា',
  'រូបវិទ្យា',
  'គីមីវិទ្យា',
  'ជីវវិទ្យា',
  'ភាសាខ្មែរ / អំណាន',
  'វិទ្យាសាស្ត្រទូទៅ',
  'គរុកោសល្យស្តង់ដារ',
];

function detectFileTypeFromName(fileName: string): WorkspaceFileType {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return 'pdf';
  if (['doc', 'docx'].includes(ext)) return 'doc';
  if (['ppt', 'pptx'].includes(ext)) return 'slide';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'sheet';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) return 'image';
  return 'doc';
}

function getFileTypeMeta(type: WorkspaceFileType): { label: string; colorClass: string } {
  switch (type) {
    case 'pdf':
      return {
        label: 'PDF',
        colorClass: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      };
    case 'doc':
      return {
        label: 'Word',
        colorClass: 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
      };
    case 'slide':
      return {
        label: 'Slide',
        colorClass: 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      };
    case 'sheet':
      return {
        label: 'Excel',
        colorClass: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      };
    case 'image':
      return {
        label: 'រូបភាព',
        colorClass: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      };
    case 'link':
      return {
        label: 'តំណភ្ជាប់',
        colorClass: 'bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
      };
    case 'note':
    default:
      return {
        label: 'កំណត់ត្រា',
        colorClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      };
  }
}

function renderFileTypeIcon(type: WorkspaceFileType) {
  switch (type) {
    case 'pdf':
      return <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
    case 'slide':
      return <Presentation className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
    case 'sheet':
      return <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    case 'image':
      return <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    case 'link':
      return <LinkIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />;
    case 'note':
      return <StickyNote className="w-4 h-4 text-slate-600 dark:text-slate-300" />;
    case 'doc':
    default:
      return <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
  }
}

export default function WorkspaceFoldersView({
  initialFolderId,
  onOpenLessonEditor,
  onOpenExamStudio,
  onOpenExamFile,
  onNotify,
}: WorkspaceFoldersViewProps) {
  const [folders, setFolders] = useState<WorkspaceFolder[]>(() => loadWorkspaceFolders());
  const [activeFolderId, setActiveFolderId] = useState<string>(() => {
    const loaded = loadWorkspaceFolders();
    if (initialFolderId && loaded.some((f) => f.id === initialFolderId)) {
      return initialFolderId;
    }
    return loaded[0]?.id || DEFAULT_WORKSPACE_FOLDERS[0].id;
  });
  const [domainFilter, setDomainFilter] = useState<'all' | FolderDomain>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!initialFolderId) return;
    const timer = setTimeout(() => {
      const latest = loadWorkspaceFolders();
      setFolders(latest);
      if (latest.some((f) => f.id === initialFolderId)) {
        setActiveFolderId(initialFolderId);
        setSearchQuery('');
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [initialFolderId]);

  // Create Folder Modal State
  const [showCreateFolderModal, setShowCreateFolderModal] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>('');
  const [newFolderDomain, setNewFolderDomain] = useState<FolderDomain>('lesson_plan');
  const [newFolderGrade, setNewFolderGrade] = useState<string>('គ្រប់កម្រិតថ្នាក់');
  const [newFolderSubject, setNewFolderSubject] = useState<string>('គណិតវិទ្យា');
  const [newFolderAccent, setNewFolderAccent] = useState<FolderAccent>('amber');
  const [newFolderDesc, setNewFolderDesc] = useState<string>('');

  // Rename Folder Inline State
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);

  // Add File Modal State
  const [showAddFileModal, setShowAddFileModal] = useState<boolean>(false);
  const [addFileMode, setAddFileMode] = useState<'upload' | 'link' | 'note'>('upload');
  const [newFileTitle, setNewFileTitle] = useState<string>('');
  const [newFileGrade, setNewFileGrade] = useState<string>('គ្រប់កម្រិតថ្នាក់');
  const [newFileSubject, setNewFileSubject] = useState<string>('គណិតវិទ្យា');
  const [newFileUrl, setNewFileUrl] = useState<string>('');
  const [newFileNotes, setNewFileNotes] = useState<string>('');
  const [pendingUpload, setPendingUpload] = useState<{
    name: string;
    size: string;
    type: WorkspaceFileType;
    dataUrl: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview Modal State
  const [previewFile, setPreviewFile] = useState<WorkspaceFolderFile | null>(null);
  const [previewBinaryUrl, setPreviewBinaryUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState<boolean>(false);

  // Move / Delete File inline controls
  const [movingFileId, setMovingFileId] = useState<string | null>(null);
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<string | null>(null);

  const persistFolders = (next: WorkspaceFolder[]) => {
    setFolders(next);
    saveWorkspaceFolders(next);
  };

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) || folders[0],
    [folders, activeFolderId]
  );

  const lessonPlanFolders = useMemo(
    () => folders.filter((f) => f.domain === 'lesson_plan'),
    [folders]
  );
  const examPrepFolders = useMemo(
    () => folders.filter((f) => f.domain === 'exam_prep'),
    [folders]
  );

  const totalFilesCount = useMemo(
    () => folders.reduce((sum, f) => sum + f.files.length, 0),
    [folders]
  );
  const lessonFilesCount = useMemo(
    () => lessonPlanFolders.reduce((sum, f) => sum + f.files.length, 0),
    [lessonPlanFolders]
  );
  const examFilesCount = useMemo(
    () => examPrepFolders.reduce((sum, f) => sum + f.files.length, 0),
    [examPrepFolders]
  );

  const visibleFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return activeFolder ? activeFolder.files.map((file) => ({ file, folder: activeFolder })) : [];
    }
    // Global search across all visible folders when query is entered
    const pool =
      domainFilter === 'all'
        ? folders
        : folders.filter((f) => f.domain === domainFilter);
    const results: { file: WorkspaceFolderFile; folder: WorkspaceFolder }[] = [];
    for (const f of pool) {
      for (const file of f.files) {
        if (
          file.title.toLowerCase().includes(q) ||
          (file.fileName && file.fileName.toLowerCase().includes(q)) ||
          (file.notes && file.notes.toLowerCase().includes(q)) ||
          (file.grade && file.grade.toLowerCase().includes(q)) ||
          (file.subject && file.subject.toLowerCase().includes(q)) ||
          f.name.toLowerCase().includes(q)
        ) {
          results.push({ file, folder: f });
        }
      }
    }
    return results;
  }, [activeFolder, folders, domainFilter, searchQuery]);

  // Handle Create Folder
  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const created: WorkspaceFolder = {
      id: `folder-custom-${Date.now()}`,
      name: newFolderName.trim(),
      domain: newFolderDomain,
      description:
        newFolderDesc.trim() ||
        (newFolderDomain === 'lesson_plan'
          ? 'ថតឯកសារជំនួយសម្រាប់រៀបចំកិច្ចតែងការបង្រៀន'
          : 'ថតឯកសារជំនួយសម្រាប់រៀបចំវិញ្ញាសាប្រឡង'),
      grade: newFolderGrade,
      subject: newFolderSubject,
      accent: newFolderAccent,
      isDefault: false,
      createdAt: new Date().toISOString().slice(0, 10),
      files: [],
    };
    const next = [...folders, created];
    persistFolders(next);
    setActiveFolderId(created.id);
    setDomainFilter('all');
    setShowCreateFolderModal(false);
    setNewFolderName('');
    setNewFolderDesc('');
    onNotify?.('success', `បានបង្កើត Folder ថ្មី «${created.name}» រួចរាល់!`);
  };

  // Handle Rename Folder
  const handleSaveRename = (folderId: string) => {
    if (!renameValue.trim()) {
      setRenamingFolderId(null);
      return;
    }
    const next = folders.map((f) =>
      f.id === folderId ? { ...f, name: renameValue.trim() } : f
    );
    persistFolders(next);
    setRenamingFolderId(null);
    onNotify?.('success', 'បានកែឈ្មោះ Folder រួចរាល់!');
  };

  // Handle Delete Folder
  const handleDeleteFolder = async (folder: WorkspaceFolder) => {
    for (const file of folder.files) {
      if (file.hasIndexedDbFile) {
        await deleteWorkspaceFileBinary(file.id);
      }
    }
    const next = folders.filter((f) => f.id !== folder.id);
    persistFolders(next);
    if (activeFolderId === folder.id && next.length > 0) {
      setActiveFolderId(next[0].id);
    }
    setConfirmDeleteFolderId(null);
    onNotify?.('info', `បានលុប Folder «${folder.name}» រួចរាល់`);
  };

  // Process Selected Upload File
  const processFile = (file: File) => {
    const sizeMB = file.size / (1024 * 1024);
    const sizeStr = sizeMB >= 1 ? `${sizeMB.toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const detectedType = detectFileTypeFromName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPendingUpload({
        name: file.name,
        size: sizeStr,
        type: detectedType,
        dataUrl,
      });
      if (!newFileTitle.trim()) {
        setNewFileTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle Save File into Active Folder
  const handleSaveNewFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFolder) return;
    if (!newFileTitle.trim()) return;

    const newId = `wf-file-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let fileType: WorkspaceFileType = 'note';
    let fileName: string | undefined;
    let fileSize: string | undefined = 'កំណត់ត្រា';
    let fileUrl: string | undefined;
    let hasIndexedDbFile = false;

    if (addFileMode === 'upload' && pendingUpload) {
      fileType = pendingUpload.type;
      fileName = pendingUpload.name;
      fileSize = pendingUpload.size;
      const saved = await saveWorkspaceFileBinary(newId, pendingUpload.dataUrl, pendingUpload.name);
      hasIndexedDbFile = saved;
    } else if (addFileMode === 'link') {
      fileType = 'link';
      fileUrl = newFileUrl.trim();
      fileSize = 'តំណភ្ជាប់អនឡាញ';
    }

    const newItem: WorkspaceFolderFile = {
      id: newId,
      title: newFileTitle.trim(),
      fileType,
      fileName,
      fileSize,
      fileUrl,
      hasIndexedDbFile,
      grade: newFileGrade,
      subject: newFileSubject,
      notes: newFileNotes.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const next = folders.map((f) =>
      f.id === activeFolder.id ? { ...f, files: [newItem, ...f.files] } : f
    );
    persistFolders(next);
    setShowAddFileModal(false);
    setNewFileTitle('');
    setNewFileUrl('');
    setNewFileNotes('');
    setPendingUpload(null);
    onNotify?.('success', `បានបញ្ចូលឯកសារ «${newItem.title}» ទៅក្នុង Folder «${activeFolder.name}» រួចរាល់!`);
  };

  // Handle Delete File
  const handleDeleteFile = async (folderId: string, file: WorkspaceFolderFile) => {
    if (file.hasIndexedDbFile) {
      await deleteWorkspaceFileBinary(file.id);
    }
    const next = folders.map((f) =>
      f.id === folderId
        ? { ...f, files: f.files.filter((item) => item.id !== file.id) }
        : f
    );
    persistFolders(next);
    setConfirmDeleteFileId(null);
    if (previewFile?.id === file.id) {
      setPreviewFile(null);
      setPreviewBinaryUrl(null);
    }
    onNotify?.('info', `បានដកឯកសារ «${file.title}» ចេញពី Folder`);
  };

  // Handle Move File to Another Folder
  const handleMoveFile = (fromFolderId: string, toFolderId: string, file: WorkspaceFolderFile) => {
    if (fromFolderId === toFolderId) {
      setMovingFileId(null);
      return;
    }
    const targetFolder = folders.find((f) => f.id === toFolderId);
    const next = folders.map((f) => {
      if (f.id === fromFolderId) {
        return { ...f, files: f.files.filter((it) => it.id !== file.id) };
      }
      if (f.id === toFolderId) {
        return { ...f, files: [file, ...f.files] };
      }
      return f;
    });
    persistFolders(next);
    setMovingFileId(null);
    onNotify?.('success', `បានផ្លាស់ទី «${file.title}» ទៅ Folder «${targetFolder?.name || ''}» រួចរាល់!`);
  };

  // Open Preview Modal (or jump directly into Exam Studio if this is an auto-archived exam file)
  const handleOpenPreview = async (file: WorkspaceFolderFile) => {
    if (file.examPackageId && file.examDocTab && onOpenExamFile) {
      onOpenExamFile(file.examPackageId, file.examDocTab);
      return;
    }
    setPreviewFile(file);
    setPreviewBinaryUrl(null);
    if (file.fileUrl && file.fileUrl.startsWith('/')) {
      setPreviewBinaryUrl(file.fileUrl);
      setIsLoadingPreview(false);
    } else if (file.hasIndexedDbFile) {
      setIsLoadingPreview(true);
      const data = await loadWorkspaceFileBinary(file.id);
      setPreviewBinaryUrl(data);
      setIsLoadingPreview(false);
    } else {
      setIsLoadingPreview(false);
    }
  };

  // Trigger Download
  const handleDownloadFile = async (file: WorkspaceFolderFile) => {
    let href: string | null = null;
    if (file.fileUrl && file.fileUrl.startsWith('/')) {
      href = file.fileUrl;
    } else if (file.hasIndexedDbFile) {
      href = await loadWorkspaceFileBinary(file.id);
    }

    if (href) {
      const a = document.createElement('a');
      a.href = href;
      a.download = file.fileName || `${file.title}.${file.fileType === 'pdf' ? 'pdf' : 'bin'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onNotify?.('success', `កំពុងទាញយក «${file.title}»...`);
      return;
    }

    // Fallback: download note / link info as UTF-8 text file
    const textContent = `${file.title}\nកម្រិតថ្នាក់៖ ${file.grade || '-'}\nមុខវិជ្ជា៖ ${file.subject || '-'}\n${file.fileUrl ? `តំណភ្ជាប់៖ ${file.fileUrl}\n` : ''}\n${file.notes || ''}`;
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file.title}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify?.('success', `បានទាញយកឯកសារកំណត់ត្រា «${file.title}»`);
  };

  const renderFolderRow = (folder: WorkspaceFolder) => {
    const isActive = activeFolder?.id === folder.id && !searchQuery.trim();
    const accent = ACCENT_STYLES[folder.accent] || ACCENT_STYLES.sky;
    const isRenaming = renamingFolderId === folder.id;
    const isConfirmingDel = confirmDeleteFolderId === folder.id;

    return (
      <div
        key={folder.id}
        onClick={() => {
          setActiveFolderId(folder.id);
          setSearchQuery('');
          setConfirmDeleteFolderId(null);
        }}
        className={`p-3 rounded-xl border transition cursor-pointer ${
          isActive
            ? `${accent.borderActive} shadow-2xs`
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-400/70'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg}`}>
            {isActive ? <FolderOpen className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            {isRenaming ? (
              <div
                className="flex items-center gap-1"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveRename(folder.id);
                    if (e.key === 'Escape') setRenamingFolderId(null);
                  }}
                  autoFocus
                  className="w-full px-2 py-1 text-xs font-bold rounded-md border border-amber-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSaveRename(folder.id)}
                  className="p-1 rounded-md bg-emerald-600 text-white cursor-pointer"
                  aria-label="រក្សាទុកឈ្មោះ"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
                  {folder.name}
                </h4>
                <span className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums shrink-0 ${accent.badge}`}>
                  {toKhmerDigits(folder.files.length)}
                </span>
              </div>
            )}

            <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
              <span className="truncate">
                {folder.grade} • {folder.subject}
              </span>
              {!isRenaming && (
                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingFolderId(folder.id);
                      setRenameValue(folder.name);
                    }}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-pointer"
                    title="ប្តូរឈ្មោះ Folder"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  {!folder.isDefault && (
                    isConfirmingDel ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                      >
                        បញ្ជាក់លុប
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFolderId(folder.id)}
                        className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="លុប Folder"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Header Banner — Khmer Royal Navy & Gold */}
      <div className="rounded-2xl bg-gradient-to-r from-[#101c3d] via-[#152552] to-[#1a2b5e] text-white border border-amber-500/30 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-moul text-sm sm:text-base text-amber-200 leading-relaxed flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-amber-400 shrink-0" />
              <span>ថតឯកសារសរសេរកិច្ចតែងការ និងធ្វើវិញ្ញាសាប្រឡង</span>
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              រៀបចំ ផ្ទុកឡើង PDF/Word/Slide/រូបភាព តំណភ្ជាប់ Google Drive និងកំណត់ត្រា ដោយបែងចែកដាច់ដោយឡែកតាម Folder សម្រាប់កិច្ចតែងការ និងវិញ្ញាសាប្រឡង
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setNewFolderDomain(domainFilter === 'exam_prep' ? 'exam_prep' : 'lesson_plan');
                setShowCreateFolderModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition cursor-pointer shadow-xs"
            >
              <FolderPlus className="w-4 h-4" />
              <span>+ បង្កើត Folder ថ្មី</span>
            </button>

            {onOpenLessonEditor && (
              <button
                type="button"
                onClick={onOpenLessonEditor}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                <span>ទៅសរសេរកិច្ចតែងការ</span>
              </button>
            )}

            {onOpenExamStudio && (
              <button
                type="button"
                onClick={onOpenExamStudio}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition cursor-pointer"
              >
                <ClipboardList className="w-3.5 h-3.5 text-amber-300" />
                <span>ទៅធ្វើវិញ្ញាសាប្រឡង</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-3 gap-2.5 pt-1 text-xs">
          <div className="rounded-xl bg-white/10 border border-white/10 px-3 py-2">
            <div className="text-[11px] text-slate-300">Folder សរុប</div>
            <div className="text-base font-bold text-amber-200 tabular-nums">
              {toKhmerDigits(folders.length)} Folder ({toKhmerDigits(totalFilesCount)} ឯកសារ)
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 px-3 py-2">
            <div className="text-[11px] text-emerald-200">ថតសរសេរកិច្ចតែងការ</div>
            <div className="text-base font-bold text-white tabular-nums">
              {toKhmerDigits(lessonPlanFolders.length)} Folder ({toKhmerDigits(lessonFilesCount)} ឯកសារ)
            </div>
          </div>
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2">
            <div className="text-[11px] text-amber-200">ថតធ្វើវិញ្ញាសាប្រឡង</div>
            <div className="text-base font-bold text-white tabular-nums">
              {toKhmerDigits(examPrepFolders.length)} Folder ({toKhmerDigits(examFilesCount)} ឯកសារ)
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Pane Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT PANE: Folder Directory Tree */}
        <div className="lg:col-span-4 space-y-4">
          {/* Domain Switcher */}
          <div className="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-1 text-xs font-bold">
            {(
              [
                { id: 'all', label: 'ទាំងអស់' },
                { id: 'lesson_plan', label: 'កិច្ចតែងការ' },
                { id: 'exam_prep', label: 'វិញ្ញាសាប្រឡង' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDomainFilter(tab.id)}
                className={`py-2 px-2 rounded-lg transition cursor-pointer ${
                  domainFilter === tab.id
                    ? 'bg-[#152552] dark:bg-amber-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Group 1: Lesson Plan Folders */}
          {(domainFilter === 'all' || domainFilter === 'lesson_plan') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>១. ថតឯកសារសរសេរកិច្ចតែងការ</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNewFolderDomain('lesson_plan');
                    setNewFolderAccent('emerald');
                    setShowCreateFolderModal(true);
                  }}
                  className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  + បន្ថែម
                </button>
              </div>
              <div className="space-y-2">{lessonPlanFolders.map(renderFolderRow)}</div>
            </div>
          )}

          {/* Group 2: Exam Prep Folders */}
          {(domainFilter === 'all' || domainFilter === 'exam_prep') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" />
                  <span>២. ថតឯកសារធ្វើវិញ្ញាសាប្រឡង</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNewFolderDomain('exam_prep');
                    setNewFolderAccent('amber');
                    setShowCreateFolderModal(true);
                  }}
                  className="text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  + បន្ថែម
                </button>
              </div>
              <div className="space-y-2">{examPrepFolders.map(renderFolderRow)}</div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: Files Inside Selected Folder (or Global Search Results) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col overflow-hidden">
          {/* Active Folder Header & Action Bar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      activeFolder?.domain === 'exam_prep'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {activeFolder?.domain === 'exam_prep'
                      ? 'ថតធ្វើវិញ្ញាសាប្រឡង'
                      : 'ថតសរសេរកិច្ចតែងការ'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                    {activeFolder?.grade} • {activeFolder?.subject}
                  </span>
                </div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                  {searchQuery.trim()
                    ? `លទ្ធផលស្វែងរក «${searchQuery}» (${toKhmerDigits(visibleFiles.length)} ឯកសារ)`
                    : activeFolder?.name}
                </h2>
                {!searchQuery.trim() && activeFolder?.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activeFolder.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setNewFileGrade(activeFolder?.grade || 'គ្រប់កម្រិតថ្នាក់');
                  setNewFileSubject(activeFolder?.subject || 'គណិតវិទ្យា');
                  setPendingUpload(null);
                  setAddFileMode('upload');
                  setShowAddFileModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ បញ្ចូលឯកសារក្នុង Folder នេះ</span>
              </button>
            </div>

            {/* Search bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរកឯកសារក្នុង Folder ទាំងអស់ (ឈ្មោះឯកសារ មុខវិជ្ជា កម្រិតថ្នាក់ ឬ PISA)..."
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="សម្អាតការស្វែងរក"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Files List */}
          <div className="p-4 sm:p-5 flex-1 space-y-3">
            {visibleFiles.length === 0 ? (
              <div className="py-12 px-4 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/30 space-y-3">
                <UploadCloud className="w-10 h-10 text-sky-500 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    {searchQuery.trim()
                      ? 'មិនមានឯកសារត្រូវនឹងពាក្យស្វែងរកនេះទេ'
                      : 'មិនទាន់មានឯកសារក្នុង Folder នេះនៅឡើយទេ'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    លោកគ្រូ-អ្នកគ្រូអាចផ្ទុកឡើងឯកសារ PDF, Word (.docx), PowerPoint (.pptx), Excel, រូបភាព តំណភ្ជាប់ Google Drive ឬកំណត់ត្រាចូលក្នុង Folder នេះបានភ្លាមៗ។
                  </p>
                </div>
                {!searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddFileMode('upload');
                      setShowAddFileModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>ផ្ទុកឡើងឯកសារដំបូងចូល Folder នេះ</span>
                  </button>
                )}
              </div>
            ) : (
              visibleFiles.map(({ file, folder }) => {
                const meta = getFileTypeMeta(file.fileType);
                const isMoving = movingFileId === file.id;
                const isConfirmDel = confirmDeleteFileId === file.id;

                return (
                  <div
                    key={file.id}
                    className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-amber-400/70 transition space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                          {renderFileTypeIcon(file.fileType)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                            <span className={`px-2 py-0.5 rounded-md border ${meta.colorClass}`}>
                              {meta.label}
                            </span>
                            {file.isOfficial && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700">
                                ឯកសារផ្លូវការ MoEYS
                              </span>
                            )}
                            {file.autoArchived && (
                              <span className="px-2 py-0.5 rounded-md bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-300/70 dark:border-teal-700">
                                រក្សាទុកអូតូ
                              </span>
                            )}
                            {file.grade && (
                              <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                • {file.grade}
                              </span>
                            )}
                            {file.subject && (
                              <span className="text-slate-500 dark:text-slate-400 font-semibold">
                                • {file.subject}
                              </span>
                            )}
                            {searchQuery.trim() && (
                              <span className="text-sky-700 dark:text-sky-300">
                                • ក្នុង Folder: {folder.name}
                              </span>
                            )}
                          </div>

                          <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 leading-relaxed">
                            {file.title}
                          </h3>

                          {file.notes && (
                            <p className="text-[11.5px] text-slate-600 dark:text-slate-400 line-clamp-2 whitespace-pre-line leading-relaxed">
                              {file.notes}
                            </p>
                          )}

                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            {file.fileSize ? `${file.fileSize} • ` : ''}
                            កាលបរិច្ឆេទ៖ {file.createdAt}
                          </div>
                        </div>
                      </div>

                      {/* File Actions */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(file)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#152552] dark:bg-amber-500 hover:opacity-90 text-white dark:text-slate-950 text-[11px] font-bold transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{file.examPackageId ? 'បើកមើល' : 'បើកអាន'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadFile(file)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-amber-500 text-slate-800 dark:text-slate-200 text-[11px] font-bold transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>ទាញយក</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMovingFileId(isMoving ? null : file.id)}
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition cursor-pointer"
                          title="ផ្លាស់ទីទៅ Folder ផ្សេង"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>ផ្លាស់ទី</span>
                        </button>

                        {isConfirmDel ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(folder.id, file)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            បញ្ជាក់លុប
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFileId(file.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                            title="លុបឯកសារ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Move-to-Folder Picker */}
                    {isMoving && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-700 dark:text-amber-200">
                          ផ្លាស់ទីទៅ Folder ៖
                        </span>
                        <select
                          defaultValue={folder.id}
                          onChange={(e) => handleMoveFile(folder.id, e.target.value, file)}
                          className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          {folders.map((target) => (
                            <option key={target.id} value={target.id}>
                              [{target.domain === 'exam_prep' ? 'វិញ្ញាសា' : 'កិច្ចតែងការ'}] {target.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setMovingFileId(null)}
                          className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                        >
                          បោះបង់
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* =================================================================
          CREATE FOLDER MODAL
         ================================================================= */}
      {showCreateFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs">
          <form
            onSubmit={handleCreateFolder}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#152552] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                <FolderPlus className="w-4 h-4 text-amber-400" />
                <span>បង្កើត Folder ឯកសារថ្មី</span>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateFolderModal(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ប្រភេទក្រុម Folder *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewFolderDomain('lesson_plan')}
                    className={`p-2.5 rounded-xl border font-bold text-left flex items-center gap-2 cursor-pointer transition ${
                      newFolderDomain === 'lesson_plan'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>សរសេរកិច្ចតែងការ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewFolderDomain('exam_prep')}
                    className={`p-2.5 rounded-xl border font-bold text-left flex items-center gap-2 cursor-pointer transition ${
                      newFolderDomain === 'exam_prep'
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <ClipboardList className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>ធ្វើវិញ្ញាសាប្រឡង</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ឈ្មោះ Folder *
                </label>
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="ឧ. វិញ្ញាសាគណិតវិទ្យា ថ្នាក់ទី៩ ប្រចាំខែធ្នូ ឬ កិច្ចតែងការជំពូកទី២"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    កម្រិតថ្នាក់
                  </label>
                  <select
                    value={newFolderGrade}
                    onChange={(e) => setNewFolderGrade(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    មុខវិជ្ជា
                  </label>
                  <select
                    value={newFolderSubject}
                    onChange={(e) => setNewFolderSubject(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ការពិពណ៌នាខ្លី (ស្រេចចិត្ត)
                </label>
                <textarea
                  rows={2}
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  placeholder="បញ្ជាក់ខ្លឹមសារឯកសារដែលនឹងដាក់ក្នុង Folder នេះ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateFolderModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  បង្កើត Folder
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================
          ADD FILE INTO FOLDER MODAL
         ================================================================= */}
      {showAddFileModal && activeFolder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/75 backdrop-blur-xs">
          <form
            onSubmit={handleSaveNewFile}
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#152552] text-white flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-200">
                  បញ្ចូលឯកសារចូល Folder
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  Folder៖ {activeFolder.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddFileModal(false)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Mode Switch */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(
                  [
                    { id: 'upload', label: 'Upload ឯកសារ' },
                    { id: 'link', label: 'តំណ Drive / Link' },
                    { id: 'note', label: 'សរសេរកំណត់ត្រា' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAddFileMode(m.id)}
                    className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                      addFileMode === m.id
                        ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-amber-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {addFileMode === 'upload' && (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) processFile(f);
                    }}
                    className="hidden"
                  />
                  {pendingUpload ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-400 dark:border-emerald-700 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-emerald-950 dark:text-emerald-200 truncate">
                          {pendingUpload.name}
                        </div>
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          ទំហំ៖ {pendingUpload.size} • ប្រភេទ៖ {pendingUpload.type.toUpperCase()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingUpload(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const f = e.dataTransfer.files?.[0];
                        if (f) processFile(f);
                      }}
                      className={`p-5 rounded-xl border-2 border-dashed text-center cursor-pointer transition ${
                        isDragging
                          ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/30'
                          : 'border-slate-300 dark:border-slate-700 hover:border-sky-500 bg-slate-50 dark:bg-slate-800/40'
                      }`}
                    >
                      <UploadCloud className="w-8 h-8 text-sky-500 mx-auto mb-1.5" />
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        ចុចជ្រើសរើសឯកសារ ឬអូសទម្លាក់ទីនេះ (PDF, Word, Slide, Excel, រូបភាព)
                      </div>
                    </div>
                  )}
                </div>
              )}

              {addFileMode === 'link' && (
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    តំណភ្ជាប់ Google Drive / URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={newFileUrl}
                    onChange={(e) => setNewFileUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-mono"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  ចំណងជើងឯកសារ *
                </label>
                <input
                  type="text"
                  required
                  value={newFileTitle}
                  onChange={(e) => setNewFileTitle(e.target.value)}
                  placeholder="ឧ. វិញ្ញាសាគណិតវិទ្យា ថ្នាក់ទី១២ ឆមាសទី១ ឬ កិច្ចតែងការសមីការដឺក្រេទី២"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    កម្រិតថ្នាក់
                  </label>
                  <select
                    value={newFileGrade}
                    onChange={(e) => setNewFileGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-800 dark:text-amber-100">
                    មុខវិជ្ជា
                  </label>
                  <select
                    value={newFileSubject}
                    onChange={(e) => setNewFileSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-semibold"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-slate-800 dark:text-amber-100">
                  កំណត់ត្រា / ខ្លឹមសារសង្ខេប
                </label>
                <textarea
                  rows={3}
                  value={newFileNotes}
                  onChange={(e) => setNewFileNotes(e.target.value)}
                  placeholder="កត់ត្រាចំណុចសំខាន់ៗ ជំពូក មេរៀន ឬការណែនាំប្រើប្រាស់ឯកសារនេះ..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddFileModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                >
                  រក្សាទុកចូល Folder
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================
          INLINE DOCUMENT PREVIEW MODAL (PDF / Image / Note / Link)
         ================================================================= */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-5xl max-h-[92vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#152552] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-amber-200 truncate">
                  {previewFile.title}
                </h3>
                <p className="text-[11px] text-slate-300">
                  {previewFile.grade || 'គ្រប់កម្រិតថ្នាក់'} • {previewFile.subject || 'ទូទៅ'}{' '}
                  {previewFile.fileSize ? `• ${previewFile.fileSize}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadFile(previewFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ទាញយក</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewFile(null);
                    setPreviewBinaryUrl(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {isLoadingPreview && (
                <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
                  <span className="text-xs font-bold">កំពុងផ្ទុកឯកសារ...</span>
                </div>
              )}

              {!isLoadingPreview &&
                previewBinaryUrl &&
                (previewFile.fileType === 'pdf' ||
                  previewBinaryUrl.startsWith('data:application/pdf') ||
                  previewBinaryUrl.endsWith('.pdf')) && (
                  <PdfCanvasViewer
                    src={previewBinaryUrl}
                    title={previewFile.title}
                    downloadFileName={previewFile.fileName || `${previewFile.title}.pdf`}
                    heightClass="h-[66vh] min-h-[460px]"
                  />
                )}

              {!isLoadingPreview &&
                previewBinaryUrl &&
                (previewFile.fileType === 'image' ||
                  previewBinaryUrl.startsWith('data:image')) && (
                  <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewBinaryUrl}
                      alt={previewFile.title}
                      className="max-h-[62vh] mx-auto object-contain rounded-lg"
                    />
                  </div>
                )}

              {previewFile.fileType === 'link' && previewFile.fileUrl && (
                <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-2 text-xs">
                  <div className="font-bold text-sky-900 dark:text-sky-200">
                    តំណភ្ជាប់ឯកសារ៖
                  </div>
                  <a
                    href={previewFile.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-mono text-sky-700 dark:text-sky-300 underline break-all"
                  >
                    {previewFile.fileUrl}
                  </a>
                </div>
              )}

              {previewFile.notes && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                  <div className="font-bold text-slate-900 dark:text-amber-200 mb-1.5">
                    កំណត់ត្រា &amp; ខ្លឹមសារសង្ខេប៖
                  </div>
                  {previewFile.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
