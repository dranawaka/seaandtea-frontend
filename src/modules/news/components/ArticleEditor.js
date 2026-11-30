import React, { useEffect, useRef, useState } from 'react';
import {
  Bold, Heading2, Heading3, Image as ImageIcon, Italic, Link2, List,
  ListOrdered, Quote, Redo, Underline, Undo
} from 'lucide-react';
import { isSafeHttpUrl } from '../utils/articleHtml';
import { validateUploadFile } from '../../../shared/config/api';

const ToolbarButton = ({ label, onClick, children, active = false }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
    className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-gray-700 hover:bg-primary-50 ${
      active ? 'border-primary-400 bg-primary-50' : 'border-transparent'
    }`}
  >
    {children}
  </button>
);

const ArticleEditor = ({ value, onChange, onUploadImage, disabled = false }) => {
  const editorRef = useRef(null);
  const savedRange = useRef(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      // Older browsers ignore the paragraph separator.
    }
    if (document.activeElement === editor) return;
    const next = value || '';
    if (editor.innerHTML !== next) editor.innerHTML = next;
  }, [value]);

  const emit = () => {
    onChange(editorRef.current?.innerHTML || '');
  };

  const focusEditor = () => {
    editorRef.current?.focus();
  };

  const restoreSelection = () => {
    const selection = window.getSelection();
    if (!savedRange.current || !selection) return;
    selection.removeAllRanges();
    selection.addRange(savedRange.current);
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    if (editorRef.current?.contains(selection.anchorNode)) {
      savedRange.current = selection.getRangeAt(0);
    }
  };

  const exec = (command, arg = null) => {
    if (disabled) return;
    focusEditor();
    restoreSelection();
    if (command === 'formatBlock' && arg) {
      const applied = document.execCommand(command, false, arg);
      if (!applied) document.execCommand(command, false, `<${arg}>`);
    } else {
      document.execCommand(command, false, arg);
    }
    emit();
  };

  const applyLink = () => {
    const href = linkUrl.trim();
    if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) {
      setImageError('Link must start with http://, https://, or mailto:');
      return;
    }
    setImageError('');
    focusEditor();
    restoreSelection();
    const selection = window.getSelection();
    const selected = selection && selection.toString();
    if (selected) {
      document.execCommand('createLink', false, href);
    } else {
      document.execCommand('insertHTML', false, `<a href="${href}">${href}</a>`);
    }
    emit();
    setLinkOpen(false);
  };

  const insertImage = (src, alt) => {
    if (!isSafeHttpUrl(src)) {
      setImageError('Image address must start with http:// or https://');
      return;
    }
    setImageError('');
    const safeAlt = String(alt || '').replace(/"/g, '');
    focusEditor();
    restoreSelection();
    document.execCommand('insertHTML', false, `<img src="${src.trim()}" alt="${safeAlt}">`);
    emit();
    setImageUrl('');
    setImageAlt('');
    setImageOpen(false);
  };

  const uploadImage = async (file) => {
    const error = validateUploadFile(file);
    if (error) {
      setImageError(error);
      return;
    }
    if (!onUploadImage) {
      setImageError('Image upload is unavailable.');
      return;
    }
    setUploading(true);
    setImageError('');
    try {
      const uploaded = await onUploadImage(file);
      const src = uploaded?.imageUrl || uploaded;
      if (!src) throw new Error('Upload did not return an image address');
      insertImage(src, imageAlt || file.name.replace(/\.[^.]+$/, ''));
    } catch (err) {
      setImageError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleBlur = () => {
    saveSelection();
  };

  return (
    <div className={`rounded-xl border border-gray-200 bg-white ${disabled ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 px-2 py-1.5">
        <ToolbarButton label="Bold" onClick={() => exec('bold')}><Bold className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Italic" onClick={() => exec('italic')}><Italic className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Underline" onClick={() => exec('underline')}><Underline className="h-4 w-4" /></ToolbarButton>
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Heading" onClick={() => exec('formatBlock', 'h2')}><Heading2 className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Subheading" onClick={() => exec('formatBlock', 'h3')}><Heading3 className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Paragraph" onClick={() => exec('formatBlock', 'p')}>
          <span className="text-xs font-semibold">P</span>
        </ToolbarButton>
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Bulleted list" onClick={() => exec('insertUnorderedList')}><List className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Numbered list" onClick={() => exec('insertOrderedList')}><ListOrdered className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Quote" onClick={() => exec('formatBlock', 'blockquote')}><Quote className="h-4 w-4" /></ToolbarButton>
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Link" onClick={() => { saveSelection(); setImageOpen(false); setLinkOpen((open) => !open); }}>
          <Link2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton label="Image" onClick={() => { saveSelection(); setLinkOpen(false); setImageOpen((open) => !open); }}>
          <ImageIcon className="h-4 w-4" />
        </ToolbarButton>
        <span className="mx-1 h-5 w-px bg-gray-200" />
        <ToolbarButton label="Undo" onClick={() => exec('undo')}><Undo className="h-4 w-4" /></ToolbarButton>
        <ToolbarButton label="Redo" onClick={() => exec('redo')}><Redo className="h-4 w-4" /></ToolbarButton>
      </div>

      {linkOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-sand px-3 py-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                applyLink();
              }
            }}
            placeholder="https://example.com"
            className="min-w-[16rem] flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={applyLink} className="rounded-md bg-primary-700 px-3 py-1.5 text-sm font-medium text-white">
            Insert link
          </button>
          <button type="button" onClick={() => exec('unlink')} className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm">
            Remove link
          </button>
        </div>
      )}

      {imageOpen && (
        <div className="space-y-2 border-b border-gray-100 bg-sand px-3 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  insertImage(imageUrl, imageAlt);
                }
              }}
              placeholder="Paste an image URL"
              className="min-w-[16rem] flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={imageAlt}
              onChange={(event) => setImageAlt(event.target.value)}
              placeholder="Description"
              className="w-40 rounded-md border border-gray-300 px-3 py-1.5 text-sm"
            />
            <button type="button" onClick={() => insertImage(imageUrl, imageAlt)} className="rounded-md bg-primary-700 px-3 py-1.5 text-sm font-medium text-white">
              Add image
            </button>
            <label className="cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
              {uploading ? 'Uploading…' : 'Upload'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading || disabled}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) uploadImage(file);
                }}
              />
            </label>
          </div>
          <p className="text-xs text-gray-500">JPEG, PNG, or WebP, up to 10 MB. Add as many images as the story needs.</p>
          {imageError && <p className="text-sm text-red-600">{imageError}</p>}
        </div>
      )}

      <div
        ref={editorRef}
        className="article-body article-editor min-h-[320px] px-4 py-4 focus:outline-none"
        contentEditable={!disabled}
        role="textbox"
        aria-multiline="true"
        aria-label="Article body"
        data-placeholder="Write the article. Use the toolbar for headings, lists, links, and images."
        suppressContentEditableWarning
        onInput={emit}
        onBlur={handleBlur}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
      />
    </div>
  );
};

export default ArticleEditor;
