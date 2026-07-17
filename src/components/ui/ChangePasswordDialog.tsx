import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { useAuthStore } from '../../stores/authStore';
import { authService } from '../../services/authService';
import toast from 'react-hot-toast';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  force?: boolean;
}

export const ChangePasswordDialog: React.FC<Props> = ({ isOpen, onClose, force }) => {
  const [oldPassword, setOldPassword] = useState('');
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
      const res = await authService.changePassword({ old_password: oldPassword, new_password: newPassword });
      if (res.status === 'error') throw new Error(res.message);
      
      toast.success('Password changed successfully');
      await checkAuth(); // Refresh state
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
      title={force ? "Password Change Required" : "Change Password"}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 min-w-[300px]">
        {force && <p className="text-sm text-yellow-600 mb-2">You must change your password before continuing.</p>}
        <Input 
          label="Old Password" 
          type="password" 
          value={oldPassword} 
          onChange={e => setOldPassword(e.target.value)} 
          required 
        />
        <Input 
          label="New Password" 
          type="password" 
          value={newPassword} 
          onChange={e => setNewPassword(e.target.value)} 
          required 
        />
        <Input 
          label="Confirm New Password" 
          type="password" 
          value={confirmPassword} 
          onChange={e => setConfirmPassword(e.target.value)} 
          required 
        />
        <div className="flex justify-end gap-2 mt-4">
          {!force && <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>}
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Saving...' : 'Change Password'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
