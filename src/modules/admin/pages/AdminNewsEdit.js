import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle, Eye, ImagePlus, Save, Send, User } from 'lucide-react';
import { createNewsPostApi, getNewsByIdApi, updateNewsPostApi, uploadArticleImageApi, validateUploadFile } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
import ArticleAuthor from '../../news/components/ArticleAuthor';
import ArticleBody from '../../news/components/ArticleBody';
import ArticleEditor from '../../news/components/ArticleEditor';
import ArticleShare, { articlePublicUrl } from '../../news/components/ArticleShare';
import {
  ARTICLE_LIMITS,
  countArticleImages,
  isSafeHttpUrl,
  plainTextFromHtml,
  sanitizeArticleHtml,
  toEditorHtml
} from '../../news/utils/articleHtml';

const fieldClass = 'block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-ink shadow-sm placeholder:text-ink/40 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

const contentKey = (value) => JSON.stringify({
  title: value.title || '',
  excerpt: value.excerpt || '',
  body: value.body || '',
  coverImageUrl: value.coverImageUrl || '',
  authorName: value.authorName || '',
  authorImageUrl: value.authorImageUrl || ''
});

const timeFromApi = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
};

const savedPhrase = (savedAt, now, dirty) => {
  if (dirty) return 'Unsaved changes';
  if (!savedAt) return 'Not saved yet';
  const seconds = Math.max(0, Math.round((now - savedAt) / 1000));
  if (seconds < 45) return 'Saved moments ago';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `Saved ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Saved ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.round(hours / 24);
  return `Saved ${days} ${days === 1 ? 'day' : 'days'} ago`;
};

const ImageDropzone = ({
  label,
  hint,
  value,
  error,
  uploading,
  onUrlChange,
  onFile,
  onClear,
  shape = 'cover',
  urlPlaceholder = 'Or paste an image URL',
  children
}) => {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const hasImage = Boolean(value && isSafeHttpUrl(value));

  const takeFile = (file) => {
    if (file) onFile(file);
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    takeFile(event.dataTransfer.files?.[0]);
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      className="hidden"
      disabled={uploading}
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        takeFile(file);
      }}
    />
  );

  const dropProps = {
    onDragEnter: (event) => {
      event.preventDefault();
      setDragOver(true);
    },
    onDragOver: (event) => {
      event.preventDefault();
      setDragOver(true);
    },
    onDragLeave: (event) => {
      if (event.currentTarget.contains(event.relatedTarget)) return;
      setDragOver(false);
    },
    onDrop
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div>
      {shape === 'avatar' ? (
        <div className="flex items-start gap-3">
          <button
            type="button"
            aria-label={label}
            disabled={uploading}
            onClick={openPicker}
            {...dropProps}
            className={`relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dashed bg-primary-50 ${
              dragOver ? 'border-primary-600 ring-2 ring-primary-500/30' : 'border-gray-300'
            }`}
          >
            {hasImage ? (
              <img src={value} alt="" className="pointer-events-none h-full w-full object-cover" />
            ) : (
              <User className="h-6 w-6 text-primary-800" />
            )}
            {uploading && <span className="absolute inset-0 bg-white/70 text-[10px] font-medium leading-[4rem] text-primary-800">…</span>}
          </button>
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      ) : (
        <button
          type="button"
          aria-label={label}
          disabled={uploading}
          onClick={openPicker}
          {...dropProps}
          className={`flex min-h-[9.5rem] w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center ${
            dragOver ? 'border-primary-600 bg-primary-50' : 'border-gray-300 bg-primary-50'
          }`}
        >
          {hasImage ? (
            <img src={value} alt="" className="pointer-events-none h-36 w-full rounded-lg object-cover" />
          ) : (
            <>
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary-800 shadow-card">
                <ImagePlus className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-ink">
                {uploading ? 'Uploading…' : 'Drag and drop a cover image, or browse'}
              </span>
              <span className="mt-1 text-xs text-gray-500">{hint}</span>
            </>
          )}
        </button>
      )}
      {fileInput}
      <input
        type="url"
        value={value}
        onChange={(event) => onUrlChange(event.target.value)}
        placeholder={urlPlaceholder}
        aria-label={`${label} URL`}
        className={`${fieldClass} mt-2 ${error ? 'border-red-500' : ''}`}
      />
      {shape === 'cover' && hasImage && (
        <p className="mt-1 text-xs text-gray-500">Drop a new file on the image to replace it.</p>
      )}
      {value && (
        <button type="button" onClick={onClear} className="mt-1 text-sm text-red-700 hover:underline">
          Remove
        </button>
      )}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

const AdminNewsEdit = () => {
  const { id: postId } = useParams();
  const navigate = useNavigate();
  const { user, token, isLoading: authLoading } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveIntent, setSaveIntent] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [authorImageUploading, setAuthorImageUploading] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [baseline, setBaseline] = useState(() => contentKey({
    title: '',
    excerpt: '',
    body: '',
    coverImageUrl: '',
    authorName: '',
    authorImageUrl: ''
  }));
  const [form, setForm] = useState({
    title: '',
    excerpt: '',
    body: '',
    coverImageUrl: '',
    authorName: '',
    authorImageUrl: '',
    isPublished: false
  });

  const isNewPost = postId === 'new' || !postId;
  const accountName = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  const dirty = contentKey(form) !== baseline;
  const published = Boolean(post && !post.isNew && post.isPublished);
  const phrase = savedPhrase(savedAt, now, dirty);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user?.role !== 'ADMIN') {
      navigate('/admin');
      return;
    }
    if (isNewPost) {
      setLoading(false);
      setPost({ isNew: true });
      return;
    }
    const idNum = postId ? parseInt(postId, 10) : null;
    if (!idNum || Number.isNaN(idNum)) {
      navigate('/admin');
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getNewsByIdApi(idNum, token);
        if (cancelled) return;
        if (!data) {
          setMessage({ type: 'error', text: 'Article not found.' });
          setLoading(false);
          return;
        }
        const nextForm = {
          title: data.title || '',
          excerpt: data.excerpt || '',
          body: toEditorHtml(data.body || ''),
          coverImageUrl: data.coverImageUrl || '',
          authorName: data.authorName || '',
          authorImageUrl: data.authorImageUrl || '',
          isPublished: data.isPublished !== false
        };
        setPost(data);
        setForm(nextForm);
        setBaseline(contentKey(nextForm));
        setSavedAt(timeFromApi(data.updatedAt) || timeFromApi(data.createdAt));
      } catch (err) {
        if (!cancelled) setMessage({ type: 'error', text: err.message || 'Failed to load article.' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [user, postId, isNewPost, navigate, token, authLoading]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const uploadImage = (file) => uploadArticleImageApi(file, token);

  const uploadCover = async (file) => {
    const error = validateUploadFile(file);
    if (error) {
      setErrors((prev) => ({ ...prev, coverImageUrl: error }));
      return;
    }
    setCoverUploading(true);
    try {
      const uploaded = await uploadImage(file);
      handleChange('coverImageUrl', uploaded.imageUrl || '');
    } catch (err) {
      setErrors((prev) => ({ ...prev, coverImageUrl: err.message || 'Cover upload failed' }));
    } finally {
      setCoverUploading(false);
    }
  };

  const uploadAuthorImage = async (file) => {
    const error = validateUploadFile(file);
    if (error) {
      setErrors((prev) => ({ ...prev, authorImageUrl: error }));
      return;
    }
    setAuthorImageUploading(true);
    try {
      const uploaded = await uploadImage(file);
      handleChange('authorImageUrl', uploaded.imageUrl || '');
    } catch (err) {
      setErrors((prev) => ({ ...prev, authorImageUrl: err.message || 'Author photo upload failed' }));
    } finally {
      setAuthorImageUploading(false);
    }
  };

  const validate = () => {
    const next = {};
    const title = (form.title || '').trim();
    const excerpt = (form.excerpt || '').trim();
    const body = sanitizeArticleHtml(form.body || '');
    const cover = (form.coverImageUrl || '').trim();
    const authorName = (form.authorName || '').trim();
    const authorImage = (form.authorImageUrl || '').trim();
    if (!title) next.title = 'Title is required';
    if (title.length > ARTICLE_LIMITS.TITLE) next.title = `Title must be at most ${ARTICLE_LIMITS.TITLE} characters`;
    if (excerpt.length > ARTICLE_LIMITS.EXCERPT) next.excerpt = `Summary must be at most ${ARTICLE_LIMITS.EXCERPT} characters`;
    if (authorName.length > ARTICLE_LIMITS.AUTHOR_NAME) next.authorName = `Author name must be at most ${ARTICLE_LIMITS.AUTHOR_NAME} characters`;
    if (authorImage && !isSafeHttpUrl(authorImage)) next.authorImageUrl = 'Author photo must be an http or https URL';
    if (!plainTextFromHtml(body) && countArticleImages(body) === 0) next.body = 'Write the article or add an image';
    if ((form.body || '').length > ARTICLE_LIMITS.BODY) next.body = `Article must be at most ${ARTICLE_LIMITS.BODY} characters`;
    if (countArticleImages(body) > ARTICLE_LIMITS.IMAGES) next.body = `Use at most ${ARTICLE_LIMITS.IMAGES} images`;
    if (cover && !isSafeHttpUrl(cover)) next.coverImageUrl = 'Cover image must be an http or https URL';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const persist = async (publish) => {
    if (!validate()) {
      setPreview(false);
      setMessage({ type: 'error', text: 'Check the highlighted fields before saving.' });
      return;
    }
    setSaving(true);
    setSaveIntent(publish ? 'publish' : 'draft');
    setMessage({ type: '', text: '' });
    try {
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        body: sanitizeArticleHtml(form.body),
        coverImageUrl: form.coverImageUrl.trim(),
        authorName: form.authorName.trim(),
        authorImageUrl: form.authorImageUrl.trim(),
        isPublished: publish
      };
      if (isNewPost) {
        const created = await createNewsPostApi(payload, token);
        setMessage({ type: 'success', text: publish ? 'Article published.' : 'Draft saved.' });
        navigate(`/admin/news/${created.id}/edit`, { replace: true });
      } else {
        const updated = await updateNewsPostApi(post.id, payload, token);
        const nextForm = {
          ...form,
          isPublished: publish,
          body: toEditorHtml(updated.body || form.body)
        };
        setPost((prev) => ({ ...prev, ...updated, isPublished: publish }));
        setForm(nextForm);
        setBaseline(contentKey(nextForm));
        setSavedAt(Date.now());
        setMessage({ type: 'success', text: publish ? 'Article published.' : 'Draft saved.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || (isNewPost ? 'Failed to create article' : 'Failed to save article') });
    } finally {
      setSaving(false);
      setSaveIntent(null);
    }
  };

  if (authLoading || user?.role !== 'ADMIN') {
    if (authLoading) {
      return (
        <div className="bg-sand flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" />
        </div>
      );
    }
    return null;
  }
  if (loading || (!post && !isNewPost)) {
    return (
      <div className="bg-sand flex min-h-screen items-center justify-center">
        <div className="text-center">
          {loading && <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-b-2 border-primary-600" />}
          {!loading && message.text && <p className="mb-4 text-red-600">{message.text}</p>}
          {!loading && <button type="button" onClick={() => navigate('/admin')} className="text-primary-900 hover:underline">Back to Admin</button>}
        </div>
      </div>
    );
  }

  const draftSaving = saving && saveIntent === 'draft';
  const publishSaving = saving && saveIntent === 'publish';

  return (
    <div className="bg-sand min-h-screen pb-16">
      <div className="sticky top-[4.25rem] z-40 border-b border-gray-200 bg-white/95 backdrop-blur sm:top-[4.75rem]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="text-xs text-gray-500">
              <Link to="/admin" className="hover:text-primary-900">Admin</Link>
              <span className="mx-1.5">/</span>
              <Link to="/articles" className="hover:text-primary-900">Articles</Link>
              <span className="mx-1.5">/</span>
              <span>{isNewPost ? 'New article' : 'Edit article'}</span>
            </p>
            <h1 className="font-display text-2xl font-medium text-primary-900 sm:text-3xl">
              {isNewPost ? 'Write an article' : 'Edit article'}
            </h1>
            <p className="mt-0.5 text-sm text-ink/70">
              Format your story, add imagery, and publish to the public journal.
            </p>
            <p className={`mt-1 inline-flex items-center gap-2 text-sm ${dirty ? 'text-accent-700' : 'text-primary-900'}`}>
              <span className={`h-2 w-2 rounded-full ${published && !dirty ? 'bg-primary-800' : 'bg-accent-500'}`} />
              <span className="font-medium">{published ? 'Published' : 'Draft'}</span>
              <span className="text-gray-500">· {phrase}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreview((current) => !current)}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-gray-50"
            >
              <Eye className="h-4 w-4" />
              {preview ? 'Back to editor' : 'Preview'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Cancel
            </button>
            <button
              type="button"
              onClick={() => persist(false)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-gray-50 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {draftSaving ? 'Saving…' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={() => persist(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {publishSaving ? 'Publishing…' : 'Publish Article'}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        {message.text && (
          <div className={`mb-5 flex items-start rounded-xl p-4 ${message.type === 'success' ? 'bg-primary-50 text-primary-800' : 'bg-red-50 text-red-800'}`}>
            {message.type === 'success' ? <CheckCircle className="mr-2 mt-0.5 h-5 w-5" /> : <AlertCircle className="mr-2 mt-0.5 h-5 w-5" />}
            <p className="text-sm">{message.text}</p>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem]">
          <section className="rounded-2xl border border-primary-100 bg-white shadow-card">
            <div className="border-b border-gray-100 px-6 py-3 text-sm text-gray-500">
              <span className="font-medium text-ink">{published ? 'Published' : 'Draft'}</span>
              <span> · {phrase}</span>
            </div>
            <div className="space-y-5 px-6 py-6">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500" htmlFor="article-title">
                  Article title
                </label>
                <input
                  id="article-title"
                  type="text"
                  maxLength={ARTICLE_LIMITS.TITLE}
                  value={form.title}
                  onChange={(event) => handleChange('title', event.target.value)}
                  className={`w-full border-0 bg-transparent px-0 font-display text-3xl font-medium leading-tight text-primary-900 placeholder:text-primary-900/35 focus:outline-none focus:ring-0 ${errors.title ? 'rounded-md ring-2 ring-red-400' : ''}`}
                  placeholder="The title of your story"
                />
                {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
                  <label className="text-sm font-semibold text-ink" htmlFor="article-excerpt">Summary</label>
                  <span className="text-xs text-gray-500">A short summary for lists and social sharing</span>
                </div>
                <div className="relative">
                  <textarea
                    id="article-excerpt"
                    value={form.excerpt}
                    maxLength={ARTICLE_LIMITS.EXCERPT}
                    onChange={(event) => handleChange('excerpt', event.target.value)}
                    rows={3}
                    className={`${fieldClass} pb-7 ${errors.excerpt ? 'border-red-500' : ''}`}
                    placeholder="What should readers know before they open the story?"
                  />
                  <span className={`pointer-events-none absolute bottom-2 right-3 text-xs tabular-nums ${form.excerpt.length >= ARTICLE_LIMITS.EXCERPT ? 'text-red-600' : 'text-gray-400'}`}>
                    {form.excerpt.length} / {ARTICLE_LIMITS.EXCERPT}
                  </span>
                </div>
                {errors.excerpt && <p className="mt-1 text-sm text-red-600">{errors.excerpt}</p>}
              </div>

              {preview ? (
                <div className="border-t border-gray-100 pt-5">
                  <h2 className="mb-4 font-display text-3xl text-primary-900">{form.title || 'Untitled'}</h2>
                  {(form.authorName.trim() || (form.authorImageUrl && isSafeHttpUrl(form.authorImageUrl))) && (
                    <p className="mb-4 text-sm text-ink/70">
                      <ArticleAuthor
                        name={form.authorName.trim()}
                        imageUrl={isSafeHttpUrl(form.authorImageUrl) ? form.authorImageUrl : ''}
                      />
                    </p>
                  )}
                  <ArticleBody html={form.body} />
                </div>
              ) : (
                <ArticleEditor
                  value={form.body}
                  onChange={(html) => handleChange('body', html)}
                  onUploadImage={uploadImage}
                />
              )}
              {errors.body && <p className="text-sm text-red-600">{errors.body}</p>}
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-48">
            <section className="rounded-2xl border border-primary-100 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg text-primary-900">Publishing status</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${published ? 'bg-primary-50 text-primary-800' : 'bg-accent-50 text-accent-700'}`}>
                  {published ? 'Published' : 'Draft'}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink/70">
                {published
                  ? 'This story is on the public journal. Save a draft to take it down.'
                  : 'Drafts stay off the public journal until you publish.'}
              </p>
              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => persist(true)}
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {publishSaving ? 'Publishing…' : 'Publish Article'}
                </button>
                <button
                  type="button"
                  onClick={() => persist(false)}
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-gray-50 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {draftSaving ? 'Saving…' : 'Save Draft'}
                </button>
              </div>
              {!isNewPost && published && post?.id && (
                <div className="mt-4 space-y-3 border-t border-gray-100 pt-4">
                  <Link to={`/articles/${post.id}`} className="text-sm font-medium text-primary-900 hover:underline">
                    Open the public article
                  </Link>
                  <ArticleShare title={form.title} text={form.excerpt || form.title} url={articlePublicUrl(post.id)} />
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-primary-100 bg-white p-5 shadow-card">
              <h2 className="mb-3 font-display text-lg text-primary-900">Cover image</h2>
              <ImageDropzone
                label="Cover image"
                hint="JPEG, PNG, or WebP, up to 10 MB"
                value={form.coverImageUrl}
                error={errors.coverImageUrl}
                uploading={coverUploading}
                onUrlChange={(url) => handleChange('coverImageUrl', url)}
                onFile={uploadCover}
                onClear={() => handleChange('coverImageUrl', '')}
              />
            </section>

            <section className="rounded-2xl border border-primary-100 bg-white p-5 shadow-card">
              <h2 className="mb-3 font-display text-lg text-primary-900">Author details</h2>
              <ImageDropzone
                shape="avatar"
                label="Author photo"
                value={form.authorImageUrl}
                error={errors.authorImageUrl}
                uploading={authorImageUploading}
                onUrlChange={(url) => handleChange('authorImageUrl', url)}
                onFile={uploadAuthorImage}
                onClear={() => handleChange('authorImageUrl', '')}
                urlPlaceholder="Or paste a photo URL"
              >
                <label className="sr-only" htmlFor="article-author">Author name</label>
                <input
                  id="article-author"
                  type="text"
                  maxLength={ARTICLE_LIMITS.AUTHOR_NAME}
                  value={form.authorName}
                  onChange={(event) => handleChange('authorName', event.target.value)}
                  placeholder={accountName || 'Author name'}
                  className={`${fieldClass} ${errors.authorName ? 'border-red-500' : ''}`}
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  {accountName ? `Leave blank to use your account name, ${accountName}.` : 'Leave blank to use your account name.'}
                </p>
                {errors.authorName && <p className="mt-1 text-sm text-red-600">{errors.authorName}</p>}
              </ImageDropzone>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default AdminNewsEdit;
