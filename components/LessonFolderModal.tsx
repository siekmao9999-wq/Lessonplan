'use client';

import React, { useState, useRef } from 'react';
import {
  Folder,
  FolderOpen,
  FileText,
  BookOpen,
  Presentation,
  Video,
  Bookmark,
  Plus,
  Trash2,
  Download,
  ExternalLink,
  Eye,
  X,
  Upload,
  Link as LinkIcon,
  Search,
  Sparkles,
  FileCheck,
  Check,
  Edit2,
  FileSpreadsheet,
  Image as ImageIcon,
  HelpCircle,
} from 'lucide-react';
import {
  LessonDocumentFolder,
  LessonDocumentItem,
  LessonDocumentCategory,
  LessonPlanData,
} from '@/types/lesson-plan';
import {
  LESSON_DOCUMENT_CATEGORIES,
  getFileTypeBadge,
  generateDefaultDocumentFolder,
} from '@/lib/lesson-folder';

interface LessonFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  folder: LessonDocumentFolder;
  plan: LessonPlanData;
  onUpdateFolder: (updatedFolder: LessonDocumentFolder) => void;
}

export function LessonFolderModal({
  isOpen,
  onClose,
  folder,
  plan,
  onUpdateFolder,
}: LessonFolderModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [isEditingFolderName, setIsEditingFolderName] = useState<boolean>(false);
  const [editingFolderNameValue, setEditingFolderNameValue] = useState<string>(folder.folderName);
  const [previewDoc, setPreviewDoc] = useState<LessonDocumentItem | null>(null);

  // New Document Form State
  const [addMode, setAddMode] = useState<'upload' | 'link' | 'note'>('upload');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCategory, setNewCategory] = useState<LessonDocumentCategory>('curriculum');
  const [newUrl, setNewUrl] = useState<string>('');
  const [newDescription, setNewDescription] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    size: string;
    type: LessonDocumentItem['fileType'];
    dataUrl: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Filter documents
  const filteredDocs = (folder.documents || []).filter((doc) => {
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.description && doc.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (doc.fileName && doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Handle file selection from local device
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    let fileType: LessonDocumentItem['fileType'] = 'doc';
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') fileType = 'pdf';
    else if (['ppt', 'pptx'].includes(ext || '')) fileType = 'slide';
    else if (['xls', 'xlsx', 'csv'].includes(ext || '')) fileType = 'sheet';
    else if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(ext || '')) fileType = 'image';
    else if (['doc', 'docx'].includes(ext || '')) fileType = 'doc';

    const sizeStr =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setUploadedFile({
        name: file.name,
        size: sizeStr,
        type: fileType,
        dataUrl: result,
      });
      if (!newTitle) {
        setNewTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveNewDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    let docType: LessonDocumentItem['fileType'] = 'note';
    let docUrl = newUrl;
    let fileName = '';
    let fileSize = '';

    if (addMode === 'upload' && uploadedFile) {
      docType = uploadedFile.type;
      docUrl = uploadedFile.dataUrl;
      fileName = uploadedFile.name;
      fileSize = uploadedFile.size;
    } else if (addMode === 'link') {
      docType = 'link';
      docUrl = newUrl.trim() || '#';
      fileName = newUrl.trim();
    } else {
      docType = 'note';
    }

    const categoryObj = LESSON_DOCUMENT_CATEGORIES.find((c) => c.id === newCategory);

    const newDoc: LessonDocumentItem = {
      id: `doc-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      categoryLabel: categoryObj?.nameKh,
      fileType: docType,
      fileUrl: docUrl,
      fileName: fileName || undefined,
      fileSize: fileSize || undefined,
      description: newDescription.trim() || undefined,
      createdAt: new Date().toISOString().split('T')[0],
    };

    const updatedDocuments = [newDoc, ...(folder.documents || [])];
    onUpdateFolder({
      ...folder,
      documents: updatedDocuments,
    });

    // Reset form
    setNewTitle('');
    setNewUrl('');
    setNewDescription('');
    setUploadedFile(null);
    setShowAddForm(false);
  };

  const handleDeleteDocument = (id: string) => {
    if (confirm('តើអ្នកពិតជាចង់លុបឯកសារនេះចេញពី Folder មែនទេ?')) {
      const updated = (folder.documents || []).filter((d) => d.id !== id);
      onUpdateFolder({
        ...folder,
        documents: updated,
      });
    }
  };

  const handleSaveFolderName = () => {
    if (editingFolderNameValue.trim()) {
      onUpdateFolder({
        ...folder,
        folderName: editingFolderNameValue.trim(),
      });
    }
    setIsEditingFolderName(false);
  };

  const handleAutoPopulateDefaults = () => {
    const generated = generateDefaultDocumentFolder(plan);
    const existingIds = new Set((folder.documents || []).map((d) => d.title));
    const newItems = generated.documents.filter((d) => !existingIds.has(d.title));

    onUpdateFolder({
      ...folder,
      documents: [...(folder.documents || []), ...newItems],
    });
  };

  const getCategoryIcon = (catId: LessonDocumentCategory) => {
    switch (catId) {
      case 'curriculum':
        return <BookOpen className="w-4 h-4 text-emerald-600" />;
      case 'worksheet':
        return <FileText className="w-4 h-4 text-indigo-600" />;
      case 'slide':
        return <Presentation className="w-4 h-4 text-amber-600" />;
      case 'media':
        return <Video className="w-4 h-4 text-rose-600" />;
      case 'reference':
        return <Bookmark className="w-4 h-4 text-sky-600" />;
      default:
        return <Folder className="w-4 h-4 text-slate-600" />;
    }
  };

  const getDocTypeIcon = (type: LessonDocumentItem['fileType']) => {
    switch (type) {
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-500" />;
      case 'slide':
        return <Presentation className="w-5 h-5 text-amber-500" />;
      case 'sheet':
        return <FileSpreadsheet className="w-5 h-5 text-emerald-500" />;
      case 'image':
        return <ImageIcon className="w-5 h-5 text-purple-500" />;
      case 'link':
        return <LinkIcon className="w-5 h-5 text-cyan-600" />;
      default:
        return <FileText className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-amber-50 via-sky-50 to-indigo-50 dark:from-slate-800 dark:via-slate-850 dark:to-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-300 dark:border-amber-700/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
              <FolderOpen className="w-6 h-6" />
            </div>
            <div>
              {isEditingFolderName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editingFolderNameValue}
                    onChange={(e) => setEditingFolderNameValue(e.target.value)}
                    className="text-base font-bold text-slate-800 dark:text-white px-2 py-0.5 border border-sky-400 rounded bg-white dark:bg-slate-800 focus:outline-hidden"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveFolderName}
                    className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                    title="រក្សាទុក"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setIsEditingFolderName(false)}
                    className="p-1 text-slate-500 hover:bg-slate-100 rounded"
                    title="បោះបង់"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h3 className="font-moul text-base text-slate-900 dark:text-white">
                    {folder.folderName || 'ថតឯកសារមេរៀន (Lesson Documents Folder)'}
                  </h3>
                  <button
                    onClick={() => {
                      setEditingFolderNameValue(folder.folderName);
                      setIsEditingFolderName(true);
                    }}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-0.5 rounded cursor-pointer"
                    title="ប្តូរឈ្មោះ Folder"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span>មុខវិជ្ជា៖ {plan.generalInfo.subject}</span>
                <span>•</span>
                <span>{plan.generalInfo.grade}</span>
                <span>•</span>
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  {folder.documents?.length || 0} ឯកសារក្នុង Folder
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoPopulateDefaults}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded-lg transition cursor-pointer"
              title="បន្ថែមឯកសារយោងក្រសួង និងសៀវភៅពុម្ពស្វ័យប្រវត្តិ"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>បំពេញឯកសារស្តង់ដារ</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Controls & Category Tabs */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ស្វែងរកឯកសារ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {/* Add Document button */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddForm ? 'បិទផ្ទាំងបញ្ចូល' : 'បញ្ចូលឯកសារថ្មី (Add File)'}</span>
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-full font-medium transition cursor-pointer shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            ទាំងអស់ ({folder.documents?.length || 0})
          </button>
          {LESSON_DOCUMENT_CATEGORIES.map((cat) => {
            const count = (folder.documents || []).filter((d) => d.category === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition cursor-pointer shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{cat.nameKh}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCategory === cat.id ? 'bg-amber-800 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Add New Document Form */}
          {showAddForm && (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/40 dark:bg-amber-950/20 shadow-xs animate-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3 border-b border-amber-200/60 dark:border-amber-800/40 pb-2">
                <h4 className="font-bold text-xs text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-amber-600" />
                  <span>បញ្ចូលឯកសារមេរៀនថ្មីទៅក្នុង Folder</span>
                </h4>
                <div className="flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setAddMode('upload')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer font-medium ${
                      addMode === 'upload'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Upload className="w-3 h-3 inline mr-1" /> ផ្ទុកឯកសារពីកុំព្យូទ័រ
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMode('link')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer font-medium ${
                      addMode === 'link'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <LinkIcon className="w-3 h-3 inline mr-1" /> តំណភ្ជាប់ (Link/Drive)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMode('note')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer font-medium ${
                      addMode === 'note'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <FileText className="w-3 h-3 inline mr-1" /> កំណត់ចំណាំខ្លឹមសារ
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveNewDocument} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      ឈ្មោះឯកសារ (Title) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="ឧ. សៀវភៅគោលជំពូកទី៣, សន្លឹកកិច្ចការទី២..."
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      ប្រភេទឯកសារ (Category)
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as LessonDocumentCategory)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                    >
                      {LESSON_DOCUMENT_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.nameKh}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {addMode === 'upload' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      ជ្រើសរើសឯកសារ (PDF, Word, Excel, PowerPoint, រូបភាព)
                    </label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-amber-300 dark:border-amber-700 rounded-xl p-4 text-center cursor-pointer hover:bg-amber-100/40 dark:hover:bg-amber-950/40 transition bg-white/70 dark:bg-slate-800/70"
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.svg,.webp"
                      />
                      {uploadedFile ? (
                        <div className="flex items-center justify-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                          <FileCheck className="w-5 h-5 text-emerald-600" />
                          <span>បានជ្រើស៖ {uploadedFile.name} ({uploadedFile.size})</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Upload className="w-6 h-6 text-amber-600 mx-auto" />
                          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                            ចុចទីនេះដើម្បីជ្រើសរើសឯកសារពីកុំព្យូទ័រ
                          </p>
                          <p className="text-[11px] text-slate-400">
                            គាំទ្រ PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), រូបភាព
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {addMode === 'link' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      តំណភ្ជាប់គេហទំព័រ ឬ Google Drive (URL) *
                    </label>
                    <input
                      type="url"
                      placeholder="https://drive.google.com/... ឬ https://youtube.com/..."
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    កំណត់សម្គាល់បន្ថែម ឬការណែនាំប្រើប្រាស់
                  </label>
                  <textarea
                    rows={2}
                    placeholder="ឧ. ប្រើសម្រាប់បង្ហាញនៅជំហានទី៣ សកម្មភាពទី១..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setUploadedFile(null);
                    }}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 rounded-lg cursor-pointer transition"
                  >
                    បោះបង់
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs cursor-pointer transition flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>រក្សាទុកក្នុង Folder</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Document Items List */}
          {filteredDocs.length === 0 ? (
            <div className="text-center py-12 px-4 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50">
              <FolderOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h5 className="font-semibold text-sm text-slate-700 dark:text-slate-300 mb-1">
                មិនទាន់មានឯកសារនៅក្នុងប្រភេទនេះទេ
              </h5>
              <p className="text-xs text-slate-400 max-w-md mx-auto mb-4">
                លោកគ្រូអ្នកគ្រូអាចចុច «បញ្ចូលឯកសារថ្មី» ឬចុច «បំពេញឯកសារស្តង់ដារ» ដើម្បីបញ្ចូលសៀវភៅពុម្ព និងសន្លឹកកិច្ចការស្វ័យប្រវត្តិ។
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => setShowAddForm(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>បញ្ចូលឯកសារថ្មី</span>
                </button>
                <button
                  onClick={handleAutoPopulateDefaults}
                  className="px-3.5 py-1.5 text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/40 dark:text-amber-300 rounded-lg transition cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>បំពេញឯកសារស្តង់ដារ</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDocs.map((doc) => {
                const badge = getFileTypeBadge(doc.fileType);
                const categoryObj = LESSON_DOCUMENT_CATEGORIES.find((c) => c.id === doc.category);

                return (
                  <div
                    key={doc.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:shadow-md transition flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Row: File icon, Type Badge, Category */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600">
                            {getDocTypeIcon(doc.fileType)}
                          </div>
                          <div>
                            <span
                              className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.colorClass}`}
                            >
                              {badge.label}
                            </span>
                            {doc.fileSize && (
                              <span className="ml-1.5 text-[10px] text-slate-400">
                                {doc.fileSize}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Category Badge */}
                        <div
                          className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md border ${
                            categoryObj?.badgeClass || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {getCategoryIcon(doc.category)}
                          <span>{categoryObj?.nameKh || doc.category}</span>
                        </div>
                      </div>

                      {/* Title */}
                      <h5 className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-amber-600 transition mb-1 leading-snug">
                        {doc.title}
                      </h5>

                      {/* Description */}
                      {doc.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mb-2">
                          {doc.description}
                        </p>
                      )}

                      {/* File Name / Date */}
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        {doc.fileName && (
                          <span className="truncate max-w-[180px]">ឯកសារ៖ {doc.fileName}</span>
                        )}
                        <span>•</span>
                        <span>កាលបរិច្ឆេទ៖ {doc.createdAt}</span>
                      </div>
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div className="flex items-center gap-1.5">
                        {doc.fileUrl && doc.fileUrl !== '#' && (
                          <>
                            {doc.fileType === 'image' || doc.fileType === 'note' ? (
                              <button
                                onClick={() => setPreviewDoc(doc)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-300 rounded-md transition cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>មើល</span>
                              </button>
                            ) : (
                              <a
                                href={doc.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-300 rounded-md transition cursor-pointer"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>បើកមើល</span>
                              </a>
                            )}

                            {doc.fileUrl.startsWith('data:') && (
                              <a
                                href={doc.fileUrl}
                                download={doc.fileName || `${doc.title}.pdf`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 rounded-md transition cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>ទាញយក</span>
                              </a>
                            )}
                          </>
                        )}
                      </div>

                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition cursor-pointer"
                        title="លុបឯកសារនេះ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs">
          <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Folder className="w-4 h-4 text-amber-600" />
            <span>
              ឯកសារទាំងអស់ត្រូវបានរក្សាទុកដោយស្វ័យប្រវត្តិក្នងកិច្ចតែងការបង្រៀននេះ។
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white font-medium rounded-lg transition cursor-pointer"
          >
            បិទ
          </button>
        </div>

        {/* Sub-modal: Quick Preview */}
        {previewDoc && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {previewDoc.title}
                </h4>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {previewDoc.fileType === 'image' && previewDoc.fileUrl && (
                <div className="mb-3 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.title}
                    className="max-h-80 mx-auto rounded-lg shadow-xs"
                  />
                </div>
              )}

              {previewDoc.description && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  <p className="font-semibold mb-1">ព័ត៌មានលម្អិត៖</p>
                  <p>{previewDoc.description}</p>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 text-xs font-semibold rounded-lg"
                >
                  បិទផ្ទាំង
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
