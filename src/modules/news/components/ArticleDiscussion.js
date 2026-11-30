import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, ThumbsUp, Trash2 } from 'lucide-react';
import { useAuth } from '../../../shared/context/AuthContext';
import {
  addNewsCommentApi,
  deleteNewsCommentApi,
  likeNewsPostApi,
  unlikeNewsPostApi
} from '../../../shared/config/api';

const ArticleDiscussion = ({ post, onChange }) => {
  const navigate = useNavigate();
  const { user, token, isAuthenticated } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const liked = post.likedByCurrentUser === true;

  const requireLogin = () => {
    sessionStorage.setItem('postLoginPath', `/articles/${post.id}`);
    navigate('/login');
  };

  const toggleLike = async () => {
    if (!token) {
      requireLogin();
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (liked) {
        await unlikeNewsPostApi(post.id, token);
        onChange({
          ...post,
          likedByCurrentUser: false,
          likeCount: Math.max(0, (post.likeCount || 0) - 1)
        });
      } else {
        await likeNewsPostApi(post.id, token);
        onChange({
          ...post,
          likedByCurrentUser: true,
          likeCount: (post.likeCount || 0) + 1
        });
      }
    } catch (err) {
      if (err.status === 409) {
        onChange({
          ...post,
          likedByCurrentUser: !liked,
          likeCount: liked
            ? Math.max(0, (post.likeCount || 0) - 1)
            : (post.likeCount || 0) + 1
        });
      } else {
        setError(err.message || 'Could not update the like');
      }
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    if (!token) {
      requireLogin();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await addNewsCommentApi(post.id, value, token);
      onChange({
        ...post,
        comments: [...comments, created],
        commentCount: (post.commentCount || 0) + 1
      });
      setText('');
    } catch (err) {
      setError(err.message || 'Could not post the comment');
    } finally {
      setBusy(false);
    }
  };

  const removeComment = async (commentId) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      await deleteNewsCommentApi(post.id, commentId, token);
      onChange({
        ...post,
        comments: comments.filter((comment) => comment.id !== commentId),
        commentCount: Math.max(0, (post.commentCount || 0) - 1)
      });
    } catch (err) {
      setError(err.message || 'Could not delete the comment');
    } finally {
      setBusy(false);
    }
  };

  const canDelete = (comment) => {
    if (!isAuthenticated || !user) return false;
    if (user.role === 'ADMIN') return true;
    return Number(user.id) === Number(comment.userId);
  };

  return (
    <section className="mt-10 border-t border-gray-200 pt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggleLike}
          disabled={busy}
          aria-pressed={liked}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
            liked
              ? 'border-primary-700 bg-primary-800 text-white'
              : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300'
          }`}
        >
          <ThumbsUp className="h-4 w-4" />
          {liked ? 'Liked' : 'Like'}
          <span>{post.likeCount || 0}</span>
        </button>
        <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
          <MessageCircle className="h-4 w-4" />
          {post.commentCount || 0} {(post.commentCount || 0) === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      <div className="mt-8">
        <h2 className="font-display text-2xl text-primary-900">Comments</h2>
        {comments.length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">No comments yet. Be the first to write one.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-2xl border border-gray-100 bg-white px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{comment.userDisplayName || 'Reader'}</p>
                    {comment.createdAt && (
                      <p className="text-xs text-gray-500">
                        {new Date(comment.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    )}
                  </div>
                  {canDelete(comment) && (
                    <button
                      type="button"
                      onClick={() => removeComment(comment.id)}
                      disabled={busy}
                      className="inline-flex items-center text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{comment.text}</p>
              </li>
            ))}
          </ul>
        )}

        {isAuthenticated ? (
          <form onSubmit={submitComment} className="mt-5">
            <label htmlFor="article-comment" className="sr-only">Write a comment</label>
            <textarea
              id="article-comment"
              value={text}
              maxLength={2000}
              rows={3}
              onChange={(event) => setText(event.target.value)}
              placeholder="Write a comment"
              className="block w-full rounded-xl border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:ring-primary-500"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500">{text.length} / 2000</p>
              <button
                type="submit"
                disabled={busy || !text.trim()}
                className="rounded-full bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
              >
                {busy ? 'Posting…' : 'Post comment'}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={requireLogin}
            className="mt-5 text-sm font-semibold text-primary-700 hover:underline"
          >
            Log in to like or comment
          </button>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </section>
  );
};

export default ArticleDiscussion;
