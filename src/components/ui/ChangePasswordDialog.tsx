import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../stores/authStore';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  force?: boolean;
}

export const ChangePasswordDialog: React.FC<Props> = ({ isOpen, onClose, force }) => {
  const [_oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { checkAuth } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      // Password change is not yet implemented in the FastAPI BFF.
      // Placeholder — will be wired once backend endpoint exists.
      toast('Password change will be available in a future update.');
      await checkAuth();
      onClose();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={force ? () => {} : onClose}
      title={force ? 'Password Change Required' : 'Change Password'}
    >
      <form onSubmit={handleSubmit}>
        {force && <p>You must change your password before continuing.</p>}
        <Input
          label="Old Password"
          type="password"
          value={_oldPassword}
          onChange={(e) => setOldPassword(e.target.value)}
          required
        />
        <Input
          label="New Password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <Input
          label="Confirm New Password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <div>
          {!force && <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>}
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Saving...' : 'Change Password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
