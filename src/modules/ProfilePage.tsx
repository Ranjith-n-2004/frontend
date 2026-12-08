import React, { useState } from 'react';
import { LogOut, ShieldCheck, User } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { FormField, inputBaseClass, inputErrorClass } from '../components/ui/FormField';
import { StateView } from '../components/ui/StateView';
import { useApp } from '../context/AppContext';
import { fleetApi } from '../services/fleetApi';
import { UI_BUTTON_OUTLINE, UI_BUTTON_PRIMARY, UI_BUTTON_SECONDARY, UI_CARD } from '../theme/tokens';

export const ProfilePage: React.FC = () => {
  const { user, setUser, signOut, navigate, addToast } = useApp();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await fleetApi.updateProfile({
      fullName: fullName.trim(),
      email: email.trim(),
      department: department.trim(),
    });
    setSavingProfile(false);

    if (!res.ok || !res.data) {
      addToast({
        type: 'error',
        title: 'Could not update profile',
        message: res.error || 'Backend authentication service unavailable.',
      });
      return;
    }

    setUser(res.data);
    addToast({ type: 'success', title: 'Profile updated', message: 'User profile saved.' });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = 'Enter your current password.';
    if (!newPassword || newPassword.length < 8) {
      errors.newPassword = 'New password must be at least 8 characters.';
    }
    if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'New password and confirmation do not match.';
    }
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingPassword(true);
    const res = await fleetApi.changePassword({ currentPassword, newPassword });
    setSavingPassword(false);

    if (!res.ok) {
      addToast({
        type: 'error',
        title: 'Password update failed',
        message: res.error || 'Backend authentication service unavailable.',
      });
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    addToast({ type: 'success', title: 'Password updated', message: 'Your password has been changed.' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Profile & Security"
        description="Manage operator profile details and account password credentials via Django authentication endpoints."
        actions={
          user ? (
            <button type="button" onClick={signOut} className={UI_BUTTON_OUTLINE}>
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign Out
            </button>
          ) : undefined
        }
      />

      {!user ? (
        <StateView
          state="empty"
          emptyTitle="No active user session"
          emptyDescription="Sign in with a registered operator account to load profile attributes and manage account security."
          emptyActionLabel="Go to Login"
          onEmptyAction={() => navigate('login')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className={`${UI_CARD} p-5`}>
            <div className="flex items-center gap-2.5 mb-4">
              <User className="w-4 h-4 text-[#176B87]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                Operator Details
              </h2>
            </div>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <FormField id="prof-username" label="Username">
                <input
                  id="prof-username"
                  type="text"
                  value={user.username}
                  disabled
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="prof-fullname" label="Full Name">
                <input
                  id="prof-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="prof-email" label="Email Address">
                <input
                  id="prof-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField id="prof-department" label="Department">
                <input
                  id="prof-department"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={inputBaseClass}
                />
              </FormField>

              <div className="pt-2">
                <button type="submit" disabled={savingProfile} className={UI_BUTTON_PRIMARY}>
                  {savingProfile ? 'Saving...' : 'Update Profile'}
                </button>
              </div>
            </form>
          </section>

          <section className={`${UI_CARD} p-5`}>
            <div className="flex items-center gap-2.5 mb-4">
              <ShieldCheck className="w-4 h-4 text-[#18A999]" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                Update Password
              </h2>
            </div>

            <form onSubmit={handlePasswordChange} noValidate className="space-y-4">
              <FormField
                id="pwd-current"
                label="Current Password"
                required
                error={passwordErrors.currentPassword}
              >
                <input
                  id="pwd-current"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={`${inputBaseClass} ${passwordErrors.currentPassword ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField
                id="pwd-new"
                label="New Password"
                required
                error={passwordErrors.newPassword}
              >
                <input
                  id="pwd-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`${inputBaseClass} ${passwordErrors.newPassword ? inputErrorClass : ''}`}
                />
              </FormField>

              <FormField
                id="pwd-confirm"
                label="Confirm New Password"
                required
                error={passwordErrors.confirmPassword}
              >
                <input
                  id="pwd-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`${inputBaseClass} ${passwordErrors.confirmPassword ? inputErrorClass : ''}`}
                />
              </FormField>

              <div className="pt-2">
                <button type="submit" disabled={savingPassword} className={UI_BUTTON_SECONDARY}>
                  {savingPassword ? 'Updating...' : 'Change Password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
