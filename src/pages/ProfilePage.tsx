import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [academicLevel, setAcademicLevel] = useState(user?.academicLevel || 'Undergraduate');
  const [institution, setInstitution] = useState(user?.institution || '');
  const [studyGoal, setStudyGoal] = useState(user?.studyGoal || '');
  const [subjectsInput, setSubjectsInput] = useState((user?.targetSubjects || []).join(', '));
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);

    if (fullName.trim().length < 2) {
      setProfileMsg({ type: 'err', text: 'Full name must be at least 2 characters.' });
      return;
    }

    const targetSubjects = subjectsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    setSavingProfile(true);
    try {
      const res = await api.auth.updateProfile({
        fullName: fullName.trim(),
        academicLevel,
        institution: institution.trim(),
        studyGoal: studyGoal.trim(),
        targetSubjects,
      });
      setUser(res.user);
      setProfileMsg({ type: 'ok', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (!currentPassword) {
      setPasswordMsg({ type: 'err', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ type: 'err', text: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMsg({ type: 'ok', text: 'Password updated. Other active sessions were signed out.' });
    } catch (err) {
      setPasswordMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to change password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Profile Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Student Profile
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Personalize your academic level and learning objectives used by the AI tutor.
        </p>

        <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-700">
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-level" className="block text-xs font-medium text-slate-700">
                Academic level
              </label>
              <select
                id="profile-level"
                value={academicLevel}
                onChange={(e) =>
                  setAcademicLevel(
                    e.target.value as 'High School' | 'Undergraduate' | 'Postgraduate' | 'Self-Learner'
                  )
                }
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              >
                <option value="High School">High School</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="Postgraduate">Postgraduate</option>
                <option value="Self-Learner">Self-Learner</option>
              </select>
            </div>

            <div>
              <label htmlFor="profile-inst" className="block text-xs font-medium text-slate-700">
                Institution
              </label>
              <input
                id="profile-inst"
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="University or school"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-goal" className="block text-xs font-medium text-slate-700">
              Current study goal
            </label>
            <input
              id="profile-goal"
              type="text"
              value={studyGoal}
              onChange={(e) => setStudyGoal(e.target.value)}
              placeholder="e.g., Prepare for Semester 6 Algorithms and DBMS finals"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-subjects" className="block text-xs font-medium text-slate-700">
              Target subjects (comma-separated)
            </label>
            <input
              id="profile-subjects"
              type="text"
              value={subjectsInput}
              onChange={(e) => setSubjectsInput(e.target.value)}
              placeholder="Data Structures, DBMS, Computer Networks"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          {profileMsg && (
            <p
              role={profileMsg.type === 'err' ? 'alert' : 'status'}
              className={`text-sm ${profileMsg.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}
            >
              {profileMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      {/* Password Update */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 lg:h-fit">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Security
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Passwords are stored using salted scrypt hashing inside SQLite.
        </p>

        <form onSubmit={(e) => void handleChangePassword(e)} className="mt-5 space-y-4">
          <div>
            <label htmlFor="current-pw" className="block text-xs font-medium text-slate-700">
              Current password
            </label>
            <input
              id="current-pw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="new-pw" className="block text-xs font-medium text-slate-700">
              New password
            </label>
            <input
              id="new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="confirm-new-pw" className="block text-xs font-medium text-slate-700">
              Confirm new password
            </label>
            <input
              id="confirm-new-pw"
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          {passwordMsg && (
            <p
              role={passwordMsg.type === 'err' ? 'alert' : 'status'}
              className={`text-sm ${passwordMsg.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'}`}
            >
              {passwordMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingPassword}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            {savingPassword ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </section>
    </div>
  );
}
