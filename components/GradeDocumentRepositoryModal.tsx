'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  X,
  BookOpen,
  FileText,
  Bookmark,
  Sparkles,
  Download,
  Copy,
  Check,
  Search,
  Plus,
  Upload,
  UploadCloud,
  FileUp,
  Link as LinkIcon,
  Filter,
  GraduationCap,
  Layers,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  Eye,
  FileCheck,
  CheckCircle2,
  FolderOpen,
  Trash2,
  Paperclip,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Globe,
  Share2,
  Loader2,
} from 'lucide-react';
import {
  GradeResourceItem,
  MOEYS_GRADE_RESOURCES,
  getSavedCustomResources,
  saveCustomResource,
  deleteCustomResource,
  extractResourceUrl,
  isGoogleDriveUrl,
  formatDisplayTitle,
} from '@/lib/grade-resources';
import { getFileFromIndexedDB } from '@/lib/document-storage';
import { COMPREHENSIVE_PRESETS } from '@/lib/presets';
import { ALL_MATH_PRESETS } from '@/lib/presets-math-all-grades';
import { LessonPlanData } from '@/types/lesson-plan';
import { toKhmerNum } from './SchoolDashboardView';

const PdfCanvasViewer = dynamic(() => import('@/components/PdfCanvasViewer'), {
  ssr: false,
});

interface GradeDocumentRepositoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialGrade?: string;
  onApplyPreset?: (presetData: LessonPlanData) => void;
  onInsertContentToPlan?: (type: 'objectives' | 'exercises' | 'materials', content: string[]) => void;
  onAttachDocumentToPlan?: (resource: GradeResourceItem) => void;
  onWritePlanFromDocument?: (resource: GradeResourceItem) => void;
}

export function GradeDocumentRepositoryModal({
  isOpen,
  onClose,
  initialGrade = 'all',
  onApplyPreset,
  onInsertContentToPlan,
  onAttachDocumentToPlan,
  onWritePlanFromDocument,
}: GradeDocumentRepositoryModalProps) {
  const [userSelectedGrade, setUserSelectedGrade] = useState<string | null>(null);
  const selectedGrade = userSelectedGrade ?? (initialGrade || 'all');
  const setSelectedGrade = (grade: string) => setUserSelectedGrade(grade);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Document Viewer Modal State
  const [viewingDoc, setViewingDoc] = useState<GradeResourceItem | null>(null);
  const [viewerFileData, setViewerFileData] = useState<string | null>(null);
  const [isLoadingViewerFile, setIsLoadingViewerFile] = useState(false);

  const [customResources, setCustomResources] = useState<GradeResourceItem[]>(() =>
    getSavedCustomResources()
  );

  // New Resource Form Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploadTab, setUploadTab] = useState<'file' | 'link'>('file');
  const [newTitle, setNewTitle] = useState('');
  const [newGrade, setNewGrade] = useState('ថ្នាក់ទី១០');
  const [newSubject, setNewSubject] = useState('គណិតវិទ្យា');
  const [newType, setNewType] = useState<GradeResourceItem['type']>('textbook');
  const [newDescription, setNewDescription] = useState('');
  const [newLink, setNewLink] = useState('');
  const [newTeachingNotes, setNewTeachingNotes] = useState('');
  const [newChaptersText, setNewChaptersText] = useState('');
  const [newObjectivesText, setNewObjectivesText] = useState('');
  const [newExercisesText, setNewExercisesText] = useState('');
  const [attachToActivePlan, setAttachToActivePlan] = useState(true);

  // File Upload State
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileData, setUploadedFileData] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFileSize, setUploadedFileSize] = useState('');
  const [uploadedFileType, setUploadedFileType] = useState<GradeResourceItem['fileType']>('pdf');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Combine default MoEYS resources with teacher-uploaded custom resources
  const allResources = useMemo(() => {
    return [...customResources, ...MOEYS_GRADE_RESOURCES];
  }, [customResources]);

  // Grade filter categories
  const gradeFilters = [
    { id: 'all', label: 'ទាំងអស់ (គ្រប់កម្រិត)' },
    { id: 'បឋមសិក្សា', label: '🎒 បឋមសិក្សា (ទី១–៦)' },
    { id: 'ថ្នាក់ទី១', label: 'ទី១' },
    { id: 'ថ្នាក់ទី២', label: 'ទី២' },
    { id: 'ថ្នាក់ទី៣', label: 'ទី៣' },
    { id: 'ថ្នាក់ទី៤', label: 'ទី៤' },
    { id: 'ថ្នាក់ទី៥', label: 'ទី៥' },
    { id: 'ថ្នាក់ទី៦', label: 'ទី៦' },
    { id: 'ថ្នាក់ទី៧', label: 'ថ្នាក់ទី ៧' },
    { id: 'ថ្នាក់ទី៨', label: 'ថ្នាក់ទី ៨' },
    { id: 'ថ្នាក់ទី៩', label: 'ថ្នាក់ទី ៩ (ឌីប្លូម)' },
    { id: 'ថ្នាក់ទី១០', label: 'ថ្នាក់ទី ១០ (NGS)' },
    { id: 'ថ្នាក់ទី១១', label: 'ថ្នាក់ទី ១១ (ទាំងអស់)' },
    { id: 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ', label: 'ទី១១ វិទ្យាសាស្ត្រ' },
    { id: 'ថ្នាក់ទី១១ សង្គម', label: 'ទី១១ សង្គម' },
    { id: 'ថ្នាក់ទី១២', label: 'ថ្នាក់ទី ១២ (BacII)' },
    { id: 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ', label: 'ទី១២ វិទ្យាសាស្ត្រ' },
    { id: 'ថ្នាក់ទី១២ សង្គម', label: 'ទី១២ សង្គម' },
    { id: 'គ្រប់កម្រិតថ្នាក់', label: 'សៀវភៅណែនាំគ្រូ (Pedagogy)' },
  ];

  // Complete grade options for upload
  const gradeOptions = [
    { group: 'កម្រិតបឋមសិក្សា (Primary School)', items: ['ថ្នាក់ទី១', 'ថ្នាក់ទី២', 'ថ្នាក់ទី៣', 'ថ្នាក់ទី៤', 'ថ្នាក់ទី៥', 'ថ្នាក់ទី៦'] },
    { group: 'កម្រិតអនុវិទ្យាល័យ (Lower Secondary)', items: ['ថ្នាក់ទី៧', 'ថ្នាក់ទី៨', 'ថ្នាក់ទី៩'] },
    { group: 'កម្រិតវិទ្យាល័យ (Upper Secondary)', items: ['ថ្នាក់ទី១០', 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ', 'ថ្នាក់ទី១១ សង្គម', 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ', 'ថ្នាក់ទី១២ សង្គម'] },
    { group: 'ទូទៅ', items: ['គ្រប់កម្រិតថ្នាក់'] },
  ];

  const subjectOptions = [
    'គណិតវិទ្យា',
    'រូបវិទ្យា',
    'គីមីវិទ្យា',
    'ជីវវិទ្យា',
    'ភាសាខ្មែរ',
    'ភាសាអង់គ្លេស',
    'ផែនដី និងបរិស្ថានវិទ្យា',
    'ប្រវត្តិវិទ្យា',
    'ភូមិវិទ្យា',
    'សីលធម៌ និងពលរដ្ឋវិទ្យា',
    'សេដ្ឋកិច្ច',
    'ព័ត៌មានវិទ្យា (ICT / STEM)',
    'វិទ្យាសាស្ត្រទូទៅ',
    'គរុកោសល្យស្តង់ដារ',
  ];

  // Filtered resources
  const filteredResources = useMemo(() => {
    return allResources.filter((res) => {
      let matchGrade = false;
      if (selectedGrade === 'all') {
        matchGrade = true;
      } else if (selectedGrade === 'បឋមសិក្សា') {
        matchGrade =
          res.grade.includes('បឋម') ||
          [
            'ថ្នាក់ទី១',
            'ថ្នាក់ទី២',
            'ថ្នាក់ទី៣',
            'ថ្នាក់ទី៤',
            'ថ្នាក់ទី៥',
            'ថ្នាក់ទី៦',
          ].includes(res.grade);
      } else if (selectedGrade === 'ថ្នាក់ទី១១' || selectedGrade === 'ថ្នាក់ទី១២') {
        matchGrade = res.grade === selectedGrade || res.grade.startsWith(`${selectedGrade} `);
      } else {
        matchGrade =
          res.grade === selectedGrade ||
          (selectedGrade === 'គ្រប់កម្រិតថ្នាក់' && res.grade === 'គ្រប់កម្រិតថ្នាក់');
      }

      const matchType = selectedType === 'all' || res.type === selectedType;
      const query = searchQuery.trim().toLowerCase();
      const matchQuery =
        !query ||
        res.title.toLowerCase().includes(query) ||
        res.subject.toLowerCase().includes(query) ||
        res.description.toLowerCase().includes(query) ||
        (res.fileUrl && res.fileUrl.toLowerCase().includes(query)) ||
        (res.sampleContent?.chapters &&
          res.sampleContent.chapters.some((c) => c.toLowerCase().includes(query)));

      return matchGrade && matchType && matchQuery;
    });
  }, [allResources, selectedGrade, selectedType, searchQuery]);

  // Open viewer modal for any document
  const handleOpenViewer = (res: GradeResourceItem) => {
    setViewingDoc(res);
    if (res.fileData) {
      setViewerFileData(res.fileData);
      setIsLoadingViewerFile(false);
    } else if (res.fileUrl && res.fileUrl.startsWith('/')) {
      setViewerFileData(res.fileUrl);
      setIsLoadingViewerFile(false);
    } else if (res.hasLocalFile) {
      setViewerFileData(null);
      setIsLoadingViewerFile(true);
      getFileFromIndexedDB(res.id)
        .then((data) => {
          setViewerFileData(data);
          setIsLoadingViewerFile(false);
        })
        .catch(() => {
          setIsLoadingViewerFile(false);
        });
    } else {
      setViewerFileData(null);
      setIsLoadingViewerFile(false);
    }
  };

  const handleCloseViewer = () => {
    setViewingDoc(null);
    setViewerFileData(null);
    setIsLoadingViewerFile(false);
  };

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleApplyPreset = async (samplePlanId: string) => {
    if (samplePlanId.startsWith('wf-lp-json-')) {
      try {
        const raw = await getFileFromIndexedDB(samplePlanId);
        if (raw && onApplyPreset) {
          const parsed = JSON.parse(raw) as LessonPlanData;
          onApplyPreset(parsed);
          onClose();
          return;
        }
      } catch {
        // fallback below
      }
    }
    const found =
      COMPREHENSIVE_PRESETS.find((p) => p.id === samplePlanId) ||
      ALL_MATH_PRESETS.find((p) => p.id === samplePlanId);
    if (found && onApplyPreset) {
      onApplyPreset(found.data);
      onClose();
    }
  };

  // Open upload modal with preselected grade
  const openUploadModal = (gradePreset?: string) => {
    if (gradePreset && gradePreset !== 'all' && gradePreset !== 'បឋមសិក្សា') {
      setNewGrade(gradePreset);
    } else if (selectedGrade !== 'all' && selectedGrade !== 'បឋមសិក្សា') {
      setNewGrade(selectedGrade);
    } else {
      setNewGrade('ថ្នាក់ទី១០');
    }
    setUploadedFile(null);
    setUploadedFileData(null);
    setUploadedFileName('');
    setUploadedFileSize('');
    setShowAddModal(true);
  };

  // Handle file reading from input or drag-drop
  const processSelectedFile = (file: File) => {
    setUploadedFile(file);
    setUploadedFileName(file.name);

    // Format size
    const sizeInMB = file.size / (1024 * 1024);
    const sizeStr = sizeInMB >= 1 ? `${sizeInMB.toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB`;
    setUploadedFileSize(sizeStr);

    // Detect type
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    let fType: GradeResourceItem['fileType'] = 'pdf';
    if (ext === 'doc' || ext === 'docx') fType = 'doc';
    else if (ext === 'ppt' || ext === 'pptx') fType = 'slide';
    else if (ext === 'xls' || ext === 'xlsx') fType = 'sheet';
    else if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) fType = 'image';
    setUploadedFileType(fType);

    // Auto-fill Title if empty
    if (!newTitle.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_\\-]/g, ' ');
      setNewTitle(cleanName);
    }

    // Auto-detect grade from filename
    const lowerName = file.name.toLowerCase();
    for (const g of ['ថ្នាក់ទី១២', 'ថ្នាក់ទី១១', 'ថ្នាក់ទី១០', 'ថ្នាក់ទី៩', 'ថ្នាក់ទី៨', 'ថ្នាក់ទី៧', 'ថ្នាក់ទី៦', 'ថ្នាក់ទី៥', 'ថ្នាក់ទី៤', 'ថ្នាក់ទី៣', 'ថ្នាក់ទី២', 'ថ្នាក់ទី១']) {
      if (file.name.includes(g)) {
        setNewGrade(g.includes('១១') ? 'ថ្នាក់ទី១១ វិទ្យាសាស្ត្រ' : g.includes('១២') ? 'ថ្នាក់ទី១២ វិទ្យាសាស្ត្រ' : g);
        break;
      }
    }

    // Auto-detect subject
    for (const s of subjectOptions) {
      if (file.name.includes(s) || (s === 'គណិតវិទ្យា' && lowerName.includes('math')) || (s === 'រូបវិទ្យា' && lowerName.includes('phys'))) {
        setNewSubject(s);
        break;
      }
    }

    // Read as Base64 data URI for download/preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setUploadedFileData(result);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  // Submit and save custom resource
  const handleAddNewResource = (e: React.FormEvent) => {
    e.preventDefault();

    let rawTitle = newTitle.trim();
    let rawLink = newLink.trim();
    let finalFileType = uploadedFileType || 'pdf';

    // If teacher pasted a URL into the title field (common user pattern!)
    if (rawTitle.startsWith('http://') || rawTitle.startsWith('https://')) {
      if (!rawLink) rawLink = rawTitle;
      if (isGoogleDriveUrl(rawTitle)) {
        rawTitle = `ថតឯកសារ Google Drive (${newGrade} • ${newSubject})`;
        finalFileType = 'link';
      } else {
        rawTitle = `ឯកសារយោង ${newSubject} (${newGrade})`;
        finalFileType = 'link';
      }
    }

    if (!rawTitle) {
      rawTitle = rawLink ? `ឯកសារ Google Drive (${newGrade})` : 'ឯកសារជំនួយកិច្ចតែងការ';
    }

    // Parse chapters, objectives, exercises
    const chapters = newChaptersText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const objectives = newObjectivesText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const exercises = newExercisesText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const newItem: GradeResourceItem = {
      id: `custom-res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      grade: newGrade,
      subject: newSubject,
      type: newType,
      title: rawTitle,
      publisher: 'ឯកសារជំនួយផ្ទាល់ខ្លួន (គ្រូបង្រៀន)',
      fileSize: uploadedFileSize || (uploadedFile ? 'ឯកសារភ្ជាប់' : rawLink ? 'Google Drive Link' : 'ឯកសារភ្ជាប់'),
      fileType: rawLink ? 'link' : finalFileType,
      fileName: uploadedFileName || `${rawTitle}.${finalFileType}`,
      fileData: uploadedFileData || undefined,
      fileUrl: rawLink || undefined,
      description: newDescription.trim() || `ឯកសារជំនួយសម្រាប់ការរៀបចំកិច្ចតែងការបង្រៀន (${newGrade} • ${newSubject})។`,
      teachingNotes: newTeachingNotes.trim() || undefined,
      uploadedAt: new Date().toISOString().split('T')[0],
      year: '២០២៦',
      sampleContent:
        chapters.length > 0 || objectives.length > 0 || exercises.length > 0
          ? {
              chapters: chapters.length > 0 ? chapters : ['ខ្លឹមសារមេរៀនសំខាន់'],
              objectivesSummary: objectives.length > 0 ? objectives : ['វត្ថុបំណងចំណេះដឹង បំណិន និងឥរិយាបថ'],
              sampleExercises: exercises.length > 0 ? exercises : [],
              pedagogicalTips: newTeachingNotes ? [newTeachingNotes] : ['ប្រើប្រាស់ជាឯកសារជំនួយក្នុងការផលិតកិច្ចតែងការបង្រៀនស្តង់ដារ។'],
            }
          : undefined,
    };

    const updated = saveCustomResource(newItem);
    setCustomResources(updated);

    // If teacher wants to attach directly to active plan
    if (attachToActivePlan && onAttachDocumentToPlan) {
      onAttachDocumentToPlan(newItem);
    }

    setShowAddModal(false);
    setNewTitle('');
    setNewDescription('');
    setNewLink('');
    setNewTeachingNotes('');
    setNewChaptersText('');
    setNewObjectivesText('');
    setNewExercisesText('');
    setUploadedFile(null);
    setUploadedFileData(null);
    setUploadedFileName('');
    setUploadedFileSize('');

    showToast(`🎉 បានផ្ទុកឡើងឯកសារជំនួយ «${newItem.title}» ជោគជ័យ!`);
  };

  const handleDeleteResource = (id: string, title: string) => {
    if (confirm(`តើលោកគ្រូ-អ្នកគ្រូពិតជាចង់លុបឯកសារ «${title}» នេះមែនទេ?`)) {
      const updated = deleteCustomResource(id);
      setCustomResources(updated);
      if (viewingDoc?.id === id) setViewingDoc(null);
      showToast(`🗑️ បានលុបឯកសារ «${title}» រួចរាល់!`);
    }
  };

  const handleDownloadResource = async (res: GradeResourceItem) => {
    const url = extractResourceUrl(res);

    // If it's a web/drive URL, open directly in new tab
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast(`🌐 កំពុងបើកតំណភ្ជាប់ឯកសារ...`);
      return;
    }

    let fileToDownload = res.fileData || (res.fileUrl && res.fileUrl.startsWith('/') ? res.fileUrl : undefined);
    if (!fileToDownload && res.hasLocalFile) {
      showToast(`⏳ កំពុងទាញយកទិន្នន័យឯកសារ...`);
      fileToDownload = (await getFileFromIndexedDB(res.id)) || undefined;
    }

    if (fileToDownload) {
      const a = document.createElement('a');
      a.href = fileToDownload;
      a.download = res.fileName || `${res.title}.${res.fileType || 'pdf'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`📥 កំពុងទាញយកឯកសារ «${res.title}»...`);
    } else {
      // Export document summary as text file
      const content = `ឯកសារយោងជំនួយកិច្ចតែងការបង្រៀន\nចំណងជើង៖ ${res.title}\nកម្រិតថ្នាក់៖ ${res.grade}\nមុខវិជ្ជា៖ ${res.subject}\nអ្នកបោះពុម្ព៖ ${res.publisher}\n\nការពិពណ៌នា៖\n${res.description}\n\n${res.sampleContent?.chapters ? 'មាតិកាជំពូក៖\n' + res.sampleContent.chapters.join('\n') : ''}`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${res.title}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto no-print">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-5xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200 relative">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-70 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-150">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-indigo-600 flex items-center justify-center text-white shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-moul text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                  បណ្ណាល័យឯកសារគរុកោសល្យ & សៀវភៅពុម្ពតាមកម្រិតថ្នាក់
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 uppercase">
                  MoEYS Reference
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                ផ្ទុកឡើង &amp; បើកមើលឯកសារជំនួយសម្រាប់សរសេរកិច្ចតែងការ (បឋមសិក្សា, អនុវិទ្យាល័យ និងវិទ្យាល័យ)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openUploadModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-xs transition cursor-pointer"
              title="Upload ឯកសារជំនួយសម្រាប់កម្រិតថ្នាក់"
            >
              <UploadCloud className="w-4 h-4" />
              <span>+ Upload ឯកសារតាមកម្រិតថ្នាក់</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Grade Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto bg-white dark:bg-slate-900 text-xs font-bold">
          {gradeFilters.map((gf) => {
            const isSelected = selectedGrade === gf.id;
            return (
              <button
                key={gf.id}
                type="button"
                onClick={() => setUserSelectedGrade(gf.id)}
                className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {gf.label}
              </button>
            );
          })}
        </div>

        {/* Search, Type Filter & Quick Upload Strip */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/30">
          {/* Type Filter Buttons */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto text-xs">
            <span className="text-slate-500 font-semibold text-[11px] mr-1 hidden lg:inline">
              ប្រភេទ៖
            </span>
            {[
              { id: 'all', label: 'ទាំងអស់' },
              { id: 'textbook', label: 'សៀវភៅពុម្ព' },
              { id: 'sample_plan', label: 'កិច្ចតែងការគំរូ' },
              { id: 'teacher_guide', label: 'សៀវភៅណែនាំ' },
              { id: 'exercise_bank', label: 'កម្រងលំហាត់' },
              { id: 'custom_upload', label: '✨ ឯកសារគ្រូ Upload' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedType(t.id)}
                className={`px-2.5 py-1 rounded-lg font-medium text-[11px] transition whitespace-nowrap cursor-pointer ${
                  selectedType === t.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search Box & Quick Upload Grade Button */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="ស្វែងរកតាមចំណងជើង ឬមុខវិជ្ជា..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ color: '#020617', backgroundColor: '#ffffff' }}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-950 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              />
            </div>
            <button
              type="button"
              onClick={() => openUploadModal(selectedGrade !== 'all' ? selectedGrade : 'ថ្នាក់ទី១០')}
              className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition flex items-center gap-1 cursor-pointer"
              title="Upload ឯកសារជំនួយសម្រាប់កម្រិតថ្នាក់បច្ចុប្បន្ន"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Upload</span>
              <span className="font-semibold text-[11px]">
                ({selectedGrade === 'all' ? 'ទូទៅ' : selectedGrade})
              </span>
            </button>
          </div>
        </div>

        {/* Resources Grid Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-slate-100 dark:bg-slate-950/40">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredResources.map((res) => {
              const hasPreset = !!res.samplePlanId;
              const isCustom = res.id.startsWith('custom-res-') || res.type === 'custom_upload';
              const { title: displayTitle, isUrlTitle, url: detectedUrl } = formatDisplayTitle(res);
              const isDrive = detectedUrl ? isGoogleDriveUrl(detectedUrl) : false;

              return (
                <div
                  key={res.id}
                  className={`bg-white dark:bg-slate-900 rounded-2xl p-4 border transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between ${
                    isCustom
                      ? 'border-purple-300 dark:border-purple-900/60 bg-gradient-to-br from-purple-50/30 via-white to-white dark:from-purple-950/10 dark:via-slate-900 dark:to-slate-900'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {res.grade}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          • {res.subject}
                        </span>
                        {isCustom && (
                          <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5 text-purple-600" />
                            <span>ឯកសារគ្រូផ្ទុកឡើង</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            isDrive
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : res.type === 'textbook'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : res.type === 'sample_plan'
                              ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                              : res.type === 'teacher_guide'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : res.type === 'exercise_bank'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {isDrive
                            ? 'Google Drive'
                            : res.type === 'textbook'
                            ? 'សៀវភៅពុម្ព'
                            : res.type === 'sample_plan'
                            ? 'កិច្ចតែងការគំរូ'
                            : res.type === 'teacher_guide'
                            ? 'សៀវភៅណែនាំ'
                            : res.type === 'exercise_bank'
                            ? 'កម្រងលំហាត់'
                            : 'ឯកសារជំនួយ'}
                        </span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteResource(res.id, res.title)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                            title="លុបឯកសារផ្ទាល់ខ្លួននេះចេញ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Title & Interactive URL */}
                    <div className="group">
                      {detectedUrl ? (
                        <a
                          href={detectedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-xs sm:text-sm text-indigo-700 dark:text-indigo-400 hover:underline leading-snug flex items-center gap-1.5"
                          title="ចុចដើម្បីបើកមើលតំណភ្ជាប់ផ្ទាល់"
                        >
                          <span>{displayTitle}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70 group-hover:opacity-100 text-blue-600" />
                        </a>
                      ) : (
                        <h4
                          onClick={() => handleOpenViewer(res)}
                          className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                          title="ចុចដើម្បីបើកមើលឯកសារពេញលេញ"
                        >
                          {displayTitle}
                        </h4>
                      )}
                    </div>

                    {/* URL Snippet or Description */}
                    {isUrlTitle && detectedUrl ? (
                      <div className="mt-1.5 p-2 bg-blue-50 dark:bg-blue-950/40 rounded-lg border border-blue-200/80 text-[10.5px] text-blue-900 dark:text-blue-300 break-all font-mono">
                        <span className="font-bold text-[10px] block text-blue-700 dark:text-blue-400 mb-0.5">
                          🔗 តំណភ្ជាប់ Google Drive / URL៖
                        </span>
                        <a
                          href={detectedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline flex items-center gap-1"
                        >
                          <span className="truncate">{detectedUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {res.description}
                      </p>
                    )}

                    {/* Teaching notes if present */}
                    {res.teachingNotes && (
                      <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/40 rounded-lg border border-amber-200/80 text-[10.5px] text-amber-900 dark:text-amber-200 flex items-start gap-1.5">
                        <span className="font-bold shrink-0">💡 គន្លឹះបង្រៀន៖</span>
                        <span className="line-clamp-2">{res.teachingNotes}</span>
                      </div>
                    )}

                    {/* Publisher & Specs */}
                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="truncate max-w-[200px]">{res.publisher}</span>
                      <span className="shrink-0 flex items-center gap-1 font-mono">
                        <Paperclip className="w-3 h-3 text-slate-400" />
                        <span>{res.fileSize}</span>
                        {res.pageCount ? `• ${toKhmerNum(res.pageCount)} ទំព័រ` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Actions Bottom Bar */}
                  <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Open Viewer / Preview Modal Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenViewer(res)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition cursor-pointer"
                        title="បើកមើលខ្លឹមសារ ឬឯកសារពេញលេញ"
                      >
                        <Eye className="w-3.5 h-3.5 text-indigo-600" />
                        <span>បើកមើលឯកសារ</span>
                      </button>

                      {/* If Google Drive or Web URL: Direct Open Link Button */}
                      {detectedUrl ? (
                        <button
                          type="button"
                          onClick={() => window.open(detectedUrl, '_blank', 'noopener,noreferrer')}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition shadow-2xs cursor-pointer active:scale-95"
                          title="បើកតំណភ្ជាប់ក្នុងផ្ទាំងថ្មីភ្លាមៗ"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{isDrive ? 'បើក Drive ↗' : 'បើកតំណ ↗'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDownloadResource(res)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                          title="ទាញយកឯកសារនេះ"
                        >
                          <Download className="w-3.5 h-3.5 text-sky-600" />
                          <span>ទាញយក</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Copy Title / Link */}
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            res.id,
                            detectedUrl ? detectedUrl : `${res.title}\n${res.description}`
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title={detectedUrl ? 'ចម្លងតំណភ្ជាប់' : 'ចម្លងព័ត៌មានឯកសារ'}
                      >
                        {copiedId === res.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      {/* Button: Attach to Active Plan as Supporting Document */}
                      {onAttachDocumentToPlan && (
                        <button
                          type="button"
                          onClick={() => onAttachDocumentToPlan(res)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition shadow-2xs active:scale-95 cursor-pointer"
                          title="ភ្ជាប់ឯកសារនេះជាឯកសារជំនួយក្នុងកិច្ចតែងការបច្ចុប្បន្ន"
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>+ ភ្ជាប់ក្នុងកិច្ចតែងការ</span>
                        </button>
                      )}

                      {/* Button: Write Plan from this document */}
                      {onWritePlanFromDocument && !res.samplePlanId?.startsWith('wf-lp-json-') && (
                        <button
                          type="button"
                          onClick={() => onWritePlanFromDocument(res)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg text-[11px] font-bold transition shadow-2xs active:scale-95 cursor-pointer"
                          title="រៀបចំព័ត៌មានកិច្ចតែងការបង្រៀនដោយផ្អែកលើឯកសារនេះ"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>សរសេរកិច្ចតែងការ &rarr;</span>
                        </button>
                      )}

                      {/* If Sample Plan or Saved Lesson Plan: Direct 1-Click Load into Lesson Planner */}
                      {hasPreset && (!onWritePlanFromDocument || res.samplePlanId?.startsWith('wf-lp-json-')) && (
                        <button
                          type="button"
                          onClick={() => handleApplyPreset(res.samplePlanId!)}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                          title="ផ្ទុកកិច្ចតែងការនេះចូលទៅក្នុងទម្រង់កែសម្រួលភ្លាមៗ"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>ផ្ទុកកិច្ចតែងការ &rarr;</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredResources.length === 0 && (
            <div className="text-center py-14 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-6">
              <UploadCloud className="w-12 h-12 text-indigo-400 mx-auto mb-2 animate-bounce" />
              <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                មិនទាន់មានឯកសារសម្រាប់កម្រិតថ្នាក់ {selectedGrade === 'all' ? 'នេះ' : selectedGrade} នៅឡើយទេ
              </h4>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                លោកគ្រូ-អ្នកគ្រូអាចធ្វើការ Upload ឯកសារជំនួយ (PDF, Word, ស្លាយ ឬតំណភ្ជាប់) តាមកម្រិតថ្នាក់នេះបានភ្លាមៗ!
              </p>
              <button
                type="button"
                onClick={() => openUploadModal(selectedGrade !== 'all' ? selectedGrade : 'ថ្នាក់ទី១០')}
                className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Upload ឯកសារជំនួយសម្រាប់ {selectedGrade === 'all' ? 'កម្រិតថ្នាក់នេះ' : selectedGrade}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================== Document Viewer Modal (បើកមើលឯកសារពេញលេញ) ==================== */}
      {viewingDoc && (() => {
        const { title: vTitle, url: vUrl } = formatDisplayTitle(viewingDoc);
        const vIsDrive = vUrl ? isGoogleDriveUrl(vUrl) : false;
        const isPdf =
          viewingDoc.fileType === 'pdf' ||
          (viewerFileData && viewerFileData.startsWith('data:application/pdf'));
        const isImage =
          viewingDoc.fileType === 'image' ||
          (viewerFileData && viewerFileData.startsWith('data:image'));

        return (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto no-print">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Viewer Header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
                <div className="flex items-center gap-2.5 truncate pr-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="truncate">
                    <h3 className="font-bold text-sm text-slate-950 dark:text-white truncate">
                      {vTitle}
                    </h3>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{viewingDoc.grade}</span>
                      <span>• {viewingDoc.subject}</span>
                      <span>• {viewingDoc.fileSize}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseViewer}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Viewer Body */}
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {/* 1. If Google Drive or Web URL: Prominent Interactive Action Card */}
                {vUrl && (
                  <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 dark:from-blue-950/40 dark:via-indigo-950/40 dark:to-purple-950/40 border-2 border-blue-300 dark:border-blue-700 rounded-2xl shadow-xs space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
                          <Globe className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-blue-950 dark:text-blue-100">
                            {vIsDrive ? 'ថតឯកសារ Google Drive' : 'តំណភ្ជាប់ឯកសារយោងលើអ៊ីនធឺណិត'}
                          </h4>
                          <p className="text-[11px] text-blue-700 dark:text-blue-300">
                            ចុចប៊ូតុងខាងក្រោមដើម្បីបើកមើលឯកសារ ឬថតរូបភាពលើ Google Drive ភ្លាមៗ
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.open(vUrl, '_blank', 'noopener,noreferrer')}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>បើកមើលក្នុង {vIsDrive ? 'Google Drive' : 'ផ្ទាំងថ្មី'} ↗</span>
                      </button>
                    </div>

                    <div className="bg-white/90 dark:bg-slate-900/90 rounded-xl p-3 border border-blue-200 dark:border-blue-800 flex items-center justify-between gap-2 text-xs font-mono break-all">
                      <span className="truncate text-slate-800 dark:text-slate-200">{vUrl}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyText('viewer-url', vUrl)}
                        className="shrink-0 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-[11px] font-sans font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === 'viewer-url' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === 'viewer-url' ? 'បានចម្លង' : 'ចម្លងតំណ'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. Loading state for IndexedDB file */}
                {isLoadingViewerFile && (
                  <div className="py-12 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                    <p className="text-xs font-bold">កំពុងទាញយកឯកសារពី Browser Storage...</p>
                  </div>
                )}

                {/* 3. If PDF: Embedded Interactive PDF Viewer */}
                {!isLoadingViewerFile && viewerFileData && isPdf && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                      <span>📄 ការបង្ហាញមើលឯកសារ PDF (Interactive PDF Reader)៖</span>
                      <button
                        type="button"
                        onClick={() => handleDownloadResource(viewingDoc)}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>ទាញយក PDF</span>
                      </button>
                    </div>
                    <PdfCanvasViewer
                      src={viewerFileData}
                      title={vTitle}
                      downloadFileName={viewingDoc.fileName || `${vTitle}.pdf`}
                      heightClass="h-[62vh] min-h-[460px]"
                    />
                  </div>
                )}

                {/* 4. If Image: Full Preview */}
                {!isLoadingViewerFile && viewerFileData && isImage && (
                  <div className="text-center p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border">
                    <img
                      src={viewerFileData}
                      alt={vTitle}
                      className="max-h-[60vh] max-w-full mx-auto object-contain rounded-xl"
                    />
                  </div>
                )}

                {/* 5. Description and Pedagogical Tips */}
                <div className="space-y-3 text-xs">
                  <div>
                    <h5 className="font-bold text-slate-900 dark:text-white mb-1">
                      📝 ការពិពណ៌នាឯកសារ៖
                    </h5>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                      {viewingDoc.description}
                    </p>
                  </div>

                  {viewingDoc.teachingNotes && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-900/60 text-amber-950 dark:text-amber-200">
                      <h5 className="font-bold mb-1 flex items-center gap-1.5">
                        <span>💡</span>
                        <span>គន្លឹះគរុកោសល្យ និងការប្រើប្រាស់ក្នុងកិច្ចតែងការ៖</span>
                      </h5>
                      <p>{viewingDoc.teachingNotes}</p>
                    </div>
                  )}

                  {/* Chapters, Objectives & Exercises if available */}
                  {viewingDoc.sampleContent?.chapters && (
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-white mb-1.5">
                        📚 មាតិកាជំពូក &amp; មេរៀន៖
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border">
                        {viewingDoc.sampleContent.chapters.map((ch, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                            <span>{ch}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {viewingDoc.sampleContent?.objectivesSummary && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <h5 className="font-bold text-slate-900 dark:text-white">
                          🎯 វត្ថុបំណងគំរូ៖
                        </h5>
                        {onInsertContentToPlan && (
                          <button
                            type="button"
                            onClick={() =>
                              onInsertContentToPlan('objectives', viewingDoc.sampleContent!.objectivesSummary)
                            }
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 underline cursor-pointer"
                          >
                            + បញ្ចូលទាំងអស់ក្នុងកិច្ចតែងការ
                          </button>
                        )}
                      </div>
                      <div className="space-y-1 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border">
                        {viewingDoc.sampleContent.objectivesSummary.map((obj, idx) => (
                          <p key={idx} className="text-slate-700 dark:text-slate-300">
                            ✓ {obj}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Viewer Footer Actions */}
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => handleDownloadResource(viewingDoc)}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-sky-600" />
                  <span>ទាញយកឯកសារ</span>
                </button>

                <div className="flex items-center gap-2">
                  {onAttachDocumentToPlan && (
                    <button
                      type="button"
                      onClick={() => {
                        onAttachDocumentToPlan(viewingDoc);
                        handleCloseViewer();
                      }}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileCheck className="w-4 h-4" />
                      <span>+ ភ្ជាប់ក្នុងកិច្ចតែងការ</span>
                    </button>
                  )}

                  {onWritePlanFromDocument && (
                    <button
                      type="button"
                      onClick={() => {
                        onWritePlanFromDocument(viewingDoc);
                        handleCloseViewer();
                      }}
                      className="px-4 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>សរសេរកិច្ចតែងការ &rarr;</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== Upload File តាមកម្រិតថ្នាក់ Modal ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto no-print">
          <form
            onSubmit={handleAddNewResource}
            className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs animate-in fade-in zoom-in-95 duration-150 my-6 max-h-[92vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold shadow-xs">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-950 dark:text-white flex items-center gap-1.5">
                    <span>Upload ឯកសារជំនួយតាមកម្រិតថ្នាក់</span>
                    <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200">
                      {newGrade}
                    </span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    បញ្ចូលឯកសារ PDF, Word, PowerPoint ឬតំណភ្ជាប់ Google Drive ដើម្បីជាជំនួយសរសេរកិច្ចតែងការ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher: Upload File vs Google Drive Link */}
            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setUploadTab('file')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  uploadTab === 'file'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>📁 Upload File ពីកុំព្យូទ័រ</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadTab('link')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  uploadTab === 'link'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Globe className="w-4 h-4" />
                <span>🔗 តំណភ្ជាប់ Google Drive / URL</span>
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="overflow-y-auto space-y-3.5 pr-1 flex-1">
              {uploadTab === 'file' ? (
                /* Drag and Drop Upload Area */
                <div>
                  <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center justify-between">
                    <span>📁 ជ្រើសរើសឯកសារ ឬអូសទម្លាក់ទីនេះ (Upload File)</span>
                    <span className="text-[10px] text-slate-400 font-normal">PDF, Word, PowerPoint, Excel, រូបភាព</span>
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileInputChange}
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.txt"
                    className="hidden"
                  />

                  {uploadedFile ? (
                    <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-700 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-2.5 truncate">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
                          <FileCheck className="w-5 h-5" />
                        </div>
                        <div className="truncate">
                          <p className="font-bold text-xs text-emerald-950 dark:text-emerald-100 truncate">
                            {uploadedFileName}
                          </p>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
                            ទំហំ៖ {uploadedFileSize} • ប្រភេទ៖ {uploadedFileType?.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedFile(null);
                          setUploadedFileData(null);
                          setUploadedFileName('');
                          setUploadedFileSize('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                        title="ដកឯកសារចេញ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`p-4 border-2 border-dashed rounded-2xl text-center cursor-pointer transition ${
                        isDragging
                          ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 scale-[0.99]'
                          : 'border-slate-300 dark:border-slate-700 hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/40 hover:bg-indigo-50/30'
                      }`}
                    >
                      <UploadCloud className="w-8 h-8 text-indigo-500 mx-auto mb-1.5" />
                      <p className="font-bold text-xs text-slate-800 dark:text-slate-200">
                        ចុចទីនេះដើម្បីជ្រើសរើសឯកសារ ឬអូសទម្លាក់ចូល (Drag & Drop)
                      </p>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        គាំទ្រឯកសារ PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx) ឬ រូបភាព (Max 50MB)
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                /* Dedicated Google Drive / Web Link Input */
                <div className="p-4 bg-blue-50/80 dark:bg-blue-950/30 border-2 border-blue-300 dark:border-blue-700 rounded-2xl space-y-2">
                  <label className="block font-bold text-blue-950 dark:text-blue-100 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-blue-600" />
                    <span>តំណភ្ជាប់ Google Drive / Web Link *</span>
                  </label>
                  <input
                    type="url"
                    required={uploadTab === 'link'}
                    value={newLink}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewLink(val);
                      if (val.includes('drive.google.com') && !newTitle) {
                        setNewTitle(`ថតឯកសារ Google Drive (${newGrade} • ${newSubject})`);
                      }
                    }}
                    placeholder="https://drive.google.com/drive/folders/... ឬ https://docs.google.com/..."
                    style={{ color: '#020617', backgroundColor: '#ffffff' }}
                    className="w-full px-3.5 py-2 font-mono text-xs text-slate-950 bg-white border-2 border-blue-300 rounded-xl focus:border-blue-600 focus:outline-none shadow-2xs"
                  />
                  <p className="text-[10.5px] text-blue-700 dark:text-blue-300">
                    💡 លោកគ្រូ-អ្នកគ្រូអាចចម្លងតំណភ្ជាប់ Share Link ពី Google Drive ហើយបិទភ្ជាប់ (Paste) នៅទីនេះដើម្បីបើកមើលបានយ៉ាងរហ័ស។
                  </p>
                </div>
              )}

              {/* Document Title */}
              <div>
                <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1">
                  ឈ្មោះឯកសារ ឬសៀវភៅពុម្ព *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewTitle(val);
                    // If teacher pastes a Drive URL here, auto-extract
                    if ((val.startsWith('http://') || val.startsWith('https://')) && !newLink) {
                      setNewLink(val);
                    }
                  }}
                  placeholder="ឧ. សៀវភៅជំនួយគណិតវិទ្យាថ្នាក់ទី១០ ជំពូក២ (សមីការដឺក្រេទី២)"
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3.5 py-2 font-bold text-slate-950 bg-white border-2 border-slate-300 rounded-xl text-xs focus:border-indigo-600 focus:outline-none shadow-2xs"
                />
              </div>

              {/* Grade & Subject Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1">
                    កម្រិតថ្នាក់ (Grade Level) *
                  </label>
                  <select
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value)}
                    style={{ color: '#020617', backgroundColor: '#ffffff' }}
                    className="w-full px-3 py-2 font-bold text-slate-950 bg-white border border-slate-300 rounded-xl text-xs focus:border-indigo-600 focus:outline-none"
                  >
                    {gradeOptions.map((group) => (
                      <optgroup key={group.group} label={group.group}>
                        {group.items.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1">
                    មុខវិជ្ជា (Subject) *
                  </label>
                  <select
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    style={{ color: '#020617', backgroundColor: '#ffffff' }}
                    className="w-full px-3 py-2 font-bold text-slate-950 bg-white border border-slate-300 rounded-xl text-xs focus:border-indigo-600 focus:outline-none"
                  >
                    {subjectOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Document Category & Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1">
                    ប្រភេទឯកសារ (Type)
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    style={{ color: '#020617', backgroundColor: '#ffffff' }}
                    className="w-full px-3 py-2 font-bold text-slate-950 bg-white border border-slate-300 rounded-xl text-xs focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="textbook">សៀវភៅពុម្ពគោល (Textbook)</option>
                    <option value="sample_plan">កិច្ចតែងការគំរូ ៥ ជំហាន (Sample Plan)</option>
                    <option value="teacher_guide">សៀវភៅណែនាំគ្រូ (Teacher Guide)</option>
                    <option value="exercise_bank">កម្រងលំហាត់ &amp; តេស្ត (Exercises)</option>
                    <option value="custom_upload">ស្លាយបង្រៀន / ឯកសារជំនួយទូទៅ</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1">
                    តំណភ្ជាប់ Drive / URL (ស្រេចចិត្ត)
                  </label>
                  <input
                    type="url"
                    value={newLink}
                    onChange={(e) => setNewLink(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    style={{ color: '#020617', backgroundColor: '#ffffff' }}
                    className="w-full px-3 py-2 font-medium text-slate-950 bg-white border border-slate-300 rounded-xl text-xs focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-slate-900 dark:text-slate-100 mb-1">
                  ការពិពណ៌នាខ្លឹមសារ (Description)
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="បញ្ជាក់ពីខ្លឹមសារសង្ខេប ជំពូក ឬទំព័រដែលទាក់ទងនឹងមេរៀន..."
                  style={{ color: '#020617', backgroundColor: '#ffffff' }}
                  className="w-full px-3 py-2 font-medium text-slate-950 bg-white border border-slate-300 rounded-xl text-xs focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {/* Accordion: Pedagogical Helpers for Lesson Planning */}
              <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>ព័ត៌មានជំនួយសម្រាប់សរសេរកិច្ចតែងការ (ស្រេចចិត្ត)</span>
                  </span>
                  <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-100 dark:bg-indigo-900 px-2 py-0.5 rounded-full">
                    AI &amp; Plan Helper
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 text-[11px]">
                      ជំពូក ឬចំណងជើងរង (មួយជួរ = មួយជំពូក)៖
                    </label>
                    <textarea
                      rows={2}
                      value={newChaptersText}
                      onChange={(e) => setNewChaptersText(e.target.value)}
                      placeholder="ជំពូកទី១៖ សមីការដឺក្រេទី២&#10;ជំពូកទី២៖ ទ្រឹស្តីបទវីយែត"
                      style={{ color: '#020617', backgroundColor: '#ffffff' }}
                      className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-950 bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 text-[11px]">
                      លំហាត់ ឬសំណួរគំរូ (មួយជួរ = មួយលំហាត់)៖
                    </label>
                    <textarea
                      rows={2}
                      value={newExercisesText}
                      onChange={(e) => setNewExercisesText(e.target.value)}
                      placeholder="លំហាត់ទី១៖ រកឫសនៃ 2x² - 5x + 2 = 0&#10;លំហាត់ទី២៖ គណនា S និង P"
                      style={{ color: '#020617', backgroundColor: '#ffffff' }}
                      className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-950 bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 text-[11px]">
                    គន្លឹះគរុកោសល្យ ឬសម្ភារឧបទេសដែលត្រូវប្រើ៖
                  </label>
                  <input
                    type="text"
                    value={newTeachingNotes}
                    onChange={(e) => setNewTeachingNotes(e.target.value)}
                    placeholder="ឧ. ប្រើវិធីសាស្ត្រ Gallery Walk ជាមួយ Poster និង Sticky notes..."
                    style={{ color: '#020617', backgroundColor: '#ffffff' }}
                    className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-950 bg-white border border-slate-300 rounded-lg focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Action Checkbox: Attach directly to active lesson plan */}
              <div className="flex items-center gap-2 p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900/50">
                <input
                  type="checkbox"
                  id="attachToActivePlan"
                  checked={attachToActivePlan}
                  onChange={(e) => setAttachToActivePlan(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                />
                <label
                  htmlFor="attachToActivePlan"
                  className="text-xs font-bold text-emerald-950 dark:text-emerald-200 cursor-pointer select-none"
                >
                  ភ្ជាប់ឯកសារនេះជា «ឯកសារជំនួយកិច្ចតែងការបច្ចុប្បន្ន» ភ្លាមៗ (Attach to Active Lesson Plan)
                </label>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                បោះបង់
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>រក្សាទុក និង Upload ឯកសារ</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
