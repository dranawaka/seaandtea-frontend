import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle, Eye, Save, Shield } from 'lucide-react';
import { createNewsPostApi, getNewsByIdApi, updateNewsPostApi, uploadArticleImageApi, validateUploadFile } from '../../../shared/config/api';
import { useAuth } from '../../../shared/context/AuthContext';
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

const AdminNewsEdit = () => {
  const { id: postId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(false);
  const [coverMode, setCoverMode] = useState('url');
  const [coverUploading, setCoverUploading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    excerpt: '',
    body: '',
    coverImageUrl: '',
    isPublished: true
  });

  const isNewPost = postId === 'new' || !postId;

  useEffect(() => {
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
        setPost(data);
        setForm({
          title: data.title || '',
          excerpt: data.excerpt || '',
          body: toEditorHtml(data.body || ''),
          coverImageUrl: data.coverImageUrl || '',
          isPublished: data.isPublished !== false
        });
      } catch (err) {
        if (!cancelled) setMessage({ type: 'error', text: err.message || 'Failed to load article.' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [user, postId, isNewPost, navigate, token]);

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

  const validate = () => {
    const next = {};
    const title = (form.title || '').trim();
    const excerpt = (form.excerpt || '').trim();
    const body = sanitizeArticleHtml(form.body || '');
    const cover = (form.coverImageUrl || '').trim();
    if (!title) next.title = 'Title is required';
    if (title.length > ARTICLE_LIMITS.TITLE) next.title = `Title must be at most ${ARTICLE_LIMITS.TITLE} characters`;
    if (excerpt.length > ARTICLE_LIMITS.EXCERPT) next.excerpt = `Summary must be at most ${ARTICLE_LIMITS.EXCERPT} characters`;
    if (!plainTextFromHtml(body) && countArticleImages(body) === 0) next.body = 'Write the article or add an image';
    if ((form.body || '').length > ARTICLE_LIMITS.BODY) next.body = `Article must be at most ${ARTICLE_LIMITS.BODY} characters`;
    if (countArticleImages(body) > ARTICLE_LIMITS.IMAGES) next.body = `Use at most ${ARTICLE_LIMITS.IMAGES} images`;
    if (cover && !isSafeHttpUrl(cover)) next.coverImageUrl = 'Cover image must be an http or https URL';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) {
      setPreview(false);
      return;
    }
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        body: sanitizeArticleHtml(form.body),
        coverImageUrl: form.coverImageUrl.trim(),
        isPublished: form.isPublished
      };
      if (isNewPost) {
        const created = await createNewsPostApi(payload, token);
        setMessage({ type: 'success', text: 'Article created.' });
        navigate(`/admin/news/${created.id}/edit`, { replace: true });
      } else {
        const updated = await updateNewsPostApi(post.id, payload, token);
        setPost((prev) => ({ ...prev, ...updated }));
        setForm((prev) => ({ ...prev, body: toEditorHtml(updated.body || prev.body) }));
        setMessage({ type: 'success', text: 'Article saved.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || (isNewPost ? 'Failed to create article' : 'Failed to save article') });
    } finally {
      setSaving(false);
    }
  };

  if (user?.role !== 'ADMIN') return null;
  if (loading || (!post && !isNewPost)) {
    return (
      <div className="min-h-screen bg-sand flex items-center justify-center">
        <div className="text-center">
          {loading && <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto mb-4" />}
          {!loading && message.text && <p className="text-red-600 mb-4">{message.text}</p>}
          {!loading && <button type="button" onClick={() => navigate('/admin')} className="text-primary-700 hover:underline">Back to Admin</button>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sand py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="inline-flex items-center rounded-full border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin
          </button>
          <div className="flex items-center text-sm font-medium text-gray-500">
            <Shield className="h-5 w-5 text-primary-600 mr-2" />
            {isNewPost ? 'New article' : 'Edit article'}
          </div>
        </div>

        <h1 className="font-display text-3xl font-medium text-primary-900 mb-2">
          {isNewPost ? 'Write an article' : form.title || 'Edit article'}
        </h1>
        <p className="text-gray-600 mb-6">
          Format the story, add images and links, then publish it to the public articles page.
        </p>

        {message.text && (
          <div className={`mb-6 flex items-start rounded-xl p-4 ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message.type === 'success' ? <CheckCircle className="h-5 w-5 mr-2 mt-0.5" /> : <AlertCircle className="h-5 w-5 mr-2 mt-0.5" />}
            <p className="text-sm">{message.text}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-card space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700" htmlFor="article-title">Title</label>
              <input
                id="article-title"
                type="text"
                maxLength={ARTICLE_LIMITS.TITLE}
                value={form.title}
                onChange={(event) => handleChange('title', event.target.value)}
                className={`block w-full rounded-lg border px-3 py-2.5 text-lg shadow-sm focus:border-primary-500 focus:ring-primary-500 ${errors.title ? 'border-red-500' : 'border-gray-300'}`}
                placeholder="Article title"
              />
              {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700" htmlFor="article-excerpt">Summary</label>
              <textarea
                id="article-excerpt"
                value={form.excerpt}
                maxLength={ARTICLE_LIMITS.EXCERPT}
                onChange={(event) => handleChange('excerpt', event.target.value)}
                rows={2}
                className={`block w-full rounded-lg border px-3 py-2 shadow-sm focus:border-primary-500 focus:ring-primary-500 ${errors.excerpt ? 'border-red-500' : 'border-gray-300'}`}
                placeholder="A short summary for the articles list and social shares"
              />
              <p className="mt-1 text-xs text-gray-500">{form.excerpt.length} / {ARTICLE_LIMITS.EXCERPT}</p>
              {errors.excerpt && <p className="mt-1 text-sm text-red-600">{errors.excerpt}</p>}
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">Cover image</p>
              <div className="mb-2 flex gap-2">
                <button type="button" onClick={() => setCoverMode('url')} className={`rounded-full px-3 py-1 text-sm ${coverMode === 'url' ? 'bg-primary-800 text-white' : 'bg-gray-100 text-gray-700'}`}>Image URL</button>
                <button type="button" onClick={() => setCoverMode('upload')} className={`rounded-full px-3 py-1 text-sm ${coverMode === 'upload' ? 'bg-primary-800 text-white' : 'bg-gray-100 text-gray-700'}`}>Upload</button>
              </div>
              {coverMode === 'url' ? (
                <input
                  type="url"
                  value={form.coverImageUrl}
                  onChange={(event) => handleChange('coverImageUrl', event.target.value)}
                  placeholder="https://"
                  className={`block w-full rounded-lg border px-3 py-2 shadow-sm ${errors.coverImageUrl ? 'border-red-500' : 'border-gray-300'}`}
                />
              ) : (
                <label className="inline-flex cursor-pointer items-center rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  {coverUploading ? 'Uploading…' : 'Choose image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={coverUploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (file) uploadCover(file);
                    }}
                  />
                </label>
              )}
              {errors.coverImageUrl && <p className="mt-1 text-sm text-red-600">{errors.coverImageUrl}</p>}
              {form.coverImageUrl && isSafeHttpUrl(form.coverImageUrl) && (
                <div className="mt-3">
                  <img src={form.coverImageUrl} alt="" className="h-40 w-full rounded-xl object-cover" />
                  <button type="button" onClick={() => handleChange('coverImageUrl', '')} className="mt-2 text-sm text-red-600 hover:underline">
                    Remove cover
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">Article</label>
              <button
                type="button"
                onClick={() => setPreview((current) => !current)}
                className="inline-flex items-center text-sm font-medium text-primary-700 hover:text-primary-900"
              >
                <Eye className="mr-1 h-4 w-4" />
                {preview ? 'Back to editor' : 'Preview'}
              </button>
            </div>
            {preview ? (
              <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-card">
                <h2 className="font-display text-3xl text-primary-900 mb-4">{form.title || 'Untitled'}</h2>
                <ArticleBody html={form.body} />
              </div>
            ) : (
              <ArticleEditor
                value={form.body}
                onChange={(html) => handleChange('body', html)}
                onUploadImage={uploadImage}
              />
            )}
            {errors.body && <p className="mt-2 text-sm text-red-600">{errors.body}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-card">
            <label className="flex items-center text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(event) => handleChange('isPublished', event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2">Published on the articles page</span>
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center rounded-full bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
              >
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Saving…' : 'Save article'}
              </button>
            </div>
          </div>

          {!isNewPost && form.isPublished && post?.id && (
            <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card">
              <ArticleShare title={form.title} text={form.excerpt || form.title} url={articlePublicUrl(post.id)} />
              <Link to={`/articles/${post.id}`} className="mt-3 inline-flex text-sm font-medium text-primary-700 hover:underline">
                Open the public article
              </Link>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AdminNewsEdit;
