import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import { deleteComment } from '../context/api';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '@/lib/errors';
import type { Comment as CommentType } from '@/types';

interface CommentProps {
  comment: CommentType;
  currentUserId?: number;
  isAdmin?: boolean;
  onDeleteClick?: (commentId: number) => Promise<void>;
}

const CommentItem: React.FC<CommentProps> = ({ comment, onDeleteClick, currentUserId, isAdmin }) => {
  const isCurrentUserComment = currentUserId !== undefined && currentUserId === comment.user_id;
  const canDelete = isCurrentUserComment || Boolean(isAdmin);

  return (
    <div className="bg-gray-800 border border-gray-600 rounded-lg p-4 mb-4 relative group">
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center">
          <strong className="text-white">{comment.user?.name || 'Usuario'}</strong>
          {isCurrentUserComment && (
            <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-1 rounded">Tú</span>
          )}
        </div>
        <div className="flex items-center">
          <span className="text-gray-400 text-sm mr-2">
            {new Date(comment.created_at).toLocaleString()}
          </span>
          {canDelete && (
            <button
              type="button"
              onClick={() => { void onDeleteClick?.(comment.id); }}
              className="text-gray-400 hover:text-red-500 transition-colors p-1"
              title="Eliminar comentario"
              aria-label="Eliminar comentario"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>
      <p className="text-gray-200 whitespace-pre-wrap">{comment.body}</p>
    </div>
  );
};

interface CommentListProps {
  comments?: CommentType[];
}

const CommentList: React.FC<CommentListProps> = ({ comments = [] }) => {
  const { user } = useAuth();
  const [localComments, setLocalComments] = useState<CommentType[]>(comments);

  const handleDeleteComment = async (commentId: number) => {
    try {
      await deleteComment(commentId);
      setLocalComments(prev => prev.filter(comment => comment.id !== commentId));
      toast.success('Comentario eliminado');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'No se pudo eliminar el comentario.'));
    }
  };

  useEffect(() => {
    setLocalComments(comments);
  }, [comments]);

  return (
    <div className="mt-8">
      <h3 className="text-xl font-semibold text-white mb-4">Comentarios</h3>
      {localComments.length > 0 ? (
        <div className="space-y-4">
          {localComments.map(comment => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUserId={user?.id}
              isAdmin={user?.is_admin}
              onDeleteClick={handleDeleteComment}
            />
          ))}
        </div>
      ) : (
        <p className="text-gray-400 italic">Aún no hay comentarios. ¡Sé el primero!</p>
      )}
    </div>
  );
};

export default CommentList;
