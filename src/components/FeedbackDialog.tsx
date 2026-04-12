import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { toast } from 'sonner';
import { handleFirestoreError, OperationType } from '../lib/errorHandler';
import { Icon, Card, Button, TextField, Dialog } from './ui/M3Components';

interface FeedbackDialogProps {
  open: boolean;
  onClose: () => void;
}

export const FeedbackDialog: React.FC<FeedbackDialogProps> = ({ open, onClose }) => {
  const [type, setType] = useState<'suggestion' | 'bug'>('suggestion');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('Please enter your feedback');
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'feedback'), {
        type,
        message: message.trim(),
        userId: auth.currentUser?.uid || 'anonymous',
        userEmail: auth.currentUser?.email || 'anonymous',
        timestamp: serverTimestamp(),
        status: 'new'
      });

      toast.success('Feedback Submitted', {
        description: 'Thank you for your feedback!'
      });

      setMessage('');
      setType('suggestion');
      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'feedback');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="w-full max-w-sm overflow-hidden"
          >
            <Card className="rounded-3xl overflow-hidden">
              {/* Header */}
              <div className="p-4 border-b border-[var(--color-outline-variant)] flex items-center justify-between">
                <h3 className="font-semibold text-[var(--color-on-surface)] flex items-center gap-2">
                  <Icon name="feedback" size={20} className="text-[var(--color-primary)]" />
                  Send Feedback
                </h3>
                <button
                  onClick={onClose}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[var(--color-surface-container)] transition-colors"
                  aria-label="Close feedback dialog"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                {/* Type Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase">
                    Feedback Type
                  </label>
                  <div className="flex gap-2 p-1 bg-[var(--color-surface-container)] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setType('suggestion')}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                        type === 'suggestion'
                          ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-sm'
                          : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'
                      }`}
                    >
                      Suggestion
                    </button>
                    <button
                      type="button"
                      onClick={() => setType('bug')}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                        type === 'bug'
                          ? 'bg-[var(--color-error)] text-[var(--color-on-error)] shadow-sm'
                          : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'
                      }`}
                    >
                      Report Bug
                    </button>
                  </div>
                </div>

                {/* Message Field */}
                <div>
                  <label className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase mb-2 block">
                    Your Message
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what you think..."
                    className="w-full p-3 rounded-lg bg-[var(--color-surface-container)] text-[var(--color-on-surface)] placeholder-[var(--color-on-surface-variant)] border border-[var(--color-outline-variant)] focus:border-[var(--color-primary)] focus:outline-none resize-none min-h-24"
                  />
                </div>

                {/* Character Count */}
                <div className="text-xs text-[var(--color-on-surface-variant)] text-right">
                  {message.length} / 500
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outlined"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="flex-1 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="filled"
                    icon="send"
                    onClick={handleSubmit}
                    disabled={isSubmitting || !message.trim()}
                    className="flex-1 text-xs"
                  >
                    {isSubmitting ? 'Sending...' : 'Send'}
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
